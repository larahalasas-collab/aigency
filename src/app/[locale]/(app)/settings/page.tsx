/**
 * Team & Settings, server component. Privileged roles (owner/admin/manager)
 * can edit org settings and toggle team activation; everyone else sees a
 * read-only view. All mutations go through PATCH /api/settings.
 */
import { loadAppContext } from '../_lib/context';
import { SettingsForm } from './_components/SettingsForm';

export const dynamic = 'force-dynamic';

export default async function SettingsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const ctx = await loadAppContext(locale);

  return (
    <section className="animate-fade-up">
      <SettingsForm
        locale={locale}
        currentUserId={ctx.session.userId}
        readOnly={!ctx.isPrivileged}
        org={{
          timezone: ctx.org.timezone,
          monthlyCap: ctx.org.monthlyCap,
          monthlyCapCurrency: ctx.org.monthlyCapCurrency,
          spendApprovalThreshold: ctx.org.spendApprovalThreshold,
          hashtagMax: ctx.org.hashtagMax,
        }}
        team={ctx.team.map((m) => ({
          id: m.id,
          name: m.name,
          email: m.email,
          role: m.role,
          isActive: m.isActive,
        }))}
      />
    </section>
  );
}
