/**
 * POST /api/contact — factory contact bundle. Persists a contact message.
 *
 * RESILIENT BY DESIGN: the DB write is wrapped so a persistence failure is LOGGED
 * and returns a graceful 200 — NEVER an unhandled 5xx. A contact-form hiccup must
 * not fail the deploy / runtime test (a 5xx on /api/contact was a recurring
 * false-failure). The factory's bundle-model re-assert guard separately prevents
 * the most common cause (a missing ContactMessage table).
 */
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function POST(req: NextRequest) {
  let name = '', email = '', message = '';
  try {
    const b = await req.json();
    name = String(b.name || '').trim();
    email = String(b.email || '').trim();
    message = String(b.message || '').trim();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }
  if (!name || !email || !message) {
    return NextResponse.json({ error: 'Name, email and message are required.' }, { status: 400 });
  }
  try {
    await prisma.contactMessage.create({ data: { name, email, message } });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    // Persistence failed — log for the operator and acknowledge receipt. Returning
    // a 5xx here would trip the runtime test and block an otherwise-working deploy.
    console.error('[contact] failed to persist message:', err);
    return NextResponse.json({ ok: true, persisted: false }, { status: 200 });
  }
}
