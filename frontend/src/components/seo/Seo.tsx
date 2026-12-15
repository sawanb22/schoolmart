import { useEffect } from 'react';
import { PREVIEW_PREFIX } from '@/lib/site-paths';

export interface SeoProps {
  site?: 'main' | 'wondergarten';
  title?: string;
  description?: string;
  image?: string;
  path?: string;
  noindex?: boolean;
}

/**
 * Formats document title to "${cleanTitle} | SchoolMart" unless cleanTitle already contains "SchoolMart".
 */
export function formatTitle(title?: string): string {
  const clean = (title || 'SchoolMart').trim();
  if (!clean) return 'SchoolMart';
  if (/schoolmart/i.test(clean)) {
    return clean;
  }
  return `${clean} | SchoolMart`;
}

/**
 * Truncates description at word boundary within maxLength characters, appending '...' if truncated.
 */
export function truncateDescription(desc?: string, maxLength = 160): string {
  if (!desc) return '';
  const trimmed = desc.trim().replace(/\s+/g, ' ');
  if (trimmed.length <= maxLength) return trimmed;

  // Fit the ellipsis inside maxLength so total length <= maxLength
  const targetLen = Math.max(0, maxLength - 3);
  const candidate = trimmed.slice(0, targetLen);
  const lastSpace = candidate.lastIndexOf(' ');
  const cut = lastSpace > 0 ? candidate.slice(0, lastSpace) : candidate;
  return `${cut.trim()}...`;
}

/**
 * Publish only production origins, including when rendering preview paths.
 */
export function formatCanonicalUrl(path?: string, baseUrl?: string): string {
  const siteUrl = baseUrl === 'https://wondergarten.schoolmart.in'
    ? baseUrl
    : 'https://schoolmart.in';

  let rawPath = path ?? (typeof window !== 'undefined' ? window.location.pathname : '/');
  if (rawPath === PREVIEW_PREFIX || rawPath.startsWith(PREVIEW_PREFIX + '/')) {
    rawPath = rawPath.slice(PREVIEW_PREFIX.length) || '/';
  }
  rawPath = rawPath.split(/[?#]/, 1)[0];
  const cleanPath = rawPath.startsWith('/') && !rawPath.startsWith('//') && !rawPath.includes('\\')
    ? rawPath : rawPath.startsWith('/') ? '/' : `/${rawPath}`;
  return `${siteUrl}${cleanPath || '/'}`;
}

/**
 * Formats image URL to an absolute URL if needed.
 */
export function formatImageUrl(image?: string, baseUrl?: string): string | undefined {
  if (!image) return undefined;
  const trimmed = image.trim();
  if (!trimmed) return undefined;
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      if (/(^|\.)(localhost|vercel\.app|onrender\.com)$/.test(new URL(trimmed).hostname)) return undefined;
      return trimmed;
    } catch { return undefined; }
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed) || trimmed.startsWith('//') || trimmed.includes('\\')) return undefined;

  const siteUrl = (
    baseUrl ||
    'https://schoolmart.in'
  ).replace(/\/+$/, '');

  const cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${siteUrl}${cleanPath}`;
}

/**
 * React 19 document metadata hoisting component.
 * Directly renders <title>, <meta>, <link> in JSX tree to be hoisted into <head>.
 */
export function Seo({ title, description, image, path, site, noindex = false }: SeoProps) {
  useEffect(() => {
    document.head.querySelectorAll('[data-wg-head]').forEach((element) => element.remove());
  }, []);
  const formattedTitle = formatTitle(title);
  const formattedDescription = truncateDescription(description, 160);
  const canonicalUrl = formatCanonicalUrl(path, site === 'wondergarten' ? 'https://wondergarten.schoolmart.in' : undefined);
  const imageUrl = formatImageUrl(image);

  const hostname = typeof window === 'undefined' ? '' : window.location.hostname.toLowerCase();
  const isPreview = hostname === 'localhost' || hostname.endsWith('.localhost') || hostname.endsWith('.vercel.app');
  return (
    <>
      <title>{formattedTitle}</title>
      {formattedDescription ? (
        <meta name="description" content={formattedDescription} />
      ) : null}
      <link rel="canonical" href={canonicalUrl} />

      {/* OpenGraph */}
      <meta property="og:title" content={formattedTitle} />
      {formattedDescription ? (
        <meta property="og:description" content={formattedDescription} />
      ) : null}
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:type" content="website" />
      {imageUrl ? <meta property="og:image" content={imageUrl} /> : null}

      {/* Twitter Cards */}
      <meta name="twitter:card" content={imageUrl ? 'summary_large_image' : 'summary'} />
      <meta name="twitter:title" content={formattedTitle} />
      {formattedDescription ? (
        <meta name="twitter:description" content={formattedDescription} />
      ) : null}
      {imageUrl ? <meta name="twitter:image" content={imageUrl} /> : null}

      {site === 'wondergarten' && !noindex && (
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          name: formattedTitle,
          ...(formattedDescription ? { description: formattedDescription } : {}),
          url: canonicalUrl,
        }).replace(/</g, '\\u003c')}</script>
      )}

      {/* Crawl Directives */}
      {noindex || isPreview ? (
        <meta name="robots" content="noindex, nofollow" />
      ) : null}
    </>
  );
}

export default Seo;
