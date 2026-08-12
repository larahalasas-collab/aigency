/**
 * Attribution, server component. Shows the public lead-form sharing tools and
 * ranks publications by the leads they actually produced (winning topics),
 * weighting L2/L3 (high-intent) leads first.
 */
import { getTranslations } from 'next-intl/server';
import { prisma } from '@/lib/db';
import { loadAppContext } from '../_lib/context';
import { orgScope } from '@/lib/tenancy';
import { LEAD_LEVELS, LEVEL_TONE, formatNumber } from '../_lib/format';
import { PageHeader, Panel, EmptyState, Pill } from '../_components/bits';
import { AttributionPanels } from './_components/AttributionPanels';

export const dynamic = 'force-dynamic';

interface Row {
  id: string;
  title: string;
  platform: string;
  slug: string;
  byLevel: Record<string, number>;
  total: number;
}

export default async function AttributionPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const ctx = await loadAppContext(locale);
  const t = await getTranslations('app.ui');

  const publications = await prisma.publication.findMany({
    where: orgScope(ctx.session),
    include: {
      content: { select: { title: true } },
      attributedLeads: { select: { level: true } },
    },
    take: 100,
  });

  const rows: Row[] = publications
    .map((p) => {
      const byLevel: Record<string, number> = { L0: 0, L1: 0, L2: 0, L3: 0 };
      for (const l of p.attributedLeads) byLevel[l.level] = (byLevel[l.level] ?? 0) + 1;
      return {
        id: p.id,
        title: p.content?.title ?? p.trackingSlug,
        platform: p.platform,
        slug: p.trackingSlug,
        byLevel,
        total: p.attributedLeads.length,
      };
    })
    .filter((r) => r.total > 0)
    .sort((a, b) => b.byLevel.L2 + b.byLevel.L3 - (a.byLevel.L2 + a.byLevel.L3) || b.total - a.total);

  const shortLinkExample = publications.find((p) => p.trackingSlug)?.trackingSlug ?? 'example';

  return (
    <section className="animate-fade-up">
      <PageHeader icon="attribution" title={t('attribution.title')} subtitle={t('attribution.subtitle')} />

      <div className="space-y-5">
        <AttributionPanels slug={ctx.org.slug} firstSlug={shortLinkExample} />

        {rows.length === 0 ? (
          <EmptyState icon="attribution" message={t('attribution.empty')} />
        ) : (
          <Panel title={t('attribution.winningTopics')}>
            {/* Mobile cards */}
            <div className="flex flex-col gap-3 p-4 md:hidden">
              {rows.map((r) => (
                <div key={r.id} className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-[var(--foreground)]">{r.title}</div>
                      <div className="text-xs text-[var(--color-text-muted)]">{t(`platform.${r.platform}`)}</div>
                    </div>
                    <div className="shrink-0 text-end">
                      <div className="text-lg font-bold text-[var(--foreground)]">{formatNumber(r.total)}</div>
                      <div className="text-[11px] uppercase tracking-wide text-[var(--color-text-muted)]">
                        {t('attribution.totalLeads')}
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {LEAD_LEVELS.map((lv) => (
                      <Pill key={lv} tone={LEVEL_TONE[lv] ?? 'outline'}>
                        {lv}: {r.byLevel[lv] ?? 0}
                      </Pill>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] text-xs uppercase tracking-wide text-[var(--color-text-muted)]">
                    <th className="px-5 py-3 text-start font-medium">{t('attribution.publication')}</th>
                    {LEAD_LEVELS.map((lv) => (
                      <th key={lv} className="px-4 py-3 text-end font-medium">
                        {lv}
                      </th>
                    ))}
                    <th className="px-5 py-3 text-end font-medium">{t('attribution.totalLeads')}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id} className="border-b border-[var(--border)] last:border-0 hover:bg-[var(--surface-hover)]">
                      <td className="px-5 py-3">
                        <div className="font-medium text-[var(--foreground)]">{r.title}</div>
                        <div className="text-xs text-[var(--color-text-muted)]">{t(`platform.${r.platform}`)}</div>
                      </td>
                      {LEAD_LEVELS.map((lv) => (
                        <td key={lv} className="px-4 py-3 text-end">
                          <span
                            className="font-medium"
                            style={{
                              color:
                                lv === 'L3'
                                  ? 'var(--color-success)'
                                  : lv === 'L2'
                                    ? 'var(--color-warning)'
                                    : 'var(--color-text-muted)',
                            }}
                          >
                            {formatNumber(r.byLevel[lv] ?? 0)}
                          </span>
                        </td>
                      ))}
                      <td className="px-5 py-3 text-end font-semibold text-[var(--foreground)]">
                        {formatNumber(r.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        )}
      </div>
    </section>
  );
}
