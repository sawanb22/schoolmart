import { cmsPagePath, cmsPageSite } from '@/lib/cms-site';
import { safeHref } from '@/lib/richtext-normalizer';
import {
  CUSTOM_PAGE_PREFIX,
  WONDERGARTEN_PAGES,
  PREVIEW_PREFIX,
  isCustomPageKey,
  isSharedPath,
} from '@/lib/site-paths';
import { resolveSite, siteUrl, wondergartenUrl, type SiteContext } from '@/lib/site-routing';
import {
  normalizeWgMedia,
  type WgHeaderContract,
  type WgHeaderLinkItem,
  type WgLinkField,
  type WgNavigationGroupContract,
} from './contracts';

export interface ResolvedWgDestination {
  kind: 'router-link' | 'anchor';
  href: string;
  isShared: boolean;
  pathname: string;
  target?: '_blank';
  rel?: string;
}

export interface ResolveWgDestinationOptions {
  openInNewTab?: boolean;
  currentLocation?: {
    hostname: string;
    protocol: string;
    port: string;
  };
}

export interface ResolveWgHeaderConfigOptions {
  publishedPaths?: ReadonlySet<string>;
}

export interface WgHeaderSearchSuggestion {
  label: string;
  href: string;
  groupLabel: string;
}

export const DEFAULT_WG_HEADER_CONFIG: WgHeaderContract = {
  brandTitle: 'Wondergarten',
  searchEnabled: true,
  searchPlaceholder: 'Search spaces, furniture, planning...',
  searchTargetPath: '/find-solutions',
  cta: {
    label: 'Get a Quote',
    href: '/request-quote',
    visible: true,
  },
  primaryItems: [
    {
      id: 'design-planning',
      label: 'Design & Planning',
      href: '/design-planning',
      description:
        'Turnkey spatial design, developmental zone layouts, and 3D classroom planning.',
      items: [
        {
          label: 'Learning Zones & Layouts',
          href: '/design-planning#zones',
          description: 'Purpose-built classroom zones for play, art, reading, and discovery.',
        },
        {
          label: 'Our Turnkey Process',
          href: '/design-planning#process',
          description: 'Plan, design, and install workflow tailored to your campus.',
        },
        {
          label: 'Furniture & Product Systems',
          href: '/design-planning#products',
          description: 'Child-safe birchwood seating, storage, and modular soft play.',
        },
        {
          label: 'Completed Campuses',
          href: '/design-planning#projects',
          description: 'Explore preschool and kindergarten spaces brought to life.',
        },
        {
          label: 'Brochures & Spec Books',
          href: '/design-planning#brochures',
          description: 'Downloadable planning guides and early-years lookbooks.',
        },
        {
          label: 'Book a Design Consultation',
          href: '/design-planning#contact',
          description: 'Connect with our early-years spatial architecture team.',
        },
      ],
    },
    {
      id: 'learning-spaces',
      label: 'Learning Spaces',
      href: '/learning-spaces',
      description: 'Curated early-years room concepts built around curiosity and movement.',
      items: [
        {
          label: 'Wonder Room',
          href: '/learning-spaces/wonder-room',
          description: 'Flagship holistic classroom blending sensory, reading, and play zones.',
        },
        {
          label: 'Active Play Zone',
          href: '/learning-spaces/rumpus-room',
          description: 'Gross-motor climbing, balance, and cushioned movement areas.',
        },
        {
          label: 'Creative Studio',
          href: '/learning-spaces/art-creativity-studio',
          description: 'Wipe-clean art, craft, and maker stations within child reach.',
        },
        {
          label: 'Reading Corner',
          href: '/learning-spaces/story-room',
          description: 'Acoustic story nooks with front-facing book displays.',
        },
        {
          label: 'Maker Space', href: '/learning-spaces/maker-space',
        },
        {
          label: 'Discovery Lab',
          href: '/learning-spaces/discovery-room',
          description: 'Hands-on STEM, sensory water/sand, and nature inquiry corners.',
        },
        {
          label: 'Sensory Room',
          href: '/learning-spaces/sensorial-room',
          description: 'Calming tactile and lighting environments for early learners.',
        },
      ],
    },
    {
      id: 'furniture',
      label: 'Furniture',
      href: '/furniture',
      description: 'Ergonomic, rounded-edge early childhood furniture and classroom storage.',
      items: [
        {
          label: 'Tables & Chairs',
          href: '/furniture?category=kindergarten-tables-chairs',
          description: 'Height-graded birchwood tables and ergonomic seating.',
        },
        {
          label: 'Storage Solutions',
          href: '/furniture?category=kindergarten-storage',
          description: 'Low open cubbies, book displays, and modular room dividers.',
        },
        {
          label: 'Reading Nooks',
          href: '/furniture?category=kindergarten-reading-nooks',
          description: 'Curved bookcases, story seating, and acoustic alcoves.',
        },
        {
          label: 'Soft Play',
          href: '/furniture?category=kindergarten-soft-play',
          description: 'High-density foam mats, climbers, and safe play blocks.',
        },
        {
          label: 'All Kindergarten Furniture',
          href: '/furniture',
          description: 'Browse the full Wondergarten-compatible Schoolmart catalogue.',
        },
      ],
    },
    {
      id: 'more',
      label: 'More',
      description: 'Planning tools, project showcases, catalogues, and Schoolmart support.',
      items: [
        { label: 'Learning Resources', href: '/learning-resources' },
        { label: 'Technology', href: '/technology' },
        { label: 'Play Solutions', href: '/play-solutions' },
        { label: 'Complete Setup', href: '/complete-setup' },
        { label: 'Age-Wise Solutions', href: '/age-wise-solutions' },
        { label: 'Kindergarten Planner', href: '/kindergarten-planner' },
        { label: 'Completed Projects', href: '/completed-projects' },
        { label: 'Catalogues', href: '/catalogues' },
        { label: 'Resources', href: '/resources' },
        { label: 'About Us', href: '/about-us' },
        { label: 'Contact Us', href: '/contact-us' },
      ],
    },
  ],
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasAsciiControlChars(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code < 0x20 || code === 0x7f) {
      return true;
    }
  }
  return false;
}

function normalizePathname(pathname: string): string {
  if (!pathname || pathname === '/') {
    return '/';
  }
  return pathname.replace(/\/+$/, '') || '/';
}

function isFirstPartyHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, '');
  return (
    host === 'schoolmart.in' ||
    host.endsWith('.schoolmart.in') ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.vercel.app')
  );
}

function isLegacyPPathname(pathname: string, allowPreviewPrefix = false): boolean {
  const normalized = normalizePathname(pathname);
  if (/^\/p(?:[/?#]|$)/i.test(normalized)) {
    return true;
  }
  if (
    allowPreviewPrefix &&
    (normalized === PREVIEW_PREFIX || normalized.startsWith(`${PREVIEW_PREFIX}/`))
  ) {
    const stripped = normalizePathname(normalized.slice(PREVIEW_PREFIX.length) || '/');
    return /^\/p(?:[/?#]|$)/i.test(stripped);
  }
  return false;
}

function parseInternalHref(rawHref: string): {
  pathname: string;
  search: string;
  hash: string;
  normalizedHref: string;
} | null {
  try {
    const parsed = new URL(rawHref, 'https://wg.local');
    if (parsed.origin !== 'https://wg.local') {
      return null;
    }
    const pathname = normalizePathname(parsed.pathname);
    if (/^\/p(?:[/?#]|$)/i.test(pathname)) {
      return null;
    }
    return {
      pathname,
      search: parsed.search,
      hash: parsed.hash,
      normalizedHref: `${pathname}${parsed.search}${parsed.hash}`,
    };
  } catch {
    return null;
  }
}

function tryParseUrl(value: string): URL | null {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

function resolveOffsiteLocation(
  siteContext: SiteContext,
  override?: ResolveWgDestinationOptions['currentLocation']
): { hostname: string; protocol: string; port: string } {
  if (override) {
    return override;
  }
  const fromMainOrigin = tryParseUrl(siteContext.mainOrigin);
  if (fromMainOrigin) {
    return {
      hostname: fromMainOrigin.hostname,
      protocol: fromMainOrigin.protocol,
      port: fromMainOrigin.port,
    };
  }
  if (typeof window !== 'undefined' && window.location?.hostname) {
    return {
      hostname: window.location.hostname,
      protocol: window.location.protocol,
      port: window.location.port,
    };
  }
  return { hostname: 'schoolmart.in', protocol: 'https:', port: '' };
}

function normalizeComparisonHref(rawHref: string): string {
  const trimmed = rawHref.trim();
  if (trimmed.startsWith('/')) {
    return parseInternalHref(trimmed)?.normalizedHref ?? trimmed;
  }
  const parsed = tryParseUrl(trimmed);
  if (!parsed) {
    return trimmed;
  }
  return `${parsed.origin}${normalizePathname(parsed.pathname)}${parsed.search}${parsed.hash}`;
}

function slugifyGroupId(label: string, index: number, usedIds: Set<string>): string {
  const base =
    label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || `group-${index + 1}`;
  let candidate = base;
  let suffix = 2;
  while (usedIds.has(candidate)) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  usedIds.add(candidate);
  return candidate;
}

function cloneLinkItem(item: WgHeaderLinkItem): WgHeaderLinkItem {
  return {
    label: item.label,
    href: item.href,
    ...(typeof item.openInNewTab === 'boolean' ? { openInNewTab: item.openInNewTab } : {}),
    ...(typeof item.visible === 'boolean' ? { visible: item.visible } : {}),
    ...(item.description ? { description: item.description } : {}),
  };
}

function cloneGroup(group: WgNavigationGroupContract): WgNavigationGroupContract {
  return {
    id: group.id,
    label: group.label,
    ...(group.href ? { href: group.href } : {}),
    ...(group.description ? { description: group.description } : {}),
    items: group.items.map(cloneLinkItem),
    ...(typeof group.visible === 'boolean' ? { visible: group.visible } : {}),
  };
}

function sanitizeHeaderLinkItem(raw: unknown): WgHeaderLinkItem | null {
  if (!isPlainObject(raw) || raw.visible === false) {
    return null;
  }
  const label = typeof raw.label === 'string' ? raw.label.trim() : '';
  if (!label || !isCleanNavigationPath(raw.href)) {
    return null;
  }
  const href = raw.href as string;
  const description =
    typeof raw.description === 'string' && raw.description.trim().length > 0
      ? raw.description.trim()
      : undefined;

  return {
    label,
    href: href.trim(),
    ...(typeof raw.openInNewTab === 'boolean' ? { openInNewTab: raw.openInNewTab } : {}),
    ...(raw.visible === true ? { visible: true } : {}),
    ...(description ? { description } : {}),
  };
}

function normalizeHeaderCta(
  rawCta: unknown,
  publishedPaths?: ReadonlySet<string>
): WgLinkField {
  const fallback = DEFAULT_WG_HEADER_CONFIG.cta;
  if (!isPlainObject(rawCta)) {
    return isDestinationPublished(fallback.href, publishedPaths)
      ? { ...fallback }
      : { ...fallback, href: '', visible: false };
  }

  const label =
    typeof rawCta.label === 'string' && rawCta.label.trim().length > 0
      ? rawCta.label.trim()
      : fallback.label;
  const rawHref = rawCta.href === undefined ? fallback.href : rawCta.href;
  const cleanHref = isCleanNavigationPath(rawHref) ? (rawHref as string).trim() : '';
  const published = Boolean(cleanHref) && isDestinationPublished(cleanHref, publishedPaths);

  const visible = rawCta.visible !== false && published;

  return {
    label,
    href: published ? cleanHref : '',
    ...(typeof rawCta.openInNewTab === 'boolean' ? { openInNewTab: rawCta.openInNewTab } : {}),
    visible,
  };
}

function normalizeRawGroups(rawPrimaryItems: unknown): {
  groups: WgNavigationGroupContract[];
  moreExplicitlyHidden: boolean;
} {
  if (!Array.isArray(rawPrimaryItems)) {
    return {
      groups: DEFAULT_WG_HEADER_CONFIG.primaryItems.map(cloneGroup),
      moreExplicitlyHidden: false,
    };
  }

  const groups: WgNavigationGroupContract[] = [];
  const usedIds = new Set<string>();
  let moreExplicitlyHidden = false;

  rawPrimaryItems.forEach((entry, index) => {
    if (!isPlainObject(entry)) {
      return;
    }
    const rawId = typeof entry.id === 'string' ? entry.id.trim() : '';
    const rawLabel = typeof entry.label === 'string' ? entry.label.trim() : '';
    if (entry.visible === false) {
      if (rawId === 'more' || rawLabel.toLowerCase() === 'more') {
        moreExplicitlyHidden = true;
      }
      return;
    }
    if (!rawLabel) {
      return;
    }

    let id = rawId;
    if (!id || usedIds.has(id)) {
      id = slugifyGroupId(rawLabel, index, usedIds);
    } else {
      usedIds.add(id);
    }

    const href = isCleanNavigationPath(entry.href) ? (entry.href as string).trim() : undefined;
    const description =
      typeof entry.description === 'string' && entry.description.trim().length > 0
        ? entry.description.trim()
        : undefined;
    const items = Array.isArray(entry.items)
      ? entry.items
          .map(sanitizeHeaderLinkItem)
          .filter((item): item is WgHeaderLinkItem => item !== null)
      : [];

    groups.push({
      id,
      label: rawLabel,
      ...(href ? { href } : {}),
      ...(description ? { description } : {}),
      items,
    });
  });

  return { groups, moreExplicitlyHidden };
}

function mergeFlatWondergartenNavigation(
  groups: WgNavigationGroupContract[],
  rawNav: unknown,
  moreExplicitlyHidden: boolean
): void {
  if (!Array.isArray(rawNav)) {
    return;
  }

  for (const rawItem of rawNav) {
    const cleanItem = sanitizeHeaderLinkItem(rawItem);
    if (!cleanItem) {
      continue;
    }

    const targetKey = normalizeComparisonHref(cleanItem.href);
    let matchedChild = false;

    for (const group of groups) {
      for (const existingItem of group.items) {
        if (normalizeComparisonHref(existingItem.href) === targetKey) {
          existingItem.label = cleanItem.label;
          if (typeof cleanItem.openInNewTab === 'boolean') {
            existingItem.openInNewTab = cleanItem.openInNewTab;
          }
          matchedChild = true;
        }
      }
    }

    let matchedGroup = false;
    for (const group of groups) {
      if (group.href && normalizeComparisonHref(group.href) === targetKey) {
        if (!matchedChild) {
          group.label = cleanItem.label;
        }
        matchedGroup = true;
      }
    }

    if (matchedChild || matchedGroup) {
      continue;
    }

    let moreGroup = groups.find(
      (g) => g.id === 'more' || g.label.toLowerCase() === 'more'
    );
    if (!moreGroup) {
      if (moreExplicitlyHidden) {
        continue;
      }
      moreGroup = { id: 'more', label: 'More', items: [] };
      groups.push(moreGroup);
    }

    moreGroup.items.push(cleanItem);
  }
}

/**
 * Validates that a header navigation href is a clean internal path or http(s) URL,
 * rejecting legacy `/p/` links, protocol-relative URLs, backslashes, control characters,
 * and dangerous URI schemes.
 */
export function isCleanNavigationPath(rawHref: unknown): boolean {
  if (typeof rawHref !== 'string') {
    return false;
  }
  if (hasAsciiControlChars(rawHref) || rawHref.includes('\\')) {
    return false;
  }
  const trimmed = rawHref.trim();
  if (!trimmed || trimmed.startsWith('//') || /^\/p(?:[/?#]|$)/i.test(trimmed)) {
    return false;
  }

  const safe = safeHref(trimmed);
  if (!safe || safe.startsWith('//') || safe.includes('\\')) {
    return false;
  }

  if (safe.startsWith('/')) {
    if (/^\/p(?:[/?#]|$)/i.test(safe)) {
      return false;
    }
    return parseInternalHref(safe) !== null;
  }

  if (!/^https?:\/\//i.test(safe)) {
    return false;
  }

  const parsed = tryParseUrl(safe);
  if (!parsed || parsed.username || parsed.password) {
    return false;
  }
  const host = parsed.hostname.toLowerCase().replace(/\.$/, '');
  if (isFirstPartyHost(host) && isLegacyPPathname(parsed.pathname, host.endsWith('.vercel.app'))) {
    return false;
  }
  return true;
}

/**
 * Validates that a value is a clean internal path starting with `/` (not `//`)
 * with no resolved `/p/` segments, backslashes, or control characters.
 */
export function isCleanInternalPath(rawPath: unknown): rawPath is string {
  if (typeof rawPath !== 'string') {
    return false;
  }
  const trimmed = rawPath.trim();
  return /^\/(?!\/)/.test(trimmed) && isCleanNavigationPath(trimmed);
}

/**
 * Validates `brandLogo.src`, allowing only clean internal paths (excluding `/p/`),
 * credential-free `http(s)://` URLs, or raster `data:image/*` URIs (no SVG data URIs).
 */
export function isSafeBrandLogoSrc(rawSrc: unknown): boolean {
  if (typeof rawSrc !== 'string') {
    return false;
  }
  if (hasAsciiControlChars(rawSrc) || rawSrc.includes('\\')) {
    return false;
  }
  const trimmed = rawSrc.trim();
  if (!trimmed) {
    return false;
  }
  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//')) {
      return false;
    }
    return parseInternalHref(trimmed) !== null;
  }
  if (/^data:image\/(png|jpe?g|webp|gif|avif)[;,]/i.test(trimmed)) {
    return true;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    const parsed = tryParseUrl(trimmed);
    if (!parsed || parsed.username || parsed.password) {
      return false;
    }
    const host = parsed.hostname.toLowerCase().replace(/\.$/, '');
    if (isFirstPartyHost(host) && isLegacyPPathname(parsed.pathname, host.endsWith('.vercel.app'))) {
      return false;
    }
    return true;
  }
  return false;
}

/**
 * Resolves a header destination across Wondergarten, Schoolmart shared routes,
 * Vercel preview basenames, and external URLs while preserving query strings and hashes.
 */
export function resolveWgDestination(
  rawHref: unknown,
  siteContext: SiteContext,
  options?: ResolveWgDestinationOptions
): ResolvedWgDestination | null {
  if (!isCleanNavigationPath(rawHref)) {
    return null;
  }
  const trimmed = (rawHref as string).trim();

  if (trimmed.startsWith('/')) {
    const parsed = parseInternalHref(trimmed);
    if (!parsed) {
      return null;
    }
    const targetProps =
      options?.openInNewTab === true
        ? { target: '_blank' as const, rel: 'noopener noreferrer' }
        : {};

    if (isSharedPath(parsed.pathname)) {
      return {
        kind: 'anchor',
        href: siteUrl(siteContext.mainOrigin, parsed.normalizedHref),
        isShared: true,
        pathname: parsed.pathname,
        ...targetProps,
      };
    }

    if (siteContext.site === 'wondergarten') {
      return {
        kind: 'router-link',
        href: parsed.normalizedHref,
        isShared: false,
        pathname: parsed.pathname,
        ...targetProps,
      };
    }

    const loc = resolveOffsiteLocation(siteContext, options?.currentLocation);
    return {
      kind: 'anchor',
      href: wondergartenUrl(loc.hostname, loc.protocol, loc.port, parsed.normalizedHref),
      isShared: false,
      pathname: parsed.pathname,
      ...targetProps,
    };
  }

  const safe = safeHref(trimmed);
  const parsedUrl = safe ? tryParseUrl(safe) : null;
  if (!parsedUrl || parsedUrl.username || parsedUrl.password) {
    return null;
  }

  const pathname = normalizePathname(parsedUrl.pathname);
  const host = parsedUrl.hostname.toLowerCase().replace(/\.$/, '');
  const mainOriginUrl = tryParseUrl(siteContext.mainOrigin);
  const isMainOrigin = Boolean(mainOriginUrl && parsedUrl.origin === mainOriginUrl.origin);
  const isWgOrigin =
    resolveSite(parsedUrl.hostname, parsedUrl.protocol, parsedUrl.port, parsedUrl.pathname)
      .site === 'wondergarten';
  if (
    (isFirstPartyHost(host) || isMainOrigin || isWgOrigin) &&
    isLegacyPPathname(pathname, host.endsWith('.vercel.app'))
  ) {
    return null;
  }
  const shared = isMainOrigin && isSharedPath(pathname);

  const shouldOpenNewTab =
    options?.openInNewTab !== undefined
      ? options.openInNewTab
      : !(isMainOrigin || isWgOrigin);

  return {
    kind: 'anchor',
    href: parsedUrl.href,
    isShared: shared,
    pathname,
    ...(shouldOpenNewTab ? { target: '_blank', rel: 'noopener noreferrer' } : {}),
  };
}

/**
 * Extracts normalized clean paths for published Wondergarten CMS pages.
 * Returns `undefined` when `pagesPayload` is not an array so non-array fallback
 * responses (e.g. default test stubs) never accidentally hide all destinations.
 */
export function extractPublishedWgPaths(pagesPayload: unknown): Set<string> | undefined {
  if (!Array.isArray(pagesPayload)) {
    return undefined;
  }

  const publishedPaths = new Set<string>();
  for (const record of pagesPayload) {
    if (!isPlainObject(record) || record.published !== true || typeof record.slug !== 'string') {
      continue;
    }
    const slug = record.slug.trim();
    if (!slug || cmsPageSite(slug) !== 'wondergarten') {
      continue;
    }
    if (
      slug.startsWith(CUSTOM_PAGE_PREFIX) &&
      !Object.values(WONDERGARTEN_PAGES).some(registered => registered === slug) &&
      !isCustomPageKey(slug.slice(CUSTOM_PAGE_PREFIX.length))
    ) {
      continue;
    }
    const cleanPath = normalizePathname(cmsPagePath(slug));
    if (isCleanNavigationPath(cleanPath)) {
      publishedPaths.add(cleanPath);
    }
  }

  return publishedPaths;
}

export function publishedSectionHref(href: string, paths?: ReadonlySet<string>): string {
  if (href === '/completed-projects' && paths?.has('/projects')) return '/projects';
  if (href === '/contact-us' && paths?.has('/contact')) return '/contact';
  return href;
}

/**
 * Determines whether a clean destination URL is reachable given an optional set
 * of published Wondergarten paths. Always rejects `/p/` and unsafe URLs.
 */
export function isDestinationPublished(
  rawHref: string,
  publishedPaths?: ReadonlySet<string>
): boolean {
  if (!isCleanNavigationPath(rawHref)) {
    return false;
  }
  if (publishedPaths === undefined) {
    return true;
  }

  const trimmed = rawHref.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    const url = tryParseUrl(trimmed);
    if (!url) return false;
    const context = resolveSite(url.hostname, url.protocol, url.port, url.pathname);
    if (context.site !== 'wondergarten') return true;
    const pathname = normalizePathname(url.pathname.slice(context.basename.length) || '/');
    return pathname === '/' || pathname === '/find-solutions' || isSharedPath(pathname) || publishedPaths.has(pathname);
  }

  const parsed = parseInternalHref(trimmed);
  if (!parsed) {
    return false;
  }
  if (parsed.pathname === '/' || parsed.pathname === '/find-solutions' || isSharedPath(parsed.pathname)) {
    return true;
  }
  return publishedPaths.has(parsed.pathname);
}

/**
 * Normalizes `pageData?.wondergartenHeader`, merges WG-03's flat
 * `pageData?.wondergartenNavigation`, filters unsafe/legacy/hidden/unpublished
 * destinations, and prunes groups with neither visible published items nor a
 * valid published group link.
 */
export function resolveWgHeaderConfig(
  pageData?: Record<string, unknown> | null,
  options?: ResolveWgHeaderConfigOptions
): WgHeaderContract {
  const publishedPaths = options?.publishedPaths;
  const rawHeader = isPlainObject(pageData?.wondergartenHeader)
    ? pageData.wondergartenHeader
    : null;

  const brandTitle =
    rawHeader &&
    typeof rawHeader.brandTitle === 'string' &&
    rawHeader.brandTitle.trim().length > 0
      ? rawHeader.brandTitle.trim()
      : DEFAULT_WG_HEADER_CONFIG.brandTitle;

  const rawLogoSrc = isPlainObject(rawHeader?.brandLogo)
    ? rawHeader.brandLogo.src
    : rawHeader?.brandLogo;
  const normalizedLogo =
    rawHeader?.brandLogo && isSafeBrandLogoSrc(rawLogoSrc)
      ? normalizeWgMedia(rawHeader.brandLogo)
      : undefined;
  const brandLogo =
    normalizedLogo && normalizedLogo.src && isSafeBrandLogoSrc(normalizedLogo.src)
      ? normalizedLogo
      : undefined;

  const searchEnabled =
    rawHeader && typeof rawHeader.searchEnabled === 'boolean'
      ? rawHeader.searchEnabled
      : DEFAULT_WG_HEADER_CONFIG.searchEnabled;

  const searchPlaceholder =
    rawHeader &&
    typeof rawHeader.searchPlaceholder === 'string' &&
    rawHeader.searchPlaceholder.trim().length > 0
      ? rawHeader.searchPlaceholder.trim()
      : DEFAULT_WG_HEADER_CONFIG.searchPlaceholder;

  const rawSearchTarget = rawHeader?.searchTargetPath;
  const trimmedSearchTarget =
    typeof rawSearchTarget === 'string' ? rawSearchTarget.trim() : '';
  const searchTargetPath =
    isCleanInternalPath(trimmedSearchTarget) &&
    isDestinationPublished(trimmedSearchTarget, publishedPaths)
      ? trimmedSearchTarget
      : DEFAULT_WG_HEADER_CONFIG.searchTargetPath;

  const { groups, moreExplicitlyHidden } = normalizeRawGroups(rawHeader?.primaryItems);
  mergeFlatWondergartenNavigation(groups, pageData?.wondergartenNavigation, moreExplicitlyHidden);

  const primaryItems: WgNavigationGroupContract[] = [];
  for (const group of groups) {
    const groupHref =
      group.href && isDestinationPublished(group.href, publishedPaths) ? group.href : undefined;
    const publishedItems = group.items.map(item => ({ ...item, href: publishedSectionHref(item.href, publishedPaths) })).filter((item) =>
      isDestinationPublished(item.href, publishedPaths)
    );

    if (publishedItems.length === 0 && !groupHref) {
      continue;
    }

    primaryItems.push({
      id: group.id,
      label: group.label,
      ...(groupHref ? { href: groupHref } : {}),
      ...(group.description ? { description: group.description } : {}),
      items: publishedItems,
    });
  }

  return {
    brandTitle,
    ...(brandLogo ? { brandLogo } : {}),
    primaryItems,
    searchEnabled,
    searchPlaceholder,
    searchTargetPath,
    cta: normalizeHeaderCta(rawHeader?.cta, publishedPaths),
  };
}

/**
 * Returns deduplicated header search suggestions sorted with prefix matches
 * before substring matches.
 */
export function filterHeaderSearchSuggestions(
  config: WgHeaderContract,
  query: string,
  limit = 8
): WgHeaderSearchSuggestion[] {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery || Number.isNaN(limit) || limit <= 0) {
    return [];
  }
  const maxItems = limit === Infinity ? Infinity : Math.floor(limit);
  if (maxItems <= 0) {
    return [];
  }

  interface RankedSuggestion extends WgHeaderSearchSuggestion {
    rank: number;
    order: number;
    dedupeKey: string;
  }

  const ranked: RankedSuggestion[] = [];
  let order = 0;

  const scoreCandidate = (
    label: string,
    href: string,
    groupLabel: string,
    description?: string
  ) => {
    const labelLower = label.toLowerCase();
    const descLower = description?.toLowerCase() ?? '';
    const groupLower = groupLabel.toLowerCase();

    let rank = -1;
    if (labelLower.startsWith(normalizedQuery)) {
      rank = 0;
    } else if (labelLower.includes(normalizedQuery)) {
      rank = 1;
    } else if (descLower.includes(normalizedQuery) || groupLower.includes(normalizedQuery)) {
      rank = 2;
    }

    if (rank >= 0) {
      ranked.push({
        label,
        href,
        groupLabel,
        rank,
        order,
        dedupeKey: normalizeComparisonHref(href),
      });
    }
    order += 1;
  };

  for (const group of config.primaryItems) {
    if (group.visible === false) {
      continue;
    }
    const groupLabel = group.label.trim();
    if (!groupLabel) {
      continue;
    }

    if (group.href && isCleanNavigationPath(group.href)) {
      scoreCandidate(groupLabel, group.href.trim(), groupLabel, group.description);
    }

    for (const item of group.items) {
      if (item.visible === false) {
        continue;
      }
      const itemLabel = item.label.trim();
      if (!itemLabel || !isCleanNavigationPath(item.href)) {
        continue;
      }
      scoreCandidate(itemLabel, item.href.trim(), groupLabel, item.description);
    }
  }

  ranked.sort((a, b) => a.rank - b.rank || a.order - b.order);

  const results: WgHeaderSearchSuggestion[] = [];
  const seenHrefs = new Set<string>();
  for (const entry of ranked) {
    if (seenHrefs.has(entry.dedupeKey)) {
      continue;
    }
    seenHrefs.add(entry.dedupeKey);
    results.push({
      label: entry.label,
      href: entry.href,
      groupLabel: entry.groupLabel,
    });
    if (results.length >= maxItems) {
      break;
    }
  }

  return results;
}
