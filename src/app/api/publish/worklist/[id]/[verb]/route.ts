/**
 * POST /api/publish/worklist/[id]/[verb] — human actions on a manual publish job.
 *
 * The manual worklist (src/app/[locale]/(app)/worklist) is the never-stall safety
 * net: when the mirror agent can't publish, the PublishJob flips to method=manual
 * and a human posts it, then marks the outcome here.
 *
 *   done       → status='done'   (posted on the device)
 *   skip       → status='canceled'
 *   reschedule → scheduledAt=<body.scheduledAt>, status back to 'queued'
 *
 * Org-scoped + role-gated. Resilient: a DB failure is logged and returns a
 * graceful 4xx, never an unhandled 5xx.
 */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getTenantSession } from '@/lib/auth/tenant-session';
import { authorize, authErrorResponse, assertSameOrg } from '@/lib/tenancy';

const WORKLIST_ROLES = ['owner', 'admin', 'manager', 'content'];

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; verb: string }> },
) {
  try {
    const session = await getTenantSession();
    authorize(session, null, WORKLIST_ROLES);
    const s = session!;
    const { id, verb } = await params;

    const existing = await prisma.publishJob.findUnique({ where: { id } });
    const job = assertSameOrg(s, existing);

    if (verb === 'done') {
      const updated = await prisma.publishJob.update({
        where: { id: job.id },
        data: { status: 'done', updatedAt: new Date() },
      });
      return NextResponse.json({ ok: true, job: updated });
    }

    if (verb === 'skip') {
      const updated = await prisma.publishJob.update({
        where: { id: job.id },
        data: { status: 'canceled', updatedAt: new Date() },
      });
      return NextResponse.json({ ok: true, job: updated });
    }

    if (verb === 'reschedule') {
      let scheduledAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
      try {
        const body = await request.json();
        if (body && typeof body.scheduledAt === 'string') {
          const parsed = new Date(body.scheduledAt);
          if (!Number.isNaN(parsed.getTime())) scheduledAt = parsed;
        }
      } catch {
        /* no/invalid body → default +24h */
      }
      const updated = await prisma.publishJob.update({
        where: { id: job.id },
        data: {
          scheduledAt,
          status: 'queued',
          claimedByAgentId: null,
          claimedAt: null,
          leaseExpiresAt: null,
          updatedAt: new Date(),
        },
      });
      return NextResponse.json({ ok: true, job: updated });
    }

    return NextResponse.json({ error: 'Unknown action.' }, { status: 400 });
  } catch (err) {
    if (err && typeof err === 'object' && 'status' in err) return authErrorResponse(err);
    console.error('[publish:worklist] action failed:', err);
    return NextResponse.json({ error: 'Could not update the job.' }, { status: 400 });
  }
}
