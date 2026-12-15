import type { SiteContext } from '@/lib/site-routing';
import { mainProductUrl, type CatalogueFilters, type CatalogueProduct } from '@/hooks/useWondergartenCatalogue';
import { validBrochureSlug } from '@/lib/brochure-handoff';
import {
  filterVisibleWgItems,
  normalizeWgHeading,
  normalizeWgLink,
  normalizeWgMedia,
  type WgCatalogueFilterConfig,
  type WgHeadingBlock,
  type WgLinkField,
  type WgMediaField,
  type WgShowcaseItem,
} from './contracts';
import {
  isCleanNavigationPath,
  isDestinationPublished,
  resolveWgDestination,
  type ResolveWgDestinationOptions,
  type ResolvedWgDestination,
} from './headerConfig';

export const CATALOGUE_FACET_KEYS = [
  'ageGroups',
  'productTypes',
  'materials',
  'rooms',
  'learningPurposes',
] as const;

export type CatalogueFacetKey = (typeof CATALOGUE_FACET_KEYS)[number];

export interface WgFurnitureCategoryOption {
  id: string;
  slug: string;
  label: string;
  visible?: boolean;
}

export interface WgFurnitureCatalogueHeroContract {
  visible?: boolean;
  heading: WgHeadingBlock;
  heroImage?: WgMediaField;
  cataloguePdf?: string;
  brochureSlug?: string;
  primaryCta?: WgLinkField;
}

export interface WgFurnitureCatalogueFiltersContract {
  visible?: boolean;
  showCategorySelector?: boolean;
  filters: WgCatalogueFilterConfig;
  categoryOptions: WgFurnitureCategoryOption[];
  emptyMessage: string;
  overloadMessage: string;
}

export interface WgFurnitureCatalogueCollectionsContract {
  visible?: boolean;
  heading: WgHeadingBlock;
  collections: WgShowcaseItem[];
  cta?: WgLinkField;
}

export interface WgFurnitureCatalogueContract {
  hero: WgFurnitureCatalogueHeroContract;
  filterFacets: WgFurnitureCatalogueFiltersContract;
  featuredCollections: WgFurnitureCatalogueCollectionsContract;
}

export interface ResolveWgFurnitureCatalogueOptions {
  publishedPaths?: ReadonlySet<string>;
}

export interface ParsedProductSpecs {
  productCode?: string;
  dimensions?: string;
  material?: string;
  ageGroup?: string;
  room?: string;
  learningPurpose?: string;
}

export const FACET_LABELS: Record<CatalogueFacetKey, string> = {
  ageGroups: 'Age Group',
  productTypes: 'Product Type',
  materials: 'Material',
  rooms: 'Room',
  learningPurposes: 'Learning Purpose',
};

export const EMPTY_CATALOGUE_FILTERS: CatalogueFilters = {
  ageGroups: [],
  productTypes: [],
  materials: [],
  rooms: [],
  learningPurposes: [],
};

export const DEFAULT_WG_FURNITURE_CATALOGUE_CONFIG: WgFurnitureCatalogueContract = {
  hero: {
    visible: true,
    heading: {
      eyebrow: 'Furniture Catalogue',
      title: 'Furniture Made for Growing Minds.',
      accentWord: 'Growing Minds',
      subtitle:
        'Height-graded rounded birchwood chairs, classroom tables, Montessori open shelving, reading nooks, and modular soft play engineered for early childhood learning spaces.',
    },
    heroImage: {
      src: '/images/wondergarten/home/room-wonder.jpg',
      alt: 'Sunlit Wondergarten preschool classroom outfitted with child-height birchwood tables, open cubbies, and reading alcove',
      width: 1152,
      height: 864,
    },
    cataloguePdf: '',
    brochureSlug: '',
    primaryCta: {
      label: 'Design My Kindergarten',
      href: '/request-quote',
      visible: true,
    },
  },
  filterFacets: {
    visible: true,
    showCategorySelector: true,
    filters: {
      ageGroups: ['Toddler (1.5-3 Years)', 'Nursery (3-4 Years)', 'LKG (4-5 Years)', 'UKG (5-6 Years)'],
      productTypes: ['Chairs', 'Tables', 'Storage', 'Reading Nooks', 'Soft Play', 'Easels'],
      materials: ['European Birch', 'Solid Beechwood', 'Waterborne Finish', 'High-Density Foam'],
      rooms: ['Wonder Room', 'Story Room', 'Art & Creativity Studio', 'Rumpus Room', 'Discovery Room'],
      learningPurposes: ['Reading & Literacy', 'Montessori Order', 'Art & Craft', 'Gross Motor', 'STEM Inquiry'],
    },
    categoryOptions: [
      { id: 'cat-all', slug: '', label: 'All Furniture', visible: true },
      { id: 'cat-tables-chairs', slug: 'kindergarten-tables-chairs', label: 'Tables & Chairs', visible: true },
      { id: 'cat-chairs', slug: 'kindergarten-chairs', label: 'Chairs', visible: true },
      { id: 'cat-storage', slug: 'kindergarten-storage', label: 'Storage Solutions', visible: true },
      { id: 'cat-montessori', slug: 'montessori-shelves', label: 'Montessori Shelves', visible: true },
      { id: 'cat-reading', slug: 'kindergarten-reading-nooks', label: 'Reading Nooks', visible: true },
      { id: 'cat-soft-play', slug: 'kindergarten-soft-play', label: 'Soft Play', visible: true },
      { id: 'cat-teacher', slug: 'teacher-furniture', label: 'Teacher Furniture', visible: true },
      { id: 'cat-dining', slug: 'kindergarten-dining', label: 'Dining', visible: true },
    ],
    emptyMessage: 'No furniture items match your current filter selection.',
    overloadMessage:
      'Too many furniture records match the unfiltered catalogue. Choose a specific category below to browse and filter products.',
  },
  featuredCollections: {
    visible: true,
    heading: {
      eyebrow: 'Curated Setups',
      title: 'Room-Ready Furniture Collections.',
      accentWord: 'Collections',
      subtitle:
        'Start directly with coordinated early-years room sets or request a custom institutional quantity quote.',
    },
    collections: [
      {
        id: 'col-reading-corner',
        title: 'Story & Reading Corner Essentials',
        subtitle: 'Front-facing book displays paired with acoustic house alcoves.',
        badge: 'Story Room',
        image: '/images/wondergarten/home/room-story.jpg',
        alt: 'Preschool reading corner with curved front-facing birch bookshelves and story mat',
        href: '/furniture?category=kindergarten-reading-nooks',
        visible: true,
      },
      {
        id: 'col-montessori-classroom',
        title: 'Montessori Classroom Core',
        subtitle: 'Child-height open shelving, 2-seater birch tables, and stackable chairs.',
        badge: 'Montessori',
        image: '/images/wondergarten/home/room-wonder.jpg',
        alt: 'Montessori preschool studio with accessible open shelving and child-height table sets',
        href: '/furniture?category=kindergarten-tables-chairs',
        visible: true,
      },
      {
        id: 'col-active-soft-play',
        title: 'Active Soft Play & Rumpus Sets',
        subtitle: 'High-density wipe-clean climbing arches, mats, and motor-skill blocks.',
        badge: 'Active Play',
        image: '/images/wondergarten/home/room-rumpus.jpg',
        alt: 'Indoor early-years active play studio with cushioned climbers and pastel soft-play shapes',
        href: '/furniture?category=kindergarten-soft-play',
        visible: true,
      },
    ],
    cta: {
      label: 'Request Bulk Quote',
      href: '/request-quote',
      visible: true,
    },
  },
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasControlCharsOrBackslash(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code < 0x20 || code === 0x7f || code === 0x5c) {
      return true;
    }
  }
  return false;
}

/**
 * Validates links used inside the catalogue configuration and blocks `/p/` routes.
 */
export function isCleanCatalogueHref(rawHref: unknown): rawHref is string {
  if (typeof rawHref !== 'string') {
    return false;
  }
  const trimmed = rawHref.trim();
  if (!trimmed || hasControlCharsOrBackslash(trimmed)) {
    return false;
  }
  if (trimmed.startsWith('#')) {
    return true;
  }
  return isCleanNavigationPath(trimmed);
}

export function isCatalogueDestinationPublished(
  rawHref: unknown,
  publishedPaths?: ReadonlySet<string>
): boolean {
  if (!isCleanCatalogueHref(rawHref)) {
    return false;
  }
  const trimmed = rawHref.trim();
  if (trimmed.startsWith('#')) {
    return true;
  }
  return isDestinationPublished(trimmed, publishedPaths);
}

export function resolveCatalogueDestination(
  rawHref: unknown,
  siteContext: SiteContext,
  options?: ResolveWgDestinationOptions
): ResolvedWgDestination | null {
  if (!isCleanCatalogueHref(rawHref)) {
    return null;
  }
  const trimmed = rawHref.trim();
  if (trimmed.startsWith('#')) {
    return {
      kind: 'anchor',
      href: trimmed,
      isShared: false,
      pathname: '/furniture',
    };
  }
  return resolveWgDestination(trimmed, siteContext, options);
}

function cleanStringList(raw: unknown, fallback: readonly string[]): string[] {
  if (!Array.isArray(raw)) {
    return [...fallback];
  }
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim().slice(0, 100);
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    cleaned.push(trimmed);
  }
  return cleaned;
}

function normalizeCategorySlug(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed || trimmed === 'all') return '';
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(trimmed) ? trimmed.slice(0, 100) : '';
}

function normalizeCategoryOptions(
  rawList: unknown,
  fallback: WgFurnitureCategoryOption[]
): WgFurnitureCategoryOption[] {
  const source = Array.isArray(rawList) ? rawList : fallback;
  const seenSlugs = new Set<string>();
  const normalized: WgFurnitureCategoryOption[] = [];

  for (let index = 0; index < source.length; index += 1) {
    const raw = source[index];
    if (!isPlainObject(raw)) continue;
    const fallbackItem = fallback[index];
    const label =
      typeof raw.label === 'string' && raw.label.trim()
        ? raw.label.trim()
        : (fallbackItem?.label ?? '');
    if (!label) continue;

    const slug = normalizeCategorySlug(raw.slug);
    if (seenSlugs.has(slug)) continue;
    seenSlugs.add(slug);

    const id =
      typeof raw.id === 'string' && raw.id.trim()
        ? raw.id.trim()
        : (fallbackItem?.id ?? `cat-${slug || 'all'}-${index + 1}`);

    normalized.push({
      id,
      slug,
      label,
      visible: raw.visible !== false,
    });
  }

  return filterVisibleWgItems(normalized);
}

function normalizeCollectionList(
  rawList: unknown,
  fallback: WgShowcaseItem[],
  publishedPaths?: ReadonlySet<string>
): WgShowcaseItem[] {
  const source = Array.isArray(rawList) ? rawList : fallback;
  const normalized: WgShowcaseItem[] = [];

  for (let index = 0; index < source.length; index += 1) {
    const raw = source[index];
    if (!isPlainObject(raw)) continue;
    const fallbackItem = fallback[index];
    const title =
      typeof raw.title === 'string' && raw.title.trim()
        ? raw.title.trim()
        : (fallbackItem?.title ?? '');
    if (!title) continue;

    const media = normalizeWgMedia(
      { src: raw.image, alt: raw.alt },
      fallbackItem ? { src: fallbackItem.image, alt: fallbackItem.alt ?? title } : { src: '', alt: title }
    );

    const rawHref =
      typeof raw.href === 'string' && raw.href.trim()
        ? raw.href.trim()
        : raw.href === ''
          ? ''
          : fallbackItem?.href;

    const validHref =
      rawHref && isCatalogueDestinationPublished(rawHref, publishedPaths) ? rawHref : undefined;

    normalized.push({
      id:
        typeof raw.id === 'string' && raw.id.trim()
          ? raw.id.trim()
          : (fallbackItem?.id ?? `col-${index + 1}`),
      title,
      ...(typeof raw.subtitle === 'string' && raw.subtitle.trim()
        ? { subtitle: raw.subtitle.trim() }
        : fallbackItem?.subtitle
          ? { subtitle: fallbackItem.subtitle }
          : {}),
      ...(typeof raw.badge === 'string' && raw.badge.trim()
        ? { badge: raw.badge.trim() }
        : fallbackItem?.badge
          ? { badge: fallbackItem.badge }
          : {}),
      image: media.src,
      alt: media.alt || title,
      ...(validHref ? { href: validHref } : {}),
      visible: raw.visible !== false,
    });
  }

  return filterVisibleWgItems(normalized);
}

function resolveOptionalLink(
  rawLink: unknown,
  fallback: WgLinkField | undefined,
  publishedPaths?: ReadonlySet<string>
): WgLinkField | undefined {
  if (rawLink === undefined && !fallback) {
    return undefined;
  }
  if (isPlainObject(rawLink) && rawLink.visible === false) {
    return {
      label: typeof rawLink.label === 'string' ? rawLink.label.trim() : (fallback?.label ?? ''),
      href: '',
      visible: false,
    };
  }
  const normalized = normalizeWgLink(rawLink, fallback);
  if (!normalized.label) {
    return undefined;
  }
  if (!isCatalogueDestinationPublished(normalized.href, publishedPaths)) {
    return { ...normalized, href: '', visible: false };
  }
  return normalized;
}

function sanitizeDocumentPath(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || hasControlCharsOrBackslash(trimmed)) return '';
  if (/^\/p(?:[/?#]|$)/i.test(trimmed)) return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return '';
}

/**
 * Normalizes `pageData?.wondergartenFurnitureCatalogue` (or `furnitureCatalogue` / direct payload)
 * aligned with `WG_EDITOR_CONTRACT_REGISTRY['furniture-catalogue']`.
 */
export function resolveWgFurnitureCatalogueConfig(
  pageData?: Record<string, unknown> | null,
  options?: ResolveWgFurnitureCatalogueOptions
): WgFurnitureCatalogueContract {
  const publishedPaths = options?.publishedPaths;
  const rawRoot = isPlainObject(pageData?.wondergartenFurnitureCatalogue)
    ? pageData.wondergartenFurnitureCatalogue
    : isPlainObject(pageData?.furnitureCatalogue)
      ? pageData.furnitureCatalogue
      : isPlainObject(pageData?.hero) ||
          isPlainObject(pageData?.filterFacets) ||
          isPlainObject(pageData?.featuredCollections)
        ? pageData
        : {};

  const rawHero = isPlainObject(rawRoot.hero) ? rawRoot.hero : {};
  const heroHeadingFallback: WgHeadingBlock = {
    ...DEFAULT_WG_FURNITURE_CATALOGUE_CONFIG.hero.heading,
    ...(typeof pageData?.heroTitle === 'string' && pageData.heroTitle.trim()
      ? { title: pageData.heroTitle.trim() }
      : {}),
    ...(typeof pageData?.heroSubtitle === 'string' && pageData.heroSubtitle.trim()
      ? { subtitle: pageData.heroSubtitle.trim() }
      : {}),
    ...(typeof pageData?.heroEyebrow === 'string' && pageData.heroEyebrow.trim()
      ? { eyebrow: pageData.heroEyebrow.trim() }
      : {}),
  };

  const heroImageSource =
    rawHero.heroImage !== undefined
      ? rawHero.heroImage
      : typeof pageData?.heroImage === 'string'
        ? pageData.heroImage
        : undefined;

  const hero: WgFurnitureCatalogueHeroContract = {
    visible: rawHero.visible !== false,
    heading: normalizeWgHeading(rawHero.heading, heroHeadingFallback),
    heroImage: normalizeWgMedia(
      heroImageSource,
      DEFAULT_WG_FURNITURE_CATALOGUE_CONFIG.hero.heroImage
    ),
    cataloguePdf: sanitizeDocumentPath(rawHero.cataloguePdf),
    brochureSlug: validBrochureSlug(rawHero.brochureSlug) ?? '',
    primaryCta: resolveOptionalLink(
      rawHero.primaryCta,
      DEFAULT_WG_FURNITURE_CATALOGUE_CONFIG.hero.primaryCta,
      publishedPaths
    ),
  };

  const rawFiltersSection = isPlainObject(rawRoot.filterFacets) ? rawRoot.filterFacets : {};
  const rawFacets = isPlainObject(rawFiltersSection.filters) ? rawFiltersSection.filters : {};
  const defaultFilters = DEFAULT_WG_FURNITURE_CATALOGUE_CONFIG.filterFacets;

  const filterFacets: WgFurnitureCatalogueFiltersContract = {
    visible: rawFiltersSection.visible !== false,
    showCategorySelector: rawFiltersSection.showCategorySelector !== false,
    filters: {
      ageGroups: cleanStringList(rawFacets.ageGroups, defaultFilters.filters.ageGroups),
      productTypes: cleanStringList(rawFacets.productTypes, defaultFilters.filters.productTypes),
      materials: cleanStringList(rawFacets.materials, defaultFilters.filters.materials),
      rooms: cleanStringList(rawFacets.rooms, defaultFilters.filters.rooms),
      learningPurposes: cleanStringList(
        rawFacets.learningPurposes,
        defaultFilters.filters.learningPurposes
      ),
    },
    categoryOptions: normalizeCategoryOptions(
      rawFiltersSection.categoryOptions,
      defaultFilters.categoryOptions
    ),
    emptyMessage:
      typeof rawFiltersSection.emptyMessage === 'string' && rawFiltersSection.emptyMessage.trim()
        ? rawFiltersSection.emptyMessage.trim()
        : defaultFilters.emptyMessage,
    overloadMessage:
      typeof rawFiltersSection.overloadMessage === 'string' &&
      rawFiltersSection.overloadMessage.trim()
        ? rawFiltersSection.overloadMessage.trim()
        : defaultFilters.overloadMessage,
  };

  const rawCollections = isPlainObject(rawRoot.featuredCollections)
    ? rawRoot.featuredCollections
    : {};
  const defaultCollections = DEFAULT_WG_FURNITURE_CATALOGUE_CONFIG.featuredCollections;

  const featuredCollections: WgFurnitureCatalogueCollectionsContract = {
    visible: rawCollections.visible !== false,
    heading: normalizeWgHeading(rawCollections.heading, defaultCollections.heading),
    collections: normalizeCollectionList(
      rawCollections.collections,
      defaultCollections.collections,
      publishedPaths
    ),
    cta: resolveOptionalLink(rawCollections.cta, defaultCollections.cta, publishedPaths),
  };

  return {
    hero,
    filterFacets,
    featuredCollections,
  };
}

function readSpecValue(data: Record<string, unknown>, aliases: readonly string[]): string | undefined {
  for (const [key, value] of Object.entries(data)) {
    if (!aliases.some((alias) => alias.toLowerCase() === key.toLowerCase())) {
      continue;
    }
    if (typeof value === 'string' && value.trim()) {
      return value.trim();
    }
    if (Array.isArray(value)) {
      const joined = value
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .map((item) => item.trim())
        .join(', ');
      if (joined) return joined;
    }
  }
  return undefined;
}

/**
 * Extracts verified fields from serialized legacy JSON `specifications` without inventing
 * unstored attributes or inventory values. Returns an empty object for free-text or null.
 */
export function parseProductSpecifications(rawSpecs?: string | null): ParsedProductSpecs {
  if (typeof rawSpecs !== 'string' || !rawSpecs.trim()) {
    return {};
  }
  try {
    const parsed: unknown = JSON.parse(rawSpecs);
    if (!isPlainObject(parsed)) {
      return {};
    }
    const specs: ParsedProductSpecs = {};
    const productCode = readSpecValue(parsed, ['code', 'productCode', 'sku', 'product code']);
    const dimensions = readSpecValue(parsed, ['dimensions', 'dimension', 'size']);
    const material = readSpecValue(parsed, ['materials', 'material']);
    const ageGroup = readSpecValue(parsed, ['ageGroups', 'ageGroup', 'age group', 'age']);
    const room = readSpecValue(parsed, ['rooms', 'room']);
    const learningPurpose = readSpecValue(parsed, [
      'learningPurposes',
      'learningPurpose',
      'learning purpose',
    ]);

    if (productCode) specs.productCode = productCode;
    if (dimensions) specs.dimensions = dimensions;
    if (material) specs.material = material;
    if (ageGroup) specs.ageGroup = ageGroup;
    if (room) specs.room = room;
    if (learningPurpose) specs.learningPurpose = learningPurpose;
    return specs;
  } catch {
    return {};
  }
}

/**
 * Resolves a product's canonical Schoolmart detail URL via `mainProductUrl(slug)`.
 * Returns `null` cleanly for missing or unsafe slugs rather than throwing or rendering `/p/`.
 */
export function safeMainProductUrl(slug?: string | null): string | null {
  if (typeof slug !== 'string' || !slug.trim()) {
    return null;
  }
  try {
    return mainProductUrl(slug.trim());
  } catch {
    return null;
  }
}

/**
 * Combines live API-returned facet values with CMS-configured fallback facet options and keeps
 * any active URL-selected filters visible so users can always deselect them.
 */
export function mergeFacetOptions(
  apiOptions: readonly string[] | undefined,
  cmsOptions: readonly string[] | undefined,
  selectedValues: readonly string[] | undefined
): string[] {
  const result: string[] = [];
  const seen = new Set<string>();

  const appendList = (list: readonly string[] | undefined) => {
    if (!list) return;
    for (const raw of list) {
      if (typeof raw !== 'string') continue;
      const trimmed = raw.trim();
      if (!trimmed) continue;
      const key = trimmed.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(trimmed);
    }
  };

  if (apiOptions && apiOptions.length > 0) {
    appendList(apiOptions);
    appendList(cmsOptions);
  } else {
    appendList(cmsOptions);
  }
  appendList(selectedValues);
  return result;
}

export function extractCatalogueErrorInfo(error: unknown): {
  isOverload422: boolean;
  message: string | null;
} {
  if (!error || typeof error !== 'object') {
    return { isOverload422: false, message: null };
  }
  const errObj = error as {
    response?: { status?: number; data?: { error?: unknown; message?: unknown } };
    message?: unknown;
  };
  const status = errObj.response?.status;
  const serverMsg =
    typeof errObj.response?.data?.error === 'string'
      ? errObj.response.data.error
      : typeof errObj.response?.data?.message === 'string'
        ? errObj.response.data.message
        : null;

  return {
    isOverload422: status === 422,
    message: serverMsg || (typeof errObj.message === 'string' ? errObj.message : null),
  };
}

export function countActiveCatalogueFilters(
  filters: CatalogueFilters,
  category?: string
): number {
  let count = category ? 1 : 0;
  for (const key of CATALOGUE_FACET_KEYS) {
    count += filters[key].length;
  }
  return count;
}

export function buildPaginationItems(
  currentPage: number,
  totalPages: number
): Array<number | 'ellipsis'> {
  const total = Math.max(1, totalPages);
  const current = Math.max(1, Math.min(currentPage, total));
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }

  const pages = new Set<number>([1, total, current, current - 1, current + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);

  const items: Array<number | 'ellipsis'> = [];
  for (let i = 0; i < sorted.length; i += 1) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) {
      items.push('ellipsis');
    }
    items.push(sorted[i]);
  }
  return items;
}

export function isProductAvailableForCatalogue(product: CatalogueProduct): boolean {
  return product.active !== false && Boolean(product.name?.trim());
}
