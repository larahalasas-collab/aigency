'use client';
/**
 * Agent-registry client surface: roster of specialized agents (pause/resume),
 * a recent AgentRun log (mobile cards + desktop table, no data hidden), and the
 * platform accounts. Management actions hit the session-scoped /api/agents route
 * and refresh.
 */
import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Button, Badge } from '@/components/ui';
import { PageHeader, Panel, EmptyState } from '../../_components/bits';
import { formatDateTime, formatNumber } from '../../_lib/format';

export interface AgentRow {
  id: string;
  key: string;
  name: string;
  mission: string;
  host: string;
  status: string;
}
export interface RunRow {
  id: string;
  agentKey: string;
  inputSummary: string | null;
  status: string;
  tokens: number;
  startedAt: string;
}
export interface AccountRow {
  id: string;
  platform: string;
  handle: string;
  surface: string;
  authStatus: string;
  weeklyTarget: number;
}

export function AgentsView({
  agents,
  runs,
  accounts,
  locale,
  canManage,
}: {
  agents: AgentRow[];
  runs: RunRow[];
  accounts: AccountRow[];
  locale: string;
  canManage: boolean;
}) {
  const t = useTranslations('app.agents');
  const router = useRouter();
  const [busy, setBusy] = React.useState<string | null>(null);

  const hostLabel = (h: string) => (h === 'cloud' ? t('cloud') : h === 'browser' ? t('browser') : t('device'));

  const toggle = React.useCallback(
    async (a: AgentRow) => {
      const status = a.status === 'active' ? 'paused' : 'active';
      setBusy(a.id);
      try {
        const res = await fetch('/api/agents', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: a.id, status }),
        });
        if (res.ok) router.refresh();
      } catch {
        /* graceful */
      } finally {
        setBusy(null);
      }
    },
    [router],
  );

  return (
    <section className="animate-fade-up space-y-8">
      <PageHeader icon="agents" title={t('title')} subtitle={t('subtitle')} />

      {/* Roster */}
      <div>
        <h2 className="mb-3 text-sm font-semibold text-[var(--foreground)]">{t('roster')}</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {agents.map((a) => (
            <li
              key={a.id}
              className="flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate font-semibold text-[var(--foreground)]">{a.name}</div>
                  <div className="truncate text-xs text-[var(--color-text-muted)]">{a.key}</div>
                </div>
                <Badge variant={a.status === 'active' ? 'success' : 'outline'}>
                  {a.status === 'active' ? t('active') : t('paused')}
                </Badge>
              </div>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-[var(--color-text-muted)]">{a.mission}</p>
              <div className="mt-3 flex items-center justify-between gap-2">
                <Badge variant="secondary">{hostLabel(a.host)}</Badge>
                {canManage && (
                  <Button
                    size="sm"
                    variant={a.status === 'active' ? 'ghost' : 'outline'}
                    onClick={() => toggle(a)}
                    disabled={busy === a.id}
                  >
                    {a.status === 'active' ? t('pause') : t('resume')}
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Recent runs, mobile cards + desktop table */}
      <div>
        <h2 className="mb-3 text-sm font-semibold text-[var(--foreground)]">{t('runs')}</h2>
        {runs.length === 0 ? (
          <EmptyState message={t('emptyRuns')} />
        ) : (
          <Panel>
            {/* Mobile: cards */}
            <ul className="flex flex-col gap-3 p-4 md:hidden">
              {runs.map((r) => (
                <li key={r.id} className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[var(--foreground)]">{r.agentKey}</span>
                    <Badge variant={r.status === 'ok' ? 'success' : 'destructive'}>
                      {r.status === 'ok' ? t('ok') : t('errored')}
                    </Badge>
                  </div>
                  <div className="mt-1 grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-[var(--color-text-muted)]">
                    <div>
                      <span>{t('tokens')}: </span>
                      {formatNumber(r.tokens)}
                    </div>
                    <div>
                      <span>{t('startedAt')}: </span>
                      {formatDateTime(r.startedAt, locale)}
                    </div>
                  </div>
                  {r.inputSummary && (
                    <p className="mt-1 break-words text-xs text-[var(--color-text-muted)]">{r.inputSummary}</p>
                  )}
                </li>
              ))}
            </ul>
            {/* Desktop: table */}
            <div className="hidden md:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] text-left text-xs uppercase text-[var(--color-text-muted)]">
                    <th className="px-5 py-3 font-medium">{t('agent')}</th>
                    <th className="px-5 py-3 font-medium">{t('result')}</th>
                    <th className="px-5 py-3 font-medium">{t('tokens')}</th>
                    <th className="px-5 py-3 font-medium">{t('startedAt')}</th>
                  </tr>
                </thead>
                <tbody>
                  {runs.map((r) => (
                    <tr key={r.id} className="border-b border-[var(--border)] last:border-0">
                      <td className="px-5 py-3">
                        <div className="font-medium text-[var(--foreground)]">{r.agentKey}</div>
                        {r.inputSummary && (
                          <div className="max-w-md truncate text-xs text-[var(--color-text-muted)]">
                            {r.inputSummary}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        <Badge variant={r.status === 'ok' ? 'success' : 'destructive'}>
                          {r.status === 'ok' ? t('ok') : t('errored')}
                        </Badge>
                      </td>
                      <td className="px-5 py-3 text-[var(--color-text-muted)]">{formatNumber(r.tokens)}</td>
                      <td className="px-5 py-3 text-[var(--color-text-muted)]">
                        {formatDateTime(r.startedAt, locale)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        )}
      </div>

      {/* Platform accounts */}
      <div>
        <h2 className="mb-3 text-sm font-semibold text-[var(--foreground)]">{t('accounts')}</h2>
        {accounts.length === 0 ? (
          <EmptyState message={t('emptyAccounts')} />
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {accounts.map((a) => (
              <li
                key={a.id}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--foreground)]">{a.platform}</span>
                  <Badge variant={a.authStatus === 'active' ? 'success' : 'warning'}>{a.authStatus}</Badge>
                </div>
                <div className="mt-1 text-sm text-[var(--color-text-muted)]" dir="ltr">
                  {a.handle}
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-[var(--color-text-muted)]">
                  <span>{a.surface === 'app' ? t('app') : t('browser')}</span>
                  <span>
                    {t('weekly')}: {a.weeklyTarget}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
