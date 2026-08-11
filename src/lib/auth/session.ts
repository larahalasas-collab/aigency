/**
 * Stateless session token — factory auth bundle.
 *
 * A signed, expiring cookie: base64url(payload) + "." + HMAC-SHA256(payload).
 * The signing key is SESSION_SECRET (the factory auto-provisions a strong random
 * value at deploy, so this always has a real secret in production).
 *
 * Next.js 15: cookies() is async — always `await` it.
 */
import { createHmac, timingSafeEqual } from 'crypto';
import { cookies } from 'next/headers';

const COOKIE_NAME = 'session';
const MAX_AGE_SEC = 60 * 60 * 24 * 7; // 7 days

export interface SessionData {
  userId: string;
  email: string;
  role: string;
}

function getSecret(): string {
  return process.env.SESSION_SECRET || 'dev-insecure-secret-change-me';
}

function sign(payload: string): string {
  return createHmac('sha256', getSecret()).update(payload).digest('base64url');
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

export function createToken(data: SessionData): string {
  const body = { ...data, exp: Date.now() + MAX_AGE_SEC * 1000 };
  const payload = Buffer.from(JSON.stringify(body)).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

export function verifyToken(token: string | undefined | null): SessionData | null {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig || !safeEqual(sig, sign(payload))) return null;
  try {
    const body = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (typeof body.exp !== 'number' || body.exp < Date.now()) return null;
    return { userId: body.userId, email: body.email, role: body.role };
  } catch {
    return null;
  }
}

/** Set the session cookie. Call from a Route Handler / Server Action. */
export async function setSession(data: SessionData): Promise<void> {
  const jar = await cookies();
  jar.set(COOKIE_NAME, createToken(data), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: MAX_AGE_SEC,
  });
}

/** Read + verify the current session, or null. */
export async function getSession(): Promise<SessionData | null> {
  const jar = await cookies();
  return verifyToken(jar.get(COOKIE_NAME)?.value);
}

/** Clear the session cookie (logout). */
export async function clearSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE_NAME);
}
