import { defineRouting } from 'next-intl/routing';

/**
 * next-intl routing — factory i18n bundle.
 * localePrefix 'always' → every URL is /{locale}/... and the middleware
 * redirects bare paths to the default locale.
 */
export const routing = defineRouting({
  locales: ["en","ar","zh"],
  defaultLocale: 'en',
  localePrefix: 'always',
});

export type Locale = (typeof routing.locales)[number];

/** RTL locales — drives <html dir>. */
export const RTL_LOCALES: string[] = ["ar"];
export function dirFor(locale: string): 'rtl' | 'ltr' {
  return RTL_LOCALES.includes(locale) ? 'rtl' : 'ltr';
}
