/**
 * Small presentational building blocks shared across module pages.
 * Pure (no 'use client', no data access), usable in server AND client trees.
 */
import * as React from 'react';
import { Badge } from '@/components/ui';
import type { BadgeTone } from '../_lib/format';
import { ModuleIcon } from './icons';
import type { ModuleKey } from './modules';

export function Pill({ tone, children }: { tone: BadgeTone; children: React.ReactNode }) {
  const variant = (tone === 'default' ? 'default' : tone) as
    | 'default'
    | 'secondary'
    | 'outline'
    | 'success'
    | 'warning'
    | 'destructive';
  return <Badge variant={variant}>{children}</Badge>;
}

export function PageHeader({
  icon,
  title,
  subtitle,
  actions,
}: {
  icon?: ModuleKey;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex items-start gap-4">
        {icon && (
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[var(--surface-hover)] text-[var(--primary)]">
            <ModuleIcon name={icon} className="h-6 w-6" />
          </span>
        )}
        <div className="min-w-0">
          <h1 className="text-2xl font-bold leading-tight tracking-tight text-[var(--foreground)]">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1 text-[15px] leading-relaxed text-[var(--color-text-muted)]">{subtitle}</p>
          )}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
      <div className="text-xs font-medium uppercase tracking-wide text-[var(--color-text-muted)]">
        {label}
      </div>
      <div className="mt-1.5 text-2xl font-bold text-[var(--foreground)]">{value}</div>
      {hint && <div className="mt-1 text-xs text-[var(--color-text-muted)]">{hint}</div>}
    </div>
  );
}

export function Panel({
  title,
  actions,
  children,
  className,
}: {
  title?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm ${className ?? ''}`}
    >
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-5 py-3.5">
          {title && <h2 className="text-sm font-semibold text-[var(--foreground)]">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function EmptyState({ icon, message }: { icon?: ModuleKey; message: string }) {
  return (
    <div className="grid place-items-center rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] px-6 py-14 text-center">
      {icon && (
        <span className="mb-4 grid h-14 w-14 place-items-center rounded-full border border-dashed border-[var(--border)] bg-[var(--background)] text-[var(--primary)]">
          <ModuleIcon name={icon} className="h-6 w-6" />
        </span>
      )}
      <p className="max-w-md text-[15px] leading-relaxed text-[var(--color-text-muted)]">{message}</p>
    </div>
  );
}
