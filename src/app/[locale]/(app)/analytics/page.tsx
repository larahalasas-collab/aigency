/**
 * Analytics, server component. Pure CSS-bar charts (no chart library):
 *   1. Conversion funnel (leads per status)
 *   2. Winning topics (attributed leads by level per publication)
 *   3. Per-rep performance table
 *   4. True-north headline, current L2/L3 ratio (no fabricated time-series)
 */
import { getTranslations } from 'next-intl/server';
import { prisma } from '@/lib/db';
import { loadAppContext } from '../_lib/context';
import { orgScope } from '@/lib/tenancy';
import { OPEN_LEAD_STATUSES, formatNumber, formatMoney } from '../_lib/format';
import { PageHeader, Panel, StatCard, EmptyState } from '../_components/bits';

export const dynamic = 'force-dynamic';

const FUNNEL: readonly string[] = ['new', 'engaging', 'negotiating', 'qualified', 'client'];
const OPEN = new Set<string>(OPEN_LEAD_STATUSES);

export default async function AnalyticsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const ctx = await loadAppContext(locale);
  const t = await getTranslations('app.ui');

  const repIds = ctx.team.filter((m) => m.role === 'sales').map((m) => m.id);
  const now = new Date();

  const [statusGroups, levelGroups, pubLevelGroups, repLeads, touchGroups, publications] =
    await Promise.all([
      prisma.lead.groupBy({ by: ['status'], where: orgScope(ctx.session), _count: true }),
      prisma.lead.groupBy({ by: ['level'], where: orgScope(ctx.session), _count: true }),
      prisma.lead.groupBy({
        by: ['sourcePublicationId', 'level'],
        where: orgScope(ctx.session, { sourcePublicationId: { not: null } }),
        _count: true,
      }),
      repIds.length
        ? prisma.lead.findMany({
            where: orgScope(ctx.session, { assignedRepId: { in: repIds } }),
            select: {
              assignedRepId: true,
              status: true,
              nextActionAt: true,
              expectedValue: true,
              currency: true,
            },
          })
        : Promise.resolve([]),
      repIds.length
        ? prisma.touch.groupBy({
            by: ['userId'],
            where: orgScope(ctx.session, { userId: { in: repIds } }),
            _count: true,
          })
        : Promise.resolve([]),
      prisma.publication.findMany({
        where: orgScope(ctx.session),
        select: { id: true, platform: true, content: { select: { title: true } }, trackingSlug: true },
        take: 200,
      }),
    ]);

  // ── Totals / true-north ──
  const totalLeads = levelGroups.reduce((s, g) => s + g._count, 0);
  const levelCount = (lv: string) => levelGroups.find((g) => g.level === lv)?._count ?? 0;
  const highIntent = levelCount('L2') + levelCount('L3');
  const ratio = totalLeads > 0 ? Math.round((highIntent / totalLeads) * 100) : 0;

  if (totalLeads === 0) {
    return (
      <section className="animate-fade-up">
        <PageHeader icon="analytics" title={t('analytics.title')} subtitle={t('analytics.subtitle')} />
        <EmptyState icon="analytics" message={t('analytics.empty')} />
      </section>
    );
  }

  // ── Funnel ──
  const statusCount = (s: string) => statusGroups.find((g) => g.status === s)?._count ?? 0;
  const funnelRows = FUNNEL.map((s) => ({ status: s, count: statusCount(s) }));
  const funnelMax = Math.max(1, ...funnelRows.map((r) => r.count));

  // ── Winning topics (attributed leads by level, per publication) ──
  const pubTitle = new Map(
    publications.map((p) => [p.id, { title: p.content?.title ?? p.trackingSlug, platform: p.platform }]),
  );
  const pubAgg = new Map<string, { total: number; high: number }>();
  for (const g of pubLevelGroups) {
    const id = g.sourcePublicationId;
    if (!id) continue;
    const cur = pubAgg.get(id) ?? { total: 0, high: 0 };
    cur.total += g._count;
    if (g.level === 'L2' || g.level === 'L3') cur.high += g._count;
    pubAgg.set(id, cur);
  }
  const topics = [...pubAgg.entries()]
    .map(([id, v]) => ({
      id,
      title: pubTitle.get(id)?.title ?? id,
      platform: pubTitle.get(id)?.platform ?? 'other',
      total: v.total,
      high: v.high,
    }))
    .sort((a, b) => b.high - a.high || b.total - a.total)
    .slice(0, 8);
  const topicMax = Math.max(1, ...topics.map((r) => r.total));

  // ── Per-rep performance ──
  const touchByRep = new Map(touchGroups.map((g) => [g.userId, g._count]));
  const reps = ctx.team
    .filter((m) => m.role === 'sales')
    .map((m) => {
      const mine = repLeads.filter((l) => l.assignedRepId === m.id);
      const openLeads = mine.filter((l) => OPEN.has(l.status)).length;
      const overdue = mine.filter(
        (l) => OPEN.has(l.status) && l.nextActionAt != null && l.nextActionAt < now,
      ).length;
      const closedLeads = mine.filter((l) => l.status === 'client');
      const value = closedLeads.reduce((s, l) => s + (l.expectedValue ?? 0), 0);
      return {
        id: m.id,
        name: m.name ?? m.email,
        openLeads,
        overdue,
        touches: touchByRep.get(m.id) ?? 0,
        closed: closedLeads.length,
        value,
      };
    });
  const repValueCurrency = ctx.org.monthlyCapCurrency || 'SAR';

  return (
    <section className="animate-fade-up">
      <PageHeader icon="analytics" title={t('analytics.title')} subtitle={t('analytics.subtitle')} />

      <div className="space-y-5">
        {/* True-north */}
        <Panel title={t('analytics.trueNorth')}>
          <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-3">
            <StatCard label={t('analytics.ratio')} value={`${ratio}%`} hint={t('analytics.trueNorth')} />
            <StatCard label="L2 + L3" value={formatNumber(highIntent)} hint={t('analytics.winningTopics')} />
            <StatCard label={t('common.total')} value={formatNumber(totalLeads)} />
          </div>
        </Panel>

        {/* Conversion funnel */}
        <Panel title={t('analytics.funnel')}>
          <div className="space-y-3 p-5">
            {funnelRows.map((r) => (
              <div key={r.status} className="flex items-center gap-3">
                <div className="w-28 shrink-0 text-sm text-[var(--color-text-muted)]">
                  {t(`leadStatus.${r.status}`)}
                </div>
                <div className="h-6 flex-1 overflow-hidden rounded-md bg-[var(--surface-hover)]">
                  <div
                    className="h-full rounded-md transition-all"
                    style={{
                      width: `${(r.count / funnelMax) * 100}%`,
                      minWidth: r.count > 0 ? '2px' : 0,
                      backgroundColor: 'var(--primary)',
                    }}
                  />
                </div>
                <div className="w-12 shrink-0 text-end text-sm font-medium text-[var(--foreground)]">
                  {formatNumber(r.count)}
                </div>
              </div>
            ))}
          </div>
        </Panel>

        {/* Winning topics */}
        <Panel title={t('analytics.winningTopics')}>
          {topics.length === 0 ? (
            <p className="px-5 py-6 text-sm text-[var(--color-text-muted)]">{t('attribution.empty')}</p>
          ) : (
            <div className="space-y-3.5 p-5">
              {topics.map((r) => (
                <div key={r.id}>
                  <div className="mb-1 flex items-center justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate text-[var(--foreground)]">
                      {r.title}
                      <span className="text-[var(--color-text-muted)]"> · {t(`platform.${r.platform}`)}</span>
                    </span>
                    <span className="shrink-0 text-[var(--color-text-muted)]">
                      {formatNumber(r.total)} · L2/L3 {formatNumber(r.high)}
                    </span>
                  </div>
                  <div className="relative h-6 overflow-hidden rounded-md bg-[var(--surface-hover)]">
                    <div
                      className="absolute inset-y-0 start-0 rounded-md"
                      style={{ width: `${(r.total / topicMax) * 100}%`, backgroundColor: 'var(--primary-light)' }}
                    />
                    <div
                      className="absolute inset-y-0 start-0 rounded-md"
                      style={{ width: `${(r.high / topicMax) * 100}%`, backgroundColor: 'var(--primary)' }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>

        {/* Per-rep performance */}
        <Panel title={t('analytics.perRep')}>
          {reps.length === 0 ? (
            <p className="px-5 py-6 text-sm text-[var(--color-text-muted)]">{t('analytics.empty')}</p>
          ) : (
            <>
              {/* Mobile cards */}
              <div className="flex flex-col gap-3 p-4 md:hidden">
                {reps.map((r) => (
                  <div key={r.id} className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4">
                    <div className="font-semibold text-[var(--foreground)]">{r.name}</div>
                    <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
                      <div>
                        <span className="text-[var(--color-text-muted)]">{t('analytics.openLeads')}: </span>
                        {formatNumber(r.openLeads)}
                      </div>
                      <div>
                        <span className="text-[var(--color-text-muted)]">{t('analytics.overdue')}: </span>
                        <span style={r.overdue > 0 ? { color: 'var(--color-error)' } : undefined}>
                          {formatNumber(r.overdue)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[var(--color-text-muted)]">{t('analytics.touches')}: </span>
                        {formatNumber(r.touches)}
                      </div>
                      <div>
                        <span className="text-[var(--color-text-muted)]">{t('analytics.closed')}: </span>
                        {formatNumber(r.closed)}
                      </div>
                      <div className="col-span-2">
                        <span className="text-[var(--color-text-muted)]">{t('analytics.value')}: </span>
                        <span dir="ltr">{formatMoney(r.value, repValueCurrency, locale)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-xs uppercase tracking-wide text-[var(--color-text-muted)]">
                      <th className="px-5 py-3 text-start font-medium">{t('common.name')}</th>
                      <th className="px-4 py-3 text-end font-medium">{t('analytics.openLeads')}</th>
                      <th className="px-4 py-3 text-end font-medium">{t('analytics.overdue')}</th>
                      <th className="px-4 py-3 text-end font-medium">{t('analytics.touches')}</th>
                      <th className="px-4 py-3 text-end font-medium">{t('analytics.closed')}</th>
                      <th className="px-5 py-3 text-end font-medium">{t('analytics.value')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reps.map((r) => (
                      <tr key={r.id} className="border-b border-[var(--border)] last:border-0 hover:bg-[var(--surface-hover)]">
                        <td className="px-5 py-3 font-medium text-[var(--foreground)]">{r.name}</td>
                        <td className="px-4 py-3 text-end">{formatNumber(r.openLeads)}</td>
                        <td className="px-4 py-3 text-end">
                          <span style={r.overdue > 0 ? { color: 'var(--color-error)' } : undefined}>
                            {formatNumber(r.overdue)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-end">{formatNumber(r.touches)}</td>
                        <td className="px-4 py-3 text-end">{formatNumber(r.closed)}</td>
                        <td className="px-5 py-3 text-end font-medium text-[var(--foreground)]" dir="ltr">
                          {formatMoney(r.value, repValueCurrency, locale)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </Panel>
      </div>
    </section>
  );
}
