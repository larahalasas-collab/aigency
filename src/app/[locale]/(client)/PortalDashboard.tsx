'use client';

import { useMemo, useState } from 'react';
import type { ComponentType, SVGProps } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import type { PortalStrings } from './strings';
import {
  CheckCircleIcon,
  CheckIcon,
  ClockIcon,
  InboxIcon,
  LayersIcon,
  LogOutIcon,
  PencilIcon,
} from './icons';

/** One content item shared with the client, plus their latest decision. */
export type PortalItem = {
  id: string;
  title: string;
  body: string | null;
  stage: string;
  hashtags: string[];
  platforms: string[];
  status: 'pending' | 'approved' | 'changes_requested';
  comment: string | null;
};

type Stat = {
  key: 'pending' | 'approved' | 'projects';
  label: string;
  value: number;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
};

type Feedback = { kind: 'ok' | 'error'; message: string } | null;

export function PortalDashboard({
  t,
  email,
  locale,
  items,
}: {
  t: PortalStrings;
  email: string;
  locale: string;
  items: PortalItem[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [rows, setRows] = useState<PortalItem[]>(items ?? []);

  async function signOut() {
    setBusy(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      /* clearing the cookie is best-effort; navigate regardless */
    }
    router.push(`/${locale}/login`);
    router.refresh();
  }

  function applyDecision(id: string, status: PortalItem['status'], comment: string | null) {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, status, comment } : r)));
  }

  // Real figures from the shared items, never fabricated.
  const stats: Stat[] = useMemo(
    () => [
      {
        key: 'pending',
        label: t.pending,
        value: rows.filter((r) => r.status === 'pending' || r.status === 'changes_requested').length,
        Icon: ClockIcon,
      },
      {
        key: 'approved',
        label: t.approved,
        value: rows.filter((r) => r.status === 'approved').length,
        Icon: CheckCircleIcon,
      },
      { key: 'projects', label: t.projects, value: rows.length, Icon: LayersIcon },
    ],
    [rows, t.pending, t.approved, t.projects],
  );

  return (
    <div className="flex flex-col gap-8">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          <p className="text-xs font-medium text-foreground/50">{t.title}</p>
          <h1 className="text-2xl font-semibold text-foreground sm:text-3xl">{t.welcome}</h1>
          <p className="text-sm text-foreground/60">{t.subtitle}</p>
          {email ? (
            <p className="pt-1 text-xs text-foreground/50">
              {t.signedInAs}{' '}
              <span dir="ltr" className="font-medium text-foreground/70">
                {email}
              </span>
            </p>
          ) : null}
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={signOut}
          disabled={busy}
          className="w-full shrink-0 sm:w-auto"
        >
          <LogOutIcon className="h-4 w-4" />
          {busy ? t.signingOut : t.signOut}
        </Button>
      </header>

      {/* Stats */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {stats.map(({ key, label, value, Icon }) => (
          <Card key={key}>
            <CardContent className="flex items-center gap-4 p-5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded bg-muted text-foreground/70">
                <Icon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <div className="text-2xl font-semibold leading-none text-foreground">{value}</div>
                <div className="mt-1 truncate text-xs text-foreground/60">{label}</div>
              </div>
            </CardContent>
          </Card>
        ))}
      </section>

      {/* Approvals */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-foreground">{t.approvals}</h2>

        {rows.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-foreground/50">
                <InboxIcon className="h-6 w-6" />
              </span>
              <div className="space-y-1">
                <p className="text-sm font-medium text-foreground">{t.emptyTitle}</p>
                <p className="mx-auto max-w-sm text-sm text-foreground/60">{t.emptyBody}</p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="flex flex-col gap-4">
            {rows.map((item) => (
              <ApprovalCard
                key={item.id}
                item={item}
                t={t}
                onDecision={(status, comment) => applyDecision(item.id, status, comment)}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function StatusBadge({ status, t }: { status: PortalItem['status']; t: PortalStrings }) {
  if (status === 'approved') return <Badge variant="success">{t.statusApproved}</Badge>;
  if (status === 'changes_requested') return <Badge variant="warning">{t.statusChanges}</Badge>;
  return <Badge variant="secondary">{t.statusPending}</Badge>;
}

function ApprovalCard({
  item,
  t,
  onDecision,
}: {
  item: PortalItem;
  t: PortalStrings;
  onDecision: (status: PortalItem['status'], comment: string | null) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [comment, setComment] = useState('');
  const [feedback, setFeedback] = useState<Feedback>(null);

  async function submit(decision: PortalItem['status'], note?: string) {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/portal/approvals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contentId: item.id, decision, comment: note ?? '' }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        status?: string;
        comment?: string | null;
        error?: string;
      };
      if (!res.ok || data.ok === false) {
        setFeedback({ kind: 'error', message: data.error || t.errorGeneric });
        return;
      }
      const finalStatus =
        decision === 'approved' ? 'approved' : ('changes_requested' as PortalItem['status']);
      onDecision(finalStatus, note ?? null);
      setRequesting(false);
      setComment('');
      setFeedback({
        kind: 'ok',
        message: decision === 'approved' ? t.savedApproved : t.savedChanges,
      });
    } catch {
      setFeedback({ kind: 'error', message: t.errorGeneric });
    } finally {
      setBusy(false);
    }
  }

  function onRequestSubmit() {
    if (!comment.trim()) {
      setFeedback({ kind: 'error', message: t.commentRequired });
      return;
    }
    void submit('changes_requested', comment.trim());
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 p-5">
        {/* Title + status */}
        <div className="flex items-start justify-between gap-3">
          <h3 className="min-w-0 text-base font-semibold text-foreground">{item.title}</h3>
          <span className="shrink-0">
            <StatusBadge status={item.status} t={t} />
          </span>
        </div>

        {item.body ? (
          <p className="whitespace-pre-wrap text-sm text-foreground/70">{item.body}</p>
        ) : null}

        {/* Meta */}
        <div className="flex flex-col gap-2 text-xs text-foreground/60">
          {item.platforms.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-foreground/50">{t.platformsLabel}:</span>
              {item.platforms.map((p) => (
                <Badge key={p} variant="outline">
                  {p}
                </Badge>
              ))}
            </div>
          ) : null}
          {item.hashtags.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-foreground/50">{t.hashtagsLabel}:</span>
              <span dir="ltr" className="font-medium text-foreground/70">
                {item.hashtags.map((h) => `#${h}`).join(' ')}
              </span>
            </div>
          ) : null}
        </div>

        {/* Prior response note */}
        {item.status === 'changes_requested' && item.comment ? (
          <div className="rounded border border-border bg-muted px-3 py-2 text-xs text-foreground/70">
            <span className="font-medium text-foreground">{t.yourResponse}: </span>
            {item.comment}
          </div>
        ) : null}

        {/* Request-changes form */}
        {requesting ? (
          <div className="space-y-2">
            <Textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={t.commentPlaceholder}
              disabled={busy}
              rows={3}
            />
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={onRequestSubmit} disabled={busy}>
                <PencilIcon className="h-4 w-4" />
                {busy ? t.saving : t.submitChanges}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setRequesting(false);
                  setComment('');
                  setFeedback(null);
                }}
                disabled={busy}
              >
                {t.cancel}
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              onClick={() => void submit('approved')}
              disabled={busy || item.status === 'approved'}
            >
              <CheckIcon className="h-4 w-4" />
              {item.status === 'approved' ? t.statusApproved : t.approve}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setRequesting(true);
                setFeedback(null);
              }}
              disabled={busy}
            >
              <PencilIcon className="h-4 w-4" />
              {t.requestChanges}
            </Button>
          </div>
        )}

        {feedback ? (
          <div>
            <Badge variant={feedback.kind === 'ok' ? 'success' : 'destructive'}>
              {feedback.message}
            </Badge>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
