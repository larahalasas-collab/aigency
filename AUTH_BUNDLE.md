# Authentication (factory auth bundle)

This project's admin authentication was stamped from the factory **auth bundle** —
real, tested email+password auth against a database `User`, not a password-only env check.

## Login credentials (also in the project docs)
- **URL:** `/en/login`
- **Email:** `admin@aigency.com`
- **Password:** `Admin@12345`

## What was added
- `src/lib/auth/password.ts` — bcrypt hash/verify.
- `src/lib/auth/session.ts` — signed, expiring session cookie (HMAC, key = `SESSION_SECRET`).
- `src/lib/auth/require-admin.ts` — `requireAuth()` / `requireAdmin()` server guards.
- `src/app/api/auth/login/route.ts` + `logout/route.ts` — email+password login / logout.
- The admin login page at `/en/login`.
- `prisma/seed-admin.ts` — upserts the admin user (hashed).
- `prisma/_bundles/user.prisma` — the `User` model fragment.

## Wiring (already done by the scaffold; here for reference)
1. The `User` model fragment is merged into `prisma/schema.prisma`.
2. `prisma/seed.ts` calls `seedAdmin(prisma)` so the admin exists on first deploy.
3. A Prisma client is exported from `@/lib/db`.
4. `SESSION_SECRET` is auto-provisioned into `.env` by the factory at deploy.
5. Protect any admin segment by calling `requireAdmin()` at the top of its
   `layout.tsx` (or `requireRole([...])` on the RBAC tier).
