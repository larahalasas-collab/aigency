'use client';
/**
 * Attribution, public-form sharing panel (client for the copy interactions).
 * The origin is resolved lazily on mount (no SSR window): markup ships with
 * relative paths, then copy values are prefixed with window.location.origin.
 */
import * as React from 'react';
import { useTranslations } from 'next-intl';
import { CopyButton } from '../../_components/CopyButton';

export function AttributionPanels({ slug, firstSlug }: { slug: string; firstSlug: string }) {
  const t = useTranslations('app.ui');
  const [origin, setOrigin] = React.useState('');

  React.useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const formPath = `/f/${slug}`;
  const shortPath = `/l/${firstSlug}`;
  const formUrl = origin ? `${origin}${formPath}` : formPath;
  const shortUrl = origin ? `${origin}${shortPath}` : shortPath;
  const embed = `<iframe src="${origin || ''}${formPath}" width="100%" height="640" style="border:0;border-radius:16px" title="Lead form" loading="lazy"></iframe>`;

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm">
      <div className="border-b border-[var(--border)] px-5 py-3.5">
        <h2 className="text-sm font-semibold text-[var(--foreground)]">{t('attribution.publicForm')}</h2>
      </div>
      <div className="space-y-5 p-5">
        {/* Public form URL */}
        <div className="space-y-1.5">
          <div className="text-xs font-medium uppercase tracking-wide text-[var(--color-text-muted)]">
            {t('attribution.formUrl')}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <code
              dir="ltr"
              className="min-w-0 flex-1 truncate rounded-md border border-[var(--border)] bg-[var(--surface-hover)] px-3 py-1.5 text-sm text-[var(--foreground)]"
            >
              {formUrl}
            </code>
            <CopyButton value={formUrl} label={t('attribution.formUrl')} />
          </div>
        </div>

        {/* Embed snippet */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-medium uppercase tracking-wide text-[var(--color-text-muted)]">
              {t('attribution.embed')}
            </div>
            <CopyButton value={embed} label={t('attribution.embed')} />
          </div>
          <pre
            dir="ltr"
            className="overflow-x-auto rounded-md border border-[var(--border)] bg-[var(--surface-hover)] px-3 py-2.5 text-xs leading-relaxed text-[var(--foreground)]"
          >
            <code>{embed}</code>
          </pre>
        </div>

        {/* Short link + QR note */}
        <div className="space-y-1.5">
          <div className="text-xs font-medium uppercase tracking-wide text-[var(--color-text-muted)]">
            {t('attribution.shortLink')}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <code
              dir="ltr"
              className="min-w-0 flex-1 truncate rounded-md border border-[var(--border)] bg-[var(--surface-hover)] px-3 py-1.5 text-sm text-[var(--foreground)]"
            >
              {shortUrl}
            </code>
            <CopyButton value={shortUrl} label={t('attribution.shortLink')} />
          </div>
          <div className="flex items-center gap-3 pt-1">
            <div
              aria-hidden
              className="grid h-16 w-16 shrink-0 place-items-center rounded-lg border border-dashed border-[var(--border)] bg-[var(--surface-hover)] text-[10px] font-medium uppercase tracking-wide text-[var(--color-text-muted)]"
            >
              {t('attribution.qr')}
            </div>
            <p className="text-xs leading-relaxed text-[var(--color-text-muted)]">
              {t('attribution.downloadQr')}, {t('attribution.qr')}.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
