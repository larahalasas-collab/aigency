/**
 * Sales "Today" work queue, server component. Loads the signed-in rep's OPEN
 * leads (or ALL open leads when privileged), splits them into overdue / due
 * today / no-next-action buckets, and hands off to the client TodayQueue.
 */
import { prisma } from '@/lib/db';
import { loadAppContext } from '../_lib/context';
import { orgScope } from '@/lib/tenancy';
import { daysUntil } from '../_lib/format';
import { TodayQueue, type QueueLead } from './_components/TodayQueue';

export const dynamic = 'force-dynamic';

const OPEN = ['new', 'engaging', 'negotiating', 'qualified'];

export default async function SalesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const ctx = await loadAppContext(locale);

  const where = ctx.isPrivileged
    ? orgScope(ctx.session, { status: { in: OPEN } })
    : orgScope(ctx.session, { assignedRepId: ctx.session.userId, status: { in: OPEN } });

  const leads = await prisma.lead.findMany({
    where,
    select: {
      id: true,
      name: true,
      handle: true,
      platform: true,
      level: true,
      status: true,
      nextActionAt: true,
      lastTouchAt: true,
    },
    orderBy: { nextActionAt: 'asc' },
  });

  const rows: QueueLead[] = leads.map((l) => ({
    id: l.id,
    name: l.name,
    handle: l.handle,
    platform: l.platform,
    level: l.level,
    status: l.status,
    nextActionAt: l.nextActionAt ? l.nextActionAt.toISOString() : null,
    lastTouchAt: l.lastTouchAt ? l.lastTouchAt.toISOString() : null,
  }));

  const overdue = rows
    .filter((l) => l.nextActionAt !== null && (daysUntil(l.nextActionAt) ?? 0) < 0)
    .sort((a, b) => (daysUntil(a.nextActionAt) ?? 0) - (daysUntil(b.nextActionAt) ?? 0));
  const dueToday = rows.filter((l) => l.nextActionAt !== null && daysUntil(l.nextActionAt) === 0);
  const noNextAction = rows.filter((l) => l.nextActionAt === null);

  return (
    <TodayQueue
      locale={locale}
      overdue={overdue}
      dueToday={dueToday}
      noNextAction={noNextAction}
      myOpen={rows.length}
      myOverdue={overdue.length}
    />
  );
}
