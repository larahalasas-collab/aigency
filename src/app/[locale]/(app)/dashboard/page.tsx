/**
 * Dashboard, server component. Wires 8 KPI stat cards + two panels (recent
 * leads, due publications) + quick links to real org-scoped Prisma aggregates.
 */
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { prisma } from '@/lib/db';
import { loadAppContext } from '../_lib/context';
import { orgScope } from '@/lib/tenancy';
import { Button } from '@/components/ui';
import { Pill, PageHeader, StatCard, Panel } from '../_components/bits';
import {
  STATUS_TONE,
  LEVEL_TONE,
  formatMoney,
  formatNumber,
  formatDateTime,
} from '../_lib/format';

export const dynamic = 'force-dynamic';

const OPEN = ['new', 'engaging', 'negotiating', 'qualified'];

export default async function DashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const ctx = await loadAppContext(locale);
  const t = await getTranslations('app.ui');
  const nav = await getTranslations('app.nav');
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    totalLeads,
    hotLeads,
    openDeals,
    pipelineAgg,
    publishedContent,
    activeCampaigns,
    spendAgg,
    overdueFollowups,
    recentLeads,
    duePublications,
  ] = await Promise.all([
    prisma.lead.count({ where: orgScope(ctx.session) }),
    prisma.lead.count({ where: orgScope(ctx.session, { level: { in: ['L2', 'L3'] } }) }),
    prisma.lead.count({
      where: orgScope(ctx.session, {
        status: { in: ['negotiating', 'qualified'] },
        expectedValue: { not: null },
      }),
    }),
    prisma.lead.aggregate({
      _sum: { expectedValue: true },
      where: orgScope(ctx.session, { status: { in: ['engaging', 'negotiating', 'qualified'] } }),
    }),
    prisma.publication.count({ where: orgScope(ctx.session, { status: 'published' }) }),
    prisma.campaign.count({ where: orgScope(ctx.session, { status: 'active' }) }),
    prisma.spendEntry.aggregate({
      _sum: { amount: true },
      where: orgScope(ctx.session, { createdAt: { gte: monthStart } }),
    }),
    prisma.lead.count({
      where: orgScope(ctx.session, { status: { in: OPEN }, nextActionAt: { lt: now } }),
    }),
    prisma.lead.findMany({
      where: orgScope(ctx.session),
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: { id: true, name: true, handle: true, level: true, status: true, createdAt: true },
    }),
    prisma.publication.findMany({
      where: orgScope(ctx.session, { status: 'scheduled', scheduledAt: { lte: now } }),
      orderBy: { scheduledAt: 'asc' },
      take: 5,
      select: {
        id: true,
        platform: true,
        scheduledAt: true,
        content: { select: { title: true } },
      },
    }),
  ]);

  const pipelineValue = pipelineAgg._sum.expectedValue ?? 0;
  const spendThisMonth = spendAgg._sum.amount ?? 0;
  const currency = ctx.org.monthlyCapCurrency;

  const quickLinks = [
    { href: `/${locale}/leads`, key: 'leads' as const },
    { href: `/${locale}/content`, key: 'content' as const },
    { href: `/${locale}/campaigns`, key: 'campaigns' as const },
    { href: `/${locale}/analytics`, key: 'analytics' as const },
  ];

  return (
    <section className="animate-fade-up space-y-5">
      <PageHeader
        icon="dashboard"
        title={t('dashboard.title')}
        subtitle={t('dashboard.subtitle')}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label={t('dashboard.totalLeads')} value={formatNumber(totalLeads)} />
        <StatCard label={t('dashboard.hotLeads')} value={formatNumber(hotLeads)} />
        <StatCard label={t('dashboard.openDeals')} value={formatNumber(openDeals)} />
        <StatCard
          label={t('dashboard.pipelineValue')}
          value={formatMoney(pipelineValue, currency, locale)}
        />
        <StatCard label={t('dashboard.publishedContent')} value={formatNumber(publishedContent)} />
        <StatCard label={t('dashboard.activeCampaigns')} value={formatNumber(activeCampaigns)} />
        <StatCard
          label={t('dashboard.spendThisMonth')}
          value={formatMoney(spendThisMonth, currency, locale)}
        />
        <StatCard label={t('dashboard.overdueFollowups')} value={formatNumber(overdueFollowups)} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title={t('dashboard.recentLeads')}>
          {recentLeads.length === 0 ? (
            <div className="px-5 py-6 text-sm text-[var(--color-text-muted)]">
              {t('common.noResults')}
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {recentLeads.map((l) => (
                <li key={l.id}>
                  <Link
                    href={`/${locale}/leads/${l.id}`}
                    className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-[var(--surface-hover)]"
                  >
                    <span className="min-w-0 truncate font-medium text-[var(--foreground)]">
                      {l.name || (
                        <span dir="ltr">
                          {'@'}
                          {l.handle}
                        </span>
                      )}
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      <Pill tone={LEVEL_TONE[l.level] ?? 'outline'}>{t(`level.${l.level}`)}</Pill>
                      <Pill tone={STATUS_TONE[l.status] ?? 'secondary'}>
                        {t(`leadStatus.${l.status}`)}
                      </Pill>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title={t('dashboard.duePublications')}>
          {duePublications.length === 0 ? (
            <div className="px-5 py-6 text-sm text-[var(--color-text-muted)]">
              {t('common.noResults')}
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {duePublications.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/${locale}/content`}
                    className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-[var(--surface-hover)]"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-[var(--foreground)]">
                        {p.content?.title ?? '-'}
                      </span>
                      <span className="text-xs text-[var(--color-text-muted)]">
                        {t(`platform.${p.platform}`)} · {formatDateTime(p.scheduledAt, locale)}
                      </span>
                    </span>
                    <Pill tone="outline">{t(`platform.${p.platform}`)}</Pill>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
          {t('dashboard.quickLinks')}
        </h2>
        <div className="flex flex-wrap gap-2">
          {quickLinks.map((q) => (
            <Link key={q.key} href={q.href}>
              <Button variant="outline" size="sm">
                {nav(q.key)}
              </Button>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
