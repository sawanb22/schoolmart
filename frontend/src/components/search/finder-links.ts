const CLEAN_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/i;
const LEGACY_P_PREFIX_RE = /^\/p(?:\/|$)/i;

/**
 * Sanitizes an editorial/finder destination URL so no unsafe scheme (`javascript:`,
 * `data:`, `vbscript:`, `file:`), protocol-relative (`//`), backslash, or `/p/`
 * URL is ever emitted as an interactive link.
 */
export function safeFinderHref(rawUrl?: string | null): string | undefined {
  if (typeof rawUrl !== 'string') return undefined;
  const cleaned = rawUrl.replace(/\p{Cc}/gu, '').trim();
  if (!cleaned || cleaned === '#') return undefined;
  if (cleaned.includes('\\') || /^\/{2,}/.test(cleaned)) return undefined;

  if (/^[a-z][a-z0-9+.-]*:/i.test(cleaned)) {
    try {
      const parsed = new URL(cleaned);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        if (LEGACY_P_PREFIX_RE.test(parsed.pathname)) return undefined;
        return parsed.href;
      }
      return undefined;
    } catch {
      return undefined;
    }
  }

  const normalized = cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
  const pathOnly = normalized.split(/[?#]/, 1)[0];
  if (LEGACY_P_PREFIX_RE.test(pathOnly)) return undefined;
  if (/^\/admin(?:\/|$)/i.test(pathOnly)) return undefined;
  return normalized;
}

export function isExternalFinderHref(href?: string): boolean {
  return Boolean(href && /^https?:\/\//i.test(href));
}

export function safeProductPath(
  slug?: string | null,
  options?: { refQuantity?: number | null },
): string | undefined {
  if (typeof slug !== 'string') return undefined;
  const clean = slug.trim();
  if (!CLEAN_SLUG_RE.test(clean)) return undefined;

  const base = `/product/${encodeURIComponent(clean)}`;
  const qty = options?.refQuantity;
  if (typeof qty === 'number' && Number.isSafeInteger(qty) && qty > 1) {
    return `${base}?ref_qty=${qty}`;
  }
  return base;
}

export function safeCaseStudyPath(slug?: string | null): string | undefined {
  if (typeof slug !== 'string') return undefined;
  const clean = slug.trim();
  if (!CLEAN_SLUG_RE.test(clean)) return undefined;
  return `/case-studies/${encodeURIComponent(clean)}`;
}

export function finderPagePath(url: string): string {
  return url.split(/[?#]/, 1)[0].replace(/\/+$/, '').toLowerCase();
}

export function validProductQuantity(quantity: string | number | undefined, fallback = 1): number {
  const value = Number(quantity);
  return Number.isSafeInteger(value) && value > 0 ? value : fallback;
}
