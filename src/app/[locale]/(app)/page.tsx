/**
 * Workspace root (`/[locale]`), role-aware landing for signed-in users.
 *
 * The (app) layout has already required auth, so reaching here means the user is
 * authenticated; anonymous visitors were redirected to login by the layout.
 *
 * Defense in depth for the "logged in then kicked out" bug: the middleware gates
 * every staff module (incl. /dashboard) to STAFF_ROLES only. A `client`-role
 * session sent to /dashboard would be bounced straight back to /login by that
 * gate. So we branch on the session role here, staff → /dashboard, client →
 * /portal (the one area a client is allowed), instead of hardcoding /dashboard.
 *
 * Guarantees "/" resolves to rendered HTML (factory contract Rule 2).
 */
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export default async function WorkspaceRootPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const session = await getSession();
  // A client-role user only ever sees /portal; everyone else (staff) → dashboard.
  const target = session?.role === 'client' ? 'portal' : 'dashboard';
  redirect(`/${locale}/${target}`);
}
