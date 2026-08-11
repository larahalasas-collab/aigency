/**
 * Lead detail, server component. Full touch history, level/status editing,
 * deal fields, and a wa.me action. Sales reps can only open their own leads (RLS).
 */
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { loadAppContext } from '../../_lib/context';
import { LeadDetail } from './LeadDetail';

export const dynamic = 'force-dynamic';

export default async function LeadDetailPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  const ctx = await loadAppContext(locale);

  const lead = await prisma.lead.findUnique({
    where: { id },
    include: {
      assignedRep: { select: { id: true, name: true, email: true } },
      touches: {
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { name: true, email: true } } },
      },
    },
  });

  if (!lead || lead.organizationId !== ctx.session.organizationId) notFound();
  if (ctx.isSales && lead.assignedRepId !== ctx.session.userId) notFound();

  const reps = ctx.isPrivileged
    ? (await prisma.user.findMany({
        where: { organizationId: ctx.org.id, role: 'sales', isActive: true },
        select: { id: true, name: true, email: true },
      })).map((r) => ({ id: r.id, name: r.name ?? r.email }))
    : [];

  return (
    <LeadDetail
      locale={locale}
      canManage={ctx.isPrivileged}
      reps={reps}
      repName={ctx.session.email}
      lead={{
        id: lead.id,
        platform: lead.platform,
        handle: lead.handle,
        name: lead.name,
        summary: lead.summary,
        contactJson: lead.contactJson,
        level: lead.level,
        status: lead.status,
        lostReason: lead.lostReason,
        source: lead.source,
        service: lead.service,
        expectedValue: lead.expectedValue,
        currency: lead.currency,
        assignedRepId: lead.assignedRepId,
        assignedRepName: lead.assignedRep?.name ?? lead.assignedRep?.email ?? null,
        needsReassignment: lead.needsReassignment,
        nextActionAt: lead.nextActionAt ? lead.nextActionAt.toISOString() : null,
        lastTouchAt: lead.lastTouchAt ? lead.lastTouchAt.toISOString() : null,
      }}
      touches={lead.touches.map((tch) => ({
        id: tch.id,
        channel: tch.channel,
        direction: tch.direction,
        message: tch.message,
        note: tch.note,
        userName: tch.user?.name ?? tch.user?.email ?? null,
        createdAt: tch.createdAt.toISOString(),
        nextActionAt: tch.nextActionAt ? tch.nextActionAt.toISOString() : null,
      }))}
    />
  );
}
