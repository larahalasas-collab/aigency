/**
 * Server-side app context loader for every (app) module page.
 * The (app) layout already required auth; here we resolve the TENANT session
 * (user + org + role) and, when missing, redirect to login. Every module page
 * calls loadAppContext() so org-scoping + role gating is uniform and can never
 * leak another tenant's data.
 */
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db';
import { getTenantSession } from '@/lib/auth/tenant-session';
import type { TenantSession } from '@/lib/tenancy';

export interface OrgSettings {
  id: string;
  name: string;
  slug: string;
  timezone: string;
  monthlyCap: number | null;
  monthlyCapCurrency: string;
  spendApprovalThreshold: number | null;
  hashtagMax: Record<string, number>;
}

export interface TeamMember {
  id: string;
  name: string | null;
  email: string;
  role: string;
  isActive: boolean;
}

export interface AppContext {
  session: TenantSession;
  org: OrgSettings;
  team: TeamMember[];
  /** owner/admin/manager — see everything, manage settings & approvals. */
  isPrivileged: boolean;
  /** sales role — sees ONLY leads assigned to them (RLS). */
  isSales: boolean;
  isManagerPlus: boolean;
}

const PRIVILEGED = new Set(['owner', 'admin', 'manager']);

function parseHashtagMax(json: string | null): Record<string, number> {
  if (!json) return { instagram: 30, tiktok: 5, x: 3, snapchat: 10 };
  try {
    const parsed = JSON.parse(json);
    if (parsed && typeof parsed === 'object') return parsed as Record<string, number>;
  } catch {
    /* fall through to default */
  }
  return { instagram: 30, tiktok: 5, x: 3, snapchat: 10 };
}

export async function loadAppContext(locale: string): Promise<AppContext> {
  const session = await getTenantSession();
  if (!session) redirect(`/${locale}/login`);

  const org = await prisma.organization.findUnique({ where: { id: session.organizationId } });
  if (!org) redirect(`/${locale}/login`);

  const team = await prisma.user.findMany({
    where: { organizationId: org.id },
    select: { id: true, name: true, email: true, role: true, isActive: true },
    orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
  });

  const isPrivileged = PRIVILEGED.has(session.role);
  return {
    session,
    org: {
      id: org.id,
      name: org.name,
      slug: org.slug,
      timezone: org.timezone,
      monthlyCap: org.monthlyCap,
      monthlyCapCurrency: org.monthlyCapCurrency,
      spendApprovalThreshold: org.spendApprovalThreshold,
      hashtagMax: parseHashtagMax(org.hashtagMaxJson),
    },
    team,
    isPrivileged,
    isSales: session.role === 'sales',
    isManagerPlus: isPrivileged,
  };
}

/**
 * Lead visibility (RLS): only privileged roles (owner/admin/manager) see every
 * lead. Everyone else — sales, and any other non-privileged role (content/
 * client) — sees ONLY leads assigned to them. For a content/client user that
 * assignment set is empty, so the CRM never leaks to a role that shouldn't read it.
 */
export function leadVisibilityWhere(ctx: AppContext): Record<string, unknown> {
  if (ctx.isPrivileged) return {};
  return { assignedRepId: ctx.session.userId };
}
