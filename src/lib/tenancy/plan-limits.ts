/**
 * Plan-limit gate — STUB (always allows), shaped for a real billing backend.
 *
 * Today every check returns `allowed: true`: the app ships without metered
 * billing. The RETURN SHAPE is the real contract, so wiring Stripe (or usage
 * counters) later is a body change inside `checkPlanLimit`, not a call-site
 * change. Routes should already gate creates behind it:
 *
 *   const limit = await checkPlanLimit(org, 'content.create');
 *   if (!limit.allowed) return NextResponse.json({ error: limit.reason }, { status: 402 });
 *
 * (402 Payment Required is the conventional status for a plan cap.)
 */
import type { OrgLike } from './types';

/** A metered action key, e.g. 'content.create', 'seat.add', 'campaign.create'. */
export type PlanAction = string;

export interface PlanLimitResult {
  /** Whether the action is permitted right now. */
  allowed: boolean;
  /** The action that was checked. */
  action: PlanAction;
  /** The org's plan slug. */
  plan: string;
  /** The cap for this action on this plan, or `null` for unlimited. */
  limit: number | null;
  /** How many the org has already consumed this period. */
  used: number;
  /** `limit - used`, or `null` when unlimited. */
  remaining: number | null;
  /** Human-readable reason when `allowed` is false. */
  reason?: string;
}

/**
 * Check whether `org` may perform `action`. Stub implementation: always allowed,
 * unlimited. Swap the body for a plan-matrix + usage lookup to enforce caps —
 * the signature and result shape are stable.
 *
 * `org` may be a full Organization row or any `{ id, plan? }` object; only
 * `plan` is read here, so passing a lightweight object is fine.
 */
export async function checkPlanLimit(
  org: OrgLike | null | undefined,
  action: PlanAction,
): Promise<PlanLimitResult> {
  const plan = (org?.plan ?? 'free') || 'free';

  // ── Stripe-ready seam ─────────────────────────────────────────────────────
  // const limit = PLAN_LIMITS[plan]?.[action] ?? null;      // null = unlimited
  // const used  = await countUsage(org.id, action);
  // const allowed = limit == null || used < limit;
  // return { allowed, action, plan, limit, used,
  //          remaining: limit == null ? null : Math.max(0, limit - used),
  //          reason: allowed ? undefined : `Your ${plan} plan limit for ${action} was reached.` };
  // ──────────────────────────────────────────────────────────────────────────

  return {
    allowed: true,
    action,
    plan,
    limit: null,
    used: 0,
    remaining: null,
  };
}

/** Boolean convenience wrapper around `checkPlanLimit`. */
export async function isWithinPlanLimit(
  org: OrgLike | null | undefined,
  action: PlanAction,
): Promise<boolean> {
  return (await checkPlanLimit(org, action)).allowed;
}
