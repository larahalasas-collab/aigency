'use client';
/**
 * The reply-inbox client surface: three tab views over triaged inbound messages.
 * The content officer edits the AI draft into a finalReply and approves (single or
 * bulk); dismisses; or overrides the triage (rescue a filtered message, log a
 * lead, or filter one out). All mutations hit the session-scoped /api/inbox routes
 * and refresh, nothing is sent here; the device pulls ONLY approved replies.
 */
import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Button, Badge } from '@/components/ui';
import { PageHeader, EmptyState } from '../../_components/bits';
import { formatDateTime } from '../../_lib/format';

export interface InboxRow {
  id: string;
  platform: string;
  authorHandle: string | null;
  text: string;
  category: string;
  isCompany: boolean;
  worthLogging: boolean;
  worthReply: boolean;
  triageConfidence: number;
  triageReason: string | null;
  needsReview: boolean;
  aiReply: string | null;
  finalReply: string | null;
  status: string;
  leadLevel: string;
  createdAt: string;
}

type Tab = 'toReply' | 'needsReview' | 'filtered';

export function InboxView({
  rows,
  locale,
  canManage,
}: {
  rows: InboxRow[];
  locale: string;
  canManage: boolean;
}) {
  const t = useTranslations('app.inbox');
  const router = useRouter();
  const [tab, setTab] = React.useState<Tab>('toReply');
  const [busy, setBusy] = React.useState<string | null>(null);
  const [drafts, setDrafts] = React.useState<Record<string, string>>({});
  const [selected, setSelected] = React.useState<Set<string>>(new Set());

  const toReply = rows.filter((r) => r.status === 'drafted');
  const needsReview = rows.filter((r) => r.needsReview && r.status !== 'sent' && r.status !== 'dismissed');
  const filtered = rows.filter((r) => r.status === 'filtered');
  const current = tab === 'toReply' ? toReply : tab === 'needsReview' ? needsReview : filtered;

  const draftFor = (r: InboxRow) => drafts[r.id] ?? r.finalReply ?? r.aiReply ?? '';

  const call = React.useCallback(
    async (url: string, body: unknown) => {
      setBusy(url + JSON.stringify(body));
      try {
        const res = await fetch(url, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        if (res.ok) {
          setSelected(new Set());
          router.refresh();
        }
      } catch {
        /* graceful: leave the UI as-is, the officer can retry */
      } finally {
        setBusy(null);
      }
    },
    [router],
  );

  const approve = (r: InboxRow) => call(`/api/inbox/${r.id}`, { action: 'approve', finalReply: draftFor(r) });
  const dismiss = (r: InboxRow) => call(`/api/inbox/${r.id}`, { action: 'dismiss' });
  const override = (r: InboxRow, patch: Record<string, boolean>) =>
    call(`/api/inbox/${r.id}`, { action: 'override', ...patch });

  const approveAll = async () => {
    const ids = selected.size ? [...selected] : toReply.map((r) => r.id);
    if (!ids.length) return;
    setBusy('bulk');
    try {
      const res = await fetch('/api/inbox/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids }),
      });
      if (res.ok) {
        setSelected(new Set());
        router.refresh();
      }
    } catch {
      /* graceful */
    } finally {
      setBusy(null);
    }
  };

  const toggleSel = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const tabs: { key: Tab; label: string; count: number }[] = [
    { key: 'toReply', label: t('toReply'), count: toReply.length },
    { key: 'needsReview', label: t('needsReview'), count: needsReview.length },
    { key: 'filtered', label: t('filtered'), count: filtered.length },
  ];

  const emptyMsg =
    tab === 'toReply' ? t('emptyToReply') : tab === 'needsReview' ? t('emptyNeedsReview') : t('emptyFiltered');

  return (
    <section className="animate-fade-up">
      <PageHeader
        icon="inbox"
        title={t('title')}
        subtitle={t('subtitle')}
        actions={
          canManage && tab === 'toReply' && toReply.length > 0 ? (
            <Button size="sm" onClick={approveAll} disabled={busy === 'bulk'}>
              {t('approveAll')}
              {selected.size > 0 ? ` (${selected.size})` : ''}
            </Button>
          ) : null
        }
      />

      {/* Tab strip: horizontally scrollable, no data hidden */}
      <div className="-mx-1 mb-5 overflow-x-auto" style={{ WebkitOverflowScrolling: 'touch' }}>
        <div className="flex gap-2 px-1">
          {tabs.map((x) => {
            const on = x.key === tab;
            return (
              <button
                key={x.key}
                type="button"
                onClick={() => setTab(x.key)}
                aria-current={on ? 'page' : undefined}
                className={
                  'inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ' +
                  (on
                    ? 'border-[var(--primary)] bg-[var(--surface-hover)] text-[var(--primary)]'
                    : 'border-[var(--border)] text-[var(--color-text-muted)] hover:bg-[var(--surface-hover)]')
                }
              >
                <span>{x.label}</span>
                <span className="rounded-full bg-[var(--background)] px-1.5 text-xs">{x.count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {current.length === 0 ? (
        <EmptyState icon="inbox" message={emptyMsg} />
      ) : (
        <ul className="flex flex-col gap-4">
          {current.map((r) => (
            <li
              key={r.id}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm sm:p-5"
            >
              <div className="flex flex-wrap items-center gap-2">
                {tab === 'toReply' && canManage && (
                  <input
                    type="checkbox"
                    aria-label={t('approve')}
                    checked={selected.has(r.id)}
                    onChange={() => toggleSel(r.id)}
                    className="h-4 w-4 accent-[var(--primary)]"
                  />
                )}
                <Badge variant="secondary">{r.platform}</Badge>
                <Badge variant={r.isCompany ? 'success' : 'outline'}>{r.category}</Badge>
                {r.needsReview && <Badge variant="warning">{t('needsReview')}</Badge>}
                <span className="text-xs text-[var(--color-text-muted)]">
                  {Math.round(r.triageConfidence * 100)}% · {t('confidence')}
                </span>
                <span className="ms-auto text-xs text-[var(--color-text-muted)]">
                  {formatDateTime(r.createdAt, locale)}
                </span>
              </div>

              <div className="mt-3 text-sm text-[var(--color-text-muted)]">
                <span className="font-medium text-[var(--foreground)]">
                  {r.authorHandle || t('from')}:
                </span>{' '}
                <span className="break-words">{r.text}</span>
              </div>

              {r.triageReason && (
                <p className="mt-2 text-xs text-[var(--color-text-muted)]">
                  <span className="font-medium">{t('reason')}:</span> {r.triageReason}
                </p>
              )}

              {tab === 'toReply' && (
                <div className="mt-4">
                  <label className="mb-1 block text-xs font-medium text-[var(--foreground)]">
                    {t('finalReply')}
                  </label>
                  <textarea
                    value={draftFor(r)}
                    onChange={(e) => setDrafts((p) => ({ ...p, [r.id]: e.target.value }))}
                    placeholder={r.aiReply ?? t('aiDraft')}
                    rows={3}
                    disabled={!canManage}
                    className="w-full min-w-0 box-border rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
                  />
                </div>
              )}

              {canManage && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {tab === 'toReply' && (
                    <Button size="sm" onClick={() => approve(r)} disabled={!!busy}>
                      {t('approve')}
                    </Button>
                  )}
                  {tab === 'filtered' && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => override(r, { worthReply: true })}
                        disabled={!!busy}
                      >
                        {t('enableReply')}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => override(r, { worthLogging: true })}
                        disabled={!!busy}
                      >
                        {t('enableLog')}
                      </Button>
                    </>
                  )}
                  {tab === 'needsReview' && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => override(r, { worthReply: true })}
                        disabled={!!busy}
                      >
                        {t('enableReply')}
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => override(r, { worthReply: false, worthLogging: false })}
                        disabled={!!busy}
                      >
                        {t('filterOut')}
                      </Button>
                    </>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => dismiss(r)} disabled={!!busy}>
                    {t('dismiss')}
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
