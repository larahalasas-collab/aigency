/**
 * Content detail, server component. Editor, stage control, approvals and the
 * per-platform publish packages (tracking link, caption, attributed leads).
 */
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { loadAppContext } from '../../_lib/context';
import { parseHashtags } from '../../_lib/format';
import { ContentEditor } from './_components/ContentEditor';

export const dynamic = 'force-dynamic';

export default async function ContentDetailPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  const ctx = await loadAppContext(locale);

  const content = await prisma.content.findUnique({
    where: { id },
    include: {
      publications: {
        include: { metrics: true, _count: { select: { attributedLeads: true } } },
        orderBy: { createdAt: 'asc' },
      },
      approvals: { orderBy: { createdAt: 'desc' } },
    },
  });

  if (!content || content.organizationId !== ctx.session.organizationId) notFound();

  const publications = content.publications.map((p) => {
    const metrics = p.metrics.reduce(
      (acc, m) => ({
        views: acc.views + m.views,
        likes: acc.likes + m.likes,
        comments: acc.comments + m.comments,
      }),
      { views: 0, likes: 0, comments: 0 },
    );
    return {
      id: p.id,
      platform: p.platform,
      status: p.status,
      scheduledAt: p.scheduledAt ? p.scheduledAt.toISOString() : null,
      publishedAt: p.publishedAt ? p.publishedAt.toISOString() : null,
      trackingSlug: p.trackingSlug,
      audienceTimezone: p.audienceTimezone,
      attributedCount: p._count.attributedLeads,
      metrics,
    };
  });

  return (
    <ContentEditor
      locale={locale}
      canManage={ctx.isPrivileged}
      isClient={ctx.session.role === 'client'}
      org={{ slug: ctx.org.slug, timezone: ctx.org.timezone, hashtagMax: ctx.org.hashtagMax }}
      content={{
        id: content.id,
        title: content.title,
        body: content.body,
        stage: content.stage,
        clientVisible: content.clientVisible,
        hashtags: parseHashtags(content.hashtagsJson),
      }}
      publications={publications}
      approvals={content.approvals.map((a) => ({
        id: a.id,
        type: a.type,
        status: a.status,
        comment: a.comment,
        createdAt: a.createdAt.toISOString(),
      }))}
    />
  );
}
