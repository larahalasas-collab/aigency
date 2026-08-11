/**
 * Server-side auth guards — factory auth bundle.
 * Use at the top of any protected Server Component / layout / Route Handler.
 *
 * IMPORTANT: a page (or layout) that calls these MUST be dynamic so the session
 * check runs on every request. Add `export const dynamic = 'force-dynamic';` to
 * the protected page/layout — otherwise Next can statically prerender it and the
 * guard never runs (anonymous visitors get a cached 200 instead of the login
 * redirect).
 */
import { redirect } from 'next/navigation';
import { getSession, type SessionData } from './session';

/**
 * Require ANY signed-in user. Redirects to the login page when absent.
 * Put this in a protected segment's `layout.tsx` to guard all its pages at once.
 */
export async function requireAuth(loginPath = '/en/login'): Promise<SessionData> {
  const session = await getSession();
  if (!session) redirect(loginPath);
  return session;
}

/** Require an admin (role === 'admin'). Redirects non-admins to the login page. */
export async function requireAdmin(loginPath = '/en/login'): Promise<SessionData> {
  const session = await getSession();
  if (!session || session.role !== 'admin') redirect(loginPath);
  return session;
}
