/**
 * Channel-agnostic notification creation (server-only).
 *
 * All notifications flow through here so the in-app bell, the (future) email
 * digest Edge Function, and a later WhatsApp Cloud API sender share ONE table.
 * `channel` defaults to in_app; an email/WhatsApp sender can pick up unsent rows.
 * Never throws to the caller — a notification failure must not break the action
 * that triggered it (degrade gracefully).
 */
import { prisma } from '@/lib/db';

export type NotificationType =
  | 'overdue_digest'
  | 'stale_escalation'
  | 'approval_request'
  | 'publish_due'
  | 'reassignment';

export interface NotifyInput {
  organizationId: string;
  userId?: string | null;
  type: NotificationType;
  title: string;
  body?: string;
  entityType?: string;
  entityId?: string;
  channel?: 'in_app' | 'email' | 'whatsapp';
}

export async function notify(input: NotifyInput): Promise<void> {
  try {
    await prisma.notification.create({
      data: {
        organizationId: input.organizationId,
        userId: input.userId ?? null,
        type: input.type,
        channel: input.channel ?? 'in_app',
        title: input.title,
        body: input.body ?? null,
        entityType: input.entityType ?? null,
        entityId: input.entityId ?? null,
      },
    });
  } catch (err) {
    console.error('[notify] failed to create notification:', err);
  }
}

/** Notify all managers/owners in an org (userId-scoped rows, one per manager). */
export async function notifyManagers(
  organizationId: string,
  input: Omit<NotifyInput, 'organizationId' | 'userId'>,
): Promise<void> {
  try {
    const managers = await prisma.user.findMany({
      where: { organizationId, role: { in: ['owner', 'manager', 'admin'] }, isActive: true },
      select: { id: true },
    });
    await Promise.all(
      managers.map((m) => notify({ ...input, organizationId, userId: m.id })),
    );
  } catch (err) {
    console.error('[notifyManagers] failed:', err);
  }
}
