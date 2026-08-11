'use client';
/**
 * Campaigns board. Promote a published publication into a campaign, log spend,
 * and move campaigns through their lifecycle. HARD CAPS (campaign budget + org
 * monthly cap) and the approval gate are enforced SERVER-SIDE, this view never
 * client-blocks a spend or activation; it always POSTs/PATCHes and surfaces the
 * 409 rejection text. Pattern B: mobile cards + desktop table (same data).
 */
import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Button, Input, Select, Label } from '@/components/ui';
import { Modal } from '../../_components/Modal';
import { PageHeader, StatCard, EmptyState, Pill } from '../../_components/bits';
import {
  CAMPAIGN_STATUSES,
  CAMPAIGN_TONE,
  CURRENCIES,
  formatMoney,
  formatNumber,
  formatDate,
} from '../../_lib/format';

interface SpendEntry {
  amount: number;
  note: string | null;
  createdAt: string;
}
export interface CampaignRow {
  id: string;
  name: string;
  budget: number;
  currency: string;
  status: string;
  spentAmount: number;
  approvedById: string | null;
  publicationLabel: string;
  recentSpend: SpendEntry[];
}

interface Props {
  locale: string;
  campaigns: CampaignRow[];
  publications: { id: string; label: string }[];
  monthSpend: number;
  org: {
    monthlyCap: number | null;
    monthlyCapCurrency: string;
    spendApprovalThreshold: number | null;
  };
  canManage: boolean;
}

export function CampaignsView({ locale, campaigns, publications, monthSpend, org, canManage }: Props) {
  const t = useTranslations('app.ui');
  const router = useRouter();

  const [createOpen, setCreateOpen] = React.useState(false);
  const [spendTarget, setSpendTarget] = React.useState<CampaignRow | null>(null);
  const [msgs, setMsgs] = React.useState<Record<string, string>>({});
  const setMsg = (id: string, m: string) => setMsgs((prev) => ({ ...prev, [id]: m }));

  async function patchCampaign(c: CampaignRow, payload: Record<string, unknown>) {
    setMsg(c.id, '');
    try {
      const res = await fetch(`/api/campaigns/${c.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 409 && data.code === 'needs_approval') {
        setMsg(c.id, t('campaigns.needsApproval'));
        return;
      }
      if (!res.ok) {
        setMsg(c.id, data.error || t('common.error'));
        return;
      }
      router.refresh();
    } catch {
      setMsg(c.id, t('common.error'));
    }
  }

  const canApprove = (c: CampaignRow) =>
    canManage && org.spendApprovalThreshold != null && c.budget > org.spendApprovalThreshold;

  const handlers = {
    activate: (c: CampaignRow) => patchCampaign(c, { status: 'active' }),
    approveActivate: (c: CampaignRow) => patchCampaign(c, { approve: true, status: 'active' }),
    changeStatus: (c: CampaignRow, status: string) => patchCampaign(c, { status }),
    logSpend: (c: CampaignRow) => setSpendTarget(c),
  };

  return (
    <section className="animate-fade-up">
      <PageHeader
        icon="campaigns"
        title={t('campaigns.title')}
        actions={
          canManage ? (
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              + {t('campaigns.addCampaign')}
            </Button>
          ) : null
        }
      />

      {org.monthlyCap != null && (
        <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatCard
            label={t('campaigns.monthlyCap')}
            value={
              <span dir="ltr">
                {formatMoney(monthSpend, org.monthlyCapCurrency, locale)} /{' '}
                {formatMoney(org.monthlyCap, org.monthlyCapCurrency, locale)}
              </span>
            }
            hint={t('campaigns.capUsed', {
              used: formatNumber(monthSpend),
              cap: formatNumber(org.monthlyCap),
            })}
          />
        </div>
      )}

      {campaigns.length === 0 ? (
        <EmptyState icon="campaigns" message={t('campaigns.empty')} />
      ) : (
        <>
          {/* Mobile cards */}
          <div className="flex flex-col gap-3 md:hidden">
            {campaigns.map((c) => (
              <div key={c.id} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-[var(--foreground)]">{c.name}</div>
                    <div className="truncate text-xs text-[var(--color-text-muted)]">{c.publicationLabel}</div>
                  </div>
                  <Pill tone={CAMPAIGN_TONE[c.status] ?? 'secondary'}>{t(`campaignStatus.${c.status}`)}</Pill>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-x-3 gap-y-1.5 text-xs">
                  <div>
                    <div className="text-[var(--color-text-muted)]">{t('campaigns.budget')}</div>
                    <div dir="ltr" className="font-medium text-[var(--foreground)]">{formatMoney(c.budget, c.currency, locale)}</div>
                  </div>
                  <div>
                    <div className="text-[var(--color-text-muted)]">{t('campaigns.spent')}</div>
                    <div dir="ltr" className="font-medium text-[var(--foreground)]">{formatMoney(c.spentAmount, c.currency, locale)}</div>
                  </div>
                  <div>
                    <div className="text-[var(--color-text-muted)]">{t('campaigns.remaining')}</div>
                    <div dir="ltr" className="font-medium text-[var(--foreground)]">{formatMoney(c.budget - c.spentAmount, c.currency, locale)}</div>
                  </div>
                </div>
                {canManage && (
                  <RowActions c={c} t={t} canApprove={canApprove(c)} msg={msgs[c.id]} handlers={handlers} />
                )}
                <Performance c={c} t={t} locale={locale} />
              </div>
            ))}
          </div>

          {/* Desktop table */}
          <div className="hidden overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] text-start text-xs uppercase tracking-wide text-[var(--color-text-muted)]">
                  <th className="px-4 py-3 text-start font-medium">{t('common.name')}</th>
                  <th className="px-4 py-3 text-start font-medium">{t('common.status')}</th>
                  <th className="px-4 py-3 text-start font-medium">{t('campaigns.budget')}</th>
                  <th className="px-4 py-3 text-start font-medium">{t('campaigns.spent')}</th>
                  <th className="px-4 py-3 text-start font-medium">{t('campaigns.remaining')}</th>
                  <th className="px-4 py-3 text-end font-medium">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {campaigns.map((c) => (
                  <tr key={c.id} className="border-b border-[var(--border)] align-top last:border-0 hover:bg-[var(--surface-hover)]">
                    <td className="px-4 py-3">
                      <div className="font-medium text-[var(--foreground)]">{c.name}</div>
                      <div className="text-xs text-[var(--color-text-muted)]">{c.publicationLabel}</div>
                      <Performance c={c} t={t} locale={locale} />
                    </td>
                    <td className="px-4 py-3"><Pill tone={CAMPAIGN_TONE[c.status] ?? 'secondary'}>{t(`campaignStatus.${c.status}`)}</Pill></td>
                    <td className="px-4 py-3" dir="ltr">{formatMoney(c.budget, c.currency, locale)}</td>
                    <td className="px-4 py-3" dir="ltr">{formatMoney(c.spentAmount, c.currency, locale)}</td>
                    <td className="px-4 py-3" dir="ltr">{formatMoney(c.budget - c.spentAmount, c.currency, locale)}</td>
                    <td className="px-4 py-3">
                      {canManage ? (
                        <RowActions c={c} t={t} canApprove={canApprove(c)} msg={msgs[c.id]} handlers={handlers} align="end" />
                      ) : (
                        <span className="text-[var(--color-text-muted)]">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <CreateForm
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        publications={publications}
        t={t}
        onDone={() => {
          setCreateOpen(false);
          router.refresh();
        }}
      />
      <SpendForm
        campaign={spendTarget}
        onClose={() => setSpendTarget(null)}
        t={t}
        onDone={() => {
          setSpendTarget(null);
          router.refresh();
        }}
      />
    </section>
  );
}

type Handlers = {
  activate: (c: CampaignRow) => void;
  approveActivate: (c: CampaignRow) => void;
  changeStatus: (c: CampaignRow, status: string) => void;
  logSpend: (c: CampaignRow) => void;
};

function RowActions({
  c,
  t,
  canApprove,
  msg,
  handlers,
  align,
}: {
  c: CampaignRow;
  t: ReturnType<typeof useTranslations>;
  canApprove: boolean;
  msg?: string;
  handlers: Handlers;
  align?: 'end';
}) {
  return (
    <div className={`mt-3 flex flex-col gap-2 md:mt-0 ${align === 'end' ? 'md:items-end' : ''}`}>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => handlers.logSpend(c)}>
          {t('campaigns.logSpend')}
        </Button>
        {c.status === 'proposed' && (
          <Button size="sm" onClick={() => handlers.activate(c)}>
            {t('campaigns.activate')}
          </Button>
        )}
        {c.status === 'proposed' && canApprove && (
          <Button variant="outline" size="sm" onClick={() => handlers.approveActivate(c)}>
            {t('campaigns.approve')}
          </Button>
        )}
      </div>
      <Select
        aria-label={t('common.status')}
        value={c.status}
        onChange={(e) => handlers.changeStatus(c, e.target.value)}
        className="h-9 w-full md:w-44"
      >
        {CAMPAIGN_STATUSES.map((s) => (
          <option key={s} value={s}>
            {t(`campaignStatus.${s}`)}
          </option>
        ))}
      </Select>
      {msg && <p className="text-xs font-medium text-[var(--color-error)]">{msg}</p>}
    </div>
  );
}

function Performance({
  c,
  t,
  locale,
}: {
  c: CampaignRow;
  t: ReturnType<typeof useTranslations>;
  locale: string;
}) {
  if (c.recentSpend.length === 0) return null;
  return (
    <div className="mt-3 rounded-lg border border-[var(--border)] bg-[var(--surface-hover)] px-3 py-2">
      <div className="mb-1 text-xs font-medium uppercase tracking-wide text-[var(--color-text-muted)]">
        {t('campaigns.performance')}
      </div>
      <ul className="flex flex-col gap-1 text-xs">
        {c.recentSpend.map((e, i) => (
          <li key={i} className="flex items-center justify-between gap-3">
            <span dir="ltr" className="font-medium text-[var(--foreground)]">
              {formatMoney(e.amount, c.currency, locale)}
            </span>
            <span className="text-[var(--color-text-muted)]">{formatDate(e.createdAt, locale)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CreateForm({
  open,
  onClose,
  publications,
  t,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  publications: { id: string; label: string }[];
  t: ReturnType<typeof useTranslations>;
  onDone: () => void;
}) {
  const [name, setName] = React.useState('');
  const [budget, setBudget] = React.useState('');
  const [currency, setCurrency] = React.useState('SAR');
  const [publicationId, setPublicationId] = React.useState('');
  const [error, setError] = React.useState('');
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (open) {
      setName('');
      setBudget('');
      setCurrency('SAR');
      setPublicationId('');
      setError('');
    }
  }, [open]);

  async function submit() {
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, budget: Number(budget), currency, publicationId: publicationId || undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || t('common.error'));
        return;
      }
      onDone();
    } catch {
      setError(t('common.error'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('campaigns.addCampaign')}
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={busy}>
            {t('common.cancel')}
          </Button>
          <Button size="sm" onClick={submit} disabled={busy || !name.trim() || !budget}>
            {busy ? t('common.saving') : t('common.create')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div>
          <Label htmlFor="c-name">{t('campaigns.campaignName')}</Label>
          <Input id="c-name" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="c-budget">{t('campaigns.budget')}</Label>
            <Input id="c-budget" inputMode="numeric" dir="ltr" value={budget} onChange={(e) => setBudget(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="c-currency">{t('common.total')}</Label>
            <Select id="c-currency" value={currency} onChange={(e) => setCurrency(e.target.value)}>
              {CURRENCIES.map((cur) => (
                <option key={cur} value={cur}>
                  {cur}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <div>
          <Label htmlFor="c-pub">{t('campaigns.performance')}</Label>
          <Select id="c-pub" value={publicationId} onChange={(e) => setPublicationId(e.target.value)}>
            <option value="">{t('common.none')}</option>
            {publications.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </Select>
        </div>
        {error && <p className="text-sm font-medium text-[var(--color-error)]">{error}</p>}
      </div>
    </Modal>
  );
}

function SpendForm({
  campaign,
  onClose,
  t,
  onDone,
}: {
  campaign: CampaignRow | null;
  onClose: () => void;
  t: ReturnType<typeof useTranslations>;
  onDone: () => void;
}) {
  const [amount, setAmount] = React.useState('');
  const [note, setNote] = React.useState('');
  const [error, setError] = React.useState('');
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (campaign) {
      setAmount('');
      setNote('');
      setError('');
    }
  }, [campaign]);

  async function submit() {
    if (!campaign) return;
    setError('');
    setBusy(true);
    try {
      const res = await fetch(`/api/campaigns/${campaign.id}/spend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: Number(amount), note }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 409) {
        setError(t('campaigns.spendRejected'));
        return;
      }
      if (!res.ok) {
        setError(data.error || t('common.error'));
        return;
      }
      onDone();
    } catch {
      setError(t('common.error'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={campaign != null}
      onClose={onClose}
      title={t('campaigns.logSpend')}
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={busy}>
            {t('common.cancel')}
          </Button>
          <Button size="sm" onClick={submit} disabled={busy || !amount}>
            {busy ? t('common.saving') : t('campaigns.logSpend')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div>
          <Label htmlFor="s-amount">{t('campaigns.amount')}</Label>
          <Input id="s-amount" inputMode="numeric" dir="ltr" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="s-note">{t('common.name')}</Label>
          <Input id="s-note" value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        {error && <p className="text-sm font-medium text-[var(--color-error)]">{error}</p>}
      </div>
    </Modal>
  );
}
