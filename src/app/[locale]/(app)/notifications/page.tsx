/**
 * Notifications inbox, server component. Loads the signed-in user's own +
 * org-broadcast notifications (newest first), maps to plain rows, and hands
 * off to the client NotificationsList (mark-read actions hit /api/notifications).
 */
import { prisma } from '@/lib/db';
import { loadAppContext } from '../_lib/context';
import { orgScope } from '@/lib/tenancy';
import { NotificationsList, type NotificationRow } from './_components/NotificationsList';

export const dynamic = 'force-dynamic';

export default async function NotificationsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const ctx = await loadAppContext(locale);

  const notifications = await prisma.notification.findMany({
    where: orgScope(ctx.session, {
      OR: [{ userId: ctx.session.userId }, { userId: null }],
    }),
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  const rows: NotificationRow[] = notifications.map((n) => ({
    id: n.id,
    type: n.type,
    title: n.title,
    body: n.body,
    readAt: n.readAt ? n.readAt.toISOString() : null,
    createdAt: n.createdAt.toISOString(),
    entityType: n.entityType,
    entityId: n.entityId,
  }));

  return <NotificationsList locale={locale} rows={rows} />;
}
