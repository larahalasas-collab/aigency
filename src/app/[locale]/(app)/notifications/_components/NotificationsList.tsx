'use client';
/**
 * Notifications inbox list. Single-column cards with an unread accent, a type
 * Pill, title/body, timestamp, and mark-read actions that PATCH
 * /api/notifications then refresh the server component.
 */
import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui';
import { Pill, PageHeader, EmptyState } from '../../_components/bits';
import { formatDateTime } from '../../_lib/format';

export interface NotificationRow {
  id: string;
  type: string;
  title: string;
  body: string | null;
  readAt: string | null;
  createdAt: string;
  entityType: string | null;
  entityId: string | null;
}

const TYPE_KEYS = new Set([
  'overdue_digest',
  'stale_escalation',
  'approval_request',
  'publish_due',
  'reassignment',
]);

interface Props {
  locale: string;
  rows: NotificationRow[];
}

export function NotificationsList({ locale, rows }: Props) {
  const t = useTranslations('app.ui');
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  const unread = rows.filter((r) => r.readAt === null).length;

  async function patch(body: Record<string, unknown>) {
    setBusy(true);
    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="animate-fade-up space-y-5">
      <PageHeader
        icon="notifications"
        title={t('notifications.title')}
        actions={
          unread > 0 ? (
            <Button variant="outline" size="sm" disabled={busy} onClick={() => patch({ all: true })}>
              {t('notifications.markAllRead')}
            </Button>
          ) : undefined
        }
      />

      <div>
        <Pill tone={unread > 0 ? 'warning' : 'secondary'}>
          {t('notifications.unread', { n: unread })}
        </Pill>
      </div>

      {rows.length === 0 ? (
        <EmptyState icon="notifications" message={t('notifications.empty')} />
      ) : (
        <div className="space-y-2">
          {rows.map((n) => {
            const isUnread = n.readAt === null;
            const typeLabel = TYPE_KEYS.has(n.type) ? t(`notifications.type_${n.type}`) : n.type;
            return (
              <div
                key={n.id}
                className={`flex gap-3 rounded-xl border border-[var(--border)] p-4 ${
                  isUnread ? 'bg-[var(--surface-hover)]' : 'bg-[var(--surface)]'
                }`}
              >
                <span
                  aria-hidden
                  className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                    isUnread ? 'bg-[var(--primary)]' : 'bg-transparent'
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Pill tone="outline">{typeLabel}</Pill>
                    <span className="text-xs text-[var(--color-text-muted)]">
                      {formatDateTime(n.createdAt, locale)}
                    </span>
                  </div>
                  <div className="mt-1.5 font-medium text-[var(--foreground)]">{n.title}</div>
                  {n.body && (
                    <div className="mt-0.5 text-sm text-[var(--color-text-muted)]">{n.body}</div>
                  )}
                </div>
                {isUnread && (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={busy}
                    className="shrink-0"
                    onClick={() => patch({ id: n.id })}
                  >
                    {t('notifications.markRead')}
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
