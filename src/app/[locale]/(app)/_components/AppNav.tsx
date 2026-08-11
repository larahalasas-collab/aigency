'use client';
/**
 * In-app module navigation, desktop left sidebar + mobile horizontal strip.
 * This is the app's SECONDARY nav (the persistent SiteHeader/Footer chrome is
 * owned by the app-shell). Active state is derived from the pathname; labels come
 * from the i18n catalog so they translate + the layout mirrors correctly in RTL
 * (logical utilities only, no left/right, no per-locale flips).
 */
import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { cn } from '@/components/ui/cn';
import { APP_MODULES } from './modules';
import { ModuleIcon } from './icons';
import { NotificationBell } from './NotificationBell';

export function AppNav({ locale, children }: { locale: string; children: React.ReactNode }) {
  const pathname = usePathname() || '';
  const t = useTranslations('app.nav');
  const linkFor = (href: string) => `/${locale}${href}`;
  const isActive = (href: string) => {
    const l = linkFor(href);
    return pathname === l || pathname.startsWith(`${l}/`);
  };

  const itemBase =
    'inline-flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]';
  const activeCls = 'bg-[var(--surface-hover)] font-medium text-[var(--primary)]';
  const idleCls =
    'text-[var(--color-text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]';

  return (
    <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
      {/* Workspace toolbar: the in-app notification bell lives in the chrome so
          every module page exposes it at every breakpoint. */}
      <div className="flex items-center justify-end pt-3">
        <NotificationBell locale={locale} label={t('notifications')} />
      </div>

      {/* Mobile: horizontally scrollable module strip (no data hidden) */}
      <nav
        aria-label={t('dashboard')}
        className="-mx-4 overflow-x-auto px-4 py-3 md:hidden"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        <ul className="flex gap-2">
          {APP_MODULES.map((m) => (
            <li key={m.key} className="shrink-0">
              <Link
                href={linkFor(m.href)}
                aria-current={isActive(m.href) ? 'page' : undefined}
                className={cn(itemBase, 'whitespace-nowrap', isActive(m.href) ? activeCls : idleCls)}
              >
                <ModuleIcon name={m.key} className="h-4 w-4 shrink-0" />
                <span>{t(m.key)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="flex gap-6 py-6 md:py-8">
        {/* Desktop: sticky left sidebar */}
        <aside className="hidden w-60 shrink-0 md:block">
          <nav aria-label={t('dashboard')} className="sticky top-20 flex flex-col gap-1">
            {APP_MODULES.map((m) => (
              <Link
                key={m.key}
                href={linkFor(m.href)}
                aria-current={isActive(m.href) ? 'page' : undefined}
                className={cn(itemBase, isActive(m.href) ? activeCls : idleCls)}
              >
                <ModuleIcon name={m.key} className="h-[18px] w-[18px] shrink-0" />
                <span className="truncate">{t(m.key)}</span>
              </Link>
            ))}
          </nav>
        </aside>

        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
