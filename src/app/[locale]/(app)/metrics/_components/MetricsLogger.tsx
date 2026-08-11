'use client';
/**
 * Weekly metrics logger. Each published publication is a compact quick-entry
 * card: a freshness Pill (missing / stale / logged) + a responsive grid of
 * number inputs prefilled from the last snapshot. Saving POSTs a new Metric and
 * stamps metricsLoggedAt, then refreshes so the freshness ordering re-settles.
 */
import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Button, Input, Label } from '@/components/ui';
import { Panel, PageHeader, EmptyState, Pill } from '../../_components/bits';
import { formatDate } from '../../_lib/format';

interface LastMetric {
  views: number;
  likes: number;
  comments: number;
  saves: number;
  followersGained: number;
  cost: number;
  loggedAt: string;
}
export interface MetricRow {
  id: string;
  label: string;
  platform: string;
  metricsLoggedAt: string | null;
  lastMetric: LastMetric | null;
  stale: boolean;
}

interface Props {
  locale: string;
  rows: MetricRow[];
}

export function MetricsLogger({ locale, rows }: Props) {
  const t = useTranslations('app.ui');

  return (
    <section className="animate-fade-up">
      <PageHeader icon="metrics" title={t('metrics.title')} subtitle={t('metrics.subtitle')} />

      {rows.length === 0 ? (
        <EmptyState icon="metrics" message={t('metrics.allLogged')} />
      ) : (
        <div className="flex flex-col gap-4">
          {rows.map((r) => (
            <MetricCard key={r.id} row={r} locale={locale} t={t} />
          ))}
        </div>
      )}
    </section>
  );
}

const FIELDS = [
  { key: 'views', labelKey: 'metrics.views' },
  { key: 'likes', labelKey: 'metrics.likes' },
  { key: 'comments', labelKey: 'metrics.comments' },
  { key: 'saves', labelKey: 'metrics.saves' },
  { key: 'followersGained', labelKey: 'metrics.followers' },
  { key: 'cost', labelKey: 'metrics.cost' },
] as const;

type FieldKey = (typeof FIELDS)[number]['key'];

function MetricCard({
  row,
  locale,
  t,
}: {
  row: MetricRow;
  locale: string;
  t: ReturnType<typeof useTranslations>;
}) {
  const router = useRouter();

  const initial = React.useCallback((): Record<FieldKey, string> => {
    const m = row.lastMetric;
    return {
      views: m ? String(m.views) : '',
      likes: m ? String(m.likes) : '',
      comments: m ? String(m.comments) : '',
      saves: m ? String(m.saves) : '',
      followersGained: m ? String(m.followersGained) : '',
      cost: m ? String(m.cost) : '',
    };
  }, [row.lastMetric]);

  const [values, setValues] = React.useState<Record<FieldKey, string>>(initial);
  const [error, setError] = React.useState('');
  const [busy, setBusy] = React.useState(false);

  const freshTone = row.metricsLoggedAt == null ? 'destructive' : row.stale ? 'warning' : 'success';
  const freshLabel = row.metricsLoggedAt == null ? t('metrics.missing') : row.stale ? t('metrics.stale') : t('metrics.logged');

  async function save() {
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/metrics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          publicationId: row.id,
          views: Number(values.views),
          likes: Number(values.likes),
          comments: Number(values.comments),
          saves: Number(values.saves),
          followersGained: Number(values.followersGained),
          cost: Number(values.cost),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || t('common.error'));
        return;
      }
      router.refresh();
    } catch {
      setError(t('common.error'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel>
      <div className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate font-semibold text-[var(--foreground)]">{row.label}</div>
            {row.lastMetric && (
              <div className="mt-0.5 text-xs text-[var(--color-text-muted)]">
                {t('metrics.lastLogged')}: {formatDate(row.lastMetric.loggedAt, locale)}
              </div>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Pill tone="outline">{t(`platform.${row.platform}`)}</Pill>
            <Pill tone={freshTone}>{freshLabel}</Pill>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {FIELDS.map((f) => (
            <div key={f.key}>
              <Label htmlFor={`${row.id}-${f.key}`}>{t(f.labelKey)}</Label>
              <Input
                id={`${row.id}-${f.key}`}
                inputMode="numeric"
                dir="ltr"
                value={values[f.key]}
                onChange={(e) => setValues((prev) => ({ ...prev, [f.key]: e.target.value }))}
              />
            </div>
          ))}
        </div>

        {error && <p className="mt-3 text-sm font-medium text-[var(--color-error)]">{error}</p>}

        <div className="mt-4">
          <Button size="sm" onClick={save} disabled={busy} className="w-full sm:w-auto">
            {busy ? t('common.saving') : t('metrics.saveRow')}
          </Button>
        </div>
      </div>
    </Panel>
  );
}
