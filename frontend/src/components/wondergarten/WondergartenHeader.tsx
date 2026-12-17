import { AccountActions } from './WondergartenAccount';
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
} from 'react';
import { useInRouterContext, useLocation, useNavigate } from 'react-router-dom';
import { Menu, Search } from 'lucide-react';
import { resolveSite, type SiteContext } from '@/lib/site-routing';
import { cn } from '@/lib/utils';
import type { WgHeaderContract } from './contracts';
import {
  DEFAULT_WG_HEADER_CONFIG,
  filterHeaderSearchSuggestions,
  isCleanInternalPath,
  resolveWgDestination,
  resolveWgHeaderConfig,
} from './headerConfig';
import { DesktopMegaNav, MobileNavDrawer } from './WondergartenHeaderNav';
import {
  BrandIdentityContent,
  HeaderDestinationLink,
  HeaderSearchContent,
} from './WondergartenHeaderParts';
import {
  buildSearchDestinationHref,
  buildWgSearchRouteState,
  stripSiteBasename,
  withRouterlessBasename,
  type HeaderRouteContext,
} from './headerRouteUtils';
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
  navigate?: (to: string, options?: { state?: unknown }) => void;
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

  const routeCtx: HeaderRouteContext = useMemo(
    () => ({
      siteContext: resolvedSiteContext,
      inRouter: runtime.inRouter,
      activePathname: stripSiteBasename(runtime.rawPathname, resolvedSiteContext.basename),
      activeSearch: runtime.search,
      activeHash: runtime.hash,
    }),
    [resolvedSiteContext, runtime.hash, runtime.inRouter, runtime.rawPathname, runtime.search]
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

  const headerRef = useRef<HTMLElement>(null);
  const triggerRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const panelRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const searchContainerRef = useRef<HTMLElement>(null);
  const searchToggleRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const mobileMenuBtnRef = useRef<HTMLButtonElement>(null);
  const suppressDrawerFocusReturnRef = useRef(false);
  const prevSearchOpenRef = useRef(false);

  const idPrefix = useId();
  const searchPanelId = `${idPrefix}-search-panel`;
  const searchInputId = `${idPrefix}-search-input`;
  const drawerId = `${idPrefix}-nav-drawer`;
  const drawerSearchInputId = `${idPrefix}-drawer-search-input`;

  const suggestions = useMemo(
    () => filterHeaderSearchSuggestions(config, searchQuery, 8),
    [config, searchQuery]
  );

  const closeDrawer = useCallback((restoreFocus = true) => {
    suppressDrawerFocusReturnRef.current = !restoreFocus;
    setDrawerOpen(false);
  }, []);

  const closeDesktopOverlays = useCallback(() => {
    openModeRef.current = null;
    setOpenGroupId(null);
    setSearchOpen(false);
  }, []);

  const closeAllOverlays = useCallback(() => {
    openModeRef.current = null;
    setOpenGroupId(null);
    setSearchOpen(false);
    closeDrawer(true);
  }, [closeDrawer]);

  useEffect(() => {
    if (!drawerOpen || typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mediaQuery = window.matchMedia('(min-width: 1024px)');
    if (!mediaQuery) {
      return;
    }
    const handleChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        closeDrawer(false);
      }
    };
    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    }
    if (typeof mediaQuery.addListener === 'function') {
      mediaQuery.addListener(handleChange);
      return () => mediaQuery.removeListener(handleChange);
    }
  }, [closeDrawer, drawerOpen]);

  useEffect(() => {
    if (searchOpen && !prevSearchOpenRef.current) {
      searchInputRef.current?.focus();
    }
    prevSearchOpenRef.current = searchOpen;
  }, [searchOpen]);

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
    if (event.key === 'ArrowDown' && event.target === triggerRefs.current[groupId]) {
      event.preventDefault();
      setSearchOpen(false);
      openModeRef.current = 'click';
      setOpenGroupId(groupId);
      requestAnimationFrame(() => panelRefs.current[groupId]?.querySelector<HTMLAnchorElement>('a[href]')?.focus());
    } else if (event.key === 'Escape' && openGroupId === groupId) {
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
    if (!nextTarget || !event.currentTarget.contains(nextTarget)) {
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
    const fallbackSearchTarget = DEFAULT_WG_HEADER_CONFIG.searchTargetPath ?? '/find-solutions';
    const baseTarget = isCleanInternalPath(config.searchTargetPath)
      ? config.searchTargetPath.trim()
      : fallbackSearchTarget;
    const targetPath = buildSearchDestinationHref(baseTarget);
    const dest = resolveWgDestination(targetPath, resolvedSiteContext);
    if (!dest) {
      return;
    }

    const targetHref = withRouterlessBasename(
      dest,
      runtime.inRouter,
      resolvedSiteContext.basename
    );

    closeAllOverlays();

    if (onSearchSubmit) {
      onSearchSubmit(trimmed, targetHref);
      return;
    }
    if (dest.kind === 'router-link' && runtime.navigate) {
      runtime.navigate(dest.href, { state: buildWgSearchRouteState(trimmed) });
      return;
    }
    if (typeof window !== 'undefined' && typeof window.location?.assign === 'function') {
      window.location.assign(targetHref);
    }
  };

  const hasCta = Boolean(
    config.cta.visible !== false &&
      resolveWgDestination(config.cta.href, resolvedSiteContext, {
        openInNewTab: config.cta.openInNewTab,
      })
  );

  const handleLogoError = useCallback(() => {
    setFailedLogoSrc(currentLogoSrc);
  }, [currentLogoSrc]);

  return (
    <header ref={headerRef} className={cn('wg-header', className)} data-wg-header>
      <div className="wg-header-bar">
        <div className="wg-container wg-header-inner">
          <div className="wg-brand-stack">
            <HeaderDestinationLink
              href="/"
              routeCtx={routeCtx}
              ariaLabel={`${brandTitle} home`}
              className="wg-header-brand"
              onNavigate={closeDesktopOverlays}
            >
              <BrandIdentityContent
                brandTitle={brandTitle}
                brandLogo={config.brandLogo}
                showCustomLogo={showCustomLogo}
                onLogoError={handleLogoError}
              />
            </HeaderDestinationLink>
            <a className="wg-parent-brand" href={resolvedSiteContext.mainOrigin + '/'}>A Schoolmart brand</a>
          </div>

          <DesktopMegaNav
            idPrefix={idPrefix}
            config={config}
            routeCtx={routeCtx}
            openGroupId={openGroupId}
            triggerRefs={triggerRefs}
            panelRefs={panelRefs}
            onTriggerClick={handleTriggerClick}
            onItemPointerEnter={handleItemPointerEnter}
            onItemPointerLeave={handleItemPointerLeave}
            onItemBlur={handleItemBlur}
            onItemKeyDown={handleItemKeyDown}
            onNavigate={closeDesktopOverlays}
          />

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
                  <HeaderSearchContent
                    inputId={searchInputId}
                    inputRef={searchInputRef}
                    brandTitle={brandTitle}
                    searchPlaceholder={config.searchPlaceholder}
                    searchQuery={searchQuery}
                    onQueryChange={setSearchQuery}
                    onSubmit={handleSearchSubmit}
                    suggestions={suggestions}
                    routeCtx={routeCtx}
                    onNavigate={closeDesktopOverlays}
                    keyPrefix="desktop"
                  />
                </div>
              </search>
            )}

            <AccountActions onOpen={closeDesktopOverlays} />
            {hasCta && (
              <HeaderDestinationLink
                href={config.cta.href}
                openInNewTab={config.cta.openInNewTab}
                routeCtx={routeCtx}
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
                suppressDrawerFocusReturnRef.current = false;
                setDrawerOpen(true);
              }}
            >
              <Menu size={20} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <MobileNavDrawer
        idPrefix={idPrefix}
        drawerId={drawerId}
        drawerSearchInputId={drawerSearchInputId}
        drawerOpen={drawerOpen}
        onClose={() => closeDrawer(true)}
        returnFocusRef={mobileMenuBtnRef}
        suppressFocusReturnRef={suppressDrawerFocusReturnRef}
        config={config}
        brandTitle={brandTitle}
        showCustomLogo={showCustomLogo}
        onLogoError={handleLogoError}
        routeCtx={routeCtx}
        hasCta={hasCta}
        searchQuery={searchQuery}
        onQueryChange={setSearchQuery}
        onSearchSubmit={handleSearchSubmit}
        suggestions={suggestions}
      />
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
      navigate: (to: string, options?: { state?: unknown }) => navigate(to, options),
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
