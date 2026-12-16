import { parsePageData } from './page-data';
import { validStructuredNavigation } from './wondergarten-navigation';

export const WONDERGARTEN_PAGES: Record<string, string> = {
  '/': 'wondergarten-home',
  '/learning-resources': 'wondergarten-page-learning-resources',
  '/play-solutions': 'wondergarten-page-play-solutions',
  '/age-wise-solutions': 'wondergarten-page-age-wise-solutions',
  '/resources': 'wondergarten-page-resources',
  '/complete-setup': 'wondergarten-page-complete-setup',
  '/kindergarten-planner': 'wondergarten-page-kindergarten-planner',
  '/contact': 'wondergarten-page-contact',
  '/about-us': 'wondergarten-page-about-us',
  '/technology': 'wondergarten-page-technology',
  '/learning-spaces': 'wondergarten-page-learning-spaces',
  '/furniture': 'wondergarten-furniture',
  '/projects': 'wondergarten-page-projects',
  '/design-planning': 'kindergarten-design',
  '/learning-spaces/wonder-room': 'wondergarten-wonder-room',
};
export const CUSTOM_PAGE_PREFIX = 'wondergarten-page-';
const ROOM_PAGE_PREFIX = 'wondergarten-room-';
const reserved = new Set(['login', 'register', 'registration', 'my-account', 'request-quote', 'admin',
  'find-solutions', 'furniture', 'contact-us', 'product', 'completed-projects', 'catalogues', 'guides', 'shop', 'wishlist',
  'p', 'campus-design', 'api', 'uploads', 'assets', 'preview']);
export const isWondergartenSlug = (slug: string): boolean =>
  typeof slug === 'string' && (Object.values(WONDERGARTEN_PAGES).includes(slug)
    || slug.startsWith(CUSTOM_PAGE_PREFIX) || slug.startsWith(ROOM_PAGE_PREFIX));

// A room can be taken offline in its editor even while its parent document is published.
export function isRoomDraft(slug: string, pageData: unknown): boolean {
  if (slug !== 'wondergarten-wonder-room' && !slug.startsWith(ROOM_PAGE_PREFIX)) return false;
  const data = parsePageData(pageData);
  for (const room of [data.wondergartenLearningSpace, data.learningSpaceLayout, data]) {
    if (room && typeof room === 'object' && !Array.isArray(room)) {
      return (room as Record<string, unknown>).published === false;
    }
  }
  return false;
}

export function wondergartenSlug(path: string): string | undefined {
  if (Object.prototype.hasOwnProperty.call(WONDERGARTEN_PAGES, path)) return WONDERGARTEN_PAGES[path];
  const room = /^\/learning-spaces\/([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(path);
  if (room) return ROOM_PAGE_PREFIX + room[1];
  const custom = /^\/([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(path);
  return custom && !reserved.has(custom[1]) ? CUSTOM_PAGE_PREFIX + custom[1] : undefined;
}

export function validSiteLinks(slug: string, data: Record<string, unknown>): boolean {
  return validStructuredNavigation(slug, data) && ['wondergartenNavigation', 'wondergartenFooterLinks'].every(key =>
    !(key in data) || (slug === 'wondergarten-home' && validWondergartenNavigation(data[key])));
}
export function validWondergartenNavigation(value: unknown): boolean {
  return Array.isArray(value) && value.length <= 20 && value.every(item => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
    const { label, href } = item as Record<string, unknown>;
    return typeof label === 'string' && !!label.trim() && label.length <= 120
      && typeof href === 'string' && /^\/(?!\/|p\/)/i.test(href) && !/[\\\u0000-\u001f\u007f]/.test(href);
  });
}
// The two deployments build independently. frontend/tests/cms-site.test.ts checks route parity.
const fixedMainRoutes = new Set([
  'about-us', 'admin', 'ai-digital-design-supply', 'ai-ml', 'ai-stations',
  'ar-vr-experiences', 'ar-vr-learning', 'assessment-system', 'blog', 'blogs',
  'campus-automation', 'campus-design', 'campus-design-execution', 'campus-furniture-design', 'campus-master-planning',
  'campus-sale', 'cart', 'catalogues', 'classifieds', 'collaboration-spaces',
  'colleges-universities-for-sale', 'contact-us', 'digital-transformation', 'faq', 'find-solutions',
  'furniture', 'furniture-design-supply', 'guides', 'home', 'innovation-centers', 'innovation-centres',
  'job-openings', 'kindergarten-preview', 'lab-products', 'labs', 'libraries',
  'library-management', 'library-products', 'lms', 'login', 'lookbook',
  'my-account', 'new-environments', 'partner-with-colleges', 'partnership', 'product-catalog',
  'register', 'registration', 'request-quote', 'science-tech-labs', 'services',
  'shop', 'smart-classrooms', 'solutions', 'sports-design-execution', 'sports-infra',
  'sports-infrastructure', 'sports-products', 'tech-infra', 'wishlist',
]);

export function mainPagePath(slug: string, template?: string | null) {
  // Native template pages keep their own path. A legacy article with the same name does not.
  return fixedMainRoutes.has(slug) && (template === 'article' || slug === 'services' || slug === 'solutions')
    ? '/articles/' + slug : '/' + slug;
}

export function canonicalUrl(site: 'main' | 'wondergarten', path: string): string {
  if (!path.startsWith('/') || path.startsWith('//') || /[\\\u0000-\u001f\u007f]/.test(path)) throw new Error('Invalid canonical path');
  return `https://${site === 'wondergarten' ? 'wondergarten.schoolmart.in' : 'schoolmart.in'}${path}`;
}
export function wondergartenPath(slug: string): string | undefined {
  const fixed = Object.entries(WONDERGARTEN_PAGES).find(([, value]) => value === slug);
  if (fixed) return fixed[0];
  const room = slug.startsWith(ROOM_PAGE_PREFIX);
  if (!room && !slug.startsWith(CUSTOM_PAGE_PREFIX)) return undefined;
  const path = room ? '/learning-spaces/' + slug.slice(ROOM_PAGE_PREFIX.length) : '/' + slug.slice(CUSTOM_PAGE_PREFIX.length);
  return wondergartenSlug(path) === slug ? path : undefined;
}
