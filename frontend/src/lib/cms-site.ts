import { CUSTOM_PAGE_PREFIX, ROOM_PAGE_PREFIX, WONDERGARTEN_PAGES } from './site-paths';
import { wondergartenUrl } from './site-routing';

const routes = new Map<string, string>(
  Object.entries(WONDERGARTEN_PAGES).map(([path, slug]) => [slug, path]),
);

export function cmsPageSite(slug: string) {
  return routes.has(slug) || slug.startsWith(CUSTOM_PAGE_PREFIX) || slug.startsWith(ROOM_PAGE_PREFIX)
    ? 'wondergarten' : 'main';
}

export function cmsPagePath(slug: string) {
  if (slug.startsWith(ROOM_PAGE_PREFIX)) return '/learning-spaces/' + slug.slice(ROOM_PAGE_PREFIX.length);
  if (slug.startsWith(CUSTOM_PAGE_PREFIX)) return '/' + slug.slice(CUSTOM_PAGE_PREFIX.length);
  return routes.get(slug) ?? (slug === 'home' ? '/' : '/' + slug);
}

export function cmsPageUrl(slug: string) {
  const path = cmsPagePath(slug);
  const { hostname, port, protocol } = window.location;
  return cmsPageSite(slug) === 'wondergarten' ? wondergartenUrl(hostname, protocol, port, path) : path;
}

export function isNavigationHref(href: string) {
  // eslint-disable-next-line no-control-regex -- reject ASCII control characters in CMS links
  return /^\/(?!\/|p\/)/i.test(href) && !/[\\\u0000-\u001f\u007f]/.test(href);
}

export function specialistField(slug: string) {
  if (slug === 'wondergarten-page-learning-spaces') return 'wondergartenLearningSpacesIndex';
  if (slug === 'wondergarten-wonder-room' || slug.startsWith(ROOM_PAGE_PREFIX)) return 'wondergartenLearningSpace';
  if (slug === 'wondergarten-page-learning-resources') return 'wondergartenLearningResources';
  if (slug === 'wondergarten-page-play-solutions') return 'wondergartenPlaySolutions';
  if (slug === 'wondergarten-page-projects') return 'wondergartenProjects';
  if (slug === 'wondergarten-page-age-wise-solutions') return 'wondergartenAgeWise';
  if (slug === 'wondergarten-page-resources') return 'wondergartenResources';
  if (slug === 'wondergarten-page-complete-setup') return 'wondergartenCompleteSetup';
  if (slug === 'wondergarten-page-kindergarten-planner') return 'wondergartenKindergartenPlanner';
  if (slug === 'wondergarten-page-contact') return 'wondergartenContact';
  if (slug === 'wondergarten-page-about-us') return 'wondergartenAboutUs';
  if (slug === 'wondergarten-page-technology') return 'wondergartenTechnology';
  if (slug === 'wondergarten-furniture') return 'wondergartenFurnitureCatalogue';
  return undefined;
}
