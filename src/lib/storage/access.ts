/**
 * Access control for media operations.
 *
 * Bridges auth-lib (the signed-in session) and tenancy-lib (org enforcement):
 * a media op is allowed only when the current session belongs to the org that
 * owns the file. This is the "server-side access check on every file op" the
 * module contract requires — the route handlers call these before touching disk.
 */
import { getTenantSession } from '@/lib/auth/tenant-session';
import { authorize, type TenantSession } from '@/lib/tenancy';

/**
 * Roles permitted to UPLOAD / mutate media in their own organization. Read
 * access (streaming a file) is open to any member of the owning org.
 */
export const MEDIA_UPLOAD_ROLES = ['owner', 'admin', 'manager', 'content', 'sales'] as const;

/**
 * Resolve the current request's tenant session, or `null`.
 *
 * The signed session COOKIE only carries `userId`/`email`/`role` — it never
 * carries `organizationId` (session.ts is a locked bundle file). Reading the org
 * off the raw cookie therefore always yielded `undefined`, so every media op
 * failed closed. We now delegate to auth-lib's DB-backed `getTenantSession()`,
 * which resolves the org membership + active flag from the `User` row on every
 * request — the authoritative, un-spoofable source. Still FAILS CLOSED (returns
 * null → every op denied) for anonymous / no-org / deactivated / DB-error cases.
 */
export async function getMediaSession(): Promise<TenantSession | null> {
  return getTenantSession();
}

/**
 * Assert the session may READ media in `organizationId` (any member of the org).
 * Returns the narrowed session; throws `AuthorizationError` (401/403) otherwise.
 */
export function assertCanReadMedia(
  session: TenantSession | null,
  organizationId: string,
): TenantSession {
  return authorize(session, organizationId);
}

/**
 * Assert the session may UPLOAD media to its own organization. Returns the
 * narrowed session; throws `AuthorizationError` (401/403) otherwise.
 */
export function assertCanUploadMedia(session: TenantSession | null): TenantSession {
  return authorize(session, undefined, [...MEDIA_UPLOAD_ROLES]);
}
