import { useMemo } from 'react';
import type { SeoProps } from '@/components/seo/Seo';

function firstText(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value !== 'string') continue;
    const clean = value.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    if (clean) return clean;
  }
  return '';
}

export interface UsePageSeoOptions {
  settings?: Record<string, any> | null;
  fallbackTitle?: string;
  fallbackDescription?: string;
  path?: string;
}

/**
 * Derives SEO properties from page settings, item data, or fallbacks.
 *
 * Fallback chains:
 * - title: settings.seoTitle || settings.heroTitle || settings.title || fallbackTitle || 'SchoolMart'
 * - description: settings.seoDescription || settings.heroSubtitle || fallbackDescription || ''
 * - image: settings.ogImage || settings.heroImage || settings.featuredImage || settings.image
 * - noindex: Boolean(settings.noindex)
 */
export function usePageSeo(
  settings?: Record<string, any> | null,
  fallbackTitle?: string,
  fallbackDescription?: string,
  path?: string
): SeoProps {
  return useMemo(() => {
    const s = settings || {};
    const title = firstText(s.seoTitle, s.heroTitle, s.title, s.pageTitle, fallbackTitle, 'SchoolMart');

    const description = firstText(s.seoDescription, s.heroSubtitle, s.summary, s.description, fallbackDescription);

    const image = [s.ogImage, s.heroImage, s.featuredImage, s.image]
      .find((value): value is string => typeof value === 'string' && !!value.trim());

    const noindex = Boolean(s.noindex || s.settings?.noindex === true || s.seo?.noindex === true);

    return {
      title,
      description,
      image,
      path,
      noindex,
    };
  }, [settings, fallbackTitle, fallbackDescription, path]);
}

export default usePageSeo;
