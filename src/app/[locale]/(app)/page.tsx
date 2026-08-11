/**
 * Workspace root (`/[locale]`), sends signed-in users to the Dashboard.
 * The (app) layout has already required auth, so reaching here means the user is
 * authenticated; anonymous visitors were redirected to login by the layout.
 * Guarantees "/" resolves to rendered HTML (factory contract Rule 2).
 */
import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function WorkspaceRootPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  redirect(`/${locale}/dashboard`);
}
