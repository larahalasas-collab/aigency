/**
 * Authorization gate — REQUIRED on every mutating route.
 *
 * `authorize()` is the single choke-point that answers: "is THIS session allowed
 * to act on THIS organization with THIS role?". It NEVER trusts a client-supplied
 * organizationId — the caller passes the org the request targets (e.g. a path or
 * body value) and authorize() rejects it unless it matches the session's own
 * organizationId. Scope always flows from the session, never the wire.
 *
 * Usage in a Route Handler:
 *   try {
 *     const session = await getTenantSession();          // from auth-lib
 *     authorize(session, body.organizationId, ['owner', 'manager']);
 *     // ...mutate, always via orgScope() helpers...
 *   } catch (err) {
 *     return authErrorResponse(err);
 *   }
 */
import { NextResponse } from 'next/server';
import type { TenantSession } from './types';

/** Thrown by authorize() when a request is not permitted. Carries an HTTP status. */
export class AuthorizationError extends Error {
  readonly status: number;
  constructor(message: string, status = 403) {
    super(message);
    this.name = 'AuthorizationError';
    this.status = status;
  }
}

export interface AuthorizeOptions {
  /**
   * The organization the request claims to target (from path/body). When
   * provided it MUST equal the session's organizationId or access is denied.
   * Omit to authorize against the session's own org only.
   */
  orgId?: string | null;
  /** One role or a set of allowed roles. Omit to allow any authenticated member. */
  roles?: string | string[];
}

/**
 * Assert the session may act on the target org with an allowed role.
 * Returns the (narrowed) session on success; throws `AuthorizationError` otherwise.
 *
 * Positional form matches the module contract `authorize(session, orgId, role)`,
 * but both `orgId` and `role` are optional.
 */
export function authorize(
  session: TenantSession | null | undefined,
  orgId?: string | null,
  roles?: string | string[],
): TenantSession {
  if (!session || !session.userId || !session.organizationId) {
    throw new AuthorizationError('Not authenticated', 401);
  }
  // A deactivated user keeps a valid cookie until it expires — reject server-side.
  if (session.isActive === false) {
    throw new AuthorizationError('Account is inactive', 403);
  }
  // Never trust a client-supplied orgId: it must match the session's own tenant.
  if (orgId != null && orgId !== session.organizationId) {
    throw new AuthorizationError('Cross-organization access denied', 403);
  }
  if (roles != null) {
    const allowed = Array.isArray(roles) ? roles : [roles];
    if (allowed.length > 0 && !allowed.includes(session.role)) {
      throw new AuthorizationError('Insufficient permissions', 403);
    }
  }
  return session;
}

/** Options-object variant for readability at call sites with many params. */
export function authorizeWith(
  session: TenantSession | null | undefined,
  options: AuthorizeOptions = {},
): TenantSession {
  return authorize(session, options.orgId ?? undefined, options.roles);
}

/** Boolean variant — never throws. Handy for conditional UI/logic branches. */
export function canAccess(
  session: TenantSession | null | undefined,
  orgId?: string | null,
  roles?: string | string[],
): boolean {
  try {
    authorize(session, orgId, roles);
    return true;
  } catch {
    return false;
  }
}

/**
 * Turn any thrown error into a JSON NextResponse. AuthorizationError keeps its
 * status (401/403); anything else degrades to a safe 403 (never a 5xx from an
 * auth decision). Use in a route's catch block.
 */
export function authErrorResponse(err: unknown): NextResponse {
  if (err instanceof AuthorizationError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
}
