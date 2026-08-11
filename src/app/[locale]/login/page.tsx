'use client';
/**
 * Canonical login page, factory auth bundle. Email + password → POST
 * /api/auth/login, then ROUTE BY ROLE. ONE shared login serves every role (admin,
 * agent, staff, customer…), do NOT create per-role login pages. Lives at
 * `[locale]/login` so the intuitive URL works. Themed with the design-system CSS
 * variables (with neutral fallbacks) so it inherits the project palette; an
 * iteration can restyle it freely without changing the logic.
 */
import { useState, type FormEvent } from 'react';
import { useParams, useRouter } from 'next/navigation';

export default function LoginPage() {
  const router = useRouter();
  const params = useParams();
  // Keep the user in the locale they signed in with. Hardcoding `/en/admin` (or
  // pushing to a bare `/`) dropped the active locale and forced an extra
  // `/ → /en` redirect hop after login, an Arabic user at /ar/login was thrown
  // to the English app, and the bounce reads as "kicked out".
  const locale = (Array.isArray(params?.locale) ? params?.locale[0] : params?.locale) || 'en';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        // Route by ROLE: admins land on the admin home; every other role (agent,
        // staff, customer, …) lands on "/" so the role-aware home/nav takes over.
        // One shared login serves all roles, without this, agents/customers would
        // be pushed to the admin home they can't access.
        const role = String((data as { role?: string }).role || '').toLowerCase();
        const isAdmin = /admin|owner|super[-_ ]?admin|operator/.test(role);
        // Route by role, staying in the current locale. `/${locale}` resolves to
        // the (app) workspace root, which then role-lands staff → /dashboard and
        // client → /portal, so a valid session is never bounced back to /login.
        router.push(isAdmin ? `/${locale}/admin` : `/${locale}`);
        router.refresh();
        return;
      }
      setError((data as { error?: string }).error || 'Login failed. Please try again.');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const inputCls =
    'w-full min-w-0 box-border rounded-md border border-[var(--border,#d4d4d8)] bg-[var(--background,#fff)] px-3 py-2 text-[var(--foreground,#111)] outline-none transition-shadow focus:ring-2 focus:ring-[var(--ring,var(--primary,#4f46e5))]';

  return (
    <main className="grid min-h-[100dvh] place-items-center bg-[var(--background,#fafafa)] px-6 py-12">
      <form
        onSubmit={onSubmit}
        className="flex w-full max-w-sm flex-col gap-4 rounded-xl border border-[var(--border,#e4e4e7)] bg-[var(--card,#fff)] p-6 shadow-sm"
      >
        <h1 className="text-xl font-bold tracking-tight text-[var(--foreground,#111)]">Sign in</h1>
        <label className="flex flex-col gap-1.5 text-sm text-[var(--foreground,#111)]">
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            className={inputCls}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm text-[var(--foreground,#111)]">
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
            className={inputCls}
          />
        </label>
        {error ? <p className="m-0 text-sm text-red-600">{error}</p> : null}
        <button
          type="submit"
          disabled={busy}
          className="mt-1 inline-flex items-center justify-center rounded-md bg-[var(--primary,#111)] px-4 py-2 text-sm font-medium text-[var(--primary-foreground,#fff)] transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </main>
  );
}
