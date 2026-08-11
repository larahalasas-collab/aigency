/**
 * `/[locale]/admin`, the post-login landing for the admin/owner role.
 *
 * The canonical login (auth bundle, locked) routes admins to `/<locale>/admin`.
 * This app's admin workspace IS the (app) module shell rooted at the dashboard,
 * so send the owner straight there. The `admin` prefix is gated to the `admin`
 * role by the middleware (src/lib/auth/role-gates.ts), so reaching this file
 * already implies an authenticated admin.
 */
import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function AdminIndexPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  redirect(`/${locale}/dashboard`);
}
