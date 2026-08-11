/**
 * Campaigns, server component. Loads org-scoped campaigns (with their recent
 * spend + the publication they promote), the published publications that can be
 * promoted, and this month's total spend (for the org monthly-cap meter), then
 * hands off to the client CampaignsView. Cap + approval enforcement is
 * server-side (see /api/campaigns/*); the UI only surfaces the 409 responses.
 */
import { prisma } from '@/lib/db';
import { loadAppContext } from '../_lib/context';
import { orgScope } from '@/lib/tenancy';
import { CampaignsView } from './_components/CampaignsView';

export const dynamic = 'force-dynamic';

function monthStart(): Date {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

export default async function CampaignsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const ctx = await loadAppContext(locale);

  const [campaigns, publications, spendAgg] = await Promise.all([
    prisma.campaign.findMany({
      where: orgScope(ctx.session),
      orderBy: { createdAt: 'desc' },
      include: {
        publication: { include: { content: { select: { title: true } } } },
        spendEntries: { orderBy: { createdAt: 'desc' }, take: 5 },
      },
    }),
    prisma.publication.findMany({
      where: orgScope(ctx.session, { status: 'published' }),
      include: { content: { select: { title: true } } },
      take: 100,
    }),
    prisma.spendEntry.aggregate({
      where: orgScope(ctx.session, { createdAt: { gte: monthStart() } }),
      _sum: { amount: true },
    }),
  ]);

  const rows = campaigns.map((c) => ({
    id: c.id,
    name: c.name,
    budget: c.budget,
    currency: c.currency,
    status: c.status,
    spentAmount: c.spentAmount,
    approvedById: c.approvedById,
    publicationLabel: c.publication?.content
      ? `${c.publication.content.title} · ${c.publication.platform}`
      : '-',
    recentSpend: c.spendEntries.map((e) => ({
      amount: e.amount,
      note: e.note,
      createdAt: e.createdAt.toISOString(),
    })),
  }));

  return (
    <CampaignsView
      locale={locale}
      campaigns={rows}
      publications={publications.map((p) => ({
        id: p.id,
        label: `${p.content?.title ?? p.trackingSlug} · ${p.platform}`,
      }))}
      monthSpend={spendAgg._sum.amount ?? 0}
      org={{
        monthlyCap: ctx.org.monthlyCap,
        monthlyCapCurrency: ctx.org.monthlyCapCurrency,
        spendApprovalThreshold: ctx.org.spendApprovalThreshold,
      }}
      canManage={ctx.isPrivileged}
    />
  );
}
