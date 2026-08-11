/**
 * MIME allow-list + filename ⇆ content-type mapping for media uploads.
 *
 * The allow-list keeps executable / script types out of storage. Extend it here
 * (one place) if the app needs to accept a new media kind.
 */

const EXT_TO_MIME: Record<string, string> = {
  // images
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  avif: 'image/avif',
  ico: 'image/x-icon',
  // documents
  pdf: 'application/pdf',
  txt: 'text/plain',
  csv: 'text/csv',
  json: 'application/json',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  // audio / video
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
};

const MIME_TO_EXT: Record<string, string> = Object.entries(EXT_TO_MIME).reduce(
  (acc, [ext, mime]) => {
    if (!acc[mime]) acc[mime] = ext;
    return acc;
  },
  {} as Record<string, string>,
);

/** Every content type the app is willing to store. */
export const ALLOWED_MIME: ReadonlySet<string> = new Set(Object.values(EXT_TO_MIME));

const DEFAULT_MIME = 'application/octet-stream';

/** Lowercase extension (no dot) from a filename, or "" when none. */
export function extOf(filename: string): string {
  const i = filename.lastIndexOf('.');
  if (i < 0 || i === filename.length - 1) return '';
  return filename.slice(i + 1).toLowerCase();
}

/** Best-guess content type from a filename; DEFAULT_MIME when unknown. */
export function mimeForFilename(filename: string): string {
  return EXT_TO_MIME[extOf(filename)] ?? DEFAULT_MIME;
}

/** Preferred extension (no dot) for a content type; "" when unknown. */
export function extForMime(contentType: string): string {
  return MIME_TO_EXT[contentType.toLowerCase().split(';')[0].trim()] ?? '';
}

/** Whether a (possibly parameterized) content type is in the allow-list. */
export function isAllowedMime(contentType: string | null | undefined): boolean {
  if (!contentType) return false;
  return ALLOWED_MIME.has(contentType.toLowerCase().split(';')[0].trim());
}
