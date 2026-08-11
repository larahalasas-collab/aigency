'use client';
/**
 * Keeps <html lang> + <html dir> in sync with the active locale, factory i18n
 * bundle. The server layout sets lang/dir on first render, but Next.js does NOT
 * re-render the <html> element during a CLIENT-side navigation (which is what the
 * locale switcher does). Without this, switching ar↔en changes the text but
 * leaves dir="rtl"/"ltr" stale until a manual refresh. This client component
 * re-applies lang + dir whenever the locale param changes, no reload needed.
 */
import { useEffect } from 'react';
import { useParams } from 'next/navigation';
import { dirFor, routing } from '@/i18n/routing';

export function HtmlLangSync() {
  const params = useParams();
  const locale = (params?.locale as string) || routing.defaultLocale;
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = locale;
    document.documentElement.dir = dirFor(locale);
  }, [locale]);
  return null;
}
