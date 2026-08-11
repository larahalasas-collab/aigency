'use client';
/**
 * Content detail editor. Managers/content edit copy, hashtags and stage (the
 * server blocks moving to Ready while a client approval is pending). Clients get
 * a read-only view plus approve / request-changes. Each publication renders a
 * "publish package": tracking link, copyable caption, attributed leads count.
 */
import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Button, Input, Select, Textarea, Label } from '@/components/ui';
import { Pill, Panel, StatCard } from '../../../_components/bits';
import { CopyButton } from '../../../_components/CopyButton';
import { Modal } from '../../../_components/Modal';
import {
  CONTENT_STAGES,
  STAGE_TONE,
  formatDateTime,
} from '../../../_lib/format';

interface ContentData {
  id: string;
  title: string;
  body: string | null;
  stage: string;
  clientVisible: boolean;
  hashtags: string[];
}
interface PublicationData {
  id: string;
  platform: string;
  status: string;
  scheduledAt: string | null;
  publishedAt: string | null;
  trackingSlug: string;
  audienceTimezone: string | null;
  attributedCount: number;
  metrics: { views: number; likes: number; comments: number };
}
interface ApprovalData {
  id: string;
  type: string;
  status: string;
  comment: string | null;
  createdAt: string;
}
interface OrgData {
  slug: string;
  timezone: string;
  hashtagMax: Record<string, number>;
}

function parseHashtagInput(raw: string): string[] {
  return raw
    .split(/[\s,]+/)
    .map((h) => h.replace(/^#+/, '').trim())
    .filter(Boolean);
}

const APPROVAL_TONE: Record<string, 'success' | 'warning' | 'secondary'> = {
  approved: 'success',
  changes_requested: 'warning',
  pending: 'secondary',
};

const PUB_STATUS_TONE: Record<string, 'success' | 'default' | 'secondary'> = {
  published: 'success',
  scheduled: 'default',
  draft: 'secondary',
};

export function ContentEditor({
  locale,
  content,
  publications,
  approvals,
  org,
  canManage,
  isClient,
}: {
  locale: string;
  content: ContentData;
  publications: PublicationData[];
  approvals: ApprovalData[];
  org: OrgData;
  canManage: boolean;
  isClient: boolean;
}) {
  const t = useTranslations('app.ui');
  const router = useRouter();

  const [title, setTitle] = React.useState(content.title);
  const [body, setBody] = React.useState(content.body ?? '');
  const [hashtagsRaw, setHashtagsRaw] = React.useState(content.hashtags.join(' '));
  const [clientVisible, setClientVisible] = React.useState(content.clientVisible);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');

  const hashtags = parseHashtagInput(hashtagsRaw);
  const platforms = Array.from(new Set(publications.map((p) => p.platform)));
  const caption = `${body}\n\n${hashtags.map((h) => `#${h}`).join(' ')}`.trim();

  async function patch(payload: Record<string, unknown>) {
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/content/${content.id}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.code === 'client_pending' ? t('content.pendingClient') : data.error || t('common.error'));
        return false;
      }
      router.refresh();
      return true;
    } catch {
      setError(t('common.error'));
      return false;
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="animate-fade-up space-y-5">
      <Link
        href={`/${locale}/content`}
        className="inline-flex items-center gap-1 text-sm text-[var(--color-text-muted)] hover:text-[var(--primary)]"
      >
        <span aria-hidden>←</span> {t('content.title')}
      </Link>

      {error && (
        <p className="rounded-md bg-[color:rgb(220_38_38_/_0.08)] px-3 py-2 text-sm text-[var(--color-error)]">
          {error}
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Editor */}
        <Panel
          title={content.title}
          actions={<Pill tone={STAGE_TONE[content.stage] ?? 'outline'}>{t(`contentStage.${content.stage}`)}</Pill>}
        >
          <div className="space-y-4 p-5">
            {canManage ? (
              <>
                <div className="space-y-1.5">
                  <Label>{t('content.contentTitle')}</Label>
                  <Input value={title} onChange={(e) => setTitle(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>{t('content.body')}</Label>
                  <Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={6} />
                </div>
                <div className="space-y-1.5">
                  <Label>{t('content.hashtags')}</Label>
                  <Input value={hashtagsRaw} onChange={(e) => setHashtagsRaw(e.target.value)} dir="ltr" />
                  {platforms.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[var(--color-text-muted)]">
                      {platforms.map((p) => {
                        const max = org.hashtagMax[p];
                        if (max === undefined) return null;
                        const over = hashtags.length > max;
                        return (
                          <span key={p} className={over ? 'text-[var(--color-error)]' : undefined}>
                            {t('content.hashtagMax', { n: max, platform: t(`platform.${p}`) })} · {hashtags.length}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
                <label className="flex items-center gap-2 text-sm text-[var(--foreground)]">
                  <input
                    type="checkbox"
                    checked={clientVisible}
                    onChange={(e) => setClientVisible(e.target.checked)}
                    className="h-4 w-4 rounded border-[var(--border)]"
                  />
                  {t('content.clientVisible')}
                </label>
                <Button
                  size="sm"
                  disabled={busy || !title.trim()}
                  onClick={() =>
                    patch({ title: title.trim(), body, hashtags, clientVisible })
                  }
                >
                  {busy ? t('common.saving') : t('common.save')}
                </Button>
              </>
            ) : (
              <ReadOnlyContent body={body} hashtags={hashtags} labels={{ body: t('content.body'), hashtags: t('content.hashtags') }} />
            )}
          </div>
        </Panel>

        {/* Stage + Approvals */}
        <div className="space-y-5">
          {canManage && (
            <Panel title={t('content.moveTo')}>
              <div className="space-y-1.5 p-5">
                <Label>{t('common.status')}</Label>
                <Select value={content.stage} disabled={busy} onChange={(e) => patch({ stage: e.target.value })}>
                  {CONTENT_STAGES.map((s) => (
                    <option key={s} value={s}>
                      {t(`contentStage.${s}`)}
                    </option>
                  ))}
                </Select>
              </div>
            </Panel>
          )}

          <Approvals
            contentId={content.id}
            approvals={approvals}
            canManage={canManage}
            isClient={isClient}
            locale={locale}
            onDone={() => router.refresh()}
          />
        </div>
      </div>

      {/* Publications */}
      <Panel title={t('content.publications')}>
        {publications.length === 0 ? (
          <p className="px-5 py-4 text-sm text-[var(--color-text-muted)]">{t('common.none')}</p>
        ) : (
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            {publications.map((p) => (
              <PublicationCard
                key={p.id}
                pub={p}
                caption={caption}
                locale={locale}
                canManage={canManage}
                onDone={() => router.refresh()}
              />
            ))}
          </div>
        )}
      </Panel>
    </section>
  );
}

function ReadOnlyContent({
  body,
  hashtags,
  labels,
}: {
  body: string;
  hashtags: string[];
  labels: { body: string; hashtags: string };
}) {
  return (
    <div className="space-y-3">
      <div>
        <div className="text-xs text-[var(--color-text-muted)]">{labels.body}</div>
        <p className="mt-1 whitespace-pre-wrap text-sm text-[var(--foreground)]">{body || '-'}</p>
      </div>
      {hashtags.length > 0 && (
        <div>
          <div className="text-xs text-[var(--color-text-muted)]">{labels.hashtags}</div>
          <p dir="ltr" className="mt-1 text-sm text-[var(--primary)]">
            {hashtags.map((h) => `#${h}`).join(' ')}
          </p>
        </div>
      )}
    </div>
  );
}

function Approvals({
  contentId,
  approvals,
  canManage,
  isClient,
  locale,
  onDone,
}: {
  contentId: string;
  approvals: ApprovalData[];
  canManage: boolean;
  isClient: boolean;
  locale: string;
  onDone: () => void;
}) {
  const t = useTranslations('app.ui');
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const [changesOpen, setChangesOpen] = React.useState(false);
  const [comment, setComment] = React.useState('');

  async function approve(payload: Record<string, unknown>) {
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/content/${contentId}/approve`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || t('common.error'));
        return false;
      }
      onDone();
      return true;
    } catch {
      setError(t('common.error'));
      return false;
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel
      title={t('content.internalApproval')}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {canManage && !isClient && (
            <Button size="sm" variant="outline" disabled={busy} onClick={() => approve({ type: 'internal', decision: 'approved' })}>
              {t('content.approve')}
            </Button>
          )}
          {isClient && (
            <>
              <Button size="sm" disabled={busy} onClick={() => approve({ type: 'client', decision: 'approved' })}>
                {t('content.approve')}
              </Button>
              <Button size="sm" variant="outline" disabled={busy} onClick={() => setChangesOpen(true)}>
                {t('content.requestChanges')}
              </Button>
            </>
          )}
        </div>
      }
    >
      <div className="p-5">
        {error && <p className="mb-2 text-sm text-[var(--color-error)]">{error}</p>}
        {approvals.length === 0 ? (
          <p className="text-sm text-[var(--color-text-muted)]">{t('common.none')}</p>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {approvals.map((a) => (
              <li key={a.id} className="py-3 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-text-muted)]">
                  <Pill tone="outline">
                    {t(`content.${a.type === 'client' ? 'clientApproval' : 'internalApproval'}`)}
                  </Pill>
                  <Pill tone={APPROVAL_TONE[a.status] ?? 'secondary'}>{a.status}</Pill>
                  <span>{formatDateTime(a.createdAt, locale)}</span>
                </div>
                {a.comment && <p className="mt-1 text-sm text-[var(--foreground)]">{a.comment}</p>}
              </li>
            ))}
          </ul>
        )}
      </div>

      <Modal
        open={changesOpen}
        onClose={() => setChangesOpen(false)}
        title={t('content.requestChanges')}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setChangesOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              size="sm"
              disabled={busy || !comment.trim()}
              onClick={async () => {
                const ok = await approve({ type: 'client', decision: 'changes_requested', comment: comment.trim() });
                if (ok) {
                  setComment('');
                  setChangesOpen(false);
                }
              }}
            >
              {t('common.apply')}
            </Button>
          </>
        }
      >
        <Textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={4} autoFocus />
      </Modal>
    </Panel>
  );
}

function PublicationCard({
  pub,
  caption,
  locale,
  canManage,
  onDone,
}: {
  pub: PublicationData;
  caption: string;
  locale: string;
  canManage: boolean;
  onDone: () => void;
}) {
  const t = useTranslations('app.ui');
  const [busy, setBusy] = React.useState(false);

  async function publish() {
    setBusy(true);
    try {
      const res = await fetch(`/api/publications/${pub.id}/publish`, { method: 'POST' });
      if (res.ok) onDone();
    } catch {
      /* ignore */
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Pill tone="secondary">{t(`platform.${pub.platform}`)}</Pill>
        <Pill tone={PUB_STATUS_TONE[pub.status] ?? 'secondary'}>{t(`contentStage.${pub.status}`)}</Pill>
      </div>

      <dl className="mt-3 space-y-1.5 text-sm">
        <div className="flex items-center justify-between gap-2">
          <dt className="text-[var(--color-text-muted)]">{t('content.scheduledAt')}</dt>
          <dd className="text-[var(--foreground)]">{pub.scheduledAt ? formatDateTime(pub.scheduledAt, locale) : '-'}</dd>
        </div>
        <div className="flex items-center justify-between gap-2">
          <dt className="text-[var(--color-text-muted)]">{t('content.trackingLink')}</dt>
          <dd className="flex items-center gap-2">
            <span dir="ltr" className="text-[var(--foreground)]">/l/{pub.trackingSlug}</span>
            <CopyButton value={`/l/${pub.trackingSlug}`} label={t('content.trackingLink')} />
          </dd>
        </div>
      </dl>

      <div className="mt-3">
        <StatCard label={t('attribution.totalLeads')} value={pub.attributedCount} />
      </div>

      {(pub.metrics.views > 0 || pub.metrics.likes > 0 || pub.metrics.comments > 0) && (
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[var(--color-text-muted)]" dir="ltr">
          <span>{pub.metrics.views} views</span>
          <span>{pub.metrics.likes} likes</span>
          <span>{pub.metrics.comments} comments</span>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <CopyButton value={caption} label={t('content.copyCaption')} />
        {canManage && pub.status !== 'published' && (
          <Button size="sm" variant="outline" disabled={busy} onClick={publish}>
            {t('content.markPublished')}
          </Button>
        )}
      </div>
    </div>
  );
}
