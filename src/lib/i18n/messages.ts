/**
 * i18n-lib — message-catalog fallback.
 *
 * The locked next-intl request config (`src/i18n/request.ts`) loads ONE catalog
 * per locale, and next-intl does NOT fall back across catalogs — a key present
 * in `en` but missing in `zh` renders the raw key path. This helper deep-merges
 * a locale catalog over the `en` base so `zh` (and any partial `ar`) inherit
 * every English string they don't override — the "zh keys fall back to en"
 * contract, applied to the JSON catalogs.
 *
 * It is import-safe (no server-only APIs) so it can run in a Server Component,
 * a Route Handler, or a test. Pass it the raw imported JSON objects.
 */
import { DEFAULT_LOCALE, type Locale } from './locales';

type Messages = Record<string, unknown>;

function isPlainObject(v: unknown): v is Messages {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/**
 * Deep-merge `override` onto `base`, returning a NEW object. Object nodes recurse;
 * every other value (string/number/array) in `override` wins. Keys present only
 * in `base` are preserved — that IS the fallback.
 */
export function deepMergeMessages(base: Messages, override: Messages): Messages {
  const out: Messages = { ...base };
  for (const key of Object.keys(override)) {
    const b = base[key];
    const o = override[key];
    out[key] = isPlainObject(b) && isPlainObject(o) ? deepMergeMessages(b, o) : o;
  }
  return out;
}

/**
 * Build the effective catalog for `locale`: the `en` base with the locale's own
 * catalog merged on top. For `en` this returns the base unchanged. Any key the
 * locale omits falls back to the English string.
 */
export function withEnglishFallback(
  locale: Locale,
  base: Messages,
  localeMessages: Messages,
): Messages {
  if (locale === DEFAULT_LOCALE) return base;
  return deepMergeMessages(base, localeMessages);
}
