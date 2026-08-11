import type { ReactNode } from 'react';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { routing, dirFor } from '@/i18n/routing';
import { HtmlLangSync } from '@/components/HtmlLangSync';
import { SiteHeader } from '@/components/site/SiteHeader';
import { SiteFooter } from '@/components/site/SiteFooter';
import { SITE_NAME, SITE_NAME_AR, NAV_ITEMS, SITE_LOCALES } from '@/components/site/site-chrome';

/** Per-locale brand: /ar chrome + <title> show the Arabic name when one exists. */
const siteNameFor = (locale: string) =>
  locale.startsWith('ar') && SITE_NAME_AR ? SITE_NAME_AR : SITE_NAME;

/**
 * Locale layout, factory app-shell bundle.
 *
 * Does NOT render <html>/<body>, the ROOT layout owns them, so /404 + /500 (which
 * live outside [locale]) keep a static html shell and Next.js standalone can
 * prerender them. Setting <html lang dir> HERE (a dynamic <html> in [locale]) is
 * what breaks the standalone /404 build, so the root <html> stays a static
 * lang="en" shell. We make the per-locale lang + dir correct in THREE layers
 * without ever touching the static root <html>:
 *   1. SSR, the content container below carries `lang={locale} dir={dir}`, so the
 *      ACTUAL page content is server-rendered with the right language + direction
 *      (RTL applies on first paint; crawlers + no-JS clients see it correctly). The
 *      <html> element stays lang="en" but the content subtree overrides it.
 *   2. <html> first paint, a synchronous inline script sets the root
 *      documentElement.lang/dir before paint (so things reading document.dir, the
 *      scroll-smooth, etc. are consistent, no flash).
 *   3. Client nav, HtmlLangSync re-applies on locale switches, where Next doesn't
 *      re-render <html>.
 */
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return { title: siteNameFor(locale) };
}

// NOTE: intentionally NO generateStaticParams. Pre-generating the locale params
// statically prerenders the whole tree, which (a) defeats `force-dynamic` on the
// protected admin subtree, letting an auth-gated page get baked into public
// HTML, and (b) isn't needed: next-intl's middleware resolves the locale per
// request.

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as never)) notFound();
  const messages = await getMessages();
  const dir = dirFor(locale);
  return (
    <>
      {/* Set lang + dir on the root <html> before paint (no second <html>). */}
      <script
        dangerouslySetInnerHTML={{
          __html: `document.documentElement.lang=${JSON.stringify(locale)};document.documentElement.dir=${JSON.stringify(dir)};`,
        }}
      />
      <HtmlLangSync />
      <NextIntlClientProvider messages={messages}>
        {/* Persistent chrome, stamped by the app-shell bundle so EVERY page has
            a header/nav/footer. Pages render ONLY their content into <main>.
            lang/dir HERE (not on <html>) make the SSR content correct per-locale
            without a second <html>, see the header comment. */}
        <div lang={locale} dir={dir} className="flex min-h-[100dvh] flex-col">
          <SiteHeader appName={siteNameFor(locale)} items={NAV_ITEMS} locale={locale} locales={SITE_LOCALES} />
          <main className="flex-1">{children}</main>
          <SiteFooter appName={siteNameFor(locale)} items={NAV_ITEMS} locale={locale} />
        </div>
      </NextIntlClientProvider>
    </>
  );
}
