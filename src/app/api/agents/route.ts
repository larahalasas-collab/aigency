/**
 * PATCH /api/agents — pause/resume an agent in the org registry.
 *
 * Body: { id: string, status: 'active' | 'paused' }. Org-scoped and gated to
 * manager+ roles. Resilient: a DB failure is logged and returns a graceful 4xx,
 * never an unhandled 5xx.
 */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getTenantSession } from '@/lib/auth/tenant-session';
import { authorize, authErrorResponse, assertSameOrg } from '@/lib/tenancy';

const MANAGE_ROLES = ['owner', 'admin', 'manager'];

export async function PATCH(request: Request) {
  try {
    const session = await getTenantSession();
    authorize(session, null, MANAGE_ROLES);
    const s = session!;

    let id = '';
    let status = '';
    try {
      const body = await request.json();
      id = String(body.id || '');
      status = String(body.status || '');
    } catch {
      return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
    }

    if (!id || (status !== 'active' && status !== 'paused')) {
      return NextResponse.json({ error: 'id and a valid status are required.' }, { status: 400 });
    }

    const existing = await prisma.agent.findUnique({ where: { id } });
    const agent = assertSameOrg(s, existing);

    const updated = await prisma.agent.update({
      where: { id: agent.id },
      data: { status, updatedAt: new Date() },
    });

    return NextResponse.json({ ok: true, agent: { id: updated.id, status: updated.status } });
  } catch (err) {
    if (err && typeof err === 'object' && 'status' in err) return authErrorResponse(err);
    console.error('[agents] update failed:', err);
    return NextResponse.json({ error: 'Could not update the agent.' }, { status: 400 });
  }
}
