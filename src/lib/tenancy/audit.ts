/**
 * Audit logger — writes org-scoped `Event` rows.
 *
 * `logEvent()` records who did what, in which tenant. It is intentionally
 * FIRE-AND-FORGET and NEVER THROWS: an audit write failing (missing table on a
 * cold DB, a transient lock) must never turn a successful business action into a
 * 500. On failure it `console.error`s and returns — the caller's response is
 * unaffected. Prefer `await logEvent(...)` so the row is written before the
 * response, but a rejected promise can never bubble.
 *
 * Expected `Event` model (owned by prisma-setup):
 *   model Event {
 *     id             String   @id @default(cuid())
 *     organizationId String                 // tenant scope — indexed
 *     userId         String?                // actor, null for system events
 *     type           String                 // e.g. 'auth.login', 'content.create'
 *     metadata       String?                // JSON-encoded details (SQLite has no Json)
 *     createdAt      DateTime @default(now())
 *   }
 * If the real column names differ, this helper degrades quietly (no row, logged
 * error) rather than breaking the request — integration reconciles the shape.
 */
import { prisma } from '@/lib/db';
import type { TenantSession } from './types';

export interface LogEventInput {
  /** Tenant the event belongs to. Required — audit rows are always org-scoped. */
  organizationId: string;
  /** The event type/name, e.g. 'auth.login', 'lead.create', 'user.deactivate'. */
  type: string;
  /** The acting user's id, or null/undefined for a system-generated event. */
  userId?: string | null;
  /** Arbitrary structured details — serialized to JSON for the `metadata` column. */
  metadata?: Record<string, unknown> | null;
}

/** Minimal shape of the Prisma `Event` delegate — accessed defensively so this
 * file type-checks even before prisma-setup's generated client includes it. */
type EventDelegate = { create(args: { data: Record<string, unknown> }): Promise<unknown> };

function eventDelegate(): EventDelegate | null {
  const client = prisma as unknown as { event?: EventDelegate };
  return client.event ?? null;
}

/**
 * Persist one audit event. Resolves whether or not the write succeeded — errors
 * are swallowed (and logged), so this can never break the calling route.
 */
export async function logEvent(input: LogEventInput): Promise<void> {
  if (!input.organizationId || !input.type) {
    console.error('[audit] logEvent called without organizationId/type — skipped');
    return;
  }
  try {
    const delegate = eventDelegate();
    if (!delegate) {
      console.error('[audit] Event model unavailable — event not recorded:', input.type);
      return;
    }
    await delegate.create({
      data: {
        organizationId: input.organizationId,
        userId: input.userId ?? null,
        type: input.type,
        metadata: input.metadata != null ? JSON.stringify(input.metadata) : null,
      },
    });
  } catch (err) {
    // Non-fatal: an audit failure must not fail the business action.
    console.error('[audit] logEvent persist failed:', err);
  }
}

/**
 * Convenience: log an event scoped to the current session — organizationId and
 * userId are taken from the session, so a caller can't accidentally attribute an
 * event to another tenant.
 */
export async function logEventForSession(
  session: TenantSession,
  type: string,
  metadata?: Record<string, unknown> | null,
): Promise<void> {
  return logEvent({
    organizationId: session.organizationId,
    userId: session.userId,
    type,
    metadata: metadata ?? null,
  });
}
