'use client';
/**
 * Leads list with filters (level / status / rep / platform / source) + search.
 * Pattern B: mobile cards + desktop table (7+ columns), no data hidden, no
 * horizontal scroll. Sales reps see only their own leads (enforced server-side).
 */
import * as React from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Button, Input, Select } from '@/components/ui';
import { Pill, PageHeader, EmptyState } from '../../_components/bits';
import {
  LEAD_LEVELS,
  LEAD_STATUSES,
  PLATFORMS,
  SOURCE_TYPES,
  STATUS_TONE,
  LEVEL_TONE,
  formatMoney,
  formatDate,
  daysUntil,
} from '../../_lib/format';
import { LeadForm, type LeadFormInitial } from './LeadForm';
import { LeadsImport } from './LeadsImport';

export interface LeadRow {
  id: string;
  platform: string;
  handle: string;
  name: string | null;
  level: string;
  status: string;
  source: string;
  contactJson: string | null;
  service: string | null;
  expectedValue: number | null;
  currency: string | null;
  nextActionAt: string | null;
  lastTouchAt: string | null;
  needsReassignment: boolean;
  assignedRepId: string | null;
  assignedRepName: string | null;
}

interface Props {
  locale: string;
  rows: LeadRow[];
  reps: { id: string; name: string; isActive: boolean }[];
  publications: { id: string; label: string }[];
  canManage: boolean;
  isSales: boolean;
  onlyMineNote: string | null;
}

export function LeadsView({ locale, rows, reps, publications, canManage, isSales, onlyMineNote }: Props) {
  const t = useTranslations('app.ui');
  const [q, setQ] = React.useState('');
  const [level, setLevel] = React.useState('all');
  const [status, setStatus] = React.useState('all');
  const [platform, setPlatform] = React.useState('all');
  const [source, setSource] = React.useState('all');
  const [rep, setRep] = React.useState('all');
  const [formOpen, setFormOpen] = React.useState(false);
  const [importOpen, setImportOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<LeadFormInitial | null>(null);

  const filtered = React.useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (level !== 'all' && r.level !== level) return false;
      if (status !== 'all' && r.status !== status) return false;
      if (platform !== 'all' && r.platform !== platform) return false;
      if (source !== 'all' && r.source !== source) return false;
      if (rep !== 'all' && (rep === 'none' ? r.assignedRepId : r.assignedRepId !== rep)) return false;
      if (needle) {
        const hay = `${r.name ?? ''} ${r.handle}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [rows, q, level, status, platform, source, rep]);

  const reassignCount = rows.filter((r) => r.needsReassignment).length;

  function openNew() {
    setEditing(null);
    setFormOpen(true);
  }
  function openEdit(r: LeadRow) {
    setEditing({
      id: r.id,
      platform: r.platform,
      handle: r.handle,
      name: r.name,
      contactJson: r.contactJson,
      level: r.level,
      source: r.source,
      service: r.service,
      expectedValue: r.expectedValue,
      currency: r.currency,
    });
    setFormOpen(true);
  }

  return (
    <section className="animate-fade-up">
      <PageHeader
        icon="leads"
        title={t('leads.title')}
        subtitle={t('count', { n: rows.length })}
        actions={
          <>
            {canManage && (
              <Button variant="outline" size="sm" onClick={() => setImportOpen(true)}>
                {t('leads.importCsv')}
              </Button>
            )}
            <Button size="sm" onClick={openNew}>
              + {t('leads.addLead')}
            </Button>
          </>
        }
      />

      {onlyMineNote && (
        <p className="mb-4 rounded-lg border border-[var(--border)] bg-[var(--surface-hover)] px-3 py-2 text-sm text-[var(--color-text-muted)]">
          {onlyMineNote}
        </p>
      )}

      {canManage && reassignCount > 0 && (
        <p className="mb-4 rounded-lg border border-[var(--color-warning)]/40 bg-[color:rgb(217_119_6_/_0.08)] px-3 py-2 text-sm text-[var(--foreground)]">
          {t('leads.reassignQueue')}: {reassignCount}
        </p>
      )}

      {/* Filters */}
      <div className="mb-5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-6">
        <div className="sm:col-span-2 lg:col-span-1">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('leads.searchPlaceholder')} />
        </div>
        <Select value={level} onChange={(e) => setLevel(e.target.value)} aria-label={t('leads.filterLevel')}>
          <option value="all">{t('common.level')}: {t('common.all')}</option>
          {LEAD_LEVELS.map((l) => (
            <option key={l} value={l}>{t(`level.${l}`)}</option>
          ))}
        </Select>
        <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label={t('leads.filterStatus')}>
          <option value="all">{t('common.status')}: {t('common.all')}</option>
          {LEAD_STATUSES.map((sVal) => (
            <option key={sVal} value={sVal}>{t(`leadStatus.${sVal}`)}</option>
          ))}
        </Select>
        <Select value={platform} onChange={(e) => setPlatform(e.target.value)} aria-label={t('common.platform')}>
          <option value="all">{t('common.platform')}: {t('common.all')}</option>
          {PLATFORMS.map((p) => (
            <option key={p} value={p}>{t(`platform.${p}`)}</option>
          ))}
        </Select>
        <Select value={source} onChange={(e) => setSource(e.target.value)} aria-label={t('leads.filterSource')}>
          <option value="all">{t('common.source')}: {t('common.all')}</option>
          {SOURCE_TYPES.map((sc) => (
            <option key={sc} value={sc}>{t(`sourceType.${sc}`)}</option>
          ))}
        </Select>
        {!isSales && (
          <Select value={rep} onChange={(e) => setRep(e.target.value)} aria-label={t('leads.filterRep')}>
            <option value="all">{t('leads.filterRep')}: {t('common.all')}</option>
            <option value="none">{t('common.unassigned')}</option>
            {reps.map((r) => (
              <option key={r.id} value={r.id}>{r.name}</option>
            ))}
          </Select>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon="leads" message={rows.length === 0 ? t('leads.addFirst') : t('common.noResults')} />
      ) : (
        <>
          {/* Mobile cards */}
          <div className="flex flex-col gap-3 md:hidden">
            {filtered.map((r) => (
              <LeadCard key={r.id} r={r} locale={locale} onEdit={() => openEdit(r)} t={t} />
            ))}
          </div>

          {/* Desktop table */}
          <div className="hidden overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] text-start text-xs uppercase tracking-wide text-[var(--color-text-muted)]">
                  <th className="px-4 py-3 text-start font-medium">{t('leads.leadName')}</th>
                  <th className="px-4 py-3 text-start font-medium">{t('common.level')}</th>
                  <th className="px-4 py-3 text-start font-medium">{t('common.status')}</th>
                  <th className="px-4 py-3 text-start font-medium">{t('common.source')}</th>
                  <th className="px-4 py-3 text-start font-medium">{t('leads.assignedRep')}</th>
                  <th className="px-4 py-3 text-start font-medium">{t('leads.deal')}</th>
                  <th className="px-4 py-3 text-start font-medium">{t('leads.nextAction')}</th>
                  <th className="px-4 py-3 text-end font-medium">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.id} className="border-b border-[var(--border)] last:border-0 hover:bg-[var(--surface-hover)]">
                    <td className="px-4 py-3">
                      <Link href={`/${locale}/leads/${r.id}`} className="font-medium text-[var(--foreground)] hover:text-[var(--primary)]">
                        {r.name || r.handle}
                      </Link>
                      <div className="text-xs text-[var(--color-text-muted)]">
                        {t(`platform.${r.platform}`)} · <span dir="ltr">{r.handle}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3"><Pill tone={LEVEL_TONE[r.level] ?? 'outline'}>{r.level}</Pill></td>
                    <td className="px-4 py-3"><Pill tone={STATUS_TONE[r.status] ?? 'secondary'}>{t(`leadStatus.${r.status}`)}</Pill></td>
                    <td className="px-4 py-3 text-[var(--color-text-muted)]">{t(`sourceType.${r.source}`)}</td>
                    <td className="px-4 py-3">
                      {r.needsReassignment ? (
                        <Pill tone="warning">{t('leads.reassignQueue')}</Pill>
                      ) : (
                        <span className="text-[var(--color-text-muted)]">{r.assignedRepName ?? t('common.unassigned')}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[var(--color-text-muted)]">
                      {r.expectedValue != null ? formatMoney(r.expectedValue, r.currency ?? 'SAR', locale) : '-'}
                    </td>
                    <td className="px-4 py-3"><NextAction iso={r.nextActionAt} locale={locale} t={t} /></td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(r)}>{t('common.edit')}</Button>
                        <Link href={`/${locale}/leads/${r.id}`}>
                          <Button variant="outline" size="sm">{t('common.view')}</Button>
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <LeadForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        locale={locale}
        publications={publications}
        initial={editing}
      />
      {canManage && <LeadsImport open={importOpen} onClose={() => setImportOpen(false)} />}
    </section>
  );
}

function NextAction({ iso, locale, t }: { iso: string | null; locale: string; t: ReturnType<typeof useTranslations> }) {
  if (!iso) return <span className="text-[var(--color-text-muted)]">{t('common.noNextAction')}</span>;
  const d = daysUntil(iso);
  const overdue = d !== null && d < 0;
  return (
    <span className={overdue ? 'font-medium text-[var(--color-error)]' : 'text-[var(--foreground)]'}>
      {formatDate(iso, locale)}
    </span>
  );
}

function LeadCard({
  r,
  locale,
  onEdit,
  t,
}: {
  r: LeadRow;
  locale: string;
  onEdit: () => void;
  t: ReturnType<typeof useTranslations>;
}) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <Link href={`/${locale}/leads/${r.id}`} className="block truncate font-semibold text-[var(--foreground)]">
            {r.name || r.handle}
          </Link>
          <div className="truncate text-xs text-[var(--color-text-muted)]">
            {t(`platform.${r.platform}`)} · <span dir="ltr">{r.handle}</span>
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <Pill tone={LEVEL_TONE[r.level] ?? 'outline'}>{r.level}</Pill>
          <Pill tone={STATUS_TONE[r.status] ?? 'secondary'}>{t(`leadStatus.${r.status}`)}</Pill>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
        <div><span className="text-[var(--color-text-muted)]">{t('common.source')}: </span>{t(`sourceType.${r.source}`)}</div>
        <div><span className="text-[var(--color-text-muted)]">{t('leads.assignedRep')}: </span>{r.assignedRepName ?? t('common.unassigned')}</div>
        <div><span className="text-[var(--color-text-muted)]">{t('leads.deal')}: </span>{r.expectedValue != null ? formatMoney(r.expectedValue, r.currency ?? 'SAR', locale) : '-'}</div>
        <div><span className="text-[var(--color-text-muted)]">{t('leads.nextAction')}: </span><NextAction iso={r.nextActionAt} locale={locale} t={t} /></div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="outline" size="sm" className="flex-1" onClick={onEdit}>{t('common.edit')}</Button>
        <Link href={`/${locale}/leads/${r.id}`} className="flex-1">
          <Button size="sm" className="w-full">{t('common.view')}</Button>
        </Link>
      </div>
    </div>
  );
}
