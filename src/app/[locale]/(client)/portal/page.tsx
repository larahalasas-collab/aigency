import { getTenantSession } from '@/lib/auth/tenant-session';
import { prisma } from '@/lib/db';
import { orgScope } from '@/lib/tenancy';
import { getPortalStrings } from '../strings';
import { PortalDashboard, type PortalItem } from '../PortalDashboard';

/**
 * /[locale]/portal, the client-role approval portal.
 *
 * Lists the content items the team has shared with this client
 * (Content.clientVisible = true), scoped to the client's own org, each with the
 * client's latest approval decision. The client can approve or request changes
 * (→ POST /api/portal/approvals, which writes a ContentApproval of type 'client').
 *
 * Access is gated in two layers: the middleware role-gate (authoritative,
 * `{ prefix: 'portal', allow: ['client','admin'] }` in src/lib/auth/role-gates.ts)
 * and the (client)/layout.tsx server guard. force-dynamic so the session check +
 * live data query run on every request.
 */
export const dynamic = 'force-dynamic';

function parseHashtags(json: string | null): string[] {
  if (!json) return [];
  try {
    const parsed = JSON.parse(json);
    return Array.isArray(parsed) ? parsed.map((t) => String(t)).filter(Boolean) : [];
  } catch {
    return [];
  }
}

async function loadItems(): Promise<{ items: PortalItem[]; email: string }> {
  const session = await getTenantSession();
  if (!session) return { items: [], email: '' };

  try {
    const contents = await prisma.content.findMany({
      where: orgScope(session, { clientVisible: true }),
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        title: true,
        body: true,
        stage: true,
        hashtagsJson: true,
        publications: { select: { platform: true } },
        approvals: {
          where: { type: 'client' },
          orderBy: { updatedAt: 'desc' },
          take: 1,
          select: { status: true, comment: true },
        },
      },
    });

    const items: PortalItem[] = contents.map((c) => {
      const latest = c.approvals[0];
      const status =
        latest?.status === 'approved' || latest?.status === 'changes_requested'
          ? latest.status
          : 'pending';
      // De-dupe platforms across the item's publications.
      const platforms = Array.from(new Set(c.publications.map((p) => p.platform))).filter(Boolean);
      return {
        id: c.id,
        title: c.title,
        body: c.body ?? null,
        stage: c.stage,
        hashtags: parseHashtags(c.hashtagsJson),
        platforms,
        status,
        comment: latest?.comment ?? null,
      };
    });

    return { items, email: session.email ?? '' };
  } catch (err) {
    // A read glitch must not 500 the portal, render the empty state instead.
    console.error('[portal] load failed:', err);
    return { items: [], email: session.email ?? '' };
  }
}

export default async function PortalPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = getPortalStrings(locale);
  const { items, email } = await loadItems();
  return <PortalDashboard t={t} email={email} locale={locale} items={items} />;
}
