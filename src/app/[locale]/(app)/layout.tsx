/**
 * (app) group layout, the authenticated workspace shell.
 *
 * Auth-guards EVERY module page: an anonymous visitor is redirected to the
 * locale login before any page renders. `force-dynamic` guarantees the session
 * check runs per request (never a cached anonymous 200). These placeholder pages
 * render NO user data, so a layout guard is sufficient here; when a module later
 * renders real org-scoped data it should ALSO be gated in the middleware
 * (src/lib/auth/role-gates.ts), the authoritative pre-render gate.
 *
 * The persistent chrome (SiteHeader/SiteFooter) is provided by the parent
 * [locale] layout (app-shell bundle); this layout only adds the in-app module
 * navigation around the page content.
 */
import type { ReactNode } from 'react';
import { requireAuth } from '@/lib/auth/require-admin';
import { AppNav } from './_components/AppNav';

export const dynamic = 'force-dynamic';

export default async function AppLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  await requireAuth(`/${locale}/login`);

  return <AppNav locale={locale}>{children}</AppNav>;
}
