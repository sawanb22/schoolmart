export const WONDERGARTEN_PAGES = {
  '/': 'wondergarten-home',
  '/learning-resources': 'wondergarten-page-learning-resources',
  '/play-solutions': 'wondergarten-page-play-solutions',
  '/projects': 'wondergarten-page-projects',
  '/age-wise-solutions': 'wondergarten-page-age-wise-solutions',
  '/resources': 'wondergarten-page-resources',
  '/complete-setup': 'wondergarten-page-complete-setup',
  '/kindergarten-planner': 'wondergarten-page-kindergarten-planner',
  '/contact': 'wondergarten-page-contact',
  '/about-us': 'wondergarten-page-about-us',
  '/technology': 'wondergarten-page-technology',
  '/learning-spaces': 'wondergarten-page-learning-spaces',
  '/furniture': 'wondergarten-furniture',
  '/design-planning': 'kindergarten-design',
  '/learning-spaces/wonder-room': 'wondergarten-wonder-room',
} as const;
export const WONDERGARTEN_PATHS = Object.keys(WONDERGARTEN_PAGES);
export const CUSTOM_PAGE_PREFIX = 'wondergarten-page-';
export const ROOM_PAGE_PREFIX = 'wondergarten-room-';
const cleanKey = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export function isProjectKey(key: string) { return cleanKey.test(key); }
export function isRoomPageKey(key: string) {
  return cleanKey.test(key) && !WONDERGARTEN_PATHS.includes('/learning-spaces/' + key);
}
export function isCustomPageKey(key: string) {
  const path = '/' + key;
  return cleanKey.test(key) && !isSharedPath(path)
    && !WONDERGARTEN_PATHS.includes(path)
    && !['p', 'campus-design', 'api', 'uploads', 'assets', 'preview', 'find-solutions'].includes(key);
}
export const SHARED_PATHS = ['/login', '/register', '/registration', '/my-account', '/request-quote', '/admin',
  '/contact-us', '/product', '/completed-projects', '/catalogues', '/guides', '/shop', '/wishlist'] as const;
export const PREVIEW_PREFIX = '/preview/wondergarten';
export function isSharedPath(path: string): boolean {
  return SHARED_PATHS.some((entry) => path === entry || path.startsWith(entry + '/'));
}
export function isWondergartenPath(path: string): boolean {
  const normalized = path.length > 1 ? path.replace(/\/$/, '') : path;
  return WONDERGARTEN_PATHS.includes(normalized) || normalized === '/find-solutions' || isSharedPath(normalized)
    || (normalized.startsWith('/projects/') && isProjectKey(normalized.slice('/projects/'.length)))
    || (normalized.startsWith('/learning-spaces/') && isRoomPageKey(normalized.slice('/learning-spaces/'.length)))
    || (normalized.startsWith('/') && isCustomPageKey(normalized.slice(1)));
}
