/**
 * POST /api/inbox/approve — bulk-approve triaged inbound replies.
 *
 * Body: { ids: string[] }. Each message's finalReply (falling back to its AI
 * draft) is locked in and its status set to 'approved' so the device can later
 * pull ONLY approved replies. Org-scoped so a client can never approve another
 * tenant's messages. Gated to reply roles. Resilient: never an unhandled 5xx.
 */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getTenantSession } from '@/lib/auth/tenant-session';
import { authorize, authErrorResponse, orgScope } from '@/lib/tenancy';

const REPLY_ROLES = ['owner', 'admin', 'manager', 'content'];

export async function POST(request: Request) {
  try {
    const session = await getTenantSession();
    authorize(session, null, REPLY_ROLES);
    const s = session!;

    let ids: string[] = [];
    try {
      const body = await request.json();
      ids = Array.isArray(body.ids) ? body.ids.filter((x: unknown) => typeof x === 'string') : [];
    } catch {
      return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
    }
    if (ids.length === 0) {
      return NextResponse.json({ error: 'No message ids provided.' }, { status: 400 });
    }

    // Load only this org's targeted messages, then approve each (finalReply
    // defaulting to the AI draft when the officer didn't edit it).
    const messages = await prisma.inboundMessage.findMany({
      where: orgScope(s, { id: { in: ids } }),
      select: { id: true, finalReply: true, aiReply: true },
    });

    const now = new Date();
    let approved = 0;
    for (const m of messages) {
      const finalReply = (m.finalReply && m.finalReply.trim()) || m.aiReply || '';
      await prisma.inboundMessage.update({
        where: { id: m.id },
        data: { finalReply, status: 'approved', approvedById: s.userId, approvedAt: now },
      });
      approved += 1;
    }

    return NextResponse.json({ ok: true, approved });
  } catch (err) {
    if (err && typeof err === 'object' && 'status' in err) return authErrorResponse(err);
    console.error('[inbox:approve] bulk approve failed:', err);
    return NextResponse.json({ error: 'Could not approve the messages.' }, { status: 400 });
  }
}
