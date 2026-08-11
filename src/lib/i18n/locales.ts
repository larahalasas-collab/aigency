/**
 * i18n-lib — locale core.
 *
 * Tri-lingual: `en` (default), `ar` (RTL), `zh` (keys fall back to `en`).
 * Re-exports the canonical locale set from the locked next-intl routing bundle
 * so the whole app has ONE source of truth for the locale list, the default,
 * and RTL direction — never hardcode a locale list anywhere else.
 */
import { routing, dirFor, RTL_LOCALES, type Locale } from '@/i18n/routing';

export type { Locale };
export { dirFor, RTL_LOCALES };

/** All supported locales, in display order. */
export const LOCALES = routing.locales as readonly Locale[];

/** The default locale (`en`) — used as the fallback for `zh` (and any gap). */
export const DEFAULT_LOCALE: Locale = routing.defaultLocale;

/** Human-readable, self-referential locale names (for a language switcher). */
export const LOCALE_NAMES: Record<Locale, string> = {
  en: 'English',
  ar: 'العربية',
  zh: '中文',
};

/**
 * The org's default timezone. Publications/campaigns may override per-audience,
 * but every date formatter defaults to this so times render consistently.
 */
export const DEFAULT_TIMEZONE = 'Asia/Riyadh';

/** Narrow an arbitrary string to a supported Locale, defaulting to `en`. */
export function toLocale(value: string | null | undefined): Locale {
  return LOCALES.includes(value as Locale) ? (value as Locale) : DEFAULT_LOCALE;
}

/** The BCP-47 tag Intl.* expects for a locale (adds the region where useful). */
export function intlTag(locale: Locale): string {
  switch (locale) {
    case 'ar':
      return 'ar-SA';
    case 'zh':
      return 'zh-CN';
    default:
      return 'en-US';
  }
}
