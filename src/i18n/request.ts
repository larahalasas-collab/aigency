import { getRequestConfig } from 'next-intl/server';
import { routing } from './routing';

/**
 * Loads the messages for the active locale — factory i18n bundle.
 * Every `messages/<locale>.json` must exist (the bundle stamps one per locale).
 */
export default getRequestConfig(async ({ requestLocale }) => {
  let locale = await requestLocale;
  if (!locale || !routing.locales.includes(locale as never)) {
    locale = routing.defaultLocale;
  }
  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
