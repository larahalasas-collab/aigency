/**
 * Path resolution + traversal defence for per-org media directories.
 *
 * SECURITY: every disk path is built here so a client can NEVER escape their own
 * organization's directory. `resolveMediaPath` rejects any key that resolves
 * outside `<root>/<org>/` (../, absolute paths, symlink-style tricks via
 * path.resolve normalization).
 */
import path from 'path';
import { storageRoot } from './config';

/** Thrown when a requested media path is unsafe (traversal / escape attempt). */
export class StoragePathError extends Error {
  readonly status = 400;
  constructor(message = 'Invalid media path') {
    super(message);
    this.name = 'StoragePathError';
  }
}

// Only these characters survive in a single path segment. Everything else → "_".
const UNSAFE_SEGMENT = /[^a-zA-Z0-9._-]/g;

/** Reduce an arbitrary string to a single safe path segment. */
export function sanitizeSegment(seg: string): string {
  const cleaned = seg
    .replace(UNSAFE_SEGMENT, '_')
    .replace(/^\.+/, '') // never a leading dot (hidden files / "..")
    .slice(0, 200);
  return cleaned || 'file';
}

/** Absolute path to an organization's media directory. */
export function orgDir(organizationId: string): string {
  return path.join(storageRoot(), sanitizeSegment(organizationId));
}

/**
 * Resolve `<root>/<org>/<key>` and GUARANTEE the result stays inside the org
 * directory. Throws {@link StoragePathError} on any escape attempt.
 */
export function resolveMediaPath(organizationId: string, key: string): string {
  if (!key || key.trim() === '') throw new StoragePathError('Empty media key');
  const base = orgDir(organizationId);
  const target = path.resolve(base, key);
  const rel = path.relative(base, target);
  if (rel === '' || rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new StoragePathError('Media path escapes its organization directory');
  }
  return target;
}

/** Public API URL that streams a stored file. */
export function mediaUrl(organizationId: string, key: string): string {
  const org = encodeURIComponent(organizationId);
  const path_ = key.split('/').map(encodeURIComponent).join('/');
  return `/api/media/${org}/${path_}`;
}
