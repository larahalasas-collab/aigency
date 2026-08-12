/**
 * storage-lib — per-organization media storage with server-side access checks.
 *
 * Media lives on disk under a per-org directory (see config.ts). Every read /
 * write is gated by a tenant access check (access.ts) and every disk path is
 * traversal-guarded (paths.ts), so no session can ever reach another org's files.
 *
 * The two routes this module owns — POST /api/media/upload and
 * GET /api/media/[...path] — are thin handlers over these helpers.
 */
export type { StoredMedia, SaveMediaInput, MediaContent } from './types';

export { MAX_UPLOAD_BYTES, storageRoot } from './config';

export {
  ALLOWED_MIME,
  isAllowedMime,
  mimeForFilename,
  extForMime,
  extOf,
} from './mime';

export {
  StoragePathError,
  sanitizeSegment,
  orgDir,
  resolveMediaPath,
  mediaUrl,
} from './paths';

export {
  saveMedia,
  readMedia,
  deleteMedia,
  listMedia,
  mediaExists,
  signMediaUrl,
  verifyMediaSignature,
  SIGNED_URL_TTL_MS,
} from './storage';

export {
  MEDIA_UPLOAD_ROLES,
  getMediaSession,
  assertCanReadMedia,
  assertCanUploadMedia,
} from './access';
