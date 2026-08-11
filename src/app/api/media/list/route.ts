/**
 * GET /api/media/list — list the media library for the caller's organization.
 *
 * Owner module: storage-lib. Powers the Content module's "media library with
 * reuse": the editor browses previously-uploaded files (newest first) and picks
 * one instead of re-uploading. Access is gated on every request — only members
 * of the org may list its media, and the org is taken from the SESSION, never
 * from client input, so no session can enumerate another tenant's files.
 *
 * Note: this static segment (`list`) takes precedence over the sibling catch-all
 * `/api/media/[...path]`, so the two routes never collide.
 */
import { NextResponse } from 'next/server';
import { getMediaSession, assertCanReadMedia, listMedia } from '@/lib/storage';
import { AuthorizationError } from '@/lib/tenancy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getMediaSession();
    const authed = assertCanReadMedia(session, session?.organizationId ?? '');

    const media = await listMedia(authed.organizationId);
    return NextResponse.json({ ok: true, media }, { status: 200 });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('[media/list] failed:', err);
    // Degrade gracefully — an empty library is a valid 200 render, never a 5xx.
    return NextResponse.json({ ok: true, media: [] }, { status: 200 });
  }
}
