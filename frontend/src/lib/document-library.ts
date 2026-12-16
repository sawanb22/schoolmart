const INVALID_DOCUMENT_URLS = new Set(['', '#', '/', 'null', 'undefined', 'n/a', 'none']);

/** Returns true only for a usable, non-script document URL. */
export function isValidDocumentUrl(url?: string | null): url is string {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (INVALID_DOCUMENT_URLS.has(trimmed.toLowerCase())) return false;
  return !/^(javascript|data|vbscript):/i.test(trimmed);
}
