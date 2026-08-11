/**
 * `/[locale]/[target]`, dynamic safety-net route (redirect-target validator).
 *
 * The workspace root (`src/app/[locale]/(app)/page.tsx`) redirects to
 * `/${locale}/${target}` where `target` is 'portal' (client role) or
 * 'dashboard' (staff). Both exist as STATIC routes, `(app)/dashboard` and
 * `(client)/portal`, and Next.js resolves static segments before dynamic
 * ones, so this page never shadows them (nor `admin` / `login`).
 *
 * What this route DOES catch is any other second segment (e.g. /en/typo),
 * which previously fell through to Next's built-in 404 silently in production.
 * Instead of a dead end, forward the visitor to the home their session role is
 * actually allowed to see, the same branch the workspace root performs:
 *   no session → login, client → portal, staff → dashboard.
 * Every one of those targets is a static route, so no redirect loop through
 * this dynamic segment is possible.
 *
 * `force-dynamic` for the same reason as the sibling (app) index page: the
 * session check must run per request, never from a cached anonymous render.
 */
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export default async function TargetFallbackPage({
  params,
}: {
  params: Promise<{ locale: string; target: string }>;
}) {
  const { locale } = await params;
  const session = await getSession();
  if (!session) {
    redirect(`/${locale}/login`);
  }
  // Mirror the workspace-root branch: a client-role user only ever sees
  // /portal; every staff role lands on /dashboard.
  const home = session.role === 'client' ? 'portal' : 'dashboard';
  redirect(`/${locale}/${home}`);
}
