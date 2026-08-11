'use client';
/**
 * Lead detail interactive view: level/status editing (lost → reason required),
 * manager reassignment, contact fields with one-click copy, deal fields, a
 * wa.me action that logs a whatsapp/out touch, and the full touch history +
 * add-touch form (next action + note required unless client/lost).
 */
import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Button, Input, Select, Textarea, Label } from '@/components/ui';
import { Pill, Panel } from '../../_components/bits';
import { CopyButton } from '../../_components/CopyButton';
import { Modal } from '../../_components/Modal';
import {
  LEAD_LEVELS,
  LEAD_STATUSES,
  CHANNELS,
  STATUS_TONE,
  LEVEL_TONE,
  formatMoney,
  formatDateTime,
  parseContact,
  leadPhone,
  waNumber,
} from '../../_lib/format';

interface Lead {
  id: string;
  platform: string;
  handle: string;
  name: string | null;
  summary: string | null;
  contactJson: string | null;
  level: string;
  status: string;
  lostReason: string | null;
  source: string;
  service: string | null;
  expectedValue: number | null;
  currency: string | null;
  assignedRepId: string | null;
  assignedRepName: string | null;
  needsReassignment: boolean;
  nextActionAt: string | null;
  lastTouchAt: string | null;
}
interface Touch {
  id: string;
  channel: string;
  direction: string;
  message: string | null;
  note: string | null;
  userName: string | null;
  createdAt: string;
  nextActionAt: string | null;
}

const CLOSED = new Set(['client', 'lost']);

export function LeadDetail({
  locale,
  lead,
  touches,
  canManage,
  reps,
  repName,
}: {
  locale: string;
  lead: Lead;
  touches: Touch[];
  canManage: boolean;
  reps: { id: string; name: string }[];
  repName?: string;
}) {
  const t = useTranslations('app.ui');
  const router = useRouter();
  const contact = parseContact(lead.contactJson);
  const phone = leadPhone(lead.contactJson, lead.handle);

  const [busy, setBusy] = React.useState(false);
  const [lostOpen, setLostOpen] = React.useState(false);
  const [lostReason, setLostReason] = React.useState('');
  const [error, setError] = React.useState('');

  async function patch(payload: Record<string, unknown>) {
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || t('common.error'));
      else router.refresh();
    } catch {
      setError(t('common.error'));
    } finally {
      setBusy(false);
    }
  }

  function onStatusChange(next: string) {
    if (next === 'lost') {
      setLostOpen(true);
      return;
    }
    void patch({ status: next });
  }

  return (
    <section className="animate-fade-up space-y-5">
      <Link href={`/${locale}/leads`} className="inline-flex items-center gap-1 text-sm text-[var(--color-text-muted)] hover:text-[var(--primary)]">
        ← {t('leads.title')}
      </Link>

      {error && (
        <p className="rounded-md bg-[color:rgb(220_38_38_/_0.08)] px-3 py-2 text-sm text-[var(--color-error)]">{error}</p>
      )}

      {/* Header */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-[var(--foreground)]">{lead.name || lead.handle}</h1>
            <p className="mt-0.5 text-sm text-[var(--color-text-muted)]">
              {t(`platform.${lead.platform}`)} · <span dir="ltr">{lead.handle}</span> · {t(`sourceType.${lead.source}`)}
            </p>
            {lead.summary && <p className="mt-2 text-sm text-[var(--foreground)]">{lead.summary}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Pill tone={LEVEL_TONE[lead.level] ?? 'outline'}>{lead.level}</Pill>
            <Pill tone={STATUS_TONE[lead.status] ?? 'secondary'}>{t(`leadStatus.${lead.status}`)}</Pill>
            {phone && (
              <WaButton lead={lead} phone={phone} repName={repName} onLogged={() => router.refresh()} />
            )}
          </div>
        </div>

        {lead.status === 'lost' && lead.lostReason && (
          <p className="mt-3 text-sm text-[var(--color-error)]">{t('leads.lostReason')}: {lead.lostReason}</p>
        )}

        {/* Level / status / rep controls */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label>{t('common.level')}</Label>
            <Select value={lead.level} disabled={busy} onChange={(e) => patch({ level: e.target.value })}>
              {LEAD_LEVELS.map((l) => (<option key={l} value={l}>{t(`level.${l}`)}</option>))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>{t('common.status')}</Label>
            <Select value={lead.status} disabled={busy} onChange={(e) => onStatusChange(e.target.value)}>
              {LEAD_STATUSES.map((s) => (<option key={s} value={s}>{t(`leadStatus.${s}`)}</option>))}
            </Select>
          </div>
          {canManage && (
            <div className="space-y-1.5">
              <Label>{t('leads.assignedRep')}</Label>
              <Select value={lead.assignedRepId ?? ''} disabled={busy} onChange={(e) => patch({ assignedRepId: e.target.value || null })}>
                <option value="">{t('common.unassigned')}</option>
                {reps.map((r) => (<option key={r.id} value={r.id}>{r.name}</option>))}
              </Select>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Contact + deal */}
        <div className="space-y-5">
          <Panel title={t('leads.contact')}>
            <div className="space-y-2 p-5">
              {(['phone', 'whatsapp', 'email'] as const).map((k) =>
                contact[k] ? (
                  <div key={k} className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs text-[var(--color-text-muted)]">{t(`leads.${k}`)}</div>
                      <div dir="ltr" className="truncate text-sm text-[var(--foreground)]">{contact[k]}</div>
                    </div>
                    <CopyButton value={contact[k]} />
                  </div>
                ) : null,
              )}
              {!contact.phone && !contact.email && !contact.whatsapp && (
                <p className="text-sm text-[var(--color-text-muted)]">-</p>
              )}
            </div>
          </Panel>

          <Panel title={t('leads.deal')}>
            <div className="grid grid-cols-2 gap-3 p-5 text-sm">
              <div><div className="text-xs text-[var(--color-text-muted)]">{t('leads.service')}</div>{lead.service || '-'}</div>
              <div><div className="text-xs text-[var(--color-text-muted)]">{t('leads.expectedValue')}</div>{formatMoney(lead.expectedValue, lead.currency ?? 'SAR', locale)}</div>
              <div><div className="text-xs text-[var(--color-text-muted)]">{t('leads.nextAction')}</div>{lead.nextActionAt ? formatDateTime(lead.nextActionAt, locale) : t('common.noNextAction')}</div>
              <div><div className="text-xs text-[var(--color-text-muted)]">{t('leads.lastTouch')}</div>{lead.lastTouchAt ? formatDateTime(lead.lastTouchAt, locale) : t('leads.never')}</div>
            </div>
          </Panel>
        </div>

        {/* Touches */}
        <div className="space-y-5">
          <AddTouch leadId={lead.id} closed={CLOSED.has(lead.status)} onDone={() => router.refresh()} />
          <Panel title={t('leads.touchHistory')}>
            {touches.length === 0 ? (
              <p className="p-5 text-sm text-[var(--color-text-muted)]">{t('leads.noTouches')}</p>
            ) : (
              <ul className="divide-y divide-[var(--border)]">
                {touches.map((tch) => (
                  <li key={tch.id} className="p-4">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-text-muted)]">
                      <Pill tone="secondary">{t(`channel.${tch.channel}`)}</Pill>
                      <Pill tone="outline">{t(`direction.${tch.direction}`)}</Pill>
                      <span>{formatDateTime(tch.createdAt, locale)}</span>
                      {tch.userName && <span>· {tch.userName}</span>}
                    </div>
                    {tch.message && <p className="mt-1.5 text-sm text-[var(--foreground)]">{tch.message}</p>}
                    {tch.note && <p className="mt-0.5 text-sm text-[var(--color-text-muted)]">{tch.note}</p>}
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>

      {/* Lost reason modal */}
      <Modal
        open={lostOpen}
        onClose={() => setLostOpen(false)}
        title={t('leads.lostReason')}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setLostOpen(false)}>{t('common.cancel')}</Button>
            <Button
              size="sm"
              disabled={busy || !lostReason.trim()}
              onClick={async () => {
                await patch({ status: 'lost', lostReason: lostReason.trim() });
                setLostOpen(false);
              }}
            >
              {t('common.confirm')}
            </Button>
          </>
        }
      >
        <p className="mb-2 text-sm text-[var(--color-text-muted)]">{t('leads.lostReasonRequired')}</p>
        <Textarea value={lostReason} onChange={(e) => setLostReason(e.target.value)} rows={3} autoFocus />
      </Modal>
    </section>
  );
}

function WaButton({
  lead,
  phone,
  repName,
  onLogged,
}: {
  lead: Lead;
  phone: string;
  repName?: string;
  onLogged: () => void;
}) {
  const t = useTranslations('app.ui');
  const [busy, setBusy] = React.useState(false);
  async function go() {
    setBusy(true);
    const text = t('leads.waTemplate', { name: lead.name || lead.handle, rep: repName || 'AI Gency' });
    try {
      await fetch(`/api/leads/${lead.id}/touches`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          channel: 'whatsapp',
          direction: 'out',
          message: text,
          note: CLOSED.has(lead.status) ? null : 'WhatsApp playbook sent.',
          nextActionAt: CLOSED.has(lead.status) ? null : new Date(Date.now() + 3 * 864e5).toISOString(),
        }),
      });
      onLogged();
    } catch {
      /* still open WhatsApp */
    } finally {
      setBusy(false);
      window.open(`https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
    }
  }
  return (
    <Button size="sm" variant="outline" onClick={go} disabled={busy}>
      {t('leads.waButton')}
    </Button>
  );
}

function AddTouch({ leadId, closed, onDone }: { leadId: string; closed: boolean; onDone: () => void }) {
  const t = useTranslations('app.ui');
  const [channel, setChannel] = React.useState('call');
  const [direction, setDirection] = React.useState('out');
  const [message, setMessage] = React.useState('');
  const [note, setNote] = React.useState('');
  const [next, setNext] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');

  function cadence(days: number) {
    const d = new Date(Date.now() + days * 864e5);
    setNext(d.toISOString().slice(0, 10));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await fetch(`/api/leads/${leadId}/touches`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          channel,
          direction,
          message: message.trim() || null,
          note: note.trim() || null,
          nextActionAt: next ? new Date(next).toISOString() : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || t('common.error'));
        return;
      }
      setMessage('');
      setNote('');
      setNext('');
      onDone();
    } catch {
      setError(t('common.error'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel title={t('leads.addTouch')}>
      <form onSubmit={submit} className="space-y-3 p-5">
        {error && <p className="text-sm text-[var(--color-error)]">{error}</p>}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>{t('leads.addTouch')}</Label>
            <Select value={channel} onChange={(e) => setChannel(e.target.value)}>
              {CHANNELS.map((c) => (<option key={c} value={c}>{t(`channel.${c}`)}</option>))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>{t('direction.out')}/{t('direction.in')}</Label>
            <Select value={direction} onChange={(e) => setDirection(e.target.value)}>
              <option value="out">{t('direction.out')}</option>
              <option value="in">{t('direction.in')}</option>
            </Select>
          </div>
        </div>
        <div className="space-y-1.5">
          <Label>{t('leads.message')}</Label>
          <Textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={2} />
        </div>
        <div className="space-y-1.5">
          <Label>{t('leads.note')} {!closed && <span className="text-[var(--color-error)]">*</span>}</Label>
          <Input value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>{t('leads.nextAction')} {!closed && <span className="text-[var(--color-error)]">*</span>}</Label>
          <div className="flex flex-wrap items-center gap-2">
            <Input type="date" value={next} onChange={(e) => setNext(e.target.value)} className="w-40" dir="ltr" />
            <Button type="button" variant="outline" size="sm" onClick={() => cadence(1)}>{t('sales.d1')}</Button>
            <Button type="button" variant="outline" size="sm" onClick={() => cadence(3)}>{t('sales.d3')}</Button>
            <Button type="button" variant="outline" size="sm" onClick={() => cadence(7)}>{t('sales.d7')}</Button>
          </div>
        </div>
        {!closed && <p className="text-xs text-[var(--color-text-muted)]">{t('leads.nextActionRequired')}</p>}
        <Button type="submit" size="sm" disabled={busy}>{busy ? t('common.saving') : t('leads.logTouch')}</Button>
      </form>
    </Panel>
  );
}
