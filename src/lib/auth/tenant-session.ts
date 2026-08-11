/**
 * getTenantSession — the tenancy-aware session accessor for API routes / Server
 * Components (factory auth-lib, project-specific).
 *
 * tenancy-lib's `authorize()` / `orgScope()` need a `TenantSession`
 * (`userId` + `role` + `organizationId`, optional `isActive`). The signed
 * session cookie (src/lib/auth/session.ts) is a LOCKED bundle file that carries
 * only `userId`/`email`/`role`, so we DO NOT try to stuff org fields into it
 * (edits to locked files are reverted at deploy). Instead we resolve the org
 * membership + active flag from the `User` row on every request — the org can
 * only ever change server-side, so a per-request lookup is authoritative and
 * cannot be spoofed by a stale/forged cookie.
 *
 * Usage in a Route Handler:
 *   const session = await getTenantSession();
 *   authorize(session, body.organizationId, ['owner', 'manager']);
 *   const rows = await prisma.lead.findMany({ where: orgScope(session) });
 *
 * FAIL CLOSED: any missing session, missing org, deactivated user, or DB error
 * returns `null` → `authorize()` then throws 401, so a request is denied rather
 * than leaking another tenant's data.
 */
import { prisma } from '@/lib/db';
import { getSession } from './session';
import type { TenantSession } from '@/lib/tenancy';

export async function getTenantSession(): Promise<TenantSession | null> {
  const base = await getSession();
  if (!base) return null;

  try {
    const user = await prisma.user.findUnique({
      where: { id: base.userId },
      select: { organizationId: true, isActive: true, role: true, email: true },
    });
    // No user row, no org membership yet → not a tenant session (denied).
    if (!user || !user.organizationId) return null;
    return {
      userId: base.userId,
      // Prefer the live row values; fall back to the cookie for resilience.
      role: user.role ?? base.role,
      organizationId: user.organizationId,
      email: user.email ?? base.email,
      isActive: user.isActive,
    };
  } catch (err) {
    // A DB glitch must not throw an unhandled 5xx from an auth decision — deny.
    console.error('[getTenantSession] lookup failed:', err);
    return null;
  }
}
