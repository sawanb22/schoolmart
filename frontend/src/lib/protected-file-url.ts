import { getUserToken } from './auth-session';
import { resolveMediaUrl } from './media-url';

/**
 * Resolves an uploaded private file and attaches the current user's token for
 * browser navigations. Plain links and window.open cannot send an Authorization
 * header, so the backend also accepts this query parameter for protected PDFs.
 */
export function protectedFileUrl(value?: string | null, token = getUserToken()): string {
  const resolved = resolveMediaUrl(value);
  if (!resolved || !token) return resolved;

  // A CMS link may point to a third-party site. Never forward session credentials there.
  const base = typeof window === 'undefined' ? 'http://localhost' : window.location.origin;
  const api = new URL(import.meta.env.VITE_API_URL || '/api', base);
  let destination: URL;
  try {
    destination = new URL(resolved, base);
  } catch {
    return '';
  }
  if (!['http:', 'https:'].includes(destination.protocol)) return '';
  if (destination.origin !== api.origin || !/^\/uploads\/(catalogues|documents)\//i.test(destination.pathname)) return resolved;

  const hashIndex = resolved.indexOf('#');
  const baseUrl = hashIndex === -1 ? resolved : resolved.slice(0, hashIndex);
  const hash = hashIndex === -1 ? '' : resolved.slice(hashIndex);
  const separator = baseUrl.includes('?') ? '&' : '?';

  return `${baseUrl}${separator}token=${encodeURIComponent(token)}${hash}`;
}
