import { brochureHandoffUrl, validBrochureSlug } from '@/lib/brochure-handoff';
import { isSharedPath } from '@/lib/site-paths';
import { siteUrl, type SiteContext } from '@/lib/site-routing';
import type {
  WgFooterContactItem,
  WgFooterContract,
  WgHeaderLinkItem,
  WgLinkField,
  WgNavigationGroupContract,
} from './contracts';
import {
  isCleanInternalPath,
  isCleanNavigationPath,
  isDestinationPublished,
  publishedSectionHref,
  resolveWgDestination,
  type ResolveWgDestinationOptions,
  type ResolvedWgDestination,
} from './headerConfig';

export const SCHOOLMART_LEGAL_PATHS = new Set([
  '/privacy-policy',
  '/terms-of-use',
  '/shipping-policy',
  '/cancellation-policy',
  '/replacement-return',
  '/order-rejection-policy',
  '/payments',
]);

const SCHOOLMART_HOME_URL = 'https://schoolmart.in/';
const CONTACT_HREF_RE = /^(mailto:[a-z0-9._%+-]+@[a-z0-9.-]+|tel:\+?[0-9 -]{5,20})$/i;

export const DEFAULT_WG_FOOTER_CONFIG: WgFooterContract = {
  groups: [
    {
      id: 'spaces-planning',
      label: 'Spaces & Planning',
      href: '/design-planning',
      items: [
        { label: 'Design & Planning', href: '/design-planning' },
        { label: 'Wonder Room', href: '/learning-spaces/wonder-room' },
        { label: 'Age-Wise Solutions', href: '/age-wise-solutions' },
        { label: 'Kindergarten Planner', href: '/kindergarten-planner' },
        { label: 'Completed Projects', href: '/completed-projects' },
      ],
    },
    {
      id: 'furniture-solutions',
      label: 'Furniture & Solutions',
      href: '/furniture',
      items: [
        { label: 'Kindergarten Furniture', href: '/furniture' },
        { label: 'Learning Resources', href: '/learning-resources' },
        { label: 'Play Solutions', href: '/play-solutions' },
        { label: 'Technology', href: '/technology' },
        { label: 'Complete Setup', href: '/complete-setup' },
      ],
    },
    {
      id: 'resources-account',
      label: 'Resources & Portal',
      items: [
        { label: 'Catalogues & Brochures', href: '/catalogues' },
        { label: 'Resources & Guides', href: '/resources' },
        { label: 'About Us', href: '/about-us' },
        { label: 'Contact Us', href: '/contact-us' },
        { label: 'School Login', href: '/login' },
        { label: 'Request a Quote', href: '/request-quote' },
      ],
    },
  ],
  contacts: [
    {
      id: 'consultation',
      label: 'Consultation Desk',
      value: 'Speak with our kindergarten planners',
      href: '/contact-us',
      visible: true,
    },
  ],
  schoolmartReturnLink: {
    label: 'Visit Schoolmart.in',
    href: SCHOOLMART_HOME_URL,
    visible: true,
  },
  legalLinks: [
    { label: 'Privacy Policy', href: '/privacy-policy', visible: true },
    { label: 'Terms of Use', href: '/terms-of-use', visible: true },
  ],
};

export interface ResolveWgFooterConfigOptions {
  publishedPaths?: ReadonlySet<string>;
}

export interface ResolveWgFooterDestinationOptions extends ResolveWgDestinationOptions {
  isReturnLink?: boolean;
  isLegalLink?: boolean;
  publishedPaths?: ReadonlySet<string>;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizePathname(pathname: string): string {
  if (!pathname || pathname === '/') {
    return '/';
  }
  return pathname.replace(/\/+$/, '') || '/';
}

function tryParseInternal(rawHref: string): URL | null {
  try {
    const parsed = new URL(rawHref, 'https://wg.local');
    return parsed.origin === 'https://wg.local' ? parsed : null;
  } catch {
    return null;
  }
}

export function isLegacyPPathInput(rawHref: string): boolean {
  const trimmed = rawHref.trim();
  if (/^\/p(?:[/?#]|$)/i.test(trimmed)) {
    return true;
  }
  const parsed = trimmed.startsWith('/') ? tryParseInternal(trimmed) : null;
  if (parsed && /^\/p(?:[/?#]|$)/i.test(normalizePathname(parsed.pathname))) {
    return true;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const url = new URL(trimmed);
      return /^\/(?:preview\/wondergarten\/)?p(?:[/?#]|$)/i.test(normalizePathname(url.pathname));
    } catch {
      return false;
    }
  }
  return false;
}

export function isValidFooterContactHref(rawHref: unknown): rawHref is string {
  if (typeof rawHref !== 'string') {
    return false;
  }
  const trimmed = rawHref.trim();
  if (!trimmed || trimmed.length > 512) {
    return false;
  }
  return isCleanInternalPath(trimmed) || CONTACT_HREF_RE.test(trimmed);
}

export function isValidSchoolmartReturnHref(rawHref: unknown): rawHref is string {
  if (typeof rawHref !== 'string') {
    return false;
  }
  const trimmed = rawHref.trim();
  return isCleanInternalPath(trimmed) || trimmed === SCHOOLMART_HOME_URL;
}

export function isLegalLinkPublished(
  rawHref: string,
  publishedPaths?: ReadonlySet<string>
): boolean {
  if (!isCleanInternalPath(rawHref)) {
    return false;
  }
  if (isDestinationPublished(rawHref, publishedPaths)) {
    return true;
  }
  const parsed = tryParseInternal(rawHref.trim());
  const pathname = parsed ? normalizePathname(parsed.pathname) : '';
  return SCHOOLMART_LEGAL_PATHS.has(pathname);
}

/**
 * Resolves a footer destination onto the active Wondergarten or main Schoolmart host.
 * Protected brochure handoffs (`/catalogues?brochure=<slug>`) reuse `brochureHandoffUrl`
 * on the resolved main origin; `/login`, main legal routes, and the Schoolmart return
 * link always target `siteContext.mainOrigin` rather than looping onto Wondergarten.
 */
export function resolveWgFooterDestination(
  rawHref: unknown,
  siteContext: SiteContext,
  options?: ResolveWgFooterDestinationOptions
): ResolvedWgDestination | null {
  if (typeof rawHref !== 'string') {
    return null;
  }
  const trimmed = rawHref.trim();
  if (!trimmed) {
    return null;
  }

  const targetProps =
    options?.openInNewTab === true
      ? { target: '_blank' as const, rel: 'noopener noreferrer' }
      : {};

  if (CONTACT_HREF_RE.test(trimmed)) {
    return {
      kind: 'anchor',
      href: trimmed,
      isShared: false,
      pathname: '',
      ...targetProps,
    };
  }

  if (options?.isReturnLink) {
    if (trimmed === SCHOOLMART_HOME_URL || trimmed === 'https://schoolmart.in') {
      return {
        kind: 'anchor',
        href: siteUrl(siteContext.mainOrigin, '/'),
        isShared: true,
        pathname: '/',
        ...targetProps,
      };
    }
    if (trimmed.startsWith('/')) {
      const parsed = isCleanInternalPath(trimmed) ? tryParseInternal(trimmed) : null;
      if (!parsed) {
        return null;
      }
      const pathname = normalizePathname(parsed.pathname);
      return {
        kind: 'anchor',
        href: siteUrl(siteContext.mainOrigin, `${pathname}${parsed.search}${parsed.hash}`),
        isShared: true,
        pathname,
        ...targetProps,
      };
    }
    return resolveWgDestination(trimmed, siteContext, options);
  }

  if (trimmed.startsWith('/')) {
    if (!isCleanInternalPath(trimmed)) {
      return null;
    }
    const parsed = tryParseInternal(trimmed);
    if (!parsed) {
      return null;
    }
    const pathname = normalizePathname(parsed.pathname);

    // Route brochure handoff slugs through the canonical protected handoff helper.
    if (pathname === '/catalogues' && parsed.searchParams.has('brochure')) {
      const rawBrochure = parsed.searchParams.get('brochure');
      const validSlug = validBrochureSlug(rawBrochure);
      if (validSlug) {
        const handoff = new URL(brochureHandoffUrl(validSlug));
        const extraParams = new URLSearchParams(parsed.searchParams);
        extraParams.delete('brochure');
        for (const [k, v] of extraParams.entries()) {
          handoff.searchParams.append(k, v);
        }
        return {
          kind: 'anchor',
          href: siteUrl(siteContext.mainOrigin, `${handoff.pathname}${handoff.search}${parsed.hash}`),
          isShared: true,
          pathname: '/catalogues',
          ...targetProps,
        };
      }
      const safeParams = new URLSearchParams(parsed.searchParams);
      safeParams.delete('brochure');
      const query = safeParams.toString();
      return {
        kind: 'anchor',
        href: siteUrl(
          siteContext.mainOrigin,
          `/catalogues${query ? `?${query}` : ''}${parsed.hash}`
        ),
        isShared: true,
        pathname: '/catalogues',
        ...targetProps,
      };
    }

    if (
      options?.isLegalLink &&
      SCHOOLMART_LEGAL_PATHS.has(pathname) &&
      !isSharedPath(pathname) &&
      !options.publishedPaths?.has(pathname)
    ) {
      return {
        kind: 'anchor',
        href: siteUrl(siteContext.mainOrigin, `${pathname}${parsed.search}${parsed.hash}`),
        isShared: true,
        pathname,
        ...targetProps,
      };
    }
  }

  return resolveWgDestination(trimmed, siteContext, options);
}

function sanitizeFooterLink(
  raw: unknown,
  publishedPaths?: ReadonlySet<string>,
  allowLegalMainFallback = false
): WgHeaderLinkItem | null {
  if (!isPlainObject(raw) || raw.visible === false) {
    return null;
  }
  const label = typeof raw.label === 'string' ? raw.label.trim() : '';
  if (!label || !isCleanInternalPath(raw.href)) {
    return null;
  }
  const href = publishedSectionHref(raw.href.trim(), publishedPaths);
  const isReachable = allowLegalMainFallback
    ? isLegalLinkPublished(href, publishedPaths)
    : isDestinationPublished(href, publishedPaths);
  if (!isReachable) {
    return null;
  }
  const description =
    typeof raw.description === 'string' && raw.description.trim().length > 0
      ? raw.description.trim()
      : undefined;

  return {
    label,
    href,
    ...(typeof raw.openInNewTab === 'boolean' ? { openInNewTab: raw.openInNewTab } : {}),
    ...(raw.visible === true ? { visible: true } : {}),
    ...(description ? { description } : {}),
  };
}

function sanitizeFooterGroups(
  rawGroups: unknown,
  publishedPaths?: ReadonlySet<string>
): WgNavigationGroupContract[] {
  if (!Array.isArray(rawGroups)) {
    return [];
  }
  const result: WgNavigationGroupContract[] = [];
  const usedIds = new Set<string>();

  rawGroups.forEach((entry, index) => {
    if (!isPlainObject(entry) || entry.visible === false) {
      return;
    }
    const label = typeof entry.label === 'string' ? entry.label.trim() : '';
    if (!label) {
      return;
    }
    const rawId = typeof entry.id === 'string' ? entry.id.trim() : '';
    const baseId = rawId || `group-${index + 1}`;
    let id = baseId;
    let suffix = 2;
    while (usedIds.has(id)) {
      id = `${baseId}-${suffix}`;
      suffix += 1;
    }
    usedIds.add(id);

    const rawGroupHref = typeof entry.href === 'string' ? entry.href.trim() : '';
    const groupHref =
      rawGroupHref &&
      isCleanInternalPath(rawGroupHref) &&
      isDestinationPublished(rawGroupHref, publishedPaths)
        ? rawGroupHref
        : undefined;

    const description =
      typeof entry.description === 'string' && entry.description.trim().length > 0
        ? entry.description.trim()
        : undefined;

    const items = Array.isArray(entry.items)
      ? entry.items
          .map((item) => sanitizeFooterLink(item, publishedPaths, false))
          .filter((item): item is WgHeaderLinkItem => item !== null)
      : [];

    if (items.length === 0 && !groupHref) {
      return;
    }

    result.push({
      id,
      label,
      ...(groupHref ? { href: groupHref } : {}),
      ...(description ? { description } : {}),
      items,
    });
  });

  return result;
}

function sanitizeFooterContacts(rawContacts: unknown, publishedPaths?: ReadonlySet<string>): WgFooterContactItem[] {
  if (!Array.isArray(rawContacts)) {
    return [];
  }
  const result: WgFooterContactItem[] = [];
  const usedIds = new Set<string>();

  rawContacts.forEach((entry, index) => {
    if (!isPlainObject(entry) || entry.visible === false) {
      return;
    }
    const label = typeof entry.label === 'string' ? entry.label.trim() : '';
    const value = typeof entry.value === 'string' ? entry.value.trim() : '';
    if (!label || !value) {
      return;
    }
    const rawId = typeof entry.id === 'string' ? entry.id.trim() : '';
    const baseId = rawId || `contact-${index + 1}`;
    let id = baseId;
    let suffix = 2;
    while (usedIds.has(id)) {
      id = `${baseId}-${suffix}`;
      suffix += 1;
    }
    usedIds.add(id);

    const href = isValidFooterContactHref(entry.href) ? publishedSectionHref(entry.href.trim(), publishedPaths) : undefined;

    result.push({
      id,
      label,
      value,
      ...(href && (CONTACT_HREF_RE.test(href) || isDestinationPublished(href, publishedPaths)) ? { href } : {}),
      visible: true,
    });
  });

  return result;
}

function sanitizeReturnLink(rawLink: unknown): WgLinkField {
  const fallback = DEFAULT_WG_FOOTER_CONFIG.schoolmartReturnLink;
  if (!isPlainObject(rawLink)) {
    return { ...fallback };
  }
  if (rawLink.visible === false) {
    return { label: '', href: '', visible: false };
  }
  const label =
    typeof rawLink.label === 'string' && rawLink.label.trim().length > 0
      ? rawLink.label.trim()
      : fallback.label;
  const rawHref = rawLink.href === undefined ? fallback.href : rawLink.href;
  const href =
    typeof rawHref === 'string' &&
    (isValidSchoolmartReturnHref(rawHref) || isCleanNavigationPath(rawHref))
      ? rawHref.trim()
      : fallback.href;

  return {
    label,
    href,
    ...(typeof rawLink.openInNewTab === 'boolean' ? { openInNewTab: rawLink.openInNewTab } : {}),
    visible: true,
  };
}

function normalizeLinkComparisonKey(rawHref: string): string {
  const trimmed = rawHref.trim();
  const parsed = tryParseInternal(trimmed);
  if (!parsed) {
    return trimmed;
  }
  return `${normalizePathname(parsed.pathname)}${parsed.search}${parsed.hash}`;
}

function mergeLegacyFooterLinks(
  groups: WgNavigationGroupContract[],
  legalLinks: WgLinkField[],
  rawFooterLinks: unknown,
  publishedPaths?: ReadonlySet<string>
): void {
  if (!Array.isArray(rawFooterLinks)) {
    return;
  }

  const additions: WgHeaderLinkItem[] = [];
  for (const rawItem of rawFooterLinks) {
    const clean = sanitizeFooterLink(rawItem, publishedPaths, true);
    if (!clean) {
      continue;
    }
    const targetKey = normalizeLinkComparisonKey(clean.href);
    let matched = false;

    for (const group of groups) {
      for (const item of group.items) {
        if (normalizeLinkComparisonKey(item.href) === targetKey) {
          item.label = clean.label;
          matched = true;
        }
      }
      if (!matched && group.href && normalizeLinkComparisonKey(group.href) === targetKey) {
        group.label = clean.label;
        matched = true;
      }
    }

    for (const legal of legalLinks) {
      if (normalizeLinkComparisonKey(legal.href) === targetKey) {
        legal.label = clean.label;
        matched = true;
      }
    }

    if (!matched) {
      const parsed = tryParseInternal(clean.href);
      if (parsed && SCHOOLMART_LEGAL_PATHS.has(normalizePathname(parsed.pathname))) legalLinks.push(clean);
      else additions.push(clean);
    }
  }

  if (additions.length === 0) {
    return;
  }

  const existingQuick = groups.find(
    (g) => g.id === 'quick-links' || g.id === 'resources-account'
  );
  if (existingQuick) {
    existingQuick.items.push(...additions);
    return;
  }
  groups.push({
    id: 'quick-links',
    label: 'Quick Links',
    items: additions,
  });
}

/**
 * Resolves `pageData?.wondergartenFooter`, falls back to legacy `wondergartenFooterLinks`,
 * filters hidden/unsafe/legacy `/p/` and unpublished Wondergarten routes, and degrades
 * gracefully when groups or optional sections are omitted.
 */
export function resolveWgFooterConfig(
  pageData?: Record<string, unknown> | null,
  options?: ResolveWgFooterConfigOptions
): WgFooterContract {
  const publishedPaths = options?.publishedPaths;
  const rawFooter = isPlainObject(pageData?.wondergartenFooter)
    ? pageData.wondergartenFooter
    : null;

  const groups = rawFooter
    ? sanitizeFooterGroups(rawFooter.groups, publishedPaths)
    : sanitizeFooterGroups(DEFAULT_WG_FOOTER_CONFIG.groups, publishedPaths);

  const contacts = rawFooter
    ? sanitizeFooterContacts(rawFooter.contacts, publishedPaths)
    : sanitizeFooterContacts(DEFAULT_WG_FOOTER_CONFIG.contacts, publishedPaths);

  const legalLinks = rawFooter
    ? Array.isArray(rawFooter.legalLinks)
      ? rawFooter.legalLinks
          .map((item) => sanitizeFooterLink(item, publishedPaths, true))
          .filter((item): item is WgLinkField => item !== null)
      : []
    : DEFAULT_WG_FOOTER_CONFIG.legalLinks
        .map((item) => sanitizeFooterLink(item, publishedPaths, true))
        .filter((item): item is WgLinkField => item !== null);

  const schoolmartReturnLink = sanitizeReturnLink(
    rawFooter ? rawFooter.schoolmartReturnLink : DEFAULT_WG_FOOTER_CONFIG.schoolmartReturnLink
  );

  if (!rawFooter) mergeLegacyFooterLinks(groups, legalLinks, pageData?.wondergartenFooterLinks, publishedPaths);

  return {
    groups,
    contacts,
    schoolmartReturnLink,
    legalLinks,
  };
}
