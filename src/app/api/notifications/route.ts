/**
 * GET  /api/notifications        — list the caller's notifications (+ unread count).
 * GET  /api/notifications?scope=unread — used by the in-app bell for its badge.
 * PATCH /api/notifications       — mark read: { id } or { all: true }.
 *
 * Broadcast rows (userId null) are visible to the whole org. Degrades to an
 * empty list on any error so the bell never breaks the chrome.
 */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getTenantSession } from '@/lib/auth/tenant-session';
import { authorize, authErrorResponse, orgScope } from '@/lib/tenancy';

export async function GET(request: Request) {
  try {
    const session = await getTenantSession();
    if (!session) return NextResponse.json({ notifications: [], unread: 0 });
    const s = session;

    const url = new URL(request.url);
    const scope = url.searchParams.get('scope');
    const mine = { OR: [{ userId: s.userId }, { userId: null }] };

    const where = orgScope(s, scope === 'unread' ? { ...mine, readAt: null } : mine);
    const notifications = await prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    const unread = await prisma.notification.count({
      where: orgScope(s, { ...mine, readAt: null }),
    });
    return NextResponse.json({ notifications, unread });
  } catch (err) {
    console.error('[notifications:list] failed:', err);
    return NextResponse.json({ notifications: [], unread: 0 });
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getTenantSession();
    authorize(session, null);
    const s = session!;

    const body = await request.json().catch(() => ({}));
    const mine = { OR: [{ userId: s.userId }, { userId: null }] };

    if (body.all === true) {
      await prisma.notification.updateMany({
        where: orgScope(s, { ...mine, readAt: null }),
        data: { readAt: new Date() },
      });
      return NextResponse.json({ ok: true });
    }

    if (body.id) {
      await prisma.notification.updateMany({
        where: orgScope(s, { ...mine, id: String(body.id) }),
        data: { readAt: new Date() },
      });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });
  } catch (err) {
    if (err && typeof err === 'object' && 'status' in err) return authErrorResponse(err);
    console.error('[notifications:update] failed:', err);
    return NextResponse.json({ ok: true, persisted: false });
  }
}
