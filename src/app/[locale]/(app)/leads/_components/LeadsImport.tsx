'use client';
/**
 * CSV lead import with column mapping + dedup check. Parses the pasted/uploaded
 * CSV client-side, lets the user map columns to lead fields, flags rows whose
 * platform+handle already exist (dedup), and imports the rest via POST /api/leads
 * (source is mandatory, chosen once for the whole batch).
 */
import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Button, Select, Label, Textarea } from '@/components/ui';
import { Modal } from '../../_components/Modal';
import { PLATFORMS, SOURCE_TYPES } from '../../_lib/format';

type Field = 'platform' | 'handle' | 'name' | 'phone' | 'email' | 'summary' | 'ignore';
const FIELDS: Field[] = ['platform', 'handle', 'name', 'phone', 'email', 'summary', 'ignore'];

function parseCsv(text: string): string[][] {
  return text
    .trim()
    .split(/\r?\n/)
    .map((line) => line.split(',').map((c) => c.trim().replace(/^"|"$/g, '')))
    .filter((r) => r.some((c) => c.length));
}

export function LeadsImport({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useTranslations('app.ui');
  const router = useRouter();
  const [raw, setRaw] = React.useState('');
  const [rows, setRows] = React.useState<string[][]>([]);
  const [mapping, setMapping] = React.useState<Field[]>([]);
  const [source, setSource] = React.useState('other');
  const [defaultPlatform, setDefaultPlatform] = React.useState('instagram');
  const [busy, setBusy] = React.useState(false);
  const [result, setResult] = React.useState<{ created: number; skipped: number } | null>(null);

  const header = rows[0] ?? [];
  const dataRows = rows.slice(1);

  function loadFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    file.text().then((text) => {
      setRaw(text);
      const parsed = parseCsv(text);
      setRows(parsed);
      setMapping((parsed[0] ?? []).map((h) => guessField(h)));
    });
  }

  function loadPasted() {
    const parsed = parseCsv(raw);
    setRows(parsed);
    setMapping((parsed[0] ?? []).map((h) => guessField(h)));
  }

  async function runImport() {
    setBusy(true);
    setResult(null);
    let created = 0;
    let skipped = 0;
    try {
      for (const row of dataRows) {
        const rec: Record<string, string> = {};
        mapping.forEach((f, i) => {
          if (f !== 'ignore' && row[i]) rec[f] = row[i];
        });
        const platform = rec.platform && PLATFORMS.includes(rec.platform as never) ? rec.platform : defaultPlatform;
        const handle = rec.handle;
        if (!handle) {
          skipped++;
          continue;
        }
        // Dedup check
        try {
          const dupRes = await fetch(
            `/api/leads/check-duplicate?platform=${encodeURIComponent(platform)}&handle=${encodeURIComponent(handle)}`,
          );
          const dup = await dupRes.json();
          if (dup.duplicate) {
            skipped++;
            continue;
          }
        } catch {
          /* proceed */
        }
        const contact: Record<string, string> = {};
        if (rec.phone) contact.phone = rec.phone;
        if (rec.email) contact.email = rec.email;
        const res = await fetch('/api/leads', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ platform, handle, name: rec.name || null, summary: rec.summary || null, contact, source }),
        });
        if (res.ok) created++;
        else skipped++;
      }
      setResult({ created, skipped });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('leads.importCsv')}
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose}>{t('common.close')}</Button>
          {dataRows.length > 0 && (
            <Button size="sm" onClick={runImport} disabled={busy}>
              {busy ? t('common.saving') : `${t('common.create')} (${dataRows.length})`}
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-4">
        <input type="file" accept=".csv,text/csv" onChange={loadFile} className="block w-full text-sm" />
        <div className="space-y-1.5">
          <Label>CSV</Label>
          <Textarea value={raw} onChange={(e) => setRaw(e.target.value)} rows={4} placeholder="platform,handle,name,phone" />
          <Button variant="outline" size="sm" onClick={loadPasted} className="mt-1">{t('common.apply')}</Button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>{t('common.source')} *</Label>
            <Select value={source} onChange={(e) => setSource(e.target.value)}>
              {SOURCE_TYPES.map((s) => (<option key={s} value={s}>{t(`sourceType.${s}`)}</option>))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>{t('common.platform')} ({t('common.none')} → )</Label>
            <Select value={defaultPlatform} onChange={(e) => setDefaultPlatform(e.target.value)}>
              {PLATFORMS.map((p) => (<option key={p} value={p}>{t(`platform.${p}`)}</option>))}
            </Select>
          </div>
        </div>

        {header.length > 0 && (
          <div className="space-y-2">
            <Label>{t('common.filter')} → {t('common.actions')}</Label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {header.map((h, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate text-sm text-[var(--color-text-muted)]">{h}</span>
                  <Select
                    value={mapping[i] ?? 'ignore'}
                    onChange={(e) => setMapping((m) => m.map((x, j) => (j === i ? (e.target.value as Field) : x)))}
                    className="w-32"
                  >
                    {FIELDS.map((f) => (<option key={f} value={f}>{f}</option>))}
                  </Select>
                </div>
              ))}
            </div>
            <p className="text-xs text-[var(--color-text-muted)]">{dataRows.length} {t('leads.count', { n: dataRows.length })}</p>
          </div>
        )}

        {result && (
          <p className="rounded-md bg-[var(--surface-hover)] px-3 py-2 text-sm text-[var(--foreground)]">
            {t('common.create')}: {result.created} · {t('common.clear')}: {result.skipped}
          </p>
        )}
      </div>
    </Modal>
  );
}

function guessField(header: string): Field {
  const h = header.toLowerCase();
  if (h.includes('platform')) return 'platform';
  if (h.includes('handle') || h.includes('user')) return 'handle';
  if (h.includes('name')) return 'name';
  if (h.includes('phone') || h.includes('mobile') || h.includes('whats')) return 'phone';
  if (h.includes('mail')) return 'email';
  if (h.includes('summary') || h.includes('note')) return 'summary';
  return 'ignore';
}
