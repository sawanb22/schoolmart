import { PREVIEW_PREFIX } from './site-paths';
export { isSharedPath } from './site-paths';

export type SiteContext = { site: 'main' | 'wondergarten'; mainOrigin: string; basename: string };

export function resolveSite(hostname: string, protocol: string, port: string, pathname: string): SiteContext {
  const host = hostname.toLowerCase().replace(/\.$/, '');
  const local = host === 'wondergarten.localhost';
  const production = host === 'wondergarten.schoolmart.in';
  const preview = host.endsWith('.vercel.app') && (pathname === PREVIEW_PREFIX || pathname.startsWith(PREVIEW_PREFIX + '/'));
  const mainOrigin = local ? `${protocol}//localhost${port ? ':' + port : ''}` :
    production ? 'https://schoolmart.in' : `${protocol}//${host}${port ? ':' + port : ''}`;
  return { site: local || production || preview ? 'wondergarten' : 'main', mainOrigin, basename: preview ? PREVIEW_PREFIX : '' };
}

export function siteUrl(origin: string, path: string): string {
  if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\') || /[\u0000-\u001f]/.test(path)) throw new Error('Invalid site path');
  const base = new URL(origin);
  if (!['http:', 'https:'].includes(base.protocol) || base.username || base.password) throw new Error('Invalid site origin');
  return new URL(path, base.origin).href;
}


/** Full navigation makes the staging basename update when switching sites. */
export function wondergartenUrl(hostname: string, protocol: string, port: string, path: string): string {
  const host = hostname.toLowerCase().replace(/\.$/, '');
  if (host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host === 'wondergarten.localhost') {
    return siteUrl(`${protocol}//wondergarten.localhost${port ? ':' + port : ''}`, path);
  }
  if (host.endsWith('.vercel.app')) {
    const safe = new URL(siteUrl(`${protocol}//${host}${port ? ':' + port : ''}`, path));
    return `${safe.origin}${PREVIEW_PREFIX}${safe.pathname === '/' ? '' : safe.pathname}${safe.search}${safe.hash}`;
  }
  return siteUrl('https://wondergarten.schoolmart.in', path);
}

/** Keep the canonical destination in CMS content and resolve it on the visitor's host. */
export function wondergartenEntry(href: string, location: Pick<Location, 'hostname' | 'protocol' | 'port'> = window.location): string | undefined {
  if (!['https://wondergarten.schoolmart.in', 'https://wondergarten.schoolmart.in/', '/wondergartens', '/kindergarten-design'].includes(href)) return;
  return wondergartenUrl(location.hostname, location.protocol, location.port,
    href === '/kindergarten-design' ? '/design-planning' : '/');
}
