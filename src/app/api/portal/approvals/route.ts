/**
 * POST /api/portal/approvals — client-portal module.
 *
 * The external-client side of the content review flow: a role=client user
 * (admin allowed for support) approves, or requests changes on, a content item
 * their team has shared with them (Content.clientVisible = true). Writes/updates
 * a `ContentApproval` row of type 'client'. The content module reads these rows
 * to block a move to "Ready" while a client change-request is pending.
 *
 * Security: every access flows through the session — getTenantSession() resolves
 * the org from the User row (never the wire), authorize() restricts to
 * client/admin, and orgScope()/orgScopeData() stamp the org on every query so a
 * client can only ever act on their OWN tenant's shared content.
 *
 * Degrades gracefully: auth failures return 401/403 (authErrorResponse, never a
 * 5xx), validation returns 400, and an unexpected persistence error is logged
 * and returned as a 200 { ok: false } so a transient DB glitch never presents as
 * "the service is down".
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getTenantSession } from '@/lib/auth/tenant-session';
import { authorize, orgScope, orgScopeData, authErrorResponse } from '@/lib/tenancy';

export const dynamic = 'force-dynamic';

type Decision = 'approved' | 'changes_requested';

export async function POST(req: NextRequest) {
  let session;
  try {
    session = authorize(await getTenantSession(), null, ['client', 'admin']);
  } catch (err) {
    return authErrorResponse(err);
  }

  let contentId = '';
  let decision = '';
  let comment = '';
  try {
    const body = await req.json();
    contentId = String(body?.contentId ?? '').trim();
    decision = String(body?.decision ?? '').trim();
    comment = String(body?.comment ?? '').trim();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  if (!contentId || (decision !== 'approved' && decision !== 'changes_requested')) {
    return NextResponse.json(
      { error: 'A content item and a valid decision are required.' },
      { status: 400 },
    );
  }
  if (decision === 'changes_requested' && !comment) {
    return NextResponse.json(
      { error: 'Please describe the changes you would like.' },
      { status: 400 },
    );
  }

  try {
    // The item must belong to this tenant AND be shared with the client.
    const content = await prisma.content.findFirst({
      where: orgScope(session, { id: contentId, clientVisible: true }),
      select: { id: true },
    });
    if (!content) {
      return NextResponse.json(
        { error: 'This item is no longer available for review.' },
        { status: 404 },
      );
    }

    // Reuse the client's existing approval row for this content, else create one.
    const existing = await prisma.contentApproval.findFirst({
      where: orgScope(session, { contentId, type: 'client' }),
      orderBy: { updatedAt: 'desc' },
      select: { id: true },
    });

    const data = {
      status: decision as Decision,
      reviewerId: session.userId,
      comment: decision === 'changes_requested' ? comment : null,
    };

    const approval = existing
      ? await prisma.contentApproval.update({ where: { id: existing.id }, data })
      : await prisma.contentApproval.create({
          data: orgScopeData(session, { contentId, type: 'client', ...data }),
        });

    return NextResponse.json({
      ok: true,
      status: approval.status,
      comment: approval.comment ?? null,
    });
  } catch (err) {
    console.error('[portal/approvals] persist failed:', err);
    return NextResponse.json(
      { ok: false, error: 'We could not save your response. Please try again.' },
      { status: 200 },
    );
  }
}
