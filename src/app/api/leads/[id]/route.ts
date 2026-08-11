/**
 * PATCH /api/leads/[id] — update a lead's level / status / deal fields / assignment.
 * Server-enforced rules:
 *  - status 'lost' REQUIRES a lostReason (rejected 400 otherwise).
 *  - reaching L2/L3 auto-assigns the least-loaded active sales rep.
 *  - sales role may only touch their own assigned leads.
 */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getTenantSession } from '@/lib/auth/tenant-session';
import { authorize, authErrorResponse, assertSameOrg } from '@/lib/tenancy';
import { autoAssignForLevel } from '@/lib/crm/assign';
import { LEAD_LEVELS, LEAD_STATUSES, CURRENCIES } from '@/lib/crm/constants';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getTenantSession();
    authorize(session, null, ['owner', 'admin', 'manager', 'sales']);
    const s = session!;
    const { id } = await params;

    const existing = await prisma.lead.findUnique({ where: { id } });
    const lead = assertSameOrg(s, existing);

    // Sales reps can only edit their own leads.
    if (s.role === 'sales' && lead.assignedRepId !== s.userId) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    const body = await request.json().catch(() => ({}));
    const data: Record<string, unknown> = {};

    const nextLevel = LEAD_LEVELS.includes(body.level) ? body.level : lead.level;
    if (LEAD_LEVELS.includes(body.level)) data.level = body.level;

    if (LEAD_STATUSES.includes(body.status)) {
      if (body.status === 'lost') {
        const reason = String(body.lostReason || '').trim();
        if (!reason) return NextResponse.json({ error: 'A lost reason is required' }, { status: 400 });
        data.lostReason = reason;
      }
      data.status = body.status;
      if (body.status !== 'lost') data.lostReason = null;
    }

    if ('service' in body) data.service = body.service ? String(body.service).trim() : null;
    if ('expectedValue' in body)
      data.expectedValue = typeof body.expectedValue === 'number' ? body.expectedValue : null;
    if (CURRENCIES.includes(body.currency)) data.currency = body.currency;
    if ('name' in body) data.name = body.name ? String(body.name).trim() : null;
    if ('summary' in body) data.summary = body.summary ? String(body.summary).trim() : null;
    if (body.contact && typeof body.contact === 'object')
      data.contactJson = Object.keys(body.contact).length ? JSON.stringify(body.contact) : null;

    // Managers may explicitly (re)assign; clears the reassignment flag.
    if ('assignedRepId' in body && s.role !== 'sales') {
      data.assignedRepId = body.assignedRepId || null;
      data.needsReassignment = false;
    }

    // Auto-assign on reaching L2/L3 (only if not being explicitly assigned above).
    if (!('assignedRepId' in data) && (nextLevel === 'L2' || nextLevel === 'L3')) {
      const { assignedRepId, changed } = await autoAssignForLevel(
        s.organizationId,
        nextLevel,
        lead.assignedRepId,
      );
      if (changed) {
        data.assignedRepId = assignedRepId;
        data.needsReassignment = false;
      }
    }

    const updated = await prisma.lead.update({ where: { id }, data });
    return NextResponse.json({ ok: true, lead: updated });
  } catch (err) {
    if (err && typeof err === 'object' && 'status' in err) return authErrorResponse(err);
    console.error('[leads:update] failed:', err);
    return NextResponse.json({ error: 'Could not update the lead' }, { status: 400 });
  }
}
