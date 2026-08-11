'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

type NavItem = { href: string; label: string; labels?: Record<string, string> };

/**
 * Persistent site header, stamped by the factory app-shell bundle so EVERY page
 * inherits the same chrome (brand + nav + language switcher). A page module must
 * NOT build its own header/nav, that's the bug this fixes (a leaf page absorbing
 * the whole site shell → runaway). Themeable via the design-system CSS vars (falls
 * back to neutral dark if a token is absent).
 *
 * The background MUST stay fully opaque (no /NN opacity, no backdrop-blur):
 * a translucent sticky header smears scrolled photos/text through the nav and
 * becomes unreadable (operator 2026-07-13). Restyle colors freely; keep it opaque.
 */
export function SiteHeader({
  appName,
  items,
  locale,
  locales,
}: {
  appName: string;
  items: NavItem[];
  locale?: string;
  locales?: string[];
}) {
  const pathname = usePathname() || '/';
  // Mobile disclosure menu (2026-07-18): below md the nav links used to simply
  // disappear, no hamburger, no way to navigate on a phone (calm-care audit).
  // Every stamped header now ships a localized, accessible mobile menu.
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => { setMenuOpen(false); }, [pathname]);
  const base = locale ? `/${locale}` : '';
  const linkFor = (href: string) => `${base}${href === '/' ? '' : href}` || '/';
  // Per-locale nav label (2026-07-14): labels[locale] wins (Arabic القائمة…),
  // label is the fallback, an /ar page must NEVER show an English-only nav.
  const labelFor = (it: NavItem) => (locale && it.labels?.[locale]) || it.label;
  const isActive = (href: string) => {
    if (href === '/') return pathname === base || pathname === `${base}/` || pathname === '/';
    return pathname.startsWith(linkFor(href));
  };
  const menuLabel = locale && locale.startsWith('ar') ? 'القائمة' : 'Menu';
  return (
    <header
      data-app-header
      className="sticky top-0 z-40 w-full border-b border-[var(--doc-line,rgba(255,255,255,0.1))] bg-[var(--background,#0b0b0c)] shadow-sm"
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href={base || '/'} className="text-lg font-semibold tracking-tight text-[var(--foreground,#fff)]">
          {appName}
        </Link>
        <nav className="hidden items-center gap-6 md:flex">
          {items.map((it) => (
            <Link
              key={it.href}
              href={linkFor(it.href)}
              className={
                isActive(it.href)
                  ? 'text-sm font-medium text-[var(--primary,#79c7b0)]'
                  : 'text-sm text-[var(--foreground,#fff)]/70 transition-colors hover:text-[var(--foreground,#fff)]'
              }
            >
              {labelFor(it)}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1">
          {locales && locales.length > 1 && locale ? <LanguageSwitcher locale={locale} locales={locales} /> : null}
          <button
            type="button"
            aria-label={menuLabel}
            aria-expanded={menuOpen}
            aria-controls="site-mobile-nav"
            onClick={() => setMenuOpen((v) => !v)}
            className="flex h-11 w-11 items-center justify-center rounded-md text-[var(--foreground,#fff)] transition-colors hover:bg-[var(--foreground,#fff)]/10 md:hidden"
          >
            {menuOpen ? (
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M3 5.5h14M3 10h14M3 14.5h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
            )}
          </button>
        </div>
      </div>
      {menuOpen ? (
        <nav
          id="site-mobile-nav"
          aria-label={menuLabel}
          className="border-t border-[var(--doc-line,rgba(255,255,255,0.1))] bg-[var(--background,#0b0b0c)] md:hidden"
        >
          <div className="mx-auto max-w-6xl px-4 py-2 sm:px-6">
            {items.map((it) => (
              <Link
                key={it.href}
                href={linkFor(it.href)}
                onClick={() => setMenuOpen(false)}
                className={
                  isActive(it.href)
                    ? 'block rounded-md px-3 py-3 text-base font-medium text-[var(--primary,#79c7b0)]'
                    : 'block rounded-md px-3 py-3 text-base text-[var(--foreground,#fff)]/80 transition-colors hover:bg-[var(--foreground,#fff)]/5 hover:text-[var(--foreground,#fff)]'
                }
              >
                {labelFor(it)}
              </Link>
            ))}
          </div>
        </nav>
      ) : null}
    </header>
  );
}

function LanguageSwitcher({ locale, locales }: { locale: string; locales: string[] }) {
  const pathname = usePathname() || '/';
  const swap = (l: string) => {
    const parts = pathname.split('/');
    if (parts[1] && locales.includes(parts[1])) parts[1] = l;
    else parts.splice(1, 0, l);
    return parts.join('/') || '/';
  };
  return (
    <div className="flex items-center gap-1 text-xs" data-print-hide>
      {locales.map((l) => (
        <Link
          key={l}
          href={swap(l)}
          className={
            l === locale
              ? 'rounded px-2 py-1 font-medium uppercase text-[var(--primary,#79c7b0)]'
              : 'rounded px-2 py-1 uppercase text-[var(--foreground,#fff)]/55 hover:text-[var(--foreground,#fff)]'
          }
        >
          {l}
        </Link>
      ))}
    </div>
  );
}
