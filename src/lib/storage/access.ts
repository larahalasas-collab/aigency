/**
 * Access control for media operations.
 *
 * Bridges auth-lib (the signed-in session) and tenancy-lib (org enforcement):
 * a media op is allowed only when the current session belongs to the org that
 * owns the file. This is the "server-side access check on every file op" the
 * module contract requires — the route handlers call these before touching disk.
 */
import { getSession } from '@/lib/auth/session';
import { authorize, type TenantSession } from '@/lib/tenancy';

/**
 * Roles permitted to UPLOAD / mutate media in their own organization. Read
 * access (streaming a file) is open to any member of the owning org.
 */
export const MEDIA_UPLOAD_ROLES = ['owner', 'admin', 'manager', 'content', 'sales'] as const;

/**
 * Resolve the current request's tenant session, or `null`.
 *
 * auth-lib's `SessionData` gains `organizationId` when org-scoped auth lands; we
 * read it structurally so this module stays decoupled. When the session carries
 * no org yet, we FAIL CLOSED (return null → every op is denied) rather than leak
 * one tenant's media to another.
 */
export async function getMediaSession(): Promise<TenantSession | null> {
  const s = await getSession();
  if (!s) return null;
  const extra = s as { organizationId?: string | null; isActive?: boolean };
  const organizationId = extra.organizationId ?? undefined;
  if (!organizationId) return null;
  return {
    userId: s.userId,
    role: s.role,
    organizationId,
    email: s.email,
    isActive: extra.isActive,
  };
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
