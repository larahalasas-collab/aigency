/**
 * PATCH /api/content/[id] — edit a content item / move it through the kanban.
 * Server-enforced gate: content CANNOT move to 'ready' while a requested client
 * approval is still pending (a client asked for changes / hasn't approved).
 */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getTenantSession } from '@/lib/auth/tenant-session';
import { authorize, authErrorResponse, assertSameOrg } from '@/lib/tenancy';
import { CONTENT_STAGES } from '@/lib/crm/constants';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getTenantSession();
    authorize(session, null, ['owner', 'admin', 'manager', 'content']);
    const s = session!;
    const { id } = await params;

    const existing = await prisma.content.findUnique({ where: { id } });
    const content = assertSameOrg(s, existing);

    const body = await request.json().catch(() => ({}));
    const data: Record<string, unknown> = {};

    if (CONTENT_STAGES.includes(body.stage)) {
      if (body.stage === 'ready') {
        const pendingClient = await prisma.contentApproval.findFirst({
          where: {
            organizationId: s.organizationId,
            contentId: content.id,
            type: 'client',
            status: { in: ['pending', 'changes_requested'] },
          },
        });
        if (pendingClient) {
          return NextResponse.json(
            { error: 'A client approval is still pending — cannot move to Ready.', code: 'client_pending' },
            { status: 409 },
          );
        }
      }
      data.stage = body.stage;
    }

    if ('title' in body && String(body.title).trim()) data.title = String(body.title).trim();
    if ('body' in body) data.body = body.body ? String(body.body) : null;
    if ('clientVisible' in body) data.clientVisible = Boolean(body.clientVisible);
    if (Array.isArray(body.hashtags)) data.hashtagsJson = JSON.stringify(body.hashtags);
    if (Array.isArray(body.media)) data.mediaJson = JSON.stringify(body.media);

    const updated = await prisma.content.update({ where: { id: content.id }, data });
    return NextResponse.json({ ok: true, content: updated });
  } catch (err) {
    if (err && typeof err === 'object' && 'status' in err) return authErrorResponse(err);
    console.error('[content:update] failed:', err);
    return NextResponse.json({ error: 'Could not update the content' }, { status: 400 });
  }
}
