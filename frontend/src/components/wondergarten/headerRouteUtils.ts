import type { SiteContext } from '@/lib/site-routing';
import type { WgNavigationGroupContract } from './contracts';
import {
  isCleanInternalPath,
  resolveWgDestination,
  type ResolvedWgDestination,
} from './headerConfig';

export interface HeaderRouteContext {
  siteContext: SiteContext;
  inRouter: boolean;
  activePathname: string;
  activeSearch: string;
  activeHash: string;
}

export function normalizeRoutePathname(pathname: string): string {
  if (!pathname || pathname === '/') {
    return '/';
  }
  return pathname.replace(/\/+$/, '') || '/';
}

export function stripSiteBasename(pathname: string, basename: string): string {
  const cleanPath = normalizeRoutePathname(pathname);
  if (!basename) {
    return cleanPath;
  }
  const cleanBase = normalizeRoutePathname(basename);
  if (cleanPath === cleanBase) {
    return '/';
  }
  if (cleanPath.startsWith(`${cleanBase}/`)) {
    return cleanPath.slice(cleanBase.length) || '/';
  }
  return cleanPath;
}

const SEARCH_QUERY_PARAM_PATTERN = /^(?:q|query|search)(?:=|$)/i;

export interface WgSearchRouteState {
  finderInitialSearch?: {
    query?: unknown;
  };
}

export function buildSearchDestinationHref(baseTarget: string): string {
  const candidate = (baseTarget || '').trim();
  const raw = isCleanInternalPath(candidate) ? candidate : '/find-solutions';
  const hashIndex = raw.indexOf('#');
  const withoutHash = hashIndex >= 0 ? raw.slice(0, hashIndex) : raw;
  const hash = hashIndex >= 0 ? raw.slice(hashIndex) : '';
  const queryIndex = withoutHash.indexOf('?');
  const pathPart = queryIndex >= 0 ? withoutHash.slice(0, queryIndex) : withoutHash;
  const existingQuery = queryIndex >= 0 ? withoutHash.slice(queryIndex + 1) : '';
  const keptParams = existingQuery
    ? existingQuery.split('&').filter((pair) => pair && !SEARCH_QUERY_PARAM_PATTERN.test(pair))
    : [];
  return `${pathPart}${keptParams.length > 0 ? `?${keptParams.join('&')}` : ''}${hash}`;
}

export function buildWgSearchRouteState(query: string): WgSearchRouteState | undefined {
  const clean = query.trim().slice(0, 300);
  return clean ? { finderInitialSearch: { query: clean } } : undefined;
}

export function readWgSearchRouteStateQuery(state: unknown): string {
  if (!state || typeof state !== 'object') {
    return '';
  }
  const entry = (state as WgSearchRouteState).finderInitialSearch;
  if (!entry || typeof entry !== 'object') {
    return '';
  }
  const query = entry.query;
  return typeof query === 'string' ? query.trim().slice(0, 300) : '';
}

export function clearWgSearchRouteState(state: unknown): unknown {
  if (!state || typeof state !== 'object') {
    return state ?? null;
  }
  const record = state as Record<string, unknown>;
  if (!('finderInitialSearch' in record)) {
    return state;
  }
  const next = { ...record };
  delete next.finderInitialSearch;
  return Object.keys(next).length > 0 ? next : null;
}

export function withRouterlessBasename(
  dest: ResolvedWgDestination,
  inRouter: boolean,
  basename: string
): string {
  if (inRouter || dest.kind !== 'router-link' || !basename) {
    return dest.href;
  }
  const cleanBase = basename.replace(/\/+$/, '');
  if (!cleanBase) {
    return dest.href;
  }
  return `${cleanBase}${dest.href.startsWith('/') ? dest.href : `/${dest.href}`}`;
}

export function isDestinationCurrent(
  rawHref: string,
  dest: ResolvedWgDestination,
  routeCtx: HeaderRouteContext
): boolean {
  const trimmed = rawHref.trim();
  if (!trimmed.startsWith('/')) {
    return false;
  }
  if (dest.isShared) {
    if (routeCtx.siteContext.site !== 'main') {
      return false;
    }
  } else if (routeCtx.siteContext.site !== 'wondergarten') {
    return false;
  }

  try {
    const parsed = new URL(trimmed, 'https://wg.local');
    const destPathname = normalizeRoutePathname(parsed.pathname);
    if (destPathname !== routeCtx.activePathname) {
      return false;
    }
    if (parsed.search) {
      if (parsed.search !== routeCtx.activeSearch) {
        return false;
      }
    } else if (routeCtx.activeSearch && dest.isShared) {
      return false;
    }
    if (parsed.hash) {
      return parsed.hash === routeCtx.activeHash;
    }
    return true;
  } catch {
    return false;
  }
}

export function isGroupDestinationActive(
  group: WgNavigationGroupContract,
  routeCtx: HeaderRouteContext
): boolean {
  if (group.href) {
    const groupDest = resolveWgDestination(group.href, routeCtx.siteContext);
    if (groupDest && isDestinationCurrent(group.href, groupDest, routeCtx)) {
      return true;
    }
  }
  return group.items.some((item) => {
    const itemDest = resolveWgDestination(item.href, routeCtx.siteContext, {
      openInNewTab: item.openInNewTab,
    });
    return Boolean(itemDest && isDestinationCurrent(item.href, itemDest, routeCtx));
  });
}
