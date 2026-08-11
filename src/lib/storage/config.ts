/**
 * storage-lib configuration — where per-org media lives on disk + upload limits.
 */
import path from 'path';

/** Maximum accepted upload size (bytes). Default 10 MB. */
export const MAX_UPLOAD_BYTES = Number(process.env.MEDIA_MAX_BYTES) || 10 * 1024 * 1024;

/**
 * Resolve the on-disk root that holds every organization's media directory.
 *
 * Priority:
 *   1. MEDIA_ROOT env (explicit override)
 *   2. next to the SQLite database volume (DATABASE_URL="file:/data/dev.db" →
 *      "/data/media") — the factory container mounts /data as the writable volume,
 *      so media survives restarts alongside the DB.
 *   3. "<cwd>/var/media" for local dev.
 *
 * The directory is created lazily (mkdir -p) on first write.
 */
export function storageRoot(): string {
  const explicit = process.env.MEDIA_ROOT?.trim();
  if (explicit) return path.resolve(explicit);

  const dbUrl = process.env.DATABASE_URL ?? '';
  if (dbUrl.startsWith('file:')) {
    const raw = dbUrl.slice('file:'.length);
    const abs = path.isAbsolute(raw) ? raw : path.resolve(process.cwd(), raw);
    return path.join(path.dirname(abs), 'media');
  }

  return path.join(process.cwd(), 'var', 'media');
}
