'use client';
/**
 * In-app notification bell for the workspace chrome.
 * Polls /api/notifications for the unread count and links to the full
 * notifications page. Degrades gracefully: if the endpoint isn't reachable
 * yet (or errors), the bell simply renders with no badge, never throws, never
 * blocks the chrome. Badge position uses logical inset (insetInlineEnd) so it
 * mirrors correctly in RTL.
 */
import * as React from 'react';
import Link from 'next/link';
import { ModuleIcon } from './icons';

function readUnread(data: unknown): number {
  if (data && typeof data === 'object') {
    const d = data as Record<string, unknown>;
    if (typeof d.unread === 'number') return d.unread;
    if (typeof d.unreadCount === 'number') return d.unreadCount;
    if (Array.isArray(d.notifications)) {
      return d.notifications.filter(
        (n) => n && typeof n === 'object' && !(n as Record<string, unknown>).readAt,
      ).length;
    }
  }
  return 0;
}

export function NotificationBell({ locale, label }: { locale: string; label: string }) {
  const [count, setCount] = React.useState(0);

  React.useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch('/api/notifications?scope=unread', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (alive) setCount(readUnread(data));
      } catch {
        /* API not ready, degrade to no badge, never throw. */
      }
    };
    void load();
    const id = window.setInterval(load, 60_000);
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, []);

  const badge = count > 99 ? '99+' : String(count);

  return (
    <Link
      href={`/${locale}/notifications`}
      aria-label={count > 0 ? `${label} (${badge})` : label}
      className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--color-text-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
    >
      <ModuleIcon name="notifications" className="h-5 w-5" />
      {count > 0 && (
        <span
          aria-hidden="true"
          className="absolute -top-0.5 inline-flex min-w-[1.05rem] items-center justify-center rounded-full px-1 text-[0.65rem] font-semibold leading-tight text-[var(--primary-foreground)]"
          style={{ insetInlineEnd: '-0.15rem', background: 'var(--primary)' }}
        >
          {badge}
        </span>
      )}
    </Link>
  );
}
