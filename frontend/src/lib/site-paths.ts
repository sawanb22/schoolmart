export const WONDERGARTEN_PATHS = ['/', '/design-planning', '/learning-spaces/wonder-room'] as const;
export const SHARED_PATHS = ['/login', '/register', '/registration', '/my-account', '/request-quote', '/admin'] as const;
export const PREVIEW_PREFIX = '/preview/wondergarten';
export function isSharedPath(path: string): boolean {
  return SHARED_PATHS.some((entry) => path === entry || path.startsWith(entry + '/'));
}
export function isWondergartenPath(path: string): boolean {
  const normalized = path.length > 1 ? path.replace(/\/$/, '') : path;
  return WONDERGARTEN_PATHS.some((entry) => entry === normalized) || isSharedPath(normalized);
}
