/**
 * tenancy-lib — multi-tenant enforcement primitives for AI Gency.
 *
 * Every server route that touches tenant data should:
 *   1. authorize(session, targetOrgId, allowedRoles)   — the gate
 *   2. build queries with orgScope(session, where)     — never leak a tenant
 *   3. checkPlanLimit(org, action) before a metered create
 *   4. logEvent(...) / logEventForSession(...)          — audit trail
 */
export type { TenantSession, OrgLike } from './types';
export { PRIVILEGED_ROLES } from './types';

export {
  authorize,
  authorizeWith,
  canAccess,
  authErrorResponse,
  AuthorizationError,
  type AuthorizeOptions,
} from './authorize';

export {
  orgScope,
  orgScopeData,
  assertSameOrg,
  currentOrgId,
  OrgScopeError,
} from './org-scope';

export {
  checkPlanLimit,
  isWithinPlanLimit,
  type PlanAction,
  type PlanLimitResult,
} from './plan-limits';

export { logEvent, logEventForSession, type LogEventInput } from './audit';
