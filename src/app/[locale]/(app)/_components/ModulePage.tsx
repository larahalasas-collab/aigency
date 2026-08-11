/**
 * Shared placeholder page for every module, an HONEST, translated empty state.
 * Zero fabricated data: it shows the module title, a plain description of what
 * the module will do, and a "coming soon" empty state. Server component, reads
 * translations via next-intl/server so title/subtitle/empty come from the catalog
 * (fully translated per locale, RTL-aware).
 */
import { getTranslations } from 'next-intl/server';
import { ModuleIcon, SparkleIcon } from './icons';
import type { ModuleKey } from './modules';

export async function ModulePage({ moduleKey }: { moduleKey: ModuleKey }) {
  const t = await getTranslations('app');
  const title = t(`pages.${moduleKey}.title`);
  const subtitle = t(`pages.${moduleKey}.subtitle`);
  const empty = t(`pages.${moduleKey}.empty`);

  return (
    <section className="animate-fade-up">
      <header className="mb-8 flex items-start gap-4">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[var(--surface-hover)] text-[var(--primary)]">
          <ModuleIcon name={moduleKey} className="h-6 w-6" />
        </span>
        <div className="min-w-0">
          <h1 className="text-2xl font-bold leading-tight tracking-tight text-[var(--foreground)]">
            {title}
          </h1>
          <p className="mt-1.5 text-[15px] leading-relaxed text-[var(--color-text-muted)]">
            {subtitle}
          </p>
        </div>
      </header>

      <div className="grid place-items-center rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-6 py-16 text-center shadow-sm">
        <span className="grid h-16 w-16 place-items-center rounded-full border border-dashed border-[var(--border)] bg-[var(--background)] text-[var(--primary)]">
          <ModuleIcon name={moduleKey} className="h-7 w-7" />
        </span>

        <span className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-hover)] px-3 py-1 text-xs font-medium text-[var(--primary)]">
          <SparkleIcon className="h-3.5 w-3.5" />
          {t('emptyBadge')}
        </span>

        <h2 className="mt-4 text-lg font-semibold text-[var(--foreground)]">{title}</h2>
        <p className="mt-2 max-w-md text-[15px] leading-relaxed text-[var(--color-text-muted)]">
          {empty}
        </p>
      </div>
    </section>
  );
}
