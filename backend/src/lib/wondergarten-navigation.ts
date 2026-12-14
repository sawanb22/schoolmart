const isObject = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const text = (value: unknown, max = 300): boolean => typeof value === 'string' && value.length <= max && !!value.trim() && !/[\u0000-\u001f\u007f]/.test(value);
const optionalText = (value: unknown, max = 300): boolean => value === undefined || text(value, max);
const optionalBool = (value: unknown): boolean => value === undefined || typeof value === 'boolean';
const localPath = (value: unknown): boolean => typeof value === 'string' && value.length <= 512 && /^\/(?!\/|p(?:\/|$))/i.test(value) && !/[\\\u0000-\u001f\u007f]/.test(value);
const contactHref = (value: unknown): boolean => localPath(value) || (typeof value === 'string' && /^(mailto:[a-z0-9._%+\-]+@[a-z0-9.\-]+|tel:\+?[0-9\- ]{5,20})$/i.test(value));
const flags = (obj: Record<string, unknown>) => optionalBool(obj.visible) && optionalBool(obj.openInNewTab);
const link = (value: unknown, allowContact = false): boolean => isObject(value) && text(value.label, 120) && (allowContact ? contactHref(value.href) : localPath(value.href)) && flags(value);
const group = (value: unknown): boolean => isObject(value) && text(value.id, 100) && text(value.label, 120) && (value.href === undefined || localPath(value.href)) && optionalText(value.description, 500) && optionalBool(value.visible) && Array.isArray(value.items) && value.items.length <= 40 && value.items.every((item: unknown) => link(item) && isObject(item) && optionalText(item.description, 500));

export function validStructuredNavigation(slug: string, data: Record<string, unknown>): boolean {
  if (slug !== 'wondergarten-home') return data.wondergartenHeader === undefined && data.wondergartenFooter === undefined;
  if (data.wondergartenHeader !== undefined) {
    const h = data.wondergartenHeader;
    if (!isObject(h) || !optionalText(h.brandTitle, 120) || !optionalBool(h.searchEnabled) || !text(h.searchPlaceholder, 120) || (h.searchTargetPath !== undefined && !localPath(h.searchTargetPath)) || !Array.isArray(h.primaryItems) || h.primaryItems.length > 20 || !h.primaryItems.every(group) || !link(h.cta)) return false;
    if (h.brandLogo !== undefined && (!isObject(h.brandLogo) || !text(h.brandLogo.src, 512) || !text(h.brandLogo.alt, 300) || !localPath(h.brandLogo.src) || (h.brandLogo.width !== undefined && (!Number.isInteger(h.brandLogo.width) || Number(h.brandLogo.width) < 1)) || (h.brandLogo.height !== undefined && (!Number.isInteger(h.brandLogo.height) || Number(h.brandLogo.height) < 1)))) return false;
  }
  if (data.wondergartenFooter !== undefined) {
    const f = data.wondergartenFooter;
    if (!isObject(f) || !Array.isArray(f.groups) || f.groups.length > 20 || !f.groups.every(group) || !Array.isArray(f.contacts) || f.contacts.length > 20 || !f.contacts.every((c: unknown) => isObject(c) && text(c.id, 100) && text(c.label, 120) && text(c.value, 300) && optionalBool(c.visible) && (c.href === undefined || contactHref(c.href))) || !link(f.schoolmartReturnLink) || !Array.isArray(f.legalLinks) || f.legalLinks.length > 20 || !f.legalLinks.every((l: unknown) => link(l))) return false;
  }
  return true;
}
