/**
 * Metrics, server component. Weekly "log metrics" screen: every published
 * publication with its latest snapshot, sorted so the ones with missing/stale
 * numbers surface first. Hands off to the client MetricsLogger for quick entry.
 */
import { prisma } from '@/lib/db';
import { loadAppContext } from '../_lib/context';
import { orgScope } from '@/lib/tenancy';
import { MetricsLogger } from './_components/MetricsLogger';

export const dynamic = 'force-dynamic';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export default async function MetricsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const ctx = await loadAppContext(locale);

  const pubs = await prisma.publication.findMany({
    where: orgScope(ctx.session, { status: 'published' }),
    include: {
      content: { select: { title: true } },
      metrics: { orderBy: { loggedAt: 'desc' }, take: 1 },
    },
    orderBy: { publishedAt: 'desc' },
  });

  const now = Date.now();
  const rows = pubs.map((p) => {
    const loggedAt = p.metricsLoggedAt ? p.metricsLoggedAt.toISOString() : null;
    const last = p.metrics[0] ?? null;
    const stale = loggedAt == null || now - new Date(loggedAt).getTime() > WEEK_MS;
    return {
      id: p.id,
      label: p.content?.title ?? p.trackingSlug,
      platform: p.platform,
      metricsLoggedAt: loggedAt,
      lastMetric: last
        ? {
            views: last.views,
            likes: last.likes,
            comments: last.comments,
            saves: last.saves,
            followersGained: last.followersGained,
            cost: last.cost,
            loggedAt: last.loggedAt.toISOString(),
          }
        : null,
      stale,
    };
  });

  // Missing/stale first, then most recently published.
  rows.sort((a, b) => Number(b.stale) - Number(a.stale));

  return <MetricsLogger locale={locale} rows={rows} />;
}
