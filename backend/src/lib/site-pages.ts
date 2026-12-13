export const WONDERGARTEN_PAGES: Record<string, string> = {
  '/': 'wondergarten-home',
  '/design-planning': 'kindergarten-design',
  '/learning-spaces/wonder-room': 'wondergarten-wonder-room',
};
export const CUSTOM_PAGE_PREFIX = 'wondergarten-page-';
const reserved = new Set(['login', 'register', 'registration', 'my-account', 'request-quote', 'admin',
  'furniture', 'contact-us', 'product', 'completed-projects', 'catalogues', 'shop', 'wishlist',
  'p', 'campus-design', 'api', 'uploads', 'assets', 'preview']);
export const isWondergartenSlug = (slug: string): boolean =>
  typeof slug === 'string' && (Object.values(WONDERGARTEN_PAGES).includes(slug) || slug.startsWith(CUSTOM_PAGE_PREFIX));

export function wondergartenSlug(path: string): string | undefined {
  if (Object.prototype.hasOwnProperty.call(WONDERGARTEN_PAGES, path)) return WONDERGARTEN_PAGES[path];
  const custom = /^\/([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(path);
  return custom && !reserved.has(custom[1]) ? CUSTOM_PAGE_PREFIX + custom[1] : undefined;
}

export function validSiteLinks(slug: string, data: Record<string, unknown>): boolean {
  return ['wondergartenNavigation', 'wondergartenFooterLinks'].every(key =>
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
