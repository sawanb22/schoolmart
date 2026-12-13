export const WONDERGARTEN_PAGES: Record<string, string> = {
  '/': 'wondergarten-home',
  '/design-planning': 'kindergarten-design',
  '/learning-spaces/wonder-room': 'wondergarten-wonder-room',
};
export const isWondergartenSlug = (slug: string): boolean => Object.values(WONDERGARTEN_PAGES).includes(slug);
export function validWondergartenNavigation(value: unknown): boolean {
  return Array.isArray(value) && value.length <= 20 && value.every(item => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
    const { label, href } = item as Record<string, unknown>;
    return typeof label === 'string' && !!label.trim() && label.length <= 120 && typeof href === 'string' && href.startsWith('/') && !href.startsWith('//') && !/[\\\u0000-\u001f\u007f]/.test(href);
  });
}
