/**
 * POST /api/campaigns — promote a published publication into a campaign.
 * A campaign starts 'proposed'. If its budget is above the org's approval
 * threshold it CANNOT be activated until a manager/owner approves it — enforced
 * on PATCH (see [id]/route.ts).
 */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getTenantSession } from '@/lib/auth/tenant-session';
import { authorize, authErrorResponse, assertSameOrg, orgScopeData } from '@/lib/tenancy';
import { CURRENCIES } from '@/lib/crm/constants';

export async function POST(request: Request) {
  try {
    const session = await getTenantSession();
    authorize(session, null, ['owner', 'admin', 'manager']);
    const s = session!;

    const body = await request.json().catch(() => ({}));
    const name = String(body.name || '').trim();
    const budget = Number(body.budget);
    if (!name) return NextResponse.json({ error: 'A name is required' }, { status: 400 });
    if (!Number.isFinite(budget) || budget <= 0) {
      return NextResponse.json({ error: 'A positive budget is required' }, { status: 400 });
    }
    const currency = CURRENCIES.includes(body.currency) ? body.currency : 'SAR';

    let publicationId: string | null = null;
    if (body.publicationId) {
      const pub = await prisma.publication.findUnique({ where: { id: String(body.publicationId) } });
      assertSameOrg(s, pub);
      publicationId = pub!.id;
    }

    const campaign = await prisma.campaign.create({
      data: orgScopeData(s, { name, budget, currency, publicationId, status: 'proposed' }),
    });
    return NextResponse.json({ ok: true, campaign }, { status: 201 });
  } catch (err) {
    if (err && typeof err === 'object' && 'status' in err) return authErrorResponse(err);
    console.error('[campaigns:create] failed:', err);
    return NextResponse.json({ error: 'Could not create the campaign' }, { status: 400 });
  }
}
