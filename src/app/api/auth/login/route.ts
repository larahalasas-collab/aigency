/**
 * POST /api/auth/login — factory auth bundle.
 * Verifies EMAIL + PASSWORD against the seeded User table and issues a signed
 * session cookie. (Never a password-only env check — the credential is a row.)
 *
 * Depends on a Prisma client exported from `@/lib/db` and a `User` model with
 * `email` (unique) + `passwordHash` (+ `role`). The prisma bundle / schema
 * provides those.
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { verifyPassword } from '@/lib/auth/password';
import { setSession } from '@/lib/auth/session';

export async function POST(req: NextRequest) {
  let email = '';
  let password = '';
  try {
    const body = await req.json();
    email = String(body.email || '').toLowerCase().trim();
    password = String(body.password || '');
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  if (!email || !password) {
    return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    // Same message for "no such user" and "wrong password" — don't leak which.
    return NextResponse.json({ error: 'Incorrect email or password.' }, { status: 401 });
  }

  await setSession({ userId: user.id, email: user.email, role: user.role });
  // Return the role so the login page can route by role (admin → admin home,
  // everyone else → "/"). Multi-role apps (admin + agent + customer) share ONE
  // login; without the role the page would push every user to the admin home.
  return NextResponse.json({ ok: true, role: user.role });
}
