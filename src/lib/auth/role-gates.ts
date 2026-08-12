/**
 * Role-based route gates — factory auth/i18n bundle.
 *
 * The middleware (src/middleware.ts) enforces these BEFORE any page renders,
 * which is the ONLY reliable way to protect a role-scoped area. A `redirect()`
 * inside a Server-Component `layout.tsx` does NOT stop the child page from
 * server-rendering — Next.js still streams the protected page's data in an HTTP
 * 200 and only bounces the browser client-side, so an authenticated WRONG-ROLE
 * user (or any scripted client) can read the protected data straight from the
 * RSC payload. The middleware gate closes that hole. (diyar 2026-07-01: an
 * authenticated buyer could GET /<locale>/admin/users and read the admin user
 * list from the 200 response body.)
 *
 * Each gate maps a path prefix — the segment AFTER the locale, e.g. the "admin"
 * in /en/admin/users — to the roles allowed there.
 *
 * ➜ WHEN YOU ADD A ROLE-SCOPED AREA (agent portal, staff dashboard, seller
 *   console, …) ADD its prefix here. THIS MAP — not a layout redirect() — is
 *   what actually protects the data. Keep the matching server-side guard in the
 *   area's (protected)/layout.tsx too (defense in depth), but the gate below is
 *   the authoritative one.
 */
export type RoleGate = { prefix: string; allow: string[] };

/**
 * The internal team. Everyone EXCEPT `client` — a `client`-role user only ever
 * sees the minimal /portal, never a staff workspace module. (The (app) route
 * group's parentheses are NOT a URL segment, so each staff module's own first
 * segment — leads, sales, content, … — is what the middleware matches.)
 */
export const STAFF_ROLES = ['owner', 'admin', 'manager', 'sales', 'content'] as const;

/** Every first-segment prefix under the authenticated (app) workspace. */
const APP_MODULE_PREFIXES = [
  'dashboard',
  'leads',
  'sales',
  'content',
  'campaigns',
  'attribution',
  'metrics',
  'analytics',
  'notifications',
  'playbook',
  'settings',
  'inbox',
  'worklist',
  'agents',
] as const;

export const ROLE_GATES: RoleGate[] = [
  // The canonical login routes both `admin` AND `owner` to /<locale>/admin
  // (login page isAdmin regex matches "owner"). That page just forwards to
  // /dashboard — which already allows every STAFF_ROLE incl. owner. If `owner`
  // were not allowed through this gate, the seeded owner account would be
  // bounced straight back to /login right after a successful sign-in (the
  // "logged in then immediately kicked out" bug).
  { prefix: 'admin', allow: ['admin', 'owner'] },
  // client-portal module: /[locale]/portal is client-role-only (admin allowed too).
  { prefix: 'portal', allow: ['client', 'admin'] },
  // Staff workspace: a role=client session is blocked BEFORE render from every
  // (app) module — it can only reach /portal above.
  ...APP_MODULE_PREFIXES.map((prefix) => ({ prefix, allow: [...STAFF_ROLES] })),
  // Workspace root `/<locale>` (area segment '') — the role-aware landing that
  // forwards staff → /dashboard and client → /portal. It is an AUTHED route
  // (see __factory/test-config.json authedRoutes): any signed-in role may reach
  // it, anonymous must NOT. Without this gate the only guard was the (app)
  // layout's redirect(), which streams an HTTP 200 with a client-side bounce —
  // an HTTP-level check (or scripted client) sees a 200 instead of a redirect
  // to login. The middleware gate returns a real 307 BEFORE any render.
  { prefix: '', allow: [...STAFF_ROLES, 'client'] },
];
