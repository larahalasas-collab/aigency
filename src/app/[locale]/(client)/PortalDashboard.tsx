'use client';

import { useState } from 'react';
import type { ComponentType, SVGProps } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { PortalStrings } from './strings';
import {
  CheckCircleIcon,
  ClockIcon,
  FolderIcon,
  InboxIcon,
  LogOutIcon,
} from './icons';

type Stat = {
  key: 'pending' | 'approved' | 'projects';
  label: string;
  value: number;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
};

export function PortalDashboard({
  t,
  email,
  locale,
}: {
  t: PortalStrings;
  email: string;
  locale: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      /* clearing the cookie is best-effort; navigate regardless */
    }
    router.push(`/${locale}/login`);
    router.refresh();
  }

  // Honest zeros, a placeholder portal has no approval data yet. Real figures,
  // never fabricated stats.
  const stats: Stat[] = [
    { key: 'pending', label: t.pending, value: 0, Icon: ClockIcon },
    { key: 'approved', label: t.approved, value: 0, Icon: CheckCircleIcon },
    { key: 'projects', label: t.projects, value: 0, Icon: FolderIcon },
  ];

  return (
    <div className="flex flex-col gap-8">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          <p className="text-xs font-medium text-foreground/50">{t.title}</p>
          <h1 className="text-2xl font-semibold text-foreground sm:text-3xl">{t.welcome}</h1>
          <p className="text-sm text-foreground/60">{t.subtitle}</p>
          {email ? (
            <p className="pt-1 text-xs text-foreground/50">
              {t.signedInAs}{' '}
              <span dir="ltr" className="font-medium text-foreground/70">
                {email}
              </span>
            </p>
          ) : null}
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={signOut}
          disabled={busy}
          className="w-full shrink-0 sm:w-auto"
        >
          <LogOutIcon className="h-4 w-4" />
          {busy ? t.signingOut : t.signOut}
        </Button>
      </header>

      {/* Stats */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {stats.map(({ key, label, value, Icon }) => (
          <Card key={key}>
            <CardContent className="flex items-center gap-4 p-5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded bg-muted text-foreground/70">
                <Icon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <div className="text-2xl font-semibold leading-none text-foreground">{value}</div>
                <div className="mt-1 truncate text-xs text-foreground/60">{label}</div>
              </div>
            </CardContent>
          </Card>
        ))}
      </section>

      {/* Approvals, honest empty state */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-foreground">{t.approvals}</h2>
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-foreground/50">
              <InboxIcon className="h-6 w-6" />
            </span>
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">{t.emptyTitle}</p>
              <p className="mx-auto max-w-sm text-sm text-foreground/60">{t.emptyBody}</p>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
