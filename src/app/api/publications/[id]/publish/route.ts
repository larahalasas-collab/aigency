/**
 * POST /api/publications/[id]/publish — mark a publication published from its
 * publish-package view. Sets status + publishedAt and notifies the content team.
 */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getTenantSession } from '@/lib/auth/tenant-session';
import { authorize, authErrorResponse, assertSameOrg } from '@/lib/tenancy';
import { notifyManagers } from '@/lib/crm/notify';

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getTenantSession();
    authorize(session, null, ['owner', 'admin', 'manager', 'content']);
    const s = session!;
    const { id } = await params;

    const existing = await prisma.publication.findUnique({
      where: { id },
      include: { content: { select: { title: true } } },
    });
    const publication = assertSameOrg(s, existing);

    const updated = await prisma.publication.update({
      where: { id: publication.id },
      data: { status: 'published', publishedAt: new Date() },
    });

    await notifyManagers(s.organizationId, {
      type: 'publish_due',
      title: 'Publication marked as published',
      body: existing!.content?.title ?? undefined,
      entityType: 'publication',
      entityId: publication.id,
    });

    return NextResponse.json({ ok: true, publication: updated });
  } catch (err) {
    if (err && typeof err === 'object' && 'status' in err) return authErrorResponse(err);
    console.error('[publications:publish] failed:', err);
    return NextResponse.json({ error: 'Could not publish' }, { status: 400 });
  }
}
