/**
 * The content officer's reply inbox. Server component: loads org-scoped inbound
 * messages the server already triaged, split into three views (to-reply /
 * needs-review / filtered). Replies are AI-drafted but human-approved, the agent
 * NEVER auto-sends; only an approved finalReply is pulled and sent on the device.
 */
import { prisma } from '@/lib/db';
import { orgScope } from '@/lib/tenancy';
import { loadAppContext } from '../_lib/context';
import { InboxView, type InboxRow } from './_components/InboxView';

export const dynamic = 'force-dynamic';

const REPLY_ROLES = new Set(['owner', 'admin', 'manager', 'content']);

export default async function InboxPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const ctx = await loadAppContext(locale);

  // Any signed-in team member may open the page; only reply roles can act.
  const canManage = REPLY_ROLES.has(ctx.session.role);

  const messages = await prisma.inboundMessage.findMany({
    where: orgScope(ctx.session, {
      OR: [{ status: 'drafted' }, { status: 'filtered' }, { needsReview: true }],
    }),
    orderBy: { createdAt: 'desc' },
    take: 200,
  });

  const rows: InboxRow[] = messages.map((m) => ({
    id: m.id,
    platform: m.platform,
    authorHandle: m.authorHandle,
    text: m.text,
    category: m.category,
    isCompany: m.isCompany,
    worthLogging: m.worthLogging,
    worthReply: m.worthReply,
    triageConfidence: m.triageConfidence,
    triageReason: m.triageReason,
    needsReview: m.needsReview,
    aiReply: m.aiReply,
    finalReply: m.finalReply,
    status: m.status,
    leadLevel: m.leadLevel,
    createdAt: m.createdAt.toISOString(),
  }));

  return <InboxView rows={rows} locale={locale} canManage={canManage} />;
}
