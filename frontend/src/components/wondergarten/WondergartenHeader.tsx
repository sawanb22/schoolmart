import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
  type FormEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { Link, useInRouterContext, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, ChevronDown, Menu, Search, X } from 'lucide-react';
import { resolveMediaUrl } from '@/lib/media-url';
import { resolveSite, type SiteContext } from '@/lib/site-routing';
import { cn } from '@/lib/utils';
import type { WgHeaderContract, WgNavigationGroupContract } from './contracts';
import {
  filterHeaderSearchSuggestions,
  isCleanNavigationPath,
  resolveWgDestination,
  resolveWgHeaderConfig,
  type ResolvedWgDestination,
} from './headerConfig';
import './wondergarten.css';

export interface WondergartenHeaderProps {
  pageData?: Record<string, unknown> | null;
  publishedPaths?: ReadonlySet<string>;
  siteContext?: SiteContext;
  onSearchSubmit?: (query: string, targetHref: string) => void;
  className?: string;
}

interface RouterRuntimeInfo {
  inRouter: boolean;
  rawPathname: string;
  search: string;
  hash: string;
  navigate?: (to: string) => void;
}

function normalizeRoutePathname(pathname: string): string {
  if (!pathname || pathname === '/') {
    return '/';
  }
  return pathname.replace(/\/+$/, '') || '/';
}

function stripSiteBasename(pathname: string, basename: string): string {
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

function supportsHoverPreview(pointerType?: string): boolean {
  if (pointerType === 'touch') {
    return false;
  }
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return Boolean(window.matchMedia('(hover: hover)')?.matches);
}

function buildSearchDestinationHref(baseTarget: string, trimmedQuery: string): string {
  const raw = (baseTarget || '/furniture').trim() || '/furniture';
  const hashIndex = raw.indexOf('#');
  const withoutHash = hashIndex >= 0 ? raw.slice(0, hashIndex) : raw;
  const hash = hashIndex >= 0 ? raw.slice(hashIndex) : '';
  const queryIndex = withoutHash.indexOf('?');
  const pathPart = queryIndex >= 0 ? withoutHash.slice(0, queryIndex) : withoutHash;
  const existingQuery = queryIndex >= 0 ? withoutHash.slice(queryIndex + 1) : '';
  const keptParams = existingQuery
    ? existingQuery.split('&').filter((pair) => pair && !/^search(?:=|$)/i.test(pair))
    : [];
  keptParams.push(`search=${encodeURIComponent(trimmedQuery)}`);
  return `${pathPart}?${keptParams.join('&')}${hash}`;
}

function isDestinationCurrent(
  rawHref: string,
  dest: ResolvedWgDestination,
  siteContext: SiteContext,
  activePathname: string,
  activeSearch: string,
  activeHash: string
): boolean {
  const trimmed = rawHref.trim();
  if (!trimmed.startsWith('/')) {
    return false;
  }
  if (dest.isShared) {
    if (siteContext.site !== 'main') {
      return false;
    }
  } else if (siteContext.site !== 'wondergarten') {
    return false;
  }

  try {
    const parsed = new URL(trimmed, 'https://wg.local');
    const destPathname = normalizeRoutePathname(parsed.pathname);
    if (destPathname !== activePathname) {
      return false;
    }
    if (parsed.search) {
      if (parsed.search !== activeSearch) {
        return false;
      }
    } else if (activeSearch && dest.isShared) {
      return false;
    }
    if (parsed.hash) {
      return parsed.hash === activeHash;
    }
    return true;
  } catch {
    return false;
  }
}

interface HeaderDestinationLinkProps {
  href?: string | null;
  openInNewTab?: boolean;
  siteContext: SiteContext;
  inRouter: boolean;
  activePathname: string;
  activeSearch: string;
  activeHash: string;
  className?: string;
  ariaLabel?: string;
  showExternalIcon?: boolean;
  onNavigate?: () => void;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
  children: ReactNode;
}

function HeaderDestinationLink({
  href,
  openInNewTab,
  siteContext,
  inRouter,
  activePathname,
  activeSearch,
  activeHash,
  className,
  ariaLabel,
  showExternalIcon = false,
  onNavigate,
  onClick,
  children,
}: HeaderDestinationLinkProps) {
  const dest = resolveWgDestination(
    href,
    siteContext,
    openInNewTab !== undefined ? { openInNewTab } : undefined
  );
  if (!dest) {
    return null;
  }

  const isCurrent =
    typeof href === 'string' &&
    isDestinationCurrent(href, dest, siteContext, activePathname, activeSearch, activeHash);

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    onNavigate?.();
  };

  const externalIcon =
    showExternalIcon && dest.target === '_blank' ? (
      <ArrowUpRight size={13} className="wg-nav-external-icon" aria-hidden="true" />
    ) : null;

  if (dest.kind === 'router-link' && inRouter) {
    return (
      <Link
        to={dest.href}
        className={className}
        aria-label={ariaLabel}
        aria-current={isCurrent ? 'page' : undefined}
        target={dest.target}
        rel={dest.rel}
        onClick={handleClick}
      >
        {children}
        {externalIcon}
      </Link>
    );
  }

  return (
    <a
      href={dest.href}
      className={className}
      aria-label={ariaLabel}
      aria-current={isCurrent ? 'page' : undefined}
      target={dest.target}
      rel={dest.rel}
      onClick={handleClick}
    >
      {children}
      {externalIcon}
    </a>
  );
}

function WgCloverMark() {
  return (
    <svg
      className="wg-header-brand-mark"
      viewBox="0 0 36 36"
      width="34"
      height="34"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="11.5" cy="11.5" r="7.5" fill="#f6cf46" />
      <circle cx="24.5" cy="11.5" r="7.5" fill="#63b3ed" />
      <circle cx="11.5" cy="24.5" r="7.5" fill="#68d391" />
      <circle cx="24.5" cy="24.5" r="7.5" fill="#9f7aea" />
      <circle cx="18" cy="18" r="5" fill="#1a2b49" />
    </svg>
  );
}

function isGroupDestinationActive(
  group: WgNavigationGroupContract,
  siteContext: SiteContext,
  activePathname: string,
  activeSearch: string,
  activeHash: string
): boolean {
  if (group.href) {
    const groupDest = resolveWgDestination(group.href, siteContext);
    if (
      groupDest &&
      isDestinationCurrent(
        group.href,
        groupDest,
        siteContext,
        activePathname,
        activeSearch,
        activeHash
      )
    ) {
      return true;
    }
  }
  return group.items.some((item) => {
    const itemDest = resolveWgDestination(item.href, siteContext, {
      openInNewTab: item.openInNewTab,
    });
    return Boolean(
      itemDest &&
        isDestinationCurrent(
          item.href,
          itemDest,
          siteContext,
          activePathname,
          activeSearch,
          activeHash
        )
    );
  });
}

function WondergartenHeaderImpl({
  pageData,
  publishedPaths,
  siteContext,
  onSearchSubmit,
  className,
  runtime,
}: WondergartenHeaderProps & { runtime: RouterRuntimeInfo }) {
  const resolvedSiteContext = useMemo(() => {
    if (siteContext) {
      return siteContext;
    }
    if (typeof window !== 'undefined' && window.location) {
      return resolveSite(
        window.location.hostname || 'localhost',
        window.location.protocol || 'http:',
        window.location.port || '',
        window.location.pathname || '/'
      );
    }
    return {
      site: 'wondergarten',
      mainOrigin: 'https://schoolmart.in',
      basename: '',
    } satisfies SiteContext;
  }, [siteContext]);

  const activePathname = useMemo(
    () => stripSiteBasename(runtime.rawPathname, resolvedSiteContext.basename),
    [runtime.rawPathname, resolvedSiteContext.basename]
  );

  const config: WgHeaderContract = useMemo(
    () => resolveWgHeaderConfig(pageData, { publishedPaths }),
    [pageData, publishedPaths]
  );

  const brandTitle = config.brandTitle || 'Wondergarten';
  const [failedLogoSrc, setFailedLogoSrc] = useState<string | null>(null);
  const currentLogoSrc = config.brandLogo?.src ?? '';
  const showCustomLogo = Boolean(currentLogoSrc && failedLogoSrc !== currentLogoSrc);

  const [openGroupId, setOpenGroupId] = useState<string | null>(null);
  const openModeRef = useRef<'click' | 'hover' | null>(null);

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [expandedDrawerGroups, setExpandedDrawerGroups] = useState<Record<string, boolean>>({});

  const headerRef = useRef<HTMLElement>(null);
  const triggerRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const panelRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const searchContainerRef = useRef<HTMLElement>(null);
  const searchToggleRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const mobileMenuBtnRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDialogElement>(null);
  const drawerSheetRef = useRef<HTMLDivElement>(null);
  const drawerCloseBtnRef = useRef<HTMLButtonElement>(null);

  const prevSearchOpenRef = useRef(false);
  const wasDrawerOpenRef = useRef(false);
  const drawerCancelNotifiedRef = useRef(false);
  const drawerPointerDownSeenRef = useRef(false);
  const drawerPointerStartedOutsideRef = useRef(false);

  const idPrefix = useId();
  const searchPanelId = `${idPrefix}-search-panel`;
  const searchInputId = `${idPrefix}-search-input`;
  const drawerId = `${idPrefix}-nav-drawer`;
  const drawerSearchInputId = `${idPrefix}-drawer-search-input`;

  const suggestions = useMemo(
    () => filterHeaderSearchSuggestions(config, searchQuery, 8),
    [config, searchQuery]
  );

  const closeDesktopOverlays = useCallback(() => {
    openModeRef.current = null;
    setOpenGroupId(null);
    setSearchOpen(false);
  }, []);

  const closeAllOverlays = useCallback(() => {
    openModeRef.current = null;
    setOpenGroupId(null);
    setSearchOpen(false);
    setDrawerOpen(false);
  }, []);

  const handleCloseDrawer = useCallback(() => {
    setDrawerOpen(false);
  }, []);

  useEffect(() => {
    if (searchOpen && !prevSearchOpenRef.current) {
      searchInputRef.current?.focus();
    }
    prevSearchOpenRef.current = searchOpen;
  }, [searchOpen]);

  useEffect(() => {
    const dialog = drawerRef.current;
    if (!dialog) {
      return;
    }

    drawerCancelNotifiedRef.current = false;

    if (drawerOpen) {
      wasDrawerOpenRef.current = true;
      if (typeof dialog.showModal === 'function') {
        if (!dialog.open && !dialog.hasAttribute('open')) {
          try {
            dialog.showModal();
          } catch {
            dialog.setAttribute('open', '');
          }
        }
      } else {
        dialog.setAttribute('open', '');
      }
      drawerCloseBtnRef.current?.focus();
    } else {
      if (typeof dialog.close === 'function') {
        if (dialog.open || dialog.hasAttribute('open')) {
          try {
            dialog.close();
          } catch {
            dialog.removeAttribute('open');
          }
        }
      } else {
        dialog.removeAttribute('open');
      }
      if (wasDrawerOpenRef.current) {
        wasDrawerOpenRef.current = false;
        mobileMenuBtnRef.current?.focus();
      }
    }
  }, [drawerOpen]);

  useEffect(() => {
    if (openGroupId === null && !searchOpen) {
      return;
    }

    const handleDocumentOutside = (event: Event) => {
      const target = event.target as Node | null;
      if (headerRef.current && target && !headerRef.current.contains(target)) {
        closeDesktopOverlays();
      }
    };

    const handleDocumentKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') {
        return;
      }
      if (searchOpen) {
        const activeEl = document.activeElement;
        const wasInsideSearch = Boolean(
          searchContainerRef.current && activeEl && searchContainerRef.current.contains(activeEl)
        );
        setSearchOpen(false);
        if (wasInsideSearch) {
          searchToggleRef.current?.focus();
        }
        return;
      }
      if (openGroupId) {
        const closingGroupId = openGroupId;
        const activeEl = document.activeElement;
        const triggerEl = triggerRefs.current[closingGroupId];
        const liEl = triggerEl?.closest('li');
        openModeRef.current = null;
        setOpenGroupId(null);
        if (liEl && activeEl && liEl.contains(activeEl)) {
          triggerEl?.focus();
        }
      }
    };

    document.addEventListener('pointerdown', handleDocumentOutside);
    document.addEventListener('click', handleDocumentOutside);
    document.addEventListener('keydown', handleDocumentKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handleDocumentOutside);
      document.removeEventListener('click', handleDocumentOutside);
      document.removeEventListener('keydown', handleDocumentKeyDown);
    };
  }, [closeDesktopOverlays, openGroupId, searchOpen]);

  const handleTriggerClick = (groupId: string, event: MouseEvent<HTMLButtonElement>) => {
    if (openGroupId === groupId && openModeRef.current === 'hover') {
      event.preventDefault();
      openModeRef.current = 'click';
      return;
    }
    if (openGroupId === groupId) {
      openModeRef.current = null;
      setOpenGroupId(null);
      return;
    }
    setSearchOpen(false);
    openModeRef.current = 'click';
    setOpenGroupId(groupId);
  };

  const handleItemPointerEnter = (groupId: string, event: PointerEvent<HTMLLIElement>) => {
    if (!supportsHoverPreview(event.pointerType)) {
      return;
    }
    if (searchOpen || (openGroupId !== null && openModeRef.current === 'click')) {
      return;
    }
    openModeRef.current = 'hover';
    setOpenGroupId(groupId);
  };

  const handleItemPointerLeave = (groupId: string, event: PointerEvent<HTMLLIElement>) => {
    if (openGroupId !== groupId || openModeRef.current !== 'hover') {
      return;
    }
    if (!supportsHoverPreview(event.pointerType)) {
      return;
    }
    const panelEl = panelRefs.current[groupId];
    if (panelEl && typeof document !== 'undefined' && panelEl.contains(document.activeElement)) {
      return;
    }
    openModeRef.current = null;
    setOpenGroupId(null);
  };

  const handleItemBlur = (groupId: string, event: FocusEvent<HTMLLIElement>) => {
    const nextTarget = event.relatedTarget as Node | null;
    if (nextTarget && !event.currentTarget.contains(nextTarget) && openGroupId === groupId) {
      openModeRef.current = null;
      setOpenGroupId(null);
    }
  };

  const handleItemKeyDown = (groupId: string, event: KeyboardEvent<HTMLLIElement>) => {
    if (event.key === 'Escape' && openGroupId === groupId) {
      event.preventDefault();
      event.stopPropagation();
      openModeRef.current = null;
      setOpenGroupId(null);
      triggerRefs.current[groupId]?.focus();
    }
  };

  const handleToggleSearch = () => {
    openModeRef.current = null;
    setOpenGroupId(null);
    setSearchOpen((prev) => !prev);
  };

  const handleSearchKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape' && searchOpen) {
      event.preventDefault();
      event.stopPropagation();
      setSearchOpen(false);
      searchToggleRef.current?.focus();
    }
  };

  const handleSearchBlur = (event: FocusEvent<HTMLElement>) => {
    const nextTarget = event.relatedTarget as Node | null;
    if (nextTarget && !event.currentTarget.contains(nextTarget)) {
      setSearchOpen(false);
    }
  };

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      searchInputRef.current?.focus();
      return;
    }
    const baseTarget = isCleanNavigationPath(config.searchTargetPath)
      ? config.searchTargetPath!.trim()
      : '/furniture';
    const targetPathWithQuery = buildSearchDestinationHref(baseTarget, trimmed);
    const dest = resolveWgDestination(targetPathWithQuery, resolvedSiteContext);
    if (!dest) {
      return;
    }

    closeAllOverlays();

    if (onSearchSubmit) {
      onSearchSubmit(trimmed, dest.href);
      return;
    }
    if (dest.kind === 'router-link' && runtime.navigate) {
      runtime.navigate(dest.href);
      return;
    }
    if (typeof window !== 'undefined' && typeof window.location?.assign === 'function') {
      window.location.assign(dest.href);
    }
  };

  const renderBrandContent = () => {
    if (showCustomLogo && config.brandLogo) {
      return (
        <img
          src={resolveMediaUrl(config.brandLogo.src)}
          alt={config.brandLogo.alt || brandTitle}
          width={config.brandLogo.width}
          height={config.brandLogo.height}
          className="wg-header-brand-logo"
          onError={() => setFailedLogoSrc(currentLogoSrc)}
        />
      );
    }
    return (
      <>
        <WgCloverMark />
        <span className="wg-header-brand-text">{brandTitle}</span>
      </>
    );
  };

  const ctaDest =
    config.cta.visible !== false
      ? resolveWgDestination(config.cta.href, resolvedSiteContext, {
          openInNewTab: config.cta.openInNewTab,
        })
      : null;

  const toggleDrawerGroup = (groupId: string) => {
    setExpandedDrawerGroups((prev) => ({
      ...prev,
      [groupId]: !prev[groupId],
    }));
  };

  return (
    <header ref={headerRef} className={cn('wg-header', className)} data-wg-header>
      <div className="wg-header-bar">
        <div className="wg-container wg-header-inner">
          <HeaderDestinationLink
            href="/"
            siteContext={resolvedSiteContext}
            inRouter={runtime.inRouter}
            activePathname={activePathname}
            activeSearch={runtime.search}
            activeHash={runtime.hash}
            ariaLabel={`${brandTitle} home`}
            className="wg-header-brand"
            onNavigate={closeDesktopOverlays}
          >
            {renderBrandContent()}
          </HeaderDestinationLink>

          <nav className="wg-header-nav" aria-label="Primary">
            <ul className="wg-nav-list">
              {config.primaryItems.map((group) => {
                const hasItems = group.items.length > 0;
                const triggerId = `${idPrefix}-trigger-${group.id}`;
                const panelId = `${idPrefix}-panel-${group.id}`;
                const isOpen = openGroupId === group.id;
                const isGroupActive = isGroupDestinationActive(
                  group,
                  resolvedSiteContext,
                  activePathname,
                  runtime.search,
                  runtime.hash
                );

                if (!hasItems) {
                  if (!group.href) {
                    return null;
                  }
                  return (
                    <li key={group.id} className="wg-nav-item">
                      <HeaderDestinationLink
                        href={group.href}
                        siteContext={resolvedSiteContext}
                        inRouter={runtime.inRouter}
                        activePathname={activePathname}
                        activeSearch={runtime.search}
                        activeHash={runtime.hash}
                        showExternalIcon
                        className="wg-nav-link"
                        onNavigate={closeDesktopOverlays}
                      >
                        {group.label}
                      </HeaderDestinationLink>
                    </li>
                  );
                }

                const showIntroCard = Boolean(group.href || group.description);

                return (
                  <li
                    key={group.id}
                    className={cn('wg-nav-item', isOpen && 'wg-nav-item--open')}
                    onPointerEnter={(event) => handleItemPointerEnter(group.id, event)}
                    onPointerLeave={(event) => handleItemPointerLeave(group.id, event)}
                    onBlur={(event) => handleItemBlur(group.id, event)}
                    onKeyDown={(event) => handleItemKeyDown(group.id, event)}
                  >
                    <button
                      ref={(el) => {
                        triggerRefs.current[group.id] = el;
                      }}
                      type="button"
                      id={triggerId}
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      className={cn('wg-nav-trigger', isGroupActive && 'wg-nav-trigger--active')}
                      onClick={(event) => handleTriggerClick(group.id, event)}
                    >
                      <span className="wg-nav-trigger-label">{group.label}</span>
                      <ChevronDown
                        size={15}
                        strokeWidth={2.2}
                        className="wg-nav-chevron"
                        aria-hidden="true"
                      />
                    </button>

                    <div
                      ref={(el) => {
                        panelRefs.current[group.id] = el;
                      }}
                      id={panelId}
                      hidden={!isOpen}
                      className={cn('wg-mega-panel', group.items.length >= 8 && 'wg-mega-panel--wide')}
                      aria-labelledby={triggerId}
                    >
                      <div
                        className={cn(
                          'wg-mega-panel-inner',
                          !showIntroCard && 'wg-mega-panel-inner--no-intro'
                        )}
                      >
                        {showIntroCard && (
                          <div className="wg-mega-intro">
                            <p className="wg-mega-intro-title">{group.label}</p>
                            {group.description && (
                              <p className="wg-mega-intro-desc">{group.description}</p>
                            )}
                            {group.href && (
                              <HeaderDestinationLink
                                href={group.href}
                                siteContext={resolvedSiteContext}
                                inRouter={runtime.inRouter}
                                activePathname={activePathname}
                                activeSearch={runtime.search}
                                activeHash={runtime.hash}
                                className="wg-mega-overview-link"
                                onNavigate={closeDesktopOverlays}
                              >
                                <span>{`${group.label} overview`}</span>
                                <ArrowRight size={15} aria-hidden="true" />
                              </HeaderDestinationLink>
                            )}
                          </div>
                        )}

                        <ul
                          className={cn(
                            'wg-mega-grid',
                            group.items.length >= 8 && 'wg-mega-grid--dense'
                          )}
                        >
                          {group.items.map((item, idx) => (
                            <li key={`${group.id}-${idx}-${item.href}`} className="wg-mega-grid-item">
                              <HeaderDestinationLink
                                href={item.href}
                                openInNewTab={item.openInNewTab}
                                siteContext={resolvedSiteContext}
                                inRouter={runtime.inRouter}
                                activePathname={activePathname}
                                activeSearch={runtime.search}
                                activeHash={runtime.hash}
                                showExternalIcon
                                className="wg-mega-link"
                                onNavigate={closeDesktopOverlays}
                              >
                                <span className="wg-mega-link-title">{item.label}</span>
                                {item.description && (
                                  <span className="wg-mega-link-desc">{item.description}</span>
                                )}
                              </HeaderDestinationLink>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="wg-header-actions">
            {config.searchEnabled !== false && (
              <search
                ref={searchContainerRef}
                aria-label="Search site"
                className="wg-header-search"
                onKeyDown={handleSearchKeyDown}
                onBlur={handleSearchBlur}
              >
                <button
                  ref={searchToggleRef}
                  type="button"
                  aria-label="Search"
                  aria-expanded={searchOpen}
                  aria-controls={searchPanelId}
                  className="wg-header-search-toggle"
                  onClick={handleToggleSearch}
                >
                  <Search size={18} aria-hidden="true" />
                </button>

                <div id={searchPanelId} hidden={!searchOpen} className="wg-search-panel">
                  <form className="wg-search-form" onSubmit={handleSearchSubmit}>
                    <label htmlFor={searchInputId} className="wg-visually-hidden">
                      {`Search ${brandTitle}`}
                    </label>
                    <div className="wg-search-input-row">
                      <Search size={16} className="wg-search-input-icon" aria-hidden="true" />
                      <input
                        ref={searchInputRef}
                        id={searchInputId}
                        type="search"
                        value={searchQuery}
                        onChange={(event) => setSearchQuery(event.target.value)}
                        placeholder={config.searchPlaceholder}
                        className="wg-search-input"
                        autoComplete="off"
                      />
                      <button type="submit" className="wg-btn wg-btn--navy wg-btn--sm wg-search-submit">
                        Go
                      </button>
                    </div>
                  </form>

                  {searchQuery.trim().length > 0 && (
                    <div className="wg-search-results" aria-live="polite">
                      {suggestions.length > 0 ? (
                        <ul className="wg-search-suggestion-list" aria-label="Matching pages">
                          {suggestions.map((suggestion) => (
                            <li
                              key={`${suggestion.href}-${suggestion.label}`}
                              className="wg-search-suggestion-item"
                            >
                              <HeaderDestinationLink
                                href={suggestion.href}
                                siteContext={resolvedSiteContext}
                                inRouter={runtime.inRouter}
                                activePathname={activePathname}
                                activeSearch={runtime.search}
                                activeHash={runtime.hash}
                                className="wg-search-suggestion-link"
                                onNavigate={closeDesktopOverlays}
                              >
                                <span className="wg-search-suggestion-label">{suggestion.label}</span>
                                <span className="wg-search-suggestion-group">
                                  {suggestion.groupLabel}
                                </span>
                              </HeaderDestinationLink>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="wg-search-empty">
                          {`Press Enter to search "${searchQuery.trim()}" in our catalogue.`}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </search>
            )}

            {ctaDest && (
              <HeaderDestinationLink
                href={config.cta.href}
                openInNewTab={config.cta.openInNewTab}
                siteContext={resolvedSiteContext}
                inRouter={runtime.inRouter}
                activePathname={activePathname}
                activeSearch={runtime.search}
                activeHash={runtime.hash}
                showExternalIcon
                className="wg-btn wg-btn--yellow wg-btn--sm wg-header-cta"
                onNavigate={closeDesktopOverlays}
              >
                {config.cta.label}
              </HeaderDestinationLink>
            )}

            <button
              ref={mobileMenuBtnRef}
              type="button"
              aria-label="Open menu"
              aria-expanded={drawerOpen}
              aria-controls={drawerId}
              className="wg-mobile-menu-btn"
              onClick={() => {
                closeDesktopOverlays();
                setDrawerOpen(true);
              }}
            >
              <Menu size={20} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <dialog
        ref={drawerRef}
        id={drawerId}
        className="wg-nav-drawer"
        aria-label="Site menu"
        {...({ closedby: 'any' } as Record<string, string>)}
        onClose={() => {
          if (drawerCancelNotifiedRef.current) {
            drawerCancelNotifiedRef.current = false;
            return;
          }
          if (drawerOpen) {
            handleCloseDrawer();
          }
        }}
        onCancel={(event) => {
          event.preventDefault();
          drawerCancelNotifiedRef.current = true;
          queueMicrotask(() => {
            drawerCancelNotifiedRef.current = false;
          });
          handleCloseDrawer();
        }}
        onPointerDown={(event) => {
          drawerPointerDownSeenRef.current = true;
          const sheet = drawerSheetRef.current;
          drawerPointerStartedOutsideRef.current = Boolean(
            sheet && !sheet.contains(event.target as Node)
          );
        }}
        onPointerUp={(event) => {
          const sheet = drawerSheetRef.current;
          if (
            drawerPointerStartedOutsideRef.current &&
            sheet &&
            !sheet.contains(event.target as Node)
          ) {
            drawerPointerDownSeenRef.current = false;
            drawerPointerStartedOutsideRef.current = false;
            handleCloseDrawer();
            return;
          }
          drawerPointerStartedOutsideRef.current = false;
        }}
        onClick={(event) => {
          const sheet = drawerSheetRef.current;
          if (event.target !== drawerRef.current) {
            drawerPointerDownSeenRef.current = false;
            return;
          }
          if (!drawerPointerDownSeenRef.current && sheet && !sheet.contains(event.target as Node)) {
            handleCloseDrawer();
          }
          drawerPointerDownSeenRef.current = false;
        }}
      >
        {drawerOpen && (
          <div ref={drawerSheetRef} className="wg-nav-drawer-sheet">
            <div className="wg-drawer-header">
              <HeaderDestinationLink
                href="/"
                siteContext={resolvedSiteContext}
                inRouter={runtime.inRouter}
                activePathname={activePathname}
                activeSearch={runtime.search}
                activeHash={runtime.hash}
                ariaLabel={`${brandTitle} home`}
                className="wg-header-brand"
                onNavigate={handleCloseDrawer}
              >
                {renderBrandContent()}
              </HeaderDestinationLink>

              <button
                ref={drawerCloseBtnRef}
                type="button"
                aria-label="Close menu"
                autoFocus
                className="wg-drawer-close-btn"
                onClick={handleCloseDrawer}
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <div className="wg-drawer-body">
              {config.searchEnabled !== false && (
                <search aria-label="Search site" className="wg-drawer-search">
                  <form className="wg-search-form" onSubmit={handleSearchSubmit}>
                    <label htmlFor={drawerSearchInputId} className="wg-visually-hidden">
                      {`Search ${brandTitle}`}
                    </label>
                    <div className="wg-search-input-row">
                      <Search size={16} className="wg-search-input-icon" aria-hidden="true" />
                      <input
                        id={drawerSearchInputId}
                        type="search"
                        value={searchQuery}
                        onChange={(event) => setSearchQuery(event.target.value)}
                        placeholder={config.searchPlaceholder}
                        className="wg-search-input"
                        autoComplete="off"
                      />
                      <button type="submit" className="wg-btn wg-btn--navy wg-btn--sm wg-search-submit">
                        Go
                      </button>
                    </div>
                  </form>

                  {searchQuery.trim().length > 0 && (
                    <div className="wg-search-results" aria-live="polite">
                      {suggestions.length > 0 ? (
                        <ul className="wg-search-suggestion-list" aria-label="Matching pages">
                          {suggestions.map((suggestion) => (
                            <li
                              key={`drawer-${suggestion.href}-${suggestion.label}`}
                              className="wg-search-suggestion-item"
                            >
                              <HeaderDestinationLink
                                href={suggestion.href}
                                siteContext={resolvedSiteContext}
                                inRouter={runtime.inRouter}
                                activePathname={activePathname}
                                activeSearch={runtime.search}
                                activeHash={runtime.hash}
                                className="wg-search-suggestion-link"
                                onNavigate={handleCloseDrawer}
                              >
                                <span className="wg-search-suggestion-label">{suggestion.label}</span>
                                <span className="wg-search-suggestion-group">
                                  {suggestion.groupLabel}
                                </span>
                              </HeaderDestinationLink>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="wg-search-empty">
                          {`Press Enter to search "${searchQuery.trim()}" in our catalogue.`}
                        </p>
                      )}
                    </div>
                  )}
                </search>
              )}

              <nav className="wg-drawer-nav" aria-label="Mobile menu">
                <ul className="wg-drawer-list">
                  {config.primaryItems.map((group) => {
                    const hasItems = group.items.length > 0;
                    const sectionId = `${idPrefix}-drawer-group-${group.id}`;
                    const expanded = Boolean(expandedDrawerGroups[group.id]);

                    if (!hasItems) {
                      if (!group.href) {
                        return null;
                      }
                      return (
                        <li key={group.id} className="wg-drawer-group">
                          <HeaderDestinationLink
                            href={group.href}
                            siteContext={resolvedSiteContext}
                            inRouter={runtime.inRouter}
                            activePathname={activePathname}
                            activeSearch={runtime.search}
                            activeHash={runtime.hash}
                            showExternalIcon
                            className="wg-drawer-direct-link"
                            onNavigate={handleCloseDrawer}
                          >
                            {group.label}
                          </HeaderDestinationLink>
                        </li>
                      );
                    }

                    return (
                      <li key={group.id} className="wg-drawer-group">
                        <button
                          type="button"
                          aria-expanded={expanded}
                          aria-controls={sectionId}
                          className="wg-drawer-accordion-btn"
                          onClick={() => toggleDrawerGroup(group.id)}
                        >
                          <span className="wg-drawer-accordion-label">{group.label}</span>
                          <ChevronDown
                            size={16}
                            strokeWidth={2.2}
                            className="wg-nav-chevron"
                            aria-hidden="true"
                          />
                        </button>

                        <ul id={sectionId} hidden={!expanded} className="wg-drawer-sublist">
                          {group.href && (
                            <li className="wg-drawer-subitem">
                              <HeaderDestinationLink
                                href={group.href}
                                siteContext={resolvedSiteContext}
                                inRouter={runtime.inRouter}
                                activePathname={activePathname}
                                activeSearch={runtime.search}
                                activeHash={runtime.hash}
                                className="wg-drawer-link wg-drawer-link--overview"
                                onNavigate={handleCloseDrawer}
                              >
                                <span>{`${group.label} overview`}</span>
                                <ArrowRight size={14} aria-hidden="true" />
                              </HeaderDestinationLink>
                            </li>
                          )}

                          {group.items.map((item, idx) => (
                            <li
                              key={`drawer-${group.id}-${idx}-${item.href}`}
                              className="wg-drawer-subitem"
                            >
                              <HeaderDestinationLink
                                href={item.href}
                                openInNewTab={item.openInNewTab}
                                siteContext={resolvedSiteContext}
                                inRouter={runtime.inRouter}
                                activePathname={activePathname}
                                activeSearch={runtime.search}
                                activeHash={runtime.hash}
                                showExternalIcon
                                className="wg-drawer-link"
                                onNavigate={handleCloseDrawer}
                              >
                                {item.label}
                              </HeaderDestinationLink>
                            </li>
                          ))}
                        </ul>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            </div>

            {ctaDest && (
              <div className="wg-drawer-footer">
                <HeaderDestinationLink
                  href={config.cta.href}
                  openInNewTab={config.cta.openInNewTab}
                  siteContext={resolvedSiteContext}
                  inRouter={runtime.inRouter}
                  activePathname={activePathname}
                  activeSearch={runtime.search}
                  activeHash={runtime.hash}
                  showExternalIcon
                  className="wg-btn wg-btn--yellow wg-drawer-cta"
                  onNavigate={handleCloseDrawer}
                >
                  {config.cta.label}
                </HeaderDestinationLink>
              </div>
            )}
          </div>
        )}
      </dialog>
    </header>
  );
}

function WondergartenHeaderWithRouter(props: WondergartenHeaderProps) {
  const location = useLocation();
  const navigate = useNavigate();

  const runtime: RouterRuntimeInfo = useMemo(
    () => ({
      inRouter: true,
      rawPathname: location.pathname,
      search: location.search,
      hash: location.hash,
      navigate: (to: string) => navigate(to),
    }),
    [location.hash, location.pathname, location.search, navigate]
  );

  return <WondergartenHeaderImpl {...props} runtime={runtime} />;
}

export function WondergartenHeader(props: WondergartenHeaderProps) {
  const inRouter = useInRouterContext();
  if (inRouter) {
    return <WondergartenHeaderWithRouter {...props} />;
  }

  const fallbackRuntime: RouterRuntimeInfo = {
    inRouter: false,
    rawPathname: typeof window !== 'undefined' && window.location ? window.location.pathname : '/',
    search: typeof window !== 'undefined' && window.location ? window.location.search : '',
    hash: typeof window !== 'undefined' && window.location ? window.location.hash : '',
  };

  return <WondergartenHeaderImpl {...props} runtime={fallbackRuntime} />;
}
