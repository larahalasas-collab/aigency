/**
 * POST /api/campaigns/[id]/spend — log a spend entry.
 * HARD CAPS enforced server-side (NOT just the UI): a spend is REJECTED (409)
 * when it would push the campaign over its budget OR the org over its monthly
 * cap (from org settings). The API refuses it regardless of what the UI shows.
 */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getTenantSession } from '@/lib/auth/tenant-session';
import { authorize, authErrorResponse, assertSameOrg, orgScope, orgScopeData } from '@/lib/tenancy';

function monthStart(): Date {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getTenantSession();
    authorize(session, null, ['owner', 'admin', 'manager']);
    const s = session!;
    const { id } = await params;

    const existing = await prisma.campaign.findUnique({ where: { id } });
    const campaign = assertSameOrg(s, existing);

    const body = await request.json().catch(() => ({}));
    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json({ error: 'A positive amount is required' }, { status: 400 });
    }

    // Cap 1: campaign budget.
    if (campaign.spentAmount + amount > campaign.budget) {
      return NextResponse.json(
        { error: 'This spend would exceed the campaign budget.', code: 'over_budget' },
        { status: 409 },
      );
    }

    // Cap 2: org monthly cap (sum of this month's spend entries).
    const org = await prisma.organization.findUnique({ where: { id: s.organizationId } });
    if (org?.monthlyCap != null) {
      const agg = await prisma.spendEntry.aggregate({
        where: orgScope(s, { createdAt: { gte: monthStart() } }),
        _sum: { amount: true },
      });
      const monthSoFar = agg._sum.amount ?? 0;
      if (monthSoFar + amount > org.monthlyCap) {
        return NextResponse.json(
          { error: 'This spend would exceed the org monthly cap.', code: 'over_monthly_cap' },
          { status: 409 },
        );
      }
    }

    const entry = await prisma.$transaction(async (tx) => {
      const e = await tx.spendEntry.create({
        data: orgScopeData(s, {
          campaignId: campaign.id,
          amount,
          currency: campaign.currency,
          note: body.note ? String(body.note).trim() : null,
        }),
      });
      await tx.campaign.update({
        where: { id: campaign.id },
        data: { spentAmount: { increment: amount } },
      });
      return e;
    });

    return NextResponse.json({ ok: true, entry }, { status: 201 });
  } catch (err) {
    if (err && typeof err === 'object' && 'status' in err) return authErrorResponse(err);
    console.error('[campaigns:spend] failed:', err);
    return NextResponse.json({ error: 'Could not log the spend' }, { status: 400 });
  }
}
