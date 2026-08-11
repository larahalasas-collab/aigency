/**
 * Org-scoping helpers — the ONLY sanctioned way to build a Prisma `where` or
 * create `data` for a tenant table.
 *
 * Every tenant table in the schema carries `organizationId`. A query that
 * forgets to filter by it leaks another tenant's rows; a create that forgets to
 * set it writes an orphan row. These helpers make the correct thing the easy
 * thing: pass the session, get a clause with `organizationId` stamped from the
 * session (NEVER from client input).
 *
 *   const items = await prisma.content.findMany({
 *     where: orgScope(session, { status: 'draft' }),
 *   });
 *   await prisma.content.create({ data: orgScopeData(session, { title }) });
 */
import type { TenantSession } from './types';

function requireOrgId(session: TenantSession | null | undefined): string {
  const orgId = session?.organizationId;
  if (!orgId) {
    // A programming error — org-scoping was attempted without a valid session.
    // authorize() should have run first; fail loud rather than leak all tenants.
    throw new Error('orgScope: session has no organizationId (authorize() first)');
  }
  return orgId;
}

/**
 * Merge the session's organizationId into a Prisma `where` clause.
 * Any `organizationId` already present in `where` is OVERWRITTEN with the
 * session's — a client can never widen the scope past their own tenant.
 */
export function orgScope<T extends Record<string, unknown>>(
  session: TenantSession | null | undefined,
  where?: T,
): T & { organizationId: string } {
  return { ...(where ?? ({} as T)), organizationId: requireOrgId(session) };
}

/**
 * Merge the session's organizationId into a Prisma create/update `data` object.
 * Same guarantee as `orgScope`: the org is forced to the session's.
 */
export function orgScopeData<T extends Record<string, unknown>>(
  session: TenantSession | null | undefined,
  data: T,
): T & { organizationId: string } {
  return { ...data, organizationId: requireOrgId(session) };
}

/**
 * Assert a fetched/target row belongs to the session's org. Use after a
 * findUnique by a global id (e.g. a cuid from the URL) that isn't itself
 * org-filtered, before returning or mutating it.
 * Returns the row (narrowed non-null) or throws.
 */
export function assertSameOrg<T extends { organizationId?: string | null }>(
  session: TenantSession | null | undefined,
  row: T | null | undefined,
): T {
  const orgId = requireOrgId(session);
  if (!row || row.organizationId !== orgId) {
    // Same response whether the row is missing or belongs to another tenant —
    // don't reveal that an id exists in a different org.
    throw new OrgScopeError('Not found');
  }
  return row;
}

/** Thrown when a row does not belong to the session's organization. */
export class OrgScopeError extends Error {
  readonly status = 404;
  constructor(message = 'Not found') {
    super(message);
    this.name = 'OrgScopeError';
  }
}

/** Read the session's organizationId, throwing if absent. Convenience accessor. */
export function currentOrgId(session: TenantSession | null | undefined): string {
  return requireOrgId(session);
}
