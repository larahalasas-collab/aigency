/**
 * Auto-assignment + reassignment helpers (server-only).
 *
 * Rule: when a lead reaches L2/L3 it is assigned to the ACTIVE sales rep with the
 * fewest OPEN leads (status not client/lost). When a rep is deactivated their
 * open leads are flagged `needsReassignment` for the manager's queue.
 */
import { prisma } from '@/lib/db';

const OPEN_STATUSES = ['new', 'engaging', 'negotiating', 'qualified'];

/** The active sales rep in an org with the fewest open leads, or null. */
export async function pickRepWithFewestOpenLeads(organizationId: string): Promise<string | null> {
  const reps = await prisma.user.findMany({
    where: { organizationId, role: 'sales', isActive: true },
    select: { id: true },
  });
  if (reps.length === 0) return null;

  let best: { id: string; count: number } | null = null;
  for (const rep of reps) {
    const count = await prisma.lead.count({
      where: { organizationId, assignedRepId: rep.id, status: { in: OPEN_STATUSES } },
    });
    if (!best || count < best.count) best = { id: rep.id, count };
  }
  return best?.id ?? null;
}

/**
 * Ensure a lead that is now L2/L3 has an ACTIVE assigned rep. Returns the repId
 * that should be set (may equal the current one), or null when no rep is free.
 * Only reassigns when currently unassigned or the current rep is inactive.
 */
export async function autoAssignForLevel(
  organizationId: string,
  level: string,
  currentRepId: string | null,
): Promise<{ assignedRepId: string | null; changed: boolean }> {
  if (level !== 'L2' && level !== 'L3') return { assignedRepId: currentRepId, changed: false };

  if (currentRepId) {
    const rep = await prisma.user.findFirst({
      where: { id: currentRepId, organizationId, isActive: true },
      select: { id: true },
    });
    if (rep) return { assignedRepId: currentRepId, changed: false };
  }

  const picked = await pickRepWithFewestOpenLeads(organizationId);
  if (!picked) return { assignedRepId: currentRepId, changed: false };
  return { assignedRepId: picked, changed: picked !== currentRepId };
}

/**
 * Move a deactivated rep's open leads into the manager reassignment queue.
 * Called when a user is deactivated.
 */
export async function queueLeadsForReassignment(organizationId: string, repId: string): Promise<number> {
  const res = await prisma.lead.updateMany({
    where: { organizationId, assignedRepId: repId, status: { in: OPEN_STATUSES } },
    data: { needsReassignment: true },
  });
  return res.count;
}
