'use client';
/**
 * Content kanban board. A due-to-publish strip surfaces scheduled publications
 * whose time has arrived, then a horizontal column-per-stage board of cards.
 */
import * as React from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { buttonVariants } from '@/components/ui';
import { PageHeader, Panel, EmptyState, Pill } from '../../_components/bits';
import { CONTENT_STAGES, STAGE_TONE, STATUS_TONE } from '../../_lib/format';

interface ContentRow {
  id: string;
  title: string;
  stage: string;
  clientVisible: boolean;
  platforms: string[];
  pubCount: number;
}
interface DueRow {
  id: string;
  platform: string;
  contentId: string;
  contentTitle: string;
}

export function ContentBoard({
  rows,
  dueRows,
  locale,
  canManage: _canManage,
}: {
  rows: ContentRow[];
  dueRows: DueRow[];
  locale: string;
  canManage: boolean;
}) {
  const t = useTranslations('app.ui');

  return (
    <section className="animate-fade-up space-y-5">
      <PageHeader icon="content" title={t('content.title')} />

      <Panel title={t('content.dueToPublish')}>
        {dueRows.length === 0 ? (
          <p className="px-5 py-4 text-sm text-[var(--color-text-muted)]">{t('content.dueEmpty')}</p>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {dueRows.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="truncate text-sm font-medium text-[var(--foreground)]">
                    {d.contentTitle}
                  </span>
                  <Pill tone="secondary">{t(`platform.${d.platform}`)}</Pill>
                </div>
                <Link
                  href={`/${locale}/content/${d.contentId}`}
                  className={buttonVariants({ variant: 'outline', size: 'sm' })}
                >
                  {t('content.publishPackage')}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {rows.length === 0 ? (
        <EmptyState icon="content" message={t('content.empty')} />
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-2">
          {CONTENT_STAGES.map((stage) => {
            const cards = rows.filter((r) => r.stage === stage);
            return (
              <div key={stage} className="w-72 shrink-0">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-[var(--foreground)]">
                    {t(`contentStage.${stage}`)}
                  </h2>
                  <Pill tone={STAGE_TONE[stage] ?? 'outline'}>{cards.length}</Pill>
                </div>
                <div className="space-y-2">
                  {cards.map((c) => (
                    <Link
                      key={c.id}
                      href={`/${locale}/content/${c.id}`}
                      className="block rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-sm transition-colors hover:bg-[var(--surface-hover)]"
                    >
                      <div className="text-sm font-medium text-[var(--foreground)]">{c.title}</div>
                      {c.platforms.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {c.platforms.map((p, i) => (
                            <Pill key={`${p}-${i}`} tone="outline">
                              {t(`platform.${p}`)}
                            </Pill>
                          ))}
                        </div>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[var(--color-text-muted)]">
                        {c.clientVisible && (
                          <Pill tone={STATUS_TONE.qualified}>{t('content.clientVisible')}</Pill>
                        )}
                        <span>
                          {t('content.publications')}: {c.pubCount}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
