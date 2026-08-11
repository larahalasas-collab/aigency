'use client';
/**
 * Locale switcher, factory i18n bundle. Switches locale while keeping the
 * current pathname. Uses the locale-aware router (the ONLY place that names
 * locales explicitly).
 */
import { useParams } from 'next/navigation';
import { usePathname, useRouter } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';

export function LocaleSwitcher() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const current = (params?.locale as string) || routing.defaultLocale;
  const other = routing.locales.find((l) => l !== current) || current;

  return (
    <button
      type="button"
      onClick={() => router.replace(pathname, { locale: other })}
      aria-label="Switch language"
      style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid #ccc', background: 'transparent', cursor: 'pointer' }}
    >
      {other.toUpperCase()}
    </button>
  );
}
