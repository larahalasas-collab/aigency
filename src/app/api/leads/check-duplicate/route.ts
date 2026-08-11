/**
 * GET /api/leads/check-duplicate?platform=&handle= — soft dedup check.
 * Returns the existing lead (id + name) with the same platform+handle in the
 * caller's org, so the add-lead form can WARN and offer to open it. Never a hard
 * unique — a rep may deliberately re-add.
 */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getTenantSession } from '@/lib/auth/tenant-session';
import { authorize, authErrorResponse, orgScope } from '@/lib/tenancy';

export async function GET(request: Request) {
  try {
    const session = await getTenantSession();
    authorize(session, null, ['owner', 'admin', 'manager', 'sales']);
    const s = session!;

    const url = new URL(request.url);
    const platform = (url.searchParams.get('platform') || '').trim();
    const handle = (url.searchParams.get('handle') || '').trim();
    if (!platform || !handle) return NextResponse.json({ duplicate: null });

    const existing = await prisma.lead.findFirst({
      where: orgScope(s, { platform, handle }),
      select: { id: true, name: true, handle: true, status: true },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ duplicate: existing });
  } catch (err) {
    if (err && typeof err === 'object' && 'status' in err) return authErrorResponse(err);
    console.error('[leads:check-duplicate] failed:', err);
    return NextResponse.json({ duplicate: null });
  }
}
