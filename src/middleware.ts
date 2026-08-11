import createMiddleware from 'next-intl/middleware';
import { NextRequest, NextResponse } from 'next/server';
import { routing } from './i18n/routing';
import { ROLE_GATES } from './lib/auth/role-gates';

/**
 * Middleware — factory i18n bundle (AUTH variant — this project has role-scoped areas).
 *
 * AUTHORITATIVE role gate. A Server-Component `layout.tsx` that calls redirect()
 * does NOT stop its child page from rendering — Next.js streams the protected
 * page's RSC payload in an HTTP 200 and only bounces the browser client-side, so
 * an authenticated WRONG-ROLE user (or any scripted client) can read protected
 * data straight from the 200 body. The middleware runs BEFORE any render and
 * returns the redirect Response itself, so it is the reliable gate. The
 * role→prefix policy lives in src/lib/auth/role-gates.ts — extend it when you add
 * a role-scoped area. (diyar 2026-07-01: an authenticated buyer could GET
 * /<locale>/admin/users and read the admin user list from the RSC flight payload.)
 *
 * The BARE variant (middleware.ts.tmpl) is stamped instead when the project has
 * no auth — a no-auth marketing site must NOT ship a role gate.
 */
const intlMiddleware = createMiddleware(routing);

/**
 * Read the role from the session cookie WITHOUT verifying the HMAC signature.
 * Safe for a GATING decision: a user cannot mint a cookie for a role they were
 * never issued (only the server signs cookies), and the area's (protected)
 * layout still does a full signature verify server-side. Any decode failure →
 * null → treated as unauthenticated (fail safe). Edge-runtime safe (no node
 * Buffer / node:crypto — uses atob + TextDecoder).
 */
function readRole(token: string | undefined): string | null {
  if (!token) return null;
  try {
    const payload = token.split('.')[0];
    if (!payload) return null;
    let b64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    b64 += '='.repeat((4 - (b64.length % 4)) % 4);
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const body = JSON.parse(new TextDecoder().decode(bytes)) as { role?: string; exp?: number };
    if (typeof body.exp === 'number' && body.exp < Date.now()) return null;
    return typeof body.role === 'string' ? body.role : null;
  } catch {
    return null;
  }
}

export default function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const seg = pathname.split('/'); // ['', '<locale>', '<area>', ...]
  const locale = seg[1] || routing.defaultLocale;
  const area = seg[2] || '';
  const gate = ROLE_GATES.find((g) => g.prefix === area);
  // Never gate the login page itself (it must stay reachable to sign in).
  if (gate && !pathname.includes(`/${area}/login`)) {
    const role = readRole(req.cookies.get('session')?.value);
    if (!role || !gate.allow.includes(role)) {
      // No session, expired, or WRONG role → bounce to the canonical login
      // (which role-routes after a successful sign-in). Blocks BEFORE any render,
      // so the protected page's data never reaches the client.
      return NextResponse.redirect(new URL(`/${locale}/login`, req.url));
    }
  }
  return intlMiddleware(req);
}

export const config = {
  // Match everything except API, Next internals, and static files.
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
};
