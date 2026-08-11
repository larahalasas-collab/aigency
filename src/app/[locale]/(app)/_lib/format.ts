/**
 * Pure formatting + domain-metadata helpers shared by every module page.
 * No 'use client', no data access — safe in both server and client components.
 */

export type { BadgeTone } from '@/lib/crm/constants';
export {
  LEAD_STATUSES,
  LEAD_LEVELS,
  PLATFORMS,
  CHANNELS,
  DIRECTIONS,
  SOURCE_TYPES,
  CONTENT_STAGES,
  CAMPAIGN_STATUSES,
  CURRENCIES,
  OPEN_LEAD_STATUSES,
  STATUS_TONE,
  LEVEL_TONE,
  CAMPAIGN_TONE,
  STAGE_TONE,
} from '@/lib/crm/constants';

const CURRENCY_LOCALE: Record<string, string> = { SAR: 'ar-SA', USD: 'en-US', CNY: 'zh-CN' };

export function formatMoney(amount: number | null | undefined, currency = 'SAR', locale?: string): string {
  if (amount === null || amount === undefined) return '—';
  try {
    return new Intl.NumberFormat(locale || CURRENCY_LOCALE[currency] || 'en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${amount.toLocaleString()} ${currency}`;
  }
}

export function formatNumber(n: number | null | undefined): string {
  if (n === null || n === undefined) return '—';
  return n.toLocaleString();
}

export function formatDate(d: Date | string | null | undefined, locale = 'en'): string {
  if (!d) return '—';
  const date = typeof d === 'string' ? new Date(d) : d;
  if (Number.isNaN(date.getTime())) return '—';
  const l = locale === 'ar' ? 'ar' : locale === 'zh' ? 'zh-CN' : 'en-GB';
  return new Intl.DateTimeFormat(l, { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

export function formatDateTime(d: Date | string | null | undefined, locale = 'en'): string {
  if (!d) return '—';
  const date = typeof d === 'string' ? new Date(d) : d;
  if (Number.isNaN(date.getTime())) return '—';
  const l = locale === 'ar' ? 'ar' : locale === 'zh' ? 'zh-CN' : 'en-GB';
  return new Intl.DateTimeFormat(l, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

/** Whole days until `d` (negative = overdue). null when no date. */
export function daysUntil(d: Date | string | null | undefined): number | null {
  if (!d) return null;
  const date = typeof d === 'string' ? new Date(d) : d;
  if (Number.isNaN(date.getTime())) return null;
  const ms = date.getTime() - Date.now();
  return Math.floor(ms / (24 * 60 * 60 * 1000));
}

export function parseContact(json: string | null | undefined): Record<string, string> {
  if (!json) return {};
  try {
    const p = JSON.parse(json);
    if (p && typeof p === 'object') return p as Record<string, string>;
  } catch {
    /* ignore */
  }
  return {};
}

export function parseHashtags(json: string | null | undefined): string[] {
  if (!json) return [];
  try {
    const p = JSON.parse(json);
    if (Array.isArray(p)) return p.filter((x) => typeof x === 'string');
  } catch {
    /* ignore */
  }
  return [];
}

/** First phone-like value on a lead's contact json. */
export function leadPhone(contactJson: string | null | undefined, handle?: string): string | null {
  const c = parseContact(contactJson);
  const cand = c.phone || c.whatsapp || c.mobile || '';
  if (cand) return cand;
  if (handle && /^\+?\d[\d\s-]{5,}$/.test(handle)) return handle;
  return null;
}

/** Digits-only phone for a wa.me URL. */
export function waNumber(phone: string): string {
  return phone.replace(/[^\d]/g, '');
}
