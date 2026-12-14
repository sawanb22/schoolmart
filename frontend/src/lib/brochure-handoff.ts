import { resolveSite, siteUrl } from './site-routing';

export function validBrochureId(value: unknown): string | null {
  const id = typeof value === 'number' ? String(value) : typeof value === 'string' ? value : '';
  return /^[a-zA-Z0-9_-]{1,100}$/.test(id) ? id : null;
}

export function brochureHandoffUrl(id: string | number): string {
  const safe = validBrochureId(id);
  if (!safe) throw new Error('Invalid brochure identifier');
  const { hostname, protocol, port, pathname } = window.location;
  return siteUrl(resolveSite(hostname, protocol, port, pathname).mainOrigin, '/catalogues?brochure=' + encodeURIComponent(safe));
}
