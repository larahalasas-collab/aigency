/**
 * i18n-lib — locale-aware formatting.
 *
 * Deal fields on a lead carry a currency of SAR / USD / CNY; the sales portal,
 * campaigns (budget/spend caps) and analytics all render money, counts, and
 * timezone-aware dates. Centralise the Intl.* wiring here so every module
 * formats identically. All helpers accept a locale and degrade gracefully on
 * bad input (never throw) — a formatter that throws would 500 a page.
 */
import { DEFAULT_LOCALE, DEFAULT_TIMEZONE, intlTag, type Locale } from './locales';

/** The currencies deals/campaigns are denominated in. */
export const CURRENCIES = ['SAR', 'USD', 'CNY'] as const;
export type Currency = (typeof CURRENCIES)[number];

export function isCurrency(value: unknown): value is Currency {
  return typeof value === 'string' && (CURRENCIES as readonly string[]).includes(value);
}

/**
 * Format a monetary amount in the given currency, localised.
 * `amount` may be a number, a numeric string, or null/undefined → renders "—".
 */
export function formatMoney(
  amount: number | string | null | undefined,
  currency: Currency = 'SAR',
  locale: Locale = DEFAULT_LOCALE,
): string {
  const n = typeof amount === 'string' ? Number(amount) : amount;
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  try {
    return new Intl.NumberFormat(intlTag(locale), {
      style: 'currency',
      currency,
      maximumFractionDigits: Number.isInteger(n) ? 0 : 2,
    }).format(n);
  } catch {
    return `${n} ${currency}`;
  }
}

/** Format a plain integer/decimal count (e.g. views, followers, leads). */
export function formatNumber(
  value: number | string | null | undefined,
  locale: Locale = DEFAULT_LOCALE,
): string {
  const n = typeof value === 'string' ? Number(value) : value;
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  try {
    return new Intl.NumberFormat(intlTag(locale)).format(n);
  } catch {
    return String(n);
  }
}

/** Format a 0–1 ratio (or a 0–100 percent if `alreadyPercent`) as a percentage. */
export function formatPercent(
  value: number | null | undefined,
  locale: Locale = DEFAULT_LOCALE,
  alreadyPercent = false,
): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  const ratio = alreadyPercent ? value / 100 : value;
  try {
    return new Intl.NumberFormat(intlTag(locale), {
      style: 'percent',
      maximumFractionDigits: 1,
    }).format(ratio);
  } catch {
    return `${Math.round(ratio * 100)}%`;
  }
}

function toDate(value: Date | string | number | null | undefined): Date | null {
  if (value === null || value === undefined) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Timezone-aware date (no time). Defaults to the org timezone. */
export function formatDate(
  value: Date | string | number | null | undefined,
  locale: Locale = DEFAULT_LOCALE,
  timeZone: string = DEFAULT_TIMEZONE,
): string {
  const d = toDate(value);
  if (!d) return '—';
  try {
    return new Intl.DateTimeFormat(intlTag(locale), {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone,
    }).format(d);
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

/** Timezone-aware date + time (e.g. next_action_at, scheduled_at). */
export function formatDateTime(
  value: Date | string | number | null | undefined,
  locale: Locale = DEFAULT_LOCALE,
  timeZone: string = DEFAULT_TIMEZONE,
): string {
  const d = toDate(value);
  if (!d) return '—';
  try {
    return new Intl.DateTimeFormat(intlTag(locale), {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone,
    }).format(d);
  } catch {
    return d.toISOString();
  }
}

/**
 * Relative time ("in 2 days", "3 hours ago") — used for follow-up cadence,
 * overdue badges, stale-lead escalation. `now` is injectable for testing.
 */
export function formatRelativeTime(
  value: Date | string | number | null | undefined,
  locale: Locale = DEFAULT_LOCALE,
  now: Date = new Date(),
): string {
  const d = toDate(value);
  if (!d) return '—';
  const diffMs = d.getTime() - now.getTime();
  const abs = Math.abs(diffMs);
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 365 * 24 * 60 * 60 * 1000],
    ['month', 30 * 24 * 60 * 60 * 1000],
    ['week', 7 * 24 * 60 * 60 * 1000],
    ['day', 24 * 60 * 60 * 1000],
    ['hour', 60 * 60 * 1000],
    ['minute', 60 * 1000],
    ['second', 1000],
  ];
  try {
    const rtf = new Intl.RelativeTimeFormat(intlTag(locale), { numeric: 'auto' });
    for (const [unit, ms] of units) {
      if (abs >= ms || unit === 'second') {
        return rtf.format(Math.round(diffMs / ms), unit);
      }
    }
    return rtf.format(0, 'second');
  } catch {
    return formatDateTime(d, locale);
  }
}

/** True when a follow-up / scheduled time is in the past (overdue). */
export function isOverdue(
  value: Date | string | number | null | undefined,
  now: Date = new Date(),
): boolean {
  const d = toDate(value);
  return !!d && d.getTime() < now.getTime();
}
