'use client';
/**
 * Add / edit lead dialog. Enforces a MANDATORY source (publication/campaign/
 * direct/other) and WARNS on a duplicate platform+handle in the same org,
 * offering to open the existing lead. contact fields (phone/email/whatsapp) are
 * stored in contact_json; the detail view exposes one-click copy.
 */
import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Button, Input, Textarea, Select, Label } from '@/components/ui';
import { Modal } from '../../_components/Modal';
import { PLATFORMS, SOURCE_TYPES, LEAD_LEVELS, CURRENCIES } from '../../_lib/format';

export interface LeadFormInitial {
  id: string;
  platform: string;
  handle: string;
  name: string | null;
  summary?: string | null;
  contactJson?: string | null;
  level: string;
  source: string;
  service?: string | null;
  expectedValue?: number | null;
  currency?: string | null;
}

interface Props {
  open: boolean;
  onClose: () => void;
  locale: string;
  publications: { id: string; label: string }[];
  initial: LeadFormInitial | null;
}

function parseContact(json: string | null | undefined) {
  if (!json) return { phone: '', email: '', whatsapp: '' };
  try {
    const c = JSON.parse(json);
    return { phone: c.phone ?? '', email: c.email ?? '', whatsapp: c.whatsapp ?? '' };
  } catch {
    return { phone: '', email: '', whatsapp: '' };
  }
}

export function LeadForm({ open, onClose, locale, publications, initial }: Props) {
  const t = useTranslations('app.ui');
  const router = useRouter();
  const editing = Boolean(initial);

  const [platform, setPlatform] = React.useState(initial?.platform ?? 'instagram');
  const [handle, setHandle] = React.useState(initial?.handle ?? '');
  const [name, setName] = React.useState(initial?.name ?? '');
  const [summary, setSummary] = React.useState(initial?.summary ?? '');
  const contact0 = parseContact(initial?.contactJson);
  const [phone, setPhone] = React.useState(contact0.phone);
  const [email, setEmail] = React.useState(contact0.email);
  const [whatsapp, setWhatsapp] = React.useState(contact0.whatsapp);
  const [level, setLevel] = React.useState(initial?.level ?? 'L0');
  const [source, setSource] = React.useState(initial?.source ?? '');
  const [sourcePublicationId, setSourcePublicationId] = React.useState('');
  const [service, setService] = React.useState(initial?.service ?? '');
  const [expectedValue, setExpectedValue] = React.useState(
    initial?.expectedValue != null ? String(initial.expectedValue) : '',
  );
  const [currency, setCurrency] = React.useState(initial?.currency ?? 'SAR');

  const [dup, setDup] = React.useState<{ id: string; name: string | null } | null>(null);
  const [error, setError] = React.useState('');
  const [busy, setBusy] = React.useState(false);

  const checkDuplicate = React.useCallback(async () => {
    if (editing || !handle.trim() || !platform) return;
    try {
      const res = await fetch(
        `/api/leads/check-duplicate?platform=${encodeURIComponent(platform)}&handle=${encodeURIComponent(handle.trim())}`,
      );
      const data = await res.json();
      setDup(data.duplicate ?? null);
    } catch {
      setDup(null);
    }
  }, [editing, handle, platform]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!handle.trim()) return setError(t('leads.handle') + ', ' + t('common.required'));
    if (!source) return setError(t('leads.sourceRequired'));

    const contact: Record<string, string> = {};
    if (phone.trim()) contact.phone = phone.trim();
    if (email.trim()) contact.email = email.trim();
    if (whatsapp.trim()) contact.whatsapp = whatsapp.trim();

    const payload = {
      platform,
      handle: handle.trim(),
      name: name.trim() || null,
      summary: summary.trim() || null,
      contact,
      level,
      source,
      sourcePublicationId: source === 'publication' ? sourcePublicationId || null : null,
      service: service.trim() || null,
      expectedValue: expectedValue.trim() ? Number(expectedValue) : null,
      currency: expectedValue.trim() ? currency : null,
    };

    setBusy(true);
    try {
      const res = await fetch(editing ? `/api/leads/${initial!.id}` : '/api/leads', {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || t('common.error'));
        return;
      }
      onClose();
      router.refresh();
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
      title={editing ? t('leads.editLead') : t('leads.newLead')}
      footer={
        <>
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form="lead-form" size="sm" disabled={busy}>
            {busy ? t('common.saving') : t('common.save')}
          </Button>
        </>
      }
    >
      <form id="lead-form" onSubmit={submit} className="space-y-4">
        {error && (
          <p className="rounded-md bg-[color:rgb(220_38_38_/_0.08)] px-3 py-2 text-sm text-[var(--color-error)]">
            {error}
          </p>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>{t('common.platform')}</Label>
            <Select value={platform} onChange={(e) => setPlatform(e.target.value)}>
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {t(`platform.${p}`)}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>{t('leads.handle')}</Label>
            <Input value={handle} onChange={(e) => setHandle(e.target.value)} onBlur={checkDuplicate} placeholder="@handle / +9665…" />
          </div>
        </div>

        {dup && !editing && (
          <div className="rounded-md border border-[var(--color-warning)]/40 bg-[color:rgb(217_119_6_/_0.08)] px-3 py-2 text-sm">
            <p className="text-[var(--foreground)]">{t('leads.duplicateWarn')}</p>
            <a
              href={`/${locale}/leads/${dup.id}`}
              className="mt-1 inline-block font-medium text-[var(--primary)] underline"
            >
              {t('leads.openExisting')} {dup.name ? `· ${dup.name}` : ''}
            </a>
          </div>
        )}

        <div className="space-y-1.5">
          <Label>{t('leads.leadName')}</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </div>

        <fieldset className="grid grid-cols-1 gap-3 rounded-lg border border-[var(--border)] p-3 sm:grid-cols-3">
          <legend className="px-1 text-xs font-medium text-[var(--color-text-muted)]">
            {t('leads.contact')}
          </legend>
          <div className="space-y-1.5">
            <Label>{t('leads.phone')}</Label>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} dir="ltr" inputMode="tel" />
          </div>
          <div className="space-y-1.5">
            <Label>{t('leads.whatsapp')}</Label>
            <Input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} dir="ltr" inputMode="tel" />
          </div>
          <div className="space-y-1.5">
            <Label>{t('leads.email')}</Label>
            <Input value={email} onChange={(e) => setEmail(e.target.value)} dir="ltr" inputMode="email" />
          </div>
        </fieldset>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>{t('common.level')}</Label>
            <Select value={level} onChange={(e) => setLevel(e.target.value)}>
              {LEAD_LEVELS.map((l) => (
                <option key={l} value={l}>
                  {t(`level.${l}`)}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>
              {t('common.source')} <span className="text-[var(--color-error)]">*</span>
            </Label>
            <Select value={source} onChange={(e) => setSource(e.target.value)} required>
              <option value="" disabled>
                {t('leads.sourceRequired')}
              </option>
              {SOURCE_TYPES.map((sc) => (
                <option key={sc} value={sc}>
                  {t(`sourceType.${sc}`)}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {source === 'publication' && publications.length > 0 && (
          <div className="space-y-1.5">
            <Label>{t('sourceType.publication')}</Label>
            <Select value={sourcePublicationId} onChange={(e) => setSourcePublicationId(e.target.value)}>
              <option value="">-</option>
              {publications.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </Select>
          </div>
        )}

        <fieldset className="grid grid-cols-1 gap-3 rounded-lg border border-[var(--border)] p-3 sm:grid-cols-3">
          <legend className="px-1 text-xs font-medium text-[var(--color-text-muted)]">{t('leads.deal')}</legend>
          <div className="space-y-1.5">
            <Label>{t('leads.service')}</Label>
            <Input value={service} onChange={(e) => setService(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>{t('leads.expectedValue')}</Label>
            <Input value={expectedValue} onChange={(e) => setExpectedValue(e.target.value)} inputMode="numeric" dir="ltr" />
          </div>
          <div className="space-y-1.5">
            <Label>{t('leads.currency')}</Label>
            <Select value={currency} onChange={(e) => setCurrency(e.target.value)}>
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>
        </fieldset>

        <div className="space-y-1.5">
          <Label>{t('leads.summary')}</Label>
          <Textarea value={summary} onChange={(e) => setSummary(e.target.value)} rows={2} />
        </div>
      </form>
    </Modal>
  );
}
