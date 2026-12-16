import path from 'path';

const PROTECTED_UPLOAD_FOLDERS = new Set(['catalogues', 'documents']);

function decodePathRepeatedly(value: string): string {
  let current = value;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const next = decodeURIComponent(current);
      if (next === current) break;
      current = next;
    } catch {
      break;
    }
  }
  return current;
}

/**
 * Uploaded PDFs under /uploads/catalogues and /uploads/documents are private.
 * Normalizes percent-encoding, backslashes and dot segments before deciding so
 * encoded extensions such as `.pdf` (%2Epdf) cannot bypass authentication.
 */
export function isProtectedUploadPdfPath(rawPath: string | null | undefined): boolean {
  if (!rawPath || typeof rawPath !== 'string') return false;

  const decoded = decodePathRepeatedly(rawPath).replace(/\\/g, '/');
  const normalized = path.posix.normalize(`/${decoded.replace(/^\/+/, '')}`);
  const segments = normalized.split('/').filter(Boolean);

  const relativeSegments = segments[0]?.toLowerCase() === 'uploads' ? segments.slice(1) : segments;
  if (relativeSegments.length < 2) return false;
  if (!PROTECTED_UPLOAD_FOLDERS.has(relativeSegments[0].toLowerCase())) return false;
  return path.posix.extname(normalized).toLowerCase() === '.pdf';
}
