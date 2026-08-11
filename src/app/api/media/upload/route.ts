/**
 * POST /api/media/upload — store an uploaded file in the caller's organization.
 *
 * Owner module: storage-lib. Accepts multipart/form-data with a `file` field.
 * Access: any signed-in member with an upload role (owner/admin/manager/content/
 * sales) — enforced by tenancy `authorize`. The file is written into the
 * session's own org directory; the org is NEVER taken from client input.
 */
import { NextRequest, NextResponse } from 'next/server';
import {
  getMediaSession,
  assertCanUploadMedia,
  saveMedia,
  isAllowedMime,
  MAX_UPLOAD_BYTES,
} from '@/lib/storage';
import { AuthorizationError } from '@/lib/tenancy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const session = await getMediaSession();
    const authed = assertCanUploadMedia(session); // throws AuthorizationError (401/403)

    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return NextResponse.json({ error: 'Expected multipart/form-data.' }, { status: 400 });
    }

    const file = form.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'No file provided (field "file").' }, { status: 400 });
    }
    if (file.size === 0) {
      return NextResponse.json({ error: 'The uploaded file is empty.' }, { status: 400 });
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      const mb = Math.round(MAX_UPLOAD_BYTES / (1024 * 1024));
      return NextResponse.json({ error: `File too large (max ${mb} MB).` }, { status: 413 });
    }

    const contentType = file.type || 'application/octet-stream';
    if (!isAllowedMime(contentType)) {
      return NextResponse.json(
        { error: `Unsupported file type: ${contentType}` },
        { status: 415 },
      );
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const media = await saveMedia(authed.organizationId, {
      filename: file.name || 'upload',
      contentType,
      bytes,
    });

    return NextResponse.json({ ok: true, media }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('[media/upload] failed:', err);
    return NextResponse.json({ error: 'Upload failed. Please try again.' }, { status: 500 });
  }
}
