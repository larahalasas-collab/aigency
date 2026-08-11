/**
 * POST /api/auth/logout — factory auth bundle. Clears the session cookie.
 */
import { NextResponse } from 'next/server';
import { clearSession } from '@/lib/auth/session';

export async function POST() {
  await clearSession();
  return NextResponse.json({ ok: true });
}
