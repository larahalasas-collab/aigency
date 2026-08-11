import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth/session';

/**
 * client-portal layout, server-side guard (defense in depth).
 *
 * The AUTHORITATIVE gate is the middleware (src/lib/auth/role-gates.ts must carry
 * `{ prefix: 'portal', allow: ['client', 'admin'] }`, registered by this module).
 * That blocks a wrong-role/anonymous request BEFORE any render so no data leaks in
 * the RSC payload. This layout guard is the belt-and-braces second check: it runs
 * on every request (force-dynamic) and redirects anyone who is not a client/admin
 * to the canonical login.
 */
export const dynamic = 'force-dynamic';

const ALLOWED_ROLES = ['client', 'admin'];

export default async function ClientPortalLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const session = await getSession();
  if (!session || !ALLOWED_ROLES.includes(session.role)) {
    redirect(`/${locale}/login`);
  }
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:px-8">{children}</div>
  );
}
