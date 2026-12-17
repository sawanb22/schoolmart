import axios from 'axios';
import { isProjectKey } from '@/lib/site-paths';
import type {
  CatalogProductRecommendationDto,
  ProductRecommendationsDto,
  VerticalPageDto,
} from '../../../../backend/src/services/solutions-finder/types/solutions-search.types';
import { isCleanNavigationPath, isDestinationPublished } from './headerConfig';
import { safeMainProductUrl } from './furnitureCatalogueConfig';

export interface WgQuickLinkItem {
  label: string;
  href: string;
  description: string;
}

export const WG_SEARCH_QUICK_LINKS: readonly WgQuickLinkItem[] = [
  {
    label: 'Design & Planning',
    href: '/design-planning',
    description: 'Spatial zoning, layouts, and 3D classroom concepts.',
  },
  {
    label: 'Learning Spaces',
    href: '/learning-spaces',
    description: 'Dedicated room types from Wonder Room to Discovery Lab.',
  },
  {
    label: 'Furniture Catalogue',
    href: '/furniture',
    description: 'Height-graded birchwood chairs, tables, storage, and soft play.',
  },
  {
    label: 'Play Solutions',
    href: '/play-solutions',
    description: 'Indoor, outdoor, sensory, and soft play setups.',
  },
  {
    label: 'Complete Setup',
    href: '/complete-setup',
    description: 'Turnkey assessment-to-handover classroom packages.',
  },
  {
    label: 'Kindergarten Planner',
    href: '/kindergarten-planner',
    description: 'Share capacity, area, and rooms to start a guided brief.',
  },
  {
    label: 'Contact Specialists',
    href: '/contact',
    description: 'Speak with our early-years spatial architecture team.',
  },
] as const;

export const WG_STARTER_PROMPTS: readonly string[] = [
  '20 chairs for nursery',
  'Sensory play corner for toddlers',
  'Reading nook with low bookshelves',
  'Complete nursery classroom setup',
] as const;

export const WG_EXAMPLE_REFINEMENTS: readonly string[] = [
  'Make that 30, wooden only',
  'Show storage and shelving options',
  'Focus on age 3 to 4 years',
] as const;

function normalizePathKey(rawUrl: string): string {
  return rawUrl.split(/[?#]/, 1)[0].replace(/\/+$/, '').toLowerCase();
}

/**
 * Validates any finder destination URL, stripping `/p/` routes, protocol-relative URLs,
 * unsafe schemes, and unpublished Wondergarten routes when `publishedPaths` is available.
 */
export function sanitizeFinderHref(
  rawHref: unknown,
  publishedPaths?: ReadonlySet<string>
): string | null {
  if (typeof rawHref !== 'string') {
    return null;
  }
  const trimmed = rawHref.trim();
  if (!isCleanNavigationPath(trimmed)) {
    return null;
  }
  if (publishedPaths !== undefined && !isDestinationPublished(trimmed, publishedPaths)) {
    return null;
  }
  return trimmed;
}

/**
 * Builds a clean Wondergarten project case-study route without using `/p/`.
 */
export function resolveFinderCaseStudyHref(
  slug: unknown,
  publishedPaths?: ReadonlySet<string>
): string | null {
  if (typeof slug !== 'string') {
    return null;
  }
  const cleanSlug = slug.trim();
  if (!cleanSlug || !isProjectKey(cleanSlug)) {
    return null;
  }
  if (
    publishedPaths !== undefined &&
    !publishedPaths.has('/projects') &&
    !publishedPaths.has(`/projects/${cleanSlug}`)
  ) {
    return null;
  }
  return `/projects/${cleanSlug}`;
}

export function resolveFinderProductHref(slug: unknown): string | null {
  if (typeof slug !== 'string') {
    return null;
  }
  return safeMainProductUrl(slug);
}

/**
 * Filters quick links to destinations that are clean and published.
 */
export function getPublishedQuickLinks(
  publishedPaths?: ReadonlySet<string>
): WgQuickLinkItem[] {
  return WG_SEARCH_QUICK_LINKS.filter((item) =>
    Boolean(sanitizeFinderHref(item.href, publishedPaths))
  );
}

/**
 * Returns published local Wondergarten planner / contact routes with clean fallbacks.
 */
export function resolveLocalWondergartenAction(
  kind: 'planner' | 'contact',
  publishedPaths?: ReadonlySet<string>,
  topic?: string
): { label: string; href: string } {
  if (kind === 'planner') {
    if (publishedPaths === undefined || publishedPaths.has('/kindergarten-planner')) {
      return { label: 'Open Kindergarten Planner', href: '/kindergarten-planner' };
    }
    return { label: 'Request a Quote', href: '/request-quote' };
  }

  const cleanTopic = topic?.trim();
  if (publishedPaths === undefined || publishedPaths.has('/contact')) {
    return {
      label: 'Talk to a Specialist',
      href: cleanTopic ? `/contact?topic=${encodeURIComponent(cleanTopic)}` : '/contact',
    };
  }
  return { label: 'Contact Us', href: '/contact-us' };
}

/**
 * Removes duplicate vertical page links already covered by solutions or planning options,
 * and omits unpublished or unsafe URLs.
 */
export function dedupeVerticalPages(
  verticalPages: readonly VerticalPageDto[] | undefined,
  coveredUrls: readonly (string | null | undefined)[],
  publishedPaths?: ReadonlySet<string>
): VerticalPageDto[] {
  if (!Array.isArray(verticalPages) || verticalPages.length === 0) {
    return [];
  }

  const seenPaths = new Set<string>();
  for (const rawUrl of coveredUrls) {
    if (typeof rawUrl === 'string' && rawUrl.trim()) {
      seenPaths.add(normalizePathKey(rawUrl));
    }
  }

  const result: VerticalPageDto[] = [];
  for (const page of verticalPages) {
    const cleanHref = sanitizeFinderHref(page?.targetUrl, publishedPaths);
    if (!cleanHref || !page?.title?.trim()) {
      continue;
    }
    const key = normalizePathKey(cleanHref);
    if (seenPaths.has(key)) {
      continue;
    }
    seenPaths.add(key);
    result.push({
      ...page,
      title: page.title.trim(),
      targetUrl: cleanHref,
    });
  }

  return result;
}

/**
 * Appends a paginated batch of direct matches (up to 12 per batch) without duplicating product IDs,
 * and removes newly matched IDs from optional extras (`related`).
 */
export function mergeProductRecommendations(
  current: ProductRecommendationsDto,
  batch: ProductRecommendationsDto
): ProductRecommendationsDto {
  const existingIds = new Set(current.matches.map((item) => item.id));
  const appended: CatalogProductRecommendationDto[] = [];

  for (const product of batch.matches.slice(0, 12)) {
    if (!existingIds.has(product.id)) {
      existingIds.add(product.id);
      appended.push(product);
    }
  }

  const nextMatches = [...current.matches, ...appended];
  const nextTotal = Math.max(nextMatches.length, batch.totalMatches ?? current.totalMatches);
  const nextHasMore =
    Boolean(batch.hasMore && batch.continuationToken) &&
    appended.length > 0 &&
    nextMatches.length < nextTotal;

  return {
    ...current,
    status: batch.status,
    matches: nextMatches,
    related: current.related.filter((item) => !existingIds.has(item.id)),
    totalMatches: nextTotal,
    hasMore: nextHasMore,
    continuationToken: nextHasMore ? batch.continuationToken : undefined,
  };
}

export function formatInrPrice(price?: number | null): string | null {
  if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0) {
    return null;
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(price);
}

export function isRequestAbortError(error: unknown): boolean {
  if (axios.isCancel(error)) {
    return true;
  }
  if (!error || typeof error !== 'object') {
    return false;
  }
  const errObj = error as { name?: unknown; code?: unknown };
  return (
    errObj.name === 'AbortError' ||
    errObj.name === 'CanceledError' ||
    errObj.code === 'ERR_CANCELED'
  );
}

export function getHttpStatusCode(error: unknown): number | undefined {
  if (!error || typeof error !== 'object') {
    return undefined;
  }
  const status = (error as { response?: { status?: unknown } }).response?.status;
  return typeof status === 'number' ? status : undefined;
}
