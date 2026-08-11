/**
 * PATCH /api/settings — manager/owner only.
 *  - Update org settings (timezone, caps, thresholds, per-platform hashtag max).
 *  - Activate / deactivate a team member. Deactivating a rep moves their open
 *    leads into the manager reassignment queue (needsReassignment=true).
 */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getTenantSession } from '@/lib/auth/tenant-session';
import { authorize, authErrorResponse } from '@/lib/tenancy';
import { queueLeadsForReassignment } from '@/lib/crm/assign';
import { notifyManagers } from '@/lib/crm/notify';

export async function PATCH(request: Request) {
  try {
    const session = await getTenantSession();
    authorize(session, null, ['owner', 'admin', 'manager']);
    const s = session!;
    const body = await request.json().catch(() => ({}));

    // ── User activation toggle ──
    if (body.action === 'setUserActive' && body.userId) {
      const user = await prisma.user.findFirst({
        where: { id: String(body.userId), organizationId: s.organizationId },
      });
      if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 });
      const isActive = Boolean(body.isActive);
      await prisma.user.update({ where: { id: user.id }, data: { isActive } });
      if (!isActive) {
        const n = await queueLeadsForReassignment(s.organizationId, user.id);
        if (n > 0) {
          await notifyManagers(s.organizationId, {
            type: 'reassignment',
            title: 'Leads need reassignment',
            body: `${n} open lead(s) from ${user.name ?? user.email} need a new rep.`,
            entityType: 'lead',
          });
        }
      }
      return NextResponse.json({ ok: true });
    }

    // ── Org settings ──
    const data: Record<string, unknown> = {};
    if (typeof body.timezone === 'string' && body.timezone.trim()) data.timezone = body.timezone.trim();
    if ('monthlyCap' in body) data.monthlyCap = body.monthlyCap === null ? null : Number(body.monthlyCap) || null;
    if ('spendApprovalThreshold' in body)
      data.spendApprovalThreshold =
        body.spendApprovalThreshold === null ? null : Number(body.spendApprovalThreshold) || null;
    if (typeof body.monthlyCapCurrency === 'string') data.monthlyCapCurrency = body.monthlyCapCurrency;
    if (body.hashtagMax && typeof body.hashtagMax === 'object')
      data.hashtagMaxJson = JSON.stringify(body.hashtagMax);

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });
    }

    await prisma.organization.update({ where: { id: s.organizationId }, data });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err && typeof err === 'object' && 'status' in err) return authErrorResponse(err);
    console.error('[settings:update] failed:', err);
    return NextResponse.json({ error: 'Could not save settings' }, { status: 400 });
  }
}
