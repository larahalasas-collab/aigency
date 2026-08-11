/**
 * POST /api/content/[id]/approve — record an approval decision on a content item.
 * Internal (manager/admin) OR external client (role=client) approval:
 *   { type: 'internal'|'client', decision: 'approved'|'changes_requested', comment? }
 * A client may only act on content shared with them (clientVisible=true).
 */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getTenantSession } from '@/lib/auth/tenant-session';
import { authorize, authErrorResponse, assertSameOrg, orgScopeData } from '@/lib/tenancy';
import { notifyManagers } from '@/lib/crm/notify';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getTenantSession();
    authorize(session, null, ['owner', 'admin', 'manager', 'content', 'client']);
    const s = session!;
    const { id } = await params;

    const existing = await prisma.content.findUnique({ where: { id } });
    const content = assertSameOrg(s, existing);

    const body = await request.json().catch(() => ({}));
    const isClient = s.role === 'client';
    const type = isClient ? 'client' : body.type === 'client' ? 'client' : 'internal';
    const decision = body.decision === 'changes_requested' ? 'changes_requested' : 'approved';
    const comment = body.comment ? String(body.comment).trim() : null;

    if (isClient && !content.clientVisible) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    if (isClient && decision === 'changes_requested' && !comment) {
      return NextResponse.json({ error: 'A comment is required to request changes' }, { status: 400 });
    }

    const approval = await prisma.contentApproval.create({
      data: orgScopeData(s, {
        contentId: content.id,
        type,
        status: decision,
        reviewerId: s.userId,
        comment,
      }),
    });

    // Notify the team when a client responds.
    if (isClient) {
      await notifyManagers(s.organizationId, {
        type: 'approval_request',
        title: decision === 'approved' ? 'Client approved content' : 'Client requested changes',
        body: `${content.title}${comment ? ` — ${comment}` : ''}`,
        entityType: 'content',
        entityId: content.id,
      });
    }

    return NextResponse.json({ ok: true, approval }, { status: 201 });
  } catch (err) {
    if (err && typeof err === 'object' && 'status' in err) return authErrorResponse(err);
    console.error('[content:approve] failed:', err);
    return NextResponse.json({ error: 'Could not record the approval' }, { status: 400 });
  }
}
