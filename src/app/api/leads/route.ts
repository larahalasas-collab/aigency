/**
 * POST /api/leads — create a lead (manual entry, source MANDATORY).
 * Auto-assigns to the least-loaded active sales rep when level is L2/L3.
 */
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getTenantSession } from '@/lib/auth/tenant-session';
import { authorize, authErrorResponse, orgScopeData } from '@/lib/tenancy';
import { autoAssignForLevel } from '@/lib/crm/assign';
import { SOURCE_TYPES, LEAD_LEVELS, LEAD_STATUSES, PLATFORMS, CURRENCIES } from '@/lib/crm/constants';

export async function POST(request: Request) {
  try {
    const session = await getTenantSession();
    authorize(session, null, ['owner', 'admin', 'manager', 'sales']);
    const s = session!;

    const body = await request.json().catch(() => ({}));
    const platform = String(body.platform || '').trim();
    const handle = String(body.handle || '').trim();
    const source = String(body.source || '').trim();

    if (!platform || !PLATFORMS.includes(platform as never)) {
      return NextResponse.json({ error: 'A valid platform is required' }, { status: 400 });
    }
    if (!handle) return NextResponse.json({ error: 'Handle is required' }, { status: 400 });
    if (!source || !SOURCE_TYPES.includes(source as never)) {
      return NextResponse.json({ error: 'Source is required' }, { status: 400 });
    }

    const level = LEAD_LEVELS.includes(body.level) ? body.level : 'L0';
    const status = LEAD_STATUSES.includes(body.status) ? body.status : 'new';
    const currency = CURRENCIES.includes(body.currency) ? body.currency : null;
    const contactJson =
      body.contact && typeof body.contact === 'object' && Object.keys(body.contact).length
        ? JSON.stringify(body.contact)
        : null;

    // Resolve assignment for L2/L3.
    const { assignedRepId } = await autoAssignForLevel(s.organizationId, level, null);

    const lead = await prisma.lead.create({
      data: orgScopeData(s, {
        platform,
        handle,
        name: body.name ? String(body.name).trim() : null,
        contactJson,
        summary: body.summary ? String(body.summary).trim() : null,
        level,
        status,
        source,
        sourcePublicationId: source === 'publication' && body.sourcePublicationId ? String(body.sourcePublicationId) : null,
        sourceCampaignId: source === 'campaign' && body.sourceCampaignId ? String(body.sourceCampaignId) : null,
        service: body.service ? String(body.service).trim() : null,
        expectedValue: typeof body.expectedValue === 'number' ? body.expectedValue : null,
        currency,
        assignedRepId,
      }),
    });

    return NextResponse.json({ ok: true, lead }, { status: 201 });
  } catch (err) {
    if (err && typeof err === 'object' && 'status' in err) return authErrorResponse(err);
    console.error('[leads:create] failed:', err);
    return NextResponse.json({ error: 'Could not create the lead' }, { status: 400 });
  }
}
