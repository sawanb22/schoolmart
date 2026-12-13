export const WONDERGARTEN_PAGES = {
  '/': 'wondergarten-home',
  '/design-planning': 'kindergarten-design',
  '/learning-spaces/wonder-room': 'wondergarten-wonder-room',
} as const;
export const WONDERGARTEN_PATHS = Object.keys(WONDERGARTEN_PAGES);
export const CUSTOM_PAGE_PREFIX = 'wondergarten-page-';
export function isCustomPageKey(key: string) {
  const path = '/' + key;
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(key) && !isSharedPath(path)
    && !WONDERGARTEN_PATHS.includes(path)
    && !['p', 'campus-design', 'api', 'uploads', 'assets', 'preview'].includes(key);
}
export const SHARED_PATHS = ['/login', '/register', '/registration', '/my-account', '/request-quote', '/admin',
  '/furniture', '/contact-us', '/product', '/completed-projects', '/catalogues', '/shop', '/wishlist'] as const;
export const PREVIEW_PREFIX = '/preview/wondergarten';
export function isSharedPath(path: string): boolean {
  return SHARED_PATHS.some((entry) => path === entry || path.startsWith(entry + '/'));
}
export function isWondergartenPath(path: string): boolean {
  const normalized = path.length > 1 ? path.replace(/\/$/, '') : path;
  return WONDERGARTEN_PATHS.includes(normalized) || isSharedPath(normalized)
    || (normalized.startsWith('/') && isCustomPageKey(normalized.slice(1)));
}
