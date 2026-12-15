const isObject = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);
const text = (value: unknown, max = 300): boolean =>
  typeof value === 'string' && value.length <= max && !!value.trim() && !/[\u0000-\u001f\u007f]/.test(value);
const optionalText = (value: unknown, max = 300): boolean =>
  value === undefined ||
  (typeof value === 'string' && value.length <= max && !/[\u0000-\u001f\u007f]/.test(value));
const keys = (obj: Record<string, unknown>, allowed: string[]) =>
  Object.keys(obj).every((key) => allowed.includes(key));
const schoolmartHome = (value: unknown) => value === 'https://schoolmart.in/';
const mediaSource = (value: unknown) =>
  localPath(value) || (typeof value === 'string' && /^https:\/\/[^\s\\]+$/i.test(value));
const optionalBool = (value: unknown): boolean => value === undefined || typeof value === 'boolean';
const localPath = (value: unknown): boolean =>
  typeof value === 'string' &&
  value.length <= 512 &&
  /^\/(?!\/|p(?:\/|$))/i.test(value) &&
  !/[\\\u0000-\u001f\u007f]/.test(value);
// The header editor supports absolute links. Search and footer links retain their local-only rules.
const headerHref = (value: unknown): boolean => {
  if (typeof value !== 'string' || value.length > 512 || /[\\\u0000-\u001f\u007f]/.test(value)) return false;
  if (!localPath(value) && !/^https?:\/\/[^/]/i.test(value)) return false;
  try {
    const url = new URL(value, 'https://wondergarten.schoolmart.in');
    if (url.username || url.password) return false;
    const host = url.hostname.replace(/\.$/, '');
    const firstParty = /(^|\.)(schoolmart\.in|localhost|vercel\.app)$/.test(host);
    return !firstParty || !/^\/(?:preview\/wondergarten\/)?p(?:\/|$)/i.test(url.pathname);
  } catch {
    return false;
  }
};
const contactHref = (value: unknown): boolean =>
  localPath(value) ||
  (typeof value === 'string' && /^(mailto:[a-z0-9._%+\-]+@[a-z0-9.\-]+|tel:\+?[0-9\- ]{5,20})$/i.test(value));
const flags = (obj: Record<string, unknown>) => optionalBool(obj.visible) && optionalBool(obj.openInNewTab);
const link = (value: unknown, validHref = localPath): boolean =>
  isObject(value) &&
  keys(value, ['label', 'href', 'openInNewTab', 'visible', 'description']) &&
  text(value.label, 120) &&
  optionalText(value.description, 500) &&
  validHref(value.href) &&
  flags(value);
const group = (value: unknown, validHref = localPath): boolean =>
  isObject(value) &&
  keys(value, ['id', 'label', 'href', 'description', 'items', 'visible']) &&
  text(value.id, 100) &&
  text(value.label, 120) &&
  (value.href === undefined || value.href === '' || validHref(value.href)) &&
  optionalText(value.description, 500) &&
  optionalBool(value.visible) &&
  Array.isArray(value.items) &&
  value.items.length <= 40 &&
  value.items.every(item => link(item, validHref));

export function validStructuredNavigation(slug: string, data: Record<string, unknown>): boolean {
  if (slug !== 'wondergarten-home')
    return data.wondergartenHeader === undefined && data.wondergartenFooter === undefined;
  if (data.wondergartenHeader !== undefined) {
    const h = data.wondergartenHeader;
    if (
      !isObject(h) ||
      !keys(h, [
        'brandTitle',
        'brandLogo',
        'primaryItems',
        'searchEnabled',
        'searchPlaceholder',
        'searchTargetPath',
        'cta',
      ]) ||
      !optionalText(h.brandTitle, 120) ||
      !optionalBool(h.searchEnabled) ||
      !text(h.searchPlaceholder, 120) ||
      (h.searchTargetPath !== undefined && !localPath(h.searchTargetPath)) ||
      !Array.isArray(h.primaryItems) ||
      h.primaryItems.length > 20 ||
      !h.primaryItems.every(item => group(item, headerHref)) ||
      !link(h.cta, headerHref)
    )
      return false;
    if (
      h.brandLogo !== undefined &&
      (!isObject(h.brandLogo) ||
        !keys(h.brandLogo, ['src', 'alt', 'width', 'height']) ||
        !text(h.brandLogo.src, 512) ||
        !optionalText(h.brandLogo.alt, 300) ||
        !mediaSource(h.brandLogo.src) ||
        (h.brandLogo.width !== undefined &&
          (!Number.isInteger(h.brandLogo.width) || Number(h.brandLogo.width) < 1)) ||
        (h.brandLogo.height !== undefined &&
          (!Number.isInteger(h.brandLogo.height) || Number(h.brandLogo.height) < 1)))
    )
      return false;
  }
  if (data.wondergartenFooter !== undefined) {
    const f = data.wondergartenFooter;
    if (
      !isObject(f) ||
      !keys(f, ['groups', 'contacts', 'schoolmartReturnLink', 'legalLinks']) ||
      !Array.isArray(f.groups) ||
      f.groups.length > 20 ||
      !f.groups.every(item => group(item)) ||
      !Array.isArray(f.contacts) ||
      f.contacts.length > 20 ||
      !f.contacts.every(
        (c: unknown) =>
          isObject(c) &&
          keys(c, ['id', 'label', 'value', 'href', 'visible']) &&
          text(c.id, 100) &&
          text(c.label, 120) &&
          text(c.value, 300) &&
          optionalBool(c.visible) &&
          (c.href === undefined || contactHref(c.href)),
      ) ||
      !(
        link(f.schoolmartReturnLink) ||
        (isObject(f.schoolmartReturnLink) &&
          keys(f.schoolmartReturnLink, ['label', 'href', 'openInNewTab', 'visible']) &&
          text(f.schoolmartReturnLink.label, 120) &&
          schoolmartHome(f.schoolmartReturnLink.href) &&
          flags(f.schoolmartReturnLink))
      ) ||
      !Array.isArray(f.legalLinks) ||
      f.legalLinks.length > 20 ||
      !f.legalLinks.every((l: unknown) => link(l))
    )
      return false;
  }
  return true;
}
