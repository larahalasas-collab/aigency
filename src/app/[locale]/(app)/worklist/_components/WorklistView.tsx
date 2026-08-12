'use client';
/**
 * Manual publish worklist. One card per due job: platform + China-peak time, the
 * ready media to download, copy-caption / copy-hashtags, an explicit no-AI-mark
 * checklist, and Posted / Skip / Reschedule actions. Human fallback so the
 * pipeline never stalls; mutations hit the session-scoped /api/publish/worklist
 * routes and refresh.
 */
import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Button, Badge } from '@/components/ui';
import { PageHeader, EmptyState } from '../../_components/bits';
import { CopyButton } from '../../_components/CopyButton';
import { formatDateTime } from '../../_lib/format';

export interface WorklistRow {
  id: string;
  platform: string;
  status: string;
  scheduledAt: string;
  lastError: string | null;
  title: string;
  caption: string;
  hashtags: string[];
  media: string[];
}

function mediaHref(key: string): string {
  if (/^https?:\/\//.test(key) || key.startsWith('/')) return key;
  return `/api/media/${key.replace(/^\/+/, '')}`;
}

export function WorklistView({
  rows,
  locale,
  canManage,
}: {
  rows: WorklistRow[];
  locale: string;
  canManage: boolean;
}) {
  const t = useTranslations('app.worklist');
  const router = useRouter();
  const [busy, setBusy] = React.useState<string | null>(null);
  const [urls, setUrls] = React.useState<Record<string, string>>({});

  const act = React.useCallback(
    async (id: string, verb: 'done' | 'skip' | 'reschedule', body?: unknown) => {
      setBusy(id + verb);
      try {
        const res = await fetch(`/api/publish/worklist/${id}/${verb}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body ?? {}),
        });
        if (res.ok) router.refresh();
      } catch {
        /* graceful: the card stays so the human can retry */
      } finally {
        setBusy(null);
      }
    },
    [router],
  );

  const reschedule = (id: string) => {
    const next = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    act(id, 'reschedule', { scheduledAt: next });
  };

  return (
    <section className="animate-fade-up">
      <PageHeader icon="worklist" title={t('title')} subtitle={t('subtitle')} />

      {rows.length === 0 ? (
        <EmptyState icon="worklist" message={t('empty')} />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {rows.map((r) => (
            <li
              key={r.id}
              className="flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm sm:p-5"
            >
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary">{r.platform}</Badge>
                {r.status === 'failed' && <Badge variant="destructive">{r.status}</Badge>}
                <span className="ms-auto text-xs text-[var(--color-text-muted)]">
                  {t('scheduledFor')}: {formatDateTime(r.scheduledAt, locale)}
                </span>
              </div>

              <h3 className="mt-3 text-base font-semibold text-[var(--foreground)]">
                {r.title || '-'}
              </h3>

              {r.lastError && (
                <p className="mt-1 text-xs text-[var(--color-error,#dc2626)]">{r.lastError}</p>
              )}

              {r.media.length > 0 && (
                <div className="mt-3">
                  <div className="text-xs font-medium text-[var(--color-text-muted)]">{t('media')}</div>
                  <div className="mt-1 flex flex-wrap gap-2">
                    {r.media.map((m, i) => (
                      <a
                        key={m + i}
                        href={mediaHref(m)}
                        download
                        className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--surface-hover)]"
                      >
                        {t('downloadMedia')} {r.media.length > 1 ? i + 1 : ''}
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {r.caption && (
                <div className="mt-3 rounded-lg border border-[var(--border)] bg-[var(--background)] p-3">
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[var(--color-text-muted)]">{t('caption')}</span>
                    <CopyButton value={r.caption} label={t('copyCaption')} />
                  </div>
                  <p className="whitespace-pre-wrap break-words text-sm text-[var(--foreground)]">{r.caption}</p>
                </div>
              )}

              {r.hashtags.length > 0 && (
                <div className="mt-3">
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[var(--color-text-muted)]">{t('hashtags')}</span>
                    <CopyButton value={r.hashtags.join(' ')} label={t('copyHashtags')} />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {r.hashtags.map((h) => (
                      <span
                        key={h}
                        className="rounded-full bg-[var(--surface-hover)] px-2 py-0.5 text-xs text-[var(--primary)]"
                      >
                        {h.startsWith('#') ? h : `#${h}`}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-3 rounded-lg border border-dashed border-[var(--border)] p-3">
                <div className="text-xs font-semibold text-[var(--foreground)]">{t('noAiTitle')}</div>
                <ul className="mt-1 list-disc space-y-0.5 ps-5 text-xs text-[var(--color-text-muted)]">
                  <li>{t('noAiItem1')}</li>
                  <li>{t('noAiItem2')}</li>
                </ul>
              </div>

              {canManage && (
                <div className="mt-4 flex flex-col gap-2">
                  <input
                    type="url"
                    value={urls[r.id] ?? ''}
                    onChange={(e) => setUrls((p) => ({ ...p, [r.id]: e.target.value }))}
                    placeholder={t('postUrl')}
                    className="w-full min-w-0 box-border rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      onClick={() => act(r.id, 'done', { postUrl: urls[r.id] || undefined })}
                      disabled={busy === r.id + 'done'}
                    >
                      {t('markPosted')}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => reschedule(r.id)}
                      disabled={busy === r.id + 'reschedule'}
                    >
                      {t('reschedule')}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => act(r.id, 'skip')}
                      disabled={busy === r.id + 'skip'}
                    >
                      {t('skip')}
                    </Button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
