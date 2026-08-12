/**
 * Agent registry surface, the team roster, a recent-runs log, and the platform
 * accounts, all org-scoped. A team of specialized agents, each a row with its own
 * mission/host/status tuned on its own scope; every execution is logged to
 * AgentRun (how each agent's development scope is measured). Management actions
 * (pause/resume) are gated to manager+ roles.
 */
import { prisma } from '@/lib/db';
import { orgScope } from '@/lib/tenancy';
import { loadAppContext } from '../_lib/context';
import { AgentsView, type AgentRow, type RunRow, type AccountRow } from './_components/AgentsView';

export const dynamic = 'force-dynamic';

const MANAGE_ROLES = new Set(['owner', 'admin', 'manager']);

export default async function AgentsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const ctx = await loadAppContext(locale);
  const canManage = MANAGE_ROLES.has(ctx.session.role);

  const [agents, runs, accounts] = await Promise.all([
    prisma.agent.findMany({
      where: orgScope(ctx.session),
      orderBy: { createdAt: 'asc' },
    }),
    prisma.agentRun.findMany({
      where: orgScope(ctx.session),
      orderBy: { startedAt: 'desc' },
      take: 25,
    }),
    prisma.platformAccount.findMany({
      where: orgScope(ctx.session),
      orderBy: { platform: 'asc' },
    }),
  ]);

  const agentRows: AgentRow[] = agents.map((a) => ({
    id: a.id,
    key: a.key,
    name: a.name,
    mission: a.mission,
    host: a.host,
    status: a.status,
  }));

  const runRows: RunRow[] = runs.map((r) => ({
    id: r.id,
    agentKey: r.agentKey,
    inputSummary: r.inputSummary,
    status: r.status,
    tokens: r.tokens,
    startedAt: r.startedAt.toISOString(),
  }));

  const accountRows: AccountRow[] = accounts.map((a) => ({
    id: a.id,
    platform: a.platform,
    handle: a.handle,
    surface: a.surface,
    authStatus: a.authStatus,
    weeklyTarget: a.weeklyTarget,
  }));

  return (
    <AgentsView
      agents={agentRows}
      runs={runRows}
      accounts={accountRows}
      locale={locale}
      canManage={canManage}
    />
  );
}
