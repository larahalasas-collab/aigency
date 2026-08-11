/**
 * Persistent site chrome config — stamped by the factory app-shell bundle from the
 * architect's page list. SiteHeader + SiteFooter read this so the nav is consistent
 * across every page. Edit the labels/order here (or via an iteration) — do NOT
 * hand-build a second nav inside a page.
 */
export const SITE_NAME = 'AI Gency';

/** Arabic brand name — chrome + <title> render THIS on /ar (empty → SITE_NAME). */
export const SITE_NAME_AR = '';

/** `labels` carries per-locale overrides — the chrome renders labels[locale] ?? label. */
export const NAV_ITEMS: Array<{ href: string; label: string; labels?: Record<string, string> }> = [{"href":"/","label":"Home","labels":{"ar":"الرئيسية"}}];

export const SITE_LOCALES: string[] = ["en","ar","zh"];
