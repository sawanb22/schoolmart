import { resolveSite, siteUrl } from './site-routing';

/** A brochure is identified by the stable slug of its published catalogue card. */
export function validBrochureSlug(value: unknown): string | null {
  return typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length <= 100
    ? value : null;
}

export function brochureHandoffUrl(slug: string): string {
  const safe = validBrochureSlug(slug);
  if (!safe) throw new Error('Invalid brochure slug');
  const { hostname, protocol, port, pathname } = window.location;
  return siteUrl(resolveSite(hostname, protocol, port, pathname).mainOrigin, '/catalogues?brochure=' + encodeURIComponent(safe));
}
