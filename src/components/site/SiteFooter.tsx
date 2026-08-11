import Link from 'next/link';

type NavItem = { href: string; label: string; labels?: Record<string, string> };

/**
 * Persistent site footer, factory app-shell bundle, so every page inherits it.
 * A real multi-column footer: a brand column (name + blurb), navigation columns
 * built from the SAME nav items (never invented/dead links), and a legal bar with
 * a dynamic copyright year. Themed with the design-system CSS variables (neutral
 * fallbacks) so it inherits the project palette. A page module must not build its
 * own footer. (diyar 2026-07-01: the old footer was a one-row nav echo.)
 */
export function SiteFooter({
  appName,
  items,
  locale,
  tagline,
}: {
  appName: string;
  items: NavItem[];
  locale?: string;
  tagline?: string;
}) {
  const base = locale ? `/${locale}` : '';
  const linkFor = (href: string) => `${base}${href === '/' ? '' : href}` || '/';
  // Per-locale nav label (2026-07-14): labels[locale] wins, label is the fallback.
  const labelFor = (it: NavItem) => (locale && it.labels?.[locale]) || it.label;
  // Computed once per render (server component → no hydration mismatch).
  const year = new Date().getFullYear();
  // Chrome strings localize like nav labels do, English headings on /ar were
  // the last untranslated chrome (tpl-clinic-calm-care-1, 2026-07-18).
  const isAr = !!locale && locale.startsWith('ar');
  const blurb = tagline || (isAr ? `كل ما يخص ${appName} في مكان واحد.` : `Everything ${appName}, in one place.`);
  // Split the real nav into up to two balanced columns (no invented routes).
  const half = Math.ceil(items.length / 2);
  const columns = items.length > 3 ? [items.slice(0, half), items.slice(half)] : [items];
  const linkCls =
    'text-sm text-[var(--foreground,#fff)]/65 transition-colors hover:text-[var(--primary,var(--foreground,#fff))]';
  const headingCls =
    'text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground,rgba(150,150,160,0.75))]';

  return (
    <footer className="mt-16 border-t border-[var(--border,var(--doc-line,rgba(120,120,130,0.18)))] bg-[var(--card,var(--background,#0b0b0c))] text-[var(--foreground,#e8e8ea)]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 md:grid-cols-4">
          {/* Brand column */}
          <div className="md:col-span-2">
            <div className="text-lg font-semibold tracking-tight text-[var(--foreground,#fff)]">
              {appName}
            </div>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[var(--muted-foreground,rgba(150,150,160,0.9))]">
              {blurb}
            </p>
          </div>

          {/* Navigation column(s), built from the real nav items only */}
          {columns.map((col, i) => (
            <nav key={i} aria-label={i === 0 ? 'Footer' : `Footer ${i + 1}`} className="flex flex-col gap-3">
              <div className={headingCls}>{i === 0 ? (isAr ? 'التنقل' : 'Navigate') : (isAr ? 'المزيد' : 'More')}</div>
              {col.map((it) => (
                <Link key={it.href} href={linkFor(it.href)} className={linkCls}>
                  {labelFor(it)}
                </Link>
              ))}
            </nav>
          ))}
        </div>

        {/* Legal bar */}
        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-[var(--border,var(--doc-line,rgba(120,120,130,0.14)))] pt-6 text-xs text-[var(--muted-foreground,rgba(150,150,160,0.8))] sm:flex-row">
          <span>© {year} {appName}. All rights reserved.</span>
          <span className="font-medium text-[var(--foreground,#fff)]/70">{appName}</span>
        </div>
      </div>
    </footer>
  );
}
