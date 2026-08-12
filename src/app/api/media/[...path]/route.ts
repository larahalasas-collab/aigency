/**
 * GET /api/media/<orgId>/<key> — stream a stored media file.
 *
 * Owner module: storage-lib. Access is gated on EVERY request: the caller must
 * be an authenticated member of the org named in the path (tenancy `authorize`
 * rejects a cross-org read). The path is traversal-guarded in storage-lib, so a
 * key can never escape the org directory. A missing file / unsafe key → 404.
 */
import { NextRequest, NextResponse } from 'next/server';
import {
  getMediaSession,
  assertCanReadMedia,
  readMedia,
  verifyMediaSignature,
} from '@/lib/storage';
import { AuthorizationError } from '@/lib/tenancy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  try {
    const { path: segments } = await params;
    const parts = segments ?? [];
    if (parts.length < 2) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    const [organizationId, ...rest] = parts;
    const key = rest.join('/');

    // Access is granted by EITHER a valid signed URL (the mirror companion /
    // agent, which has no cookie) OR an authenticated member of the org.
    const exp = _request.nextUrl.searchParams.get('exp');
    const sig = _request.nextUrl.searchParams.get('sig');
    if (!verifyMediaSignature(organizationId, key, exp, sig)) {
      const session = await getMediaSession();
      assertCanReadMedia(session, organizationId); // throws AuthorizationError (401/403)
    }

    const found = await readMedia(organizationId, key);
    if (!found) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    return new NextResponse(new Uint8Array(found.data), {
      status: 200,
      headers: {
        'Content-Type': found.contentType,
        'Content-Length': String(found.size),
        'Cache-Control': 'private, max-age=3600',
      },
    });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('[media/get] failed:', err);
    return NextResponse.json({ error: 'Failed to read media.' }, { status: 500 });
  }
}
