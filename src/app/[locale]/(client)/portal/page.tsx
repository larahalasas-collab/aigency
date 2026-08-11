import { getSession } from '@/lib/auth/session';
import { getPortalStrings } from '../strings';
import { PortalDashboard } from '../PortalDashboard';

/**
 * /[locale]/portal, client-role approval portal (placeholder).
 *
 * Access is gated in two layers: the middleware role-gate (authoritative,
 * `{ prefix: 'portal', allow: ['client','admin'] }` in src/lib/auth/role-gates.ts)
 * and the (client)/layout.tsx server guard. force-dynamic so the session check
 * runs on every request.
 */
export const dynamic = 'force-dynamic';

export default async function PortalPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const session = await getSession();
  const t = getPortalStrings(locale);
  return <PortalDashboard t={t} email={session?.email ?? ''} locale={locale} />;
}
