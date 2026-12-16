import { isSharedPath } from './site-paths';
import { resolveSite, siteUrl, type SiteContext } from './site-routing';

const fields = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'] as const;
type Campaign = Partial<Record<(typeof fields)[number], string>>;
type Action = 'contact' | 'quote' | 'consultation' | 'demo' | 'planner';
type Source = { site: SiteContext['site']; page: string; campaign?: Campaign };
type Visit = { campaign?: Campaign; source?: Source; form?: string };
const endpoints = new Map<string, Action>([
  ['/contact', 'contact'],
  ['/contact/quote', 'quote'],
  ['/inquiries', 'consultation'],
]);
const forms = ['/contact-us', '/request-quote'];
export const isProductPath = (path: string) => /^\/product\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(path);
const authPages = ['/login', '/registration', '/register'];
const marker = '#wg-ref=';
const memory = new Map<string, Visit>();

function campaign(params: URLSearchParams): Campaign | undefined {
  const values: Campaign = {};
  for (const key of fields) {
    const value = params.get(key)?.trim();
    if (value && /^[a-z0-9 ._-]{1,100}$/i.test(value) && !/\d{8,}/.test(value)) values[key] = value;
  }
  return Object.keys(values).length ? values : undefined;
}

function publicPath(path: string) {
  return path.length <= 512 &&
    /^\/(?:[a-z0-9_-]+(?:\/[a-z0-9_-]+)*)?$/i.test(path) &&
    !/^\/(?:admin|login|register|registration|my-account)(?:\/|$)/.test(path)
    ? path
    : '/';
}

function context(url: URL) {
  const site = resolveSite(url.hostname, url.protocol, url.port, url.pathname);
  const path = url.pathname.slice(site.basename.length).replace(/\/$/, '') || '/';
  return { ...site, path, key: 'schoolmart:visit:' + site.site };
}

function read(key: string): Visit {
  try {
    const value = window.sessionStorage.getItem(key);
    if (value) {
      const saved: Visit = JSON.parse(value);
      if (!saved || typeof saved !== 'object') return {};
      const first = campaign(new URLSearchParams(saved.campaign));
      const source = saved.source;
      if (typeof source?.page !== 'string') return { campaign: first };
      return {
        campaign: first,
        form: saved.form,
        source: {
          site: source.site === 'wondergarten' ? 'wondergarten' : 'main',
          page: publicPath(source.page),
          campaign: campaign(new URLSearchParams(source.campaign)),
        },
      };
    }
    return {};
  } catch {
    return memory.get(key) ?? {};
  }
}

function save(key: string, visit: Visit) {
  memory.set(key, visit);
  try {
    window.sessionStorage.setItem(key, JSON.stringify(visit));
  } catch {
    /* Private browsing. */
  }
}

// Called on route changes, never on form input. Only the first tagged visit wins per site and tab.
export function recordVisit(url: URL): string | undefined {
  const { site, path, key } = context(url);
  const previous = read(key);
  const first = previous.campaign ?? campaign(url.searchParams);
  if (site === 'wondergarten' && isSharedPath(path)) return;
  // A login gate is a detour, not a new lead source.
  if (previous.form && authPages.includes(path)) return;
  if (site === 'main' && (forms.includes(path) || (isProductPath(path) && url.searchParams.get('source') === 'wondergarten'))) {
    if (url.hash.startsWith(marker)) {
      const params = new URLSearchParams(url.hash.slice(1));
      const page = params.get('wg-ref') || '/';
      const source: Source = { site: 'wondergarten', page: publicPath(page), campaign: campaign(params) };
      save(key, { campaign: first, form: path, source });
      const anchor = params.get('anchor');
      return anchor?.startsWith('#') ? anchor : '';
    }
    const prior = previous.form === path || !previous.form ? previous.source : undefined;
    const source =
      prior?.site === 'wondergarten' ? prior : { site, page: prior?.page ?? path, campaign: first };
    save(key, { campaign: first, form: path, source });
    return;
  }
  save(key, { campaign: first, source: { site, page: publicPath(path), campaign: first } });
}

// Fragments stay out of HTTP logs and are consumed on arrival. Never copy the source query string.
export function mainSiteLink(destination: string, current = new URL(window.location.href)) {
  const { path, site, mainOrigin, key } = context(current);
  const target = new URL(siteUrl(mainOrigin, destination));
  if (site !== 'wondergarten') return target.href;
  if (isProductPath(target.pathname)) target.searchParams.set('source', 'wondergarten');
  else if (!forms.includes(target.pathname.replace(/\/$/, ''))) return target.href;
  const previous = read(key);
  const page = isSharedPath(path) ? (previous.source?.page ?? '/') : path;
  const params = new URLSearchParams({
    'wg-ref': publicPath(page),
    ...(previous.campaign ?? campaign(current.searchParams)),
  });
  if (target.hash) params.set('anchor', target.hash);
  target.hash = params.toString();
  return target.href;
}

export function attributionFor(endpoint: string, url = new URL(window.location.href), intent?: Action) {
  const action = intent ?? endpoints.get(endpoint);
  if (!action) return undefined;
  const { path, site, key } = context(url);
  const visit = read(key);
  const source = visit.form === path ? visit.source : undefined;
  const page = publicPath(source?.page ?? path);
  const original = source ? source.campaign : (visit.campaign ?? campaign(url.searchParams));
  return {
    site: source?.site === 'wondergarten' ? 'wondergarten' : site,
    page,
    action,
    ...(original && { campaign: original }),
  };
}
