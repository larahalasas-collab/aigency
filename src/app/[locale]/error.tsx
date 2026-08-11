'use client';
import { usePathname } from 'next/navigation';

/**
 * Error boundary, factory app-shell bundle. Locale-aware (reads the locale from
 * the path) so a bilingual site doesn't show an English-only error page; falls
 * back to English for any locale not in the dictionary. Error boundaries MUST be
 * client components, so this can't read the server-side next-intl messages -
 * hence the tiny inline dictionary. Themed via the design tokens.
 */
const STRINGS: Record<string, { title: string; body: string; retry: string; rtl?: boolean }> = {
  en: { title: 'Something went wrong', body: 'Please try again.', retry: 'Try again' },
  ar: { title: 'حدث خطأ ما', body: 'يرجى المحاولة مرة أخرى.', retry: 'إعادة المحاولة', rtl: true },
};

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const pathname = usePathname() || '/';
  const locale = pathname.split('/')[1] || 'en';
  const t = STRINGS[locale] || STRINGS.en;
  return (
    <main dir={t.rtl ? 'rtl' : undefined} style={{ minHeight: '60dvh', display: 'grid', placeItems: 'center', padding: 24, textAlign: 'center' }}>
      <div>
        <h1 style={{ fontSize: 24, fontWeight: 700 }}>{t.title}</h1>
        <p style={{ color: 'var(--muted-foreground, #666)' }}>{t.body}</p>
        <button onClick={reset} style={{ marginTop: 12, padding: '8px 16px', borderRadius: 8, border: 0, background: 'var(--primary, #111)', color: 'var(--primary-foreground, #fff)', cursor: 'pointer' }}>
          {t.retry}
        </button>
      </div>
    </main>
  );
}
