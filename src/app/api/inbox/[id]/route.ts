/**
 * PATCH /api/inbox/[id] — the content officer's action on one triaged inbound
 * message. The agent NEVER auto-sends; only an APPROVED finalReply is later
 * pulled and sent on the device.
 *
 * Body actions:
 *   { action: 'approve', finalReply }        → status='approved' (+ finalReply)
 *   { action: 'dismiss' }                    → status='dismissed'
 *   { action: 'override', worthReply?, worthLogging?, needsReview? } → triage fix
 *
 * Org-scoped + gated to reply roles. Resilient: never an unhandled 5xx.
 */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getTenantSession } from '@/lib/auth/tenant-session';
import { authorize, authErrorResponse, assertSameOrg } from '@/lib/tenancy';

const REPLY_ROLES = ['owner', 'admin', 'manager', 'content'];

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getTenantSession();
    authorize(session, null, REPLY_ROLES);
    const s = session!;
    const { id } = await params;

    let body: Record<string, unknown> = {};
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
    }
    const action = String(body.action || '');

    const existing = await prisma.inboundMessage.findUnique({ where: { id } });
    const message = assertSameOrg(s, existing);

    if (action === 'approve') {
      const finalReply =
        typeof body.finalReply === 'string' && body.finalReply.trim()
          ? String(body.finalReply)
          : message.finalReply ?? message.aiReply ?? '';
      const updated = await prisma.inboundMessage.update({
        where: { id: message.id },
        data: {
          finalReply,
          status: 'approved',
          approvedById: s.userId,
          approvedAt: new Date(),
        },
      });
      return NextResponse.json({ ok: true, message: { id: updated.id, status: updated.status } });
    }

    if (action === 'dismiss') {
      const updated = await prisma.inboundMessage.update({
        where: { id: message.id },
        data: { status: 'dismissed' },
      });
      return NextResponse.json({ ok: true, message: { id: updated.id, status: updated.status } });
    }

    if (action === 'override') {
      const data: Record<string, boolean> = {};
      for (const key of ['worthReply', 'worthLogging', 'needsReview'] as const) {
        if (typeof body[key] === 'boolean') data[key] = body[key] as boolean;
      }
      if (Object.keys(data).length === 0) {
        return NextResponse.json({ error: 'No override fields provided.' }, { status: 400 });
      }
      const updated = await prisma.inboundMessage.update({
        where: { id: message.id },
        data: { ...data, status: 'triaged' },
      });
      return NextResponse.json({ ok: true, message: { id: updated.id, status: updated.status } });
    }

    return NextResponse.json({ error: 'Unknown action.' }, { status: 400 });
  } catch (err) {
    if (err && typeof err === 'object' && 'status' in err) return authErrorResponse(err);
    console.error('[inbox] action failed:', err);
    return NextResponse.json({ error: 'Could not update the message.' }, { status: 400 });
  }
}
