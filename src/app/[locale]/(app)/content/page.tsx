/**
 * Content pipeline, server component. Kanban board over CONTENT_STAGES with a
 * due-to-publish strip (scheduled publications whose time has arrived).
 */
import { prisma } from '@/lib/db';
import { orgScope } from '@/lib/tenancy';
import { loadAppContext } from '../_lib/context';
import { ContentBoard } from './_components/ContentBoard';

export const dynamic = 'force-dynamic';

export default async function ContentPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const ctx = await loadAppContext(locale);

  const content = await prisma.content.findMany({
    where: orgScope(ctx.session),
    orderBy: { updatedAt: 'desc' },
    include: {
      publications: { select: { id: true, platform: true, status: true, scheduledAt: true } },
      _count: { select: { publications: true } },
    },
  });

  const due = await prisma.publication.findMany({
    where: orgScope(ctx.session, { status: 'scheduled', scheduledAt: { lte: new Date() } }),
    include: { content: { select: { id: true, title: true } } },
    orderBy: { scheduledAt: 'asc' },
  });

  const rows = content.map((c) => ({
    id: c.id,
    title: c.title,
    stage: c.stage,
    clientVisible: c.clientVisible,
    platforms: c.publications.map((p) => p.platform),
    pubCount: c._count.publications,
  }));

  const dueRows = due.map((p) => ({
    id: p.id,
    platform: p.platform,
    contentId: p.contentId,
    contentTitle: p.content?.title ?? '',
  }));

  return (
    <ContentBoard rows={rows} dueRows={dueRows} locale={locale} canManage={ctx.isPrivileged} />
  );
}
