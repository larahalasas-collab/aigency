/**
 * Tenancy types — the multi-tenant primitives every server route relies on.
 *
 * These are intentionally STRUCTURAL: anything the auth layer produces that
 * carries `userId`, `role`, and `organizationId` satisfies `TenantSession`, so
 * this module stays decoupled from the exact shape auth-lib exports (its
 * `SessionData` gains `organizationId`/`isActive` when the org-scoped auth lands).
 */

/**
 * The session fields tenancy enforcement needs. A caller may pass a richer
 * session object (e.g. auth-lib's `SessionData`) — extra fields are ignored.
 */
export interface TenantSession {
  /** The signed-in user's id. */
  userId: string;
  /** The user's role string (SQLite has no enums): owner|manager|content|sales|client|admin. */
  role: string;
  /** The tenant this session belongs to. ALL data access is scoped to this id. */
  organizationId: string;
  /** Optional — present on richer sessions. When explicitly `false`, access is denied. */
  isActive?: boolean;
  /** Optional convenience fields carried by some sessions. */
  email?: string;
}

/** An organization-like value accepted by plan-limit checks. */
export interface OrgLike {
  id: string;
  /** Billing plan slug — `free` when unset. Stripe-ready. */
  plan?: string | null;
}

/** Roles that own/administer a tenant (broad write access). Not enforced here — a guide for callers. */
export const PRIVILEGED_ROLES = ['owner', 'admin', 'manager'] as const;
