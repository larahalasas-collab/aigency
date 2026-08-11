/**
 * storage-lib types — per-org media stored on disk.
 *
 * Media is filesystem-backed (no DB model): each organization gets its own
 * directory under the storage root, and every read/write is gated by a
 * server-side org access check (see access.ts). Metadata (content type, size,
 * mtime) is derived from the file itself, so there is nothing to keep in sync.
 */

/** A stored media file belonging to one organization. */
export interface StoredMedia {
  /**
   * Path RELATIVE to the org directory — a single safe filename such as
   * "l8x2k1-9f3a2b.png". Combine with the org id to build the fetch URL.
   */
  key: string;
  /** Original filename supplied at upload time (display only). */
  filename: string;
  /** MIME content type (e.g. "image/png"). */
  contentType: string;
  /** Size in bytes. */
  size: number;
  /** API URL that streams this file: /api/media/<orgId>/<key>. */
  url: string;
  /** The organization that owns the file — the only session allowed to read it. */
  organizationId: string;
  /** Last-modified time, epoch milliseconds. */
  updatedAt: number;
}

/** Input to {@link saveMedia}. */
export interface SaveMediaInput {
  /** Original filename (used to derive the extension / display name). */
  filename: string;
  /** Declared MIME type. Falls back to a filename-derived type when absent. */
  contentType?: string | null;
  /** The raw file bytes. */
  bytes: Buffer | Uint8Array | ArrayBuffer;
}

/** The bytes + content type returned by {@link readMedia}. */
export interface MediaContent {
  data: Buffer;
  contentType: string;
  size: number;
}
