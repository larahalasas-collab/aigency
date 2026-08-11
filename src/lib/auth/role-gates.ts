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

export const ROLE_GATES: RoleGate[] = [
  { prefix: 'admin', allow: ['admin'] },
  // client-portal module: /[locale]/portal is client-role-only (admin allowed too).
  { prefix: 'portal', allow: ['client', 'admin'] },
  // Examples — add the role-scoped areas your app actually ships:
  // { prefix: 'agent', allow: ['agent', 'admin'] },
  // { prefix: 'dashboard', allow: ['staff', 'admin'] },
];
