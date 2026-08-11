'use client';
/**
 * Team & Settings form. Org settings + team activation, all via
 * PATCH /api/settings. Read-only for non-privileged roles (inputs/buttons
 * disabled). Deactivating a rep queues their leads for reassignment
 * (handled server-side), this form just calls the API and refreshes.
 */
import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Button, Input, Select, Label } from '@/components/ui';
import { CURRENCIES } from '../../_lib/format';
import type { BadgeTone } from '../../_lib/format';
import { PageHeader, Panel, Pill } from '../../_components/bits';

const HASHTAG_PLATFORMS = ['instagram', 'tiktok', 'x', 'snapchat'] as const;

const ROLE_TONE: Record<string, BadgeTone> = {
  owner: 'default',
  admin: 'default',
  manager: 'secondary',
  sales: 'outline',
  content: 'outline',
  client: 'outline',
};

interface OrgProps {
  timezone: string;
  monthlyCap: number | null;
  monthlyCapCurrency: string;
  spendApprovalThreshold: number | null;
  hashtagMax: Record<string, number>;
}
interface Member {
  id: string;
  name: string | null;
  email: string;
  role: string;
  isActive: boolean;
}
interface Props {
  locale: string;
  currentUserId: string;
  readOnly: boolean;
  org: OrgProps;
  team: Member[];
}

export function SettingsForm({ currentUserId, readOnly, org, team }: Props) {
  const t = useTranslations('app.ui');
  const router = useRouter();

  const [timezone, setTimezone] = React.useState(org.timezone);
  const [monthlyCap, setMonthlyCap] = React.useState(org.monthlyCap != null ? String(org.monthlyCap) : '');
  const [currency, setCurrency] = React.useState(org.monthlyCapCurrency || 'SAR');
  const [threshold, setThreshold] = React.useState(
    org.spendApprovalThreshold != null ? String(org.spendApprovalThreshold) : '',
  );
  const [hashtags, setHashtags] = React.useState<Record<string, string>>(() =>
    Object.fromEntries(HASHTAG_PLATFORMS.map((p) => [p, String(org.hashtagMax[p] ?? '')])),
  );

  const [saving, setSaving] = React.useState(false);
  const [savedMsg, setSavedMsg] = React.useState(false);
  const [error, setError] = React.useState('');
  const [busyUser, setBusyUser] = React.useState<string | null>(null);

  async function saveOrg() {
    setSaving(true);
    setError('');
    setSavedMsg(false);
    const hashtagMax: Record<string, number> = {};
    for (const p of HASHTAG_PLATFORMS) {
      const v = hashtags[p];
      if (v.trim()) hashtagMax[p] = Number(v) || 0;
    }
    try {
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          timezone,
          monthlyCap: monthlyCap.trim() ? Number(monthlyCap) : null,
          monthlyCapCurrency: currency,
          spendApprovalThreshold: threshold.trim() ? Number(threshold) : null,
          hashtagMax,
        }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setError(d.error || t('common.error'));
        return;
      }
      setSavedMsg(true);
      router.refresh();
    } catch {
      setError(t('common.error'));
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(m: Member) {
    setBusyUser(m.id);
    setError('');
    try {
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'setUserActive', userId: m.id, isActive: !m.isActive }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setError(d.error || t('common.error'));
        return;
      }
      router.refresh();
    } catch {
      setError(t('common.error'));
    } finally {
      setBusyUser(null);
    }
  }

  return (
    <div>
      <PageHeader icon="settings" title={t('settings.title')} />

      {error && (
        <p className="mb-4 rounded-md bg-[color:rgb(220_38_38_/_0.08)] px-3 py-2 text-sm text-[var(--color-error)]">
          {error}
        </p>
      )}

      <div className="space-y-5">
        {/* Organization */}
        <Panel
          title={t('settings.org')}
          actions={
            <div className="flex items-center gap-3">
              {savedMsg && <span className="text-xs text-[var(--color-success)]">{t('settings.saved')}</span>}
              <Button size="sm" onClick={saveOrg} disabled={readOnly || saving}>
                {saving ? t('common.saving') : t('common.save')}
              </Button>
            </div>
          }
        >
          <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>{t('settings.timezone')}</Label>
              <Input
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                disabled={readOnly}
                placeholder="Asia/Riyadh"
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t('settings.monthlyCap')}</Label>
              <div className="flex gap-2">
                <Input
                  value={monthlyCap}
                  onChange={(e) => setMonthlyCap(e.target.value)}
                  disabled={readOnly}
                  inputMode="numeric"
                  dir="ltr"
                  className="flex-1"
                />
                <Select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  disabled={readOnly}
                  className="w-24 shrink-0"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>{t('settings.approvalThreshold')}</Label>
              <Input
                value={threshold}
                onChange={(e) => setThreshold(e.target.value)}
                disabled={readOnly}
                inputMode="numeric"
                dir="ltr"
              />
            </div>
          </div>

          <div className="border-t border-[var(--border)] p-5">
            <Label>{t('settings.hashtagLimits')}</Label>
            <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {HASHTAG_PLATFORMS.map((p) => (
                <div key={p} className="space-y-1.5">
                  <span className="text-xs text-[var(--color-text-muted)]">{t(`platform.${p}`)}</span>
                  <Input
                    value={hashtags[p]}
                    onChange={(e) => setHashtags((h) => ({ ...h, [p]: e.target.value }))}
                    disabled={readOnly}
                    inputMode="numeric"
                    dir="ltr"
                  />
                </div>
              ))}
            </div>
          </div>
        </Panel>

        {/* Team */}
        <Panel title={t('settings.team')}>
          {/* Mobile cards */}
          <div className="flex flex-col gap-3 p-4 md:hidden">
            {team.map((m) => (
              <div key={m.id} className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-[var(--foreground)]">{m.name ?? m.email}</div>
                    <div className="truncate text-xs text-[var(--color-text-muted)]" dir="ltr">
                      {m.email}
                    </div>
                  </div>
                  <Pill tone={m.isActive ? 'success' : 'secondary'}>
                    {m.isActive ? t('settings.active') : t('settings.inactive')}
                  </Pill>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <Pill tone={ROLE_TONE[m.role] ?? 'outline'}>{t(`role.${m.role}`)}</Pill>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => toggleActive(m)}
                    disabled={readOnly || m.id === currentUserId || busyUser === m.id}
                  >
                    {m.isActive ? t('settings.deactivate') : t('settings.activate')}
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] text-xs uppercase tracking-wide text-[var(--color-text-muted)]">
                  <th className="px-5 py-3 text-start font-medium">{t('common.name')}</th>
                  <th className="px-4 py-3 text-start font-medium">{t('settings.roleLabel')}</th>
                  <th className="px-4 py-3 text-start font-medium">{t('common.status')}</th>
                  <th className="px-5 py-3 text-end font-medium">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {team.map((m) => (
                  <tr key={m.id} className="border-b border-[var(--border)] last:border-0 hover:bg-[var(--surface-hover)]">
                    <td className="px-5 py-3">
                      <div className="font-medium text-[var(--foreground)]">{m.name ?? m.email}</div>
                      <div className="text-xs text-[var(--color-text-muted)]" dir="ltr">
                        {m.email}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Pill tone={ROLE_TONE[m.role] ?? 'outline'}>{t(`role.${m.role}`)}</Pill>
                    </td>
                    <td className="px-4 py-3">
                      <Pill tone={m.isActive ? 'success' : 'secondary'}>
                        {m.isActive ? t('settings.active') : t('settings.inactive')}
                      </Pill>
                    </td>
                    <td className="px-5 py-3 text-end">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => toggleActive(m)}
                        disabled={readOnly || m.id === currentUserId || busyUser === m.id}
                      >
                        {m.isActive ? t('settings.deactivate') : t('settings.activate')}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        {/* Integrations */}
        <Panel title={t('settings.integrations')}>
          <div className="p-5">
            <p className="rounded-xl border border-[var(--border)] bg-[var(--surface-hover)] px-4 py-3 text-sm leading-relaxed text-[var(--color-text-muted)]">
              {t('settings.integrationsNote')}
            </p>
          </div>
        </Panel>
      </div>
    </div>
  );
}
