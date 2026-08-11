/**
 * POST /api/leads/[id]/touches — log a touch on a lead.
 * Server-enforced rule: nextActionAt + note are REQUIRED unless the lead's
 * status is client/lost. Updates the lead's lastTouchAt + nextActionAt.
 */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getTenantSession } from '@/lib/auth/tenant-session';
import { authorize, authErrorResponse, assertSameOrg, orgScopeData } from '@/lib/tenancy';
import { CHANNELS, DIRECTIONS } from '@/lib/crm/constants';

const CLOSED = new Set(['client', 'lost']);

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getTenantSession();
    authorize(session, null, ['owner', 'admin', 'manager', 'sales']);
    const s = session!;
    const { id } = await params;

    const existing = await prisma.lead.findUnique({ where: { id } });
    const lead = assertSameOrg(s, existing);
    if (s.role === 'sales' && lead.assignedRepId !== s.userId) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    const body = await request.json().catch(() => ({}));
    const channel = CHANNELS.includes(body.channel) ? body.channel : 'other';
    const direction = DIRECTIONS.includes(body.direction) ? body.direction : 'out';
    const message = body.message ? String(body.message).trim() : null;
    const note = body.note ? String(body.note).trim() : null;
    const nextActionAt = body.nextActionAt ? new Date(body.nextActionAt) : null;

    const requiresFollowUp = !CLOSED.has(lead.status);
    if (requiresFollowUp) {
      if (!note) return NextResponse.json({ error: 'A note is required' }, { status: 400 });
      if (!nextActionAt || Number.isNaN(nextActionAt.getTime())) {
        return NextResponse.json({ error: 'A next action date is required' }, { status: 400 });
      }
    }

    const now = new Date();
    const touch = await prisma.touch.create({
      data: orgScopeData(s, {
        leadId: lead.id,
        userId: s.userId,
        channel,
        direction,
        message,
        note,
        nextActionAt: requiresFollowUp ? nextActionAt : nextActionAt ?? null,
      }),
    });

    await prisma.lead.update({
      where: { id: lead.id },
      data: {
        lastTouchAt: now,
        nextActionAt: requiresFollowUp ? nextActionAt : lead.nextActionAt,
      },
    });

    return NextResponse.json({ ok: true, touch }, { status: 201 });
  } catch (err) {
    if (err && typeof err === 'object' && 'status' in err) return authErrorResponse(err);
    console.error('[touches:create] failed:', err);
    return NextResponse.json({ error: 'Could not log the touch' }, { status: 400 });
  }
}
