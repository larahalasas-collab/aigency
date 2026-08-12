/**
 * Filesystem media operations — save / read / list / delete, per organization.
 *
 * Callers MUST gate access first (see access.ts / the tenancy `authorize` helper):
 * these functions trust the `organizationId` they are handed and only guarantee
 * that the file stays inside that org's directory. They never derive the org from
 * client input themselves.
 */
import { promises as fs } from 'fs';
import path from 'path';
import { randomBytes, createHmac, timingSafeEqual } from 'crypto';
import { orgDir, resolveMediaPath, mediaUrl } from './paths';
import { mimeForFilename, extForMime, extOf } from './mime';
import type { StoredMedia, SaveMediaInput, MediaContent } from './types';

/* ------------------------------------------------------------------ *
 * Signed media URLs
 *
 * The mirror companion (the `publisher` / `community` agents running on the
 * dedicated Mac) authenticate with a Bearer agent-API key, NOT a browser
 * cookie session — so they cannot use the session-gated GET /api/media route
 * directly. When a job is claimed the server hands them a SIGNED, short-lived
 * URL: an HMAC over `<org>:<key>:<exp>` that the media route verifies as an
 * alternative to a tenant session. The signature binds the org + key + expiry,
 * so it grants read access to exactly one file for a bounded window and can be
 * generated server-side without minting a cookie.
 * ------------------------------------------------------------------ */

/** Default lifetime of a signed media URL: 1 hour. */
export const SIGNED_URL_TTL_MS = 60 * 60 * 1000;

function signingSecret(): string {
  // A dedicated secret is preferred; fall back to the session-signing secret so
  // a deploy that only provisions SESSION_SECRET still has a real key.
  return (
    process.env.MEDIA_SIGNING_SECRET ||
    process.env.SESSION_SECRET ||
    'dev-insecure-media-secret-change-me'
  );
}

function computeSignature(organizationId: string, key: string, exp: number): string {
  return createHmac('sha256', signingSecret())
    .update(`${organizationId}:${key}:${exp}`)
    .digest('base64url');
}

/**
 * Build a signed, expiring URL that streams `<org>/<key>` WITHOUT a cookie
 * session. Appends `?exp=<epochMs>&sig=<hmac>` to the normal media URL.
 */
export function signMediaUrl(
  organizationId: string,
  key: string,
  ttlMs: number = SIGNED_URL_TTL_MS,
): string {
  const exp = Date.now() + Math.max(0, ttlMs);
  const sig = computeSignature(organizationId, key, exp);
  const base = mediaUrl(organizationId, key);
  return `${base}?exp=${exp}&sig=${encodeURIComponent(sig)}`;
}

/**
 * Verify a signed media URL's `exp` + `sig` query params for `<org>/<key>`.
 * Returns true only when the signature matches AND the URL has not expired.
 * Constant-time compare; any malformed / stale / mismatched input → false.
 */
export function verifyMediaSignature(
  organizationId: string,
  key: string,
  exp: string | number | null | undefined,
  sig: string | null | undefined,
): boolean {
  if (!sig) return false;
  const expNum = typeof exp === 'string' ? Number(exp) : exp;
  if (typeof expNum !== 'number' || !Number.isFinite(expNum) || expNum < Date.now()) {
    return false;
  }
  const expected = computeSignature(organizationId, key, expNum);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function toBuffer(bytes: Buffer | Uint8Array | ArrayBuffer): Buffer {
  if (Buffer.isBuffer(bytes)) return bytes;
  if (bytes instanceof ArrayBuffer) return Buffer.from(new Uint8Array(bytes));
  return Buffer.from(bytes);
}

function isEnoent(err: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as { code?: string }).code === 'ENOENT';
}

/**
 * Persist bytes into an organization's media directory under a fresh, collision-
 * resistant key. Returns the stored-media descriptor (including its fetch URL).
 */
export async function saveMedia(
  organizationId: string,
  input: SaveMediaInput,
): Promise<StoredMedia> {
  const buf = toBuffer(input.bytes);

  const declared = input.contentType && input.contentType !== 'application/octet-stream'
    ? input.contentType
    : mimeForFilename(input.filename);
  const contentType = declared.split(';')[0].trim();

  const ext = extOf(input.filename) || extForMime(contentType);
  const suffix = ext ? `.${ext.replace(/[^a-zA-Z0-9]/g, '')}` : '';
  const key = `${Date.now().toString(36)}-${randomBytes(6).toString('hex')}${suffix}`;

  const dir = orgDir(organizationId);
  await fs.mkdir(dir, { recursive: true });
  const abs = resolveMediaPath(organizationId, key);
  await fs.writeFile(abs, buf);

  return {
    key,
    filename: input.filename,
    contentType,
    size: buf.length,
    url: mediaUrl(organizationId, key),
    organizationId,
    updatedAt: Date.now(),
  };
}

/** Read a stored file, or `null` when it does not exist / the key is unsafe. */
export async function readMedia(
  organizationId: string,
  key: string,
): Promise<MediaContent | null> {
  let abs: string;
  try {
    abs = resolveMediaPath(organizationId, key);
  } catch {
    return null; // unsafe key → treat as "not found", never disclose why
  }
  try {
    const data = await fs.readFile(abs);
    return { data, contentType: mimeForFilename(key), size: data.length };
  } catch (err) {
    if (isEnoent(err)) return null;
    throw err;
  }
}

/** Delete a stored file. Returns whether a file was actually removed. */
export async function deleteMedia(organizationId: string, key: string): Promise<boolean> {
  let abs: string;
  try {
    abs = resolveMediaPath(organizationId, key);
  } catch {
    return false;
  }
  try {
    await fs.unlink(abs);
    return true;
  } catch (err) {
    if (isEnoent(err)) return false;
    throw err;
  }
}

/** List every file in an organization's media directory, newest first. */
export async function listMedia(organizationId: string): Promise<StoredMedia[]> {
  const dir = orgDir(organizationId);
  let names: string[];
  try {
    names = await fs.readdir(dir);
  } catch (err) {
    if (isEnoent(err)) return [];
    throw err;
  }

  const out: StoredMedia[] = [];
  for (const name of names) {
    let stat: import('fs').Stats;
    try {
      stat = await fs.stat(path.join(dir, name));
    } catch {
      continue;
    }
    if (!stat.isFile()) continue;
    out.push({
      key: name,
      filename: name,
      contentType: mimeForFilename(name),
      size: stat.size,
      url: mediaUrl(organizationId, name),
      organizationId,
      updatedAt: stat.mtimeMs,
    });
  }
  return out.sort((a, b) => b.updatedAt - a.updatedAt);
}

/** Whether a given media file exists (and its key is safe). */
export async function mediaExists(organizationId: string, key: string): Promise<boolean> {
  let abs: string;
  try {
    abs = resolveMediaPath(organizationId, key);
  } catch {
    return false;
  }
  try {
    const stat = await fs.stat(abs);
    return stat.isFile();
  } catch {
    return false;
  }
}
