/**
 * Leads (CRM) list, server component. Loads org-scoped leads (sales reps see
 * only their own, RLS), the team reps for the assignment filter, and the
 * publications for the source picker, then hands off to the client LeadsView.
 */
import { getTranslations } from 'next-intl/server';
import { prisma } from '@/lib/db';
import { loadAppContext, leadVisibilityWhere } from '../_lib/context';
import { orgScope } from '@/lib/tenancy';
import { LeadsView } from './_components/LeadsView';

export const dynamic = 'force-dynamic';

export default async function LeadsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const ctx = await loadAppContext(locale);
  const t = await getTranslations('app.ui');

  const leads = await prisma.lead.findMany({
    where: orgScope(ctx.session, leadVisibilityWhere(ctx)),
    orderBy: [{ needsReassignment: 'desc' }, { updatedAt: 'desc' }],
    include: { assignedRep: { select: { id: true, name: true, email: true } } },
  });

  const [publications, reps] = await Promise.all([
    prisma.publication.findMany({
      where: orgScope(ctx.session),
      select: { id: true, platform: true, trackingSlug: true, content: { select: { title: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
    prisma.user.findMany({
      where: orgScope(ctx.session, { role: 'sales' }),
      select: { id: true, name: true, email: true, isActive: true },
    }),
  ]);

  const rows = leads.map((l) => ({
    id: l.id,
    platform: l.platform,
    handle: l.handle,
    name: l.name,
    level: l.level,
    status: l.status,
    source: l.source,
    contactJson: l.contactJson,
    service: l.service,
    expectedValue: l.expectedValue,
    currency: l.currency,
    nextActionAt: l.nextActionAt ? l.nextActionAt.toISOString() : null,
    lastTouchAt: l.lastTouchAt ? l.lastTouchAt.toISOString() : null,
    needsReassignment: l.needsReassignment,
    assignedRepId: l.assignedRepId,
    assignedRepName: l.assignedRep?.name ?? l.assignedRep?.email ?? null,
  }));

  return (
    <LeadsView
      locale={locale}
      rows={rows}
      reps={reps.map((r) => ({ id: r.id, name: r.name ?? r.email, isActive: r.isActive }))}
      publications={publications.map((p) => ({
        id: p.id,
        label: `${p.content?.title ?? p.trackingSlug} · ${p.platform}`,
      }))}
      canManage={ctx.isPrivileged}
      isSales={ctx.isSales}
      onlyMineNote={ctx.isSales ? t('leads.onlyMine') : null}
    />
  );
}
