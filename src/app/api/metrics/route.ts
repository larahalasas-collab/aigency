/**
 * POST /api/metrics — log this week's numbers for a publication and stamp
 * metricsLoggedAt so the weekly "log metrics" screen knows it's fresh.
 */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getTenantSession } from '@/lib/auth/tenant-session';
import { authorize, authErrorResponse, assertSameOrg, orgScopeData } from '@/lib/tenancy';

function toInt(v: unknown): number {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= 0 ? n : 0;
}
function toNum(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export async function POST(request: Request) {
  try {
    const session = await getTenantSession();
    authorize(session, null, ['owner', 'admin', 'manager', 'content']);
    const s = session!;

    const body = await request.json().catch(() => ({}));
    const pub = await prisma.publication.findUnique({ where: { id: String(body.publicationId || '') } });
    const publication = assertSameOrg(s, pub);

    const metric = await prisma.metric.create({
      data: orgScopeData(s, {
        publicationId: publication.id,
        views: toInt(body.views),
        likes: toInt(body.likes),
        comments: toInt(body.comments),
        saves: toInt(body.saves),
        followersGained: toInt(body.followersGained),
        cost: toNum(body.cost),
      }),
    });
    await prisma.publication.update({
      where: { id: publication.id },
      data: { metricsLoggedAt: new Date() },
    });

    return NextResponse.json({ ok: true, metric }, { status: 201 });
  } catch (err) {
    if (err && typeof err === 'object' && 'status' in err) return authErrorResponse(err);
    console.error('[metrics:create] failed:', err);
    return NextResponse.json({ error: 'Could not log metrics' }, { status: 400 });
  }
}
