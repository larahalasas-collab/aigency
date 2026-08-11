/**
 * PATCH /api/campaigns/[id] — change status / approve.
 * Approval gate (server-enforced): a campaign whose budget is above the org's
 * spendApprovalThreshold CANNOT become 'active' until a manager/owner approves
 * it (sets approvedById). Approving records the approver.
 */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getTenantSession } from '@/lib/auth/tenant-session';
import { authorize, authErrorResponse, assertSameOrg } from '@/lib/tenancy';
import { CAMPAIGN_STATUSES } from '@/lib/crm/constants';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getTenantSession();
    authorize(session, null, ['owner', 'admin', 'manager']);
    const s = session!;
    const { id } = await params;

    const existing = await prisma.campaign.findUnique({ where: { id } });
    const campaign = assertSameOrg(s, existing);

    const body = await request.json().catch(() => ({}));
    const data: Record<string, unknown> = {};

    if (body.approve === true) {
      data.approvedById = s.userId;
    }

    if (CAMPAIGN_STATUSES.includes(body.status)) {
      if (body.status === 'active') {
        const org = await prisma.organization.findUnique({ where: { id: s.organizationId } });
        const needsApproval =
          org?.spendApprovalThreshold != null && campaign.budget > org.spendApprovalThreshold;
        const approved = data.approvedById || campaign.approvedById;
        if (needsApproval && !approved) {
          return NextResponse.json(
            { error: 'This campaign needs approval before it can be activated.', code: 'needs_approval' },
            { status: 409 },
          );
        }
      }
      data.status = body.status;
    }

    if ('budget' in body && Number.isFinite(Number(body.budget)) && Number(body.budget) > 0) {
      data.budget = Number(body.budget);
    }

    const updated = await prisma.campaign.update({ where: { id: campaign.id }, data });
    return NextResponse.json({ ok: true, campaign: updated });
  } catch (err) {
    if (err && typeof err === 'object' && 'status' in err) return authErrorResponse(err);
    console.error('[campaigns:update] failed:', err);
    return NextResponse.json({ error: 'Could not update the campaign' }, { status: 400 });
  }
}
