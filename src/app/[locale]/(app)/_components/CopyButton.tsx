'use client';
/** One-click copy button with a transient "Copied" state. */
import * as React from 'react';
import { useTranslations } from 'next-intl';

export function CopyButton({
  value,
  label,
  className,
}: {
  value: string;
  label?: string;
  className?: string;
}) {
  const t = useTranslations('app.ui.common');
  const [copied, setCopied] = React.useState(false);

  const copy = React.useCallback(async () => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      /* clipboard unavailable, no-op */
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }, [value]);

  return (
    <button
      type="button"
      onClick={copy}
      className={
        className ??
        'inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]'
      }
      aria-label={label ? `${t('copy')} ${label}` : t('copy')}
    >
      {copied ? t('copied') : (label ?? t('copy'))}
    </button>
  );
}
