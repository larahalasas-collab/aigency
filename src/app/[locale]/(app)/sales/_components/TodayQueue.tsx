'use client';
/**
 * Mobile-first sales work queue for the signed-in rep. Three buckets -
 * overdue / due today / no next action, rendered as single-column cards that
 * link straight to the lead detail page (cadence logging lives there).
 */
import * as React from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui';
import { Pill, PageHeader, StatCard, EmptyState } from '../../_components/bits';
import { STATUS_TONE, LEVEL_TONE, formatDate } from '../../_lib/format';

export interface QueueLead {
  id: string;
  name: string | null;
  handle: string;
  platform: string;
  level: string;
  status: string;
  nextActionAt: string | null;
  lastTouchAt: string | null;
}

interface Props {
  locale: string;
  overdue: QueueLead[];
  dueToday: QueueLead[];
  noNextAction: QueueLead[];
  myOpen: number;
  myOverdue: number;
}

export function TodayQueue({ locale, overdue, dueToday, noNextAction, myOpen, myOverdue }: Props) {
  const t = useTranslations('app.ui');
  const allEmpty = overdue.length === 0 && dueToday.length === 0 && noNextAction.length === 0;

  function Card({ lead, danger }: { lead: QueueLead; danger?: boolean }) {
    return (
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="truncate font-medium text-[var(--foreground)]">
              {lead.name || (
                <span dir="ltr">
                  {'@'}
                  {lead.handle}
                </span>
              )}
            </div>
            {lead.name && (
              <div className="truncate text-sm text-[var(--color-text-muted)]" dir="ltr">
                {'@'}
                {lead.handle}
              </div>
            )}
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Pill tone="outline">{t(`platform.${lead.platform}`)}</Pill>
              <Pill tone={LEVEL_TONE[lead.level] ?? 'outline'}>{t(`level.${lead.level}`)}</Pill>
              <Pill tone={STATUS_TONE[lead.status] ?? 'secondary'}>
                {t(`leadStatus.${lead.status}`)}
              </Pill>
            </div>
            {lead.nextActionAt && (
              <div
                className={`mt-2 text-sm ${danger ? 'text-[var(--color-error)]' : 'text-[var(--color-text-muted)]'}`}
              >
                {t('leads.nextAction')}: {formatDate(lead.nextActionAt, locale)}
              </div>
            )}
          </div>
          <Link href={`/${locale}/leads/${lead.id}`} className="shrink-0">
            <Button variant="outline" size="sm">
              {t('sales.openLead')}
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  function Section({
    heading,
    leads,
    danger,
  }: {
    heading: string;
    leads: QueueLead[];
    danger?: boolean;
  }) {
    if (leads.length === 0) return null;
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
            {heading}
          </h2>
          <span className="text-xs text-[var(--color-text-muted)]">{leads.length}</span>
        </div>
        <div className="space-y-3">
          {leads.map((l) => (
            <Card key={l.id} lead={l} danger={danger} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <section className="animate-fade-up space-y-5">
      <PageHeader icon="sales" title={t('sales.title')} subtitle={t('sales.subtitle')} />

      <div className="grid grid-cols-2 gap-3">
        <StatCard label={t('sales.myOpen')} value={myOpen} />
        <StatCard label={t('sales.myOverdue')} value={myOverdue} />
      </div>

      {allEmpty ? (
        <EmptyState icon="sales" message={t('sales.queueEmpty')} />
      ) : (
        <div className="space-y-6">
          <Section heading={t('common.overdue')} leads={overdue} danger />
          <Section heading={t('common.dueToday')} leads={dueToday} />
          <Section heading={t('common.noNextAction')} leads={noNextAction} />
        </div>
      )}
    </section>
  );
}
