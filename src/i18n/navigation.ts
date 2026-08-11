import { createNavigation } from 'next-intl/navigation';
import { routing } from './routing';

/**
 * Locale-aware navigation helpers — factory i18n bundle.
 * ALWAYS import Link / useRouter / usePathname / redirect from HERE, never from
 * next/link or next/navigation, and write LOCALE-RELATIVE hrefs ("/", "/menu").
 * The locale is injected automatically — never hardcode it in an href.
 */
export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing);
