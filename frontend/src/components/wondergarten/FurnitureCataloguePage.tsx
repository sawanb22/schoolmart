import { useId, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Download,
  Pencil,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  useWondergartenCatalogue,
  type CatalogueFilters,
  type CatalogueResponse,
} from '@/hooks/useWondergartenCatalogue';
import { useWondergartenNavigation } from '@/hooks/useWondergartenNavigation';
import { isAdminSession } from '@/lib/auth-session';
import { brochureHandoffUrl, validBrochureSlug } from '@/lib/brochure-handoff';
import { resolveSite, type SiteContext } from '@/lib/site-routing';
import { FurnitureCatalogueCard } from './FurnitureCatalogueCard';
import { FurnitureCatalogueFilters } from './FurnitureCatalogueFilters';
import { ActionButton, CtaBanner } from './WondergartenActions';
import { MediaCard } from './WondergartenCards';
import { SectionBand, SectionHeading, WondergartenShell } from './WondergartenLayout';
import { WondergartenMedia } from './WondergartenMedia';
import {
  WondergartenEmptyState,
  WondergartenErrorState,
  WondergartenLoadingState,
} from './WondergartenStates';
import {
  CATALOGUE_FACET_KEYS,
  EMPTY_CATALOGUE_FILTERS,
  FACET_LABELS,
  buildPaginationItems,
  countActiveCatalogueFilters,
  extractCatalogueErrorInfo,
  isCatalogueDestinationPublished,
  isProductAvailableForCatalogue,
  mergeFacetOptions,
  resolveCatalogueDestination,
  resolveWgFurnitureCatalogueConfig,
  type CatalogueFacetKey,
} from './furnitureCatalogueConfig';
import type { WgCatalogueFilterConfig } from './contracts';
import './furniture-catalogue.css';

export interface FurnitureCataloguePageProps {
  pageData?: Record<string, unknown> | null;
  adminEditUrl?: string;
  publishedPaths?: ReadonlySet<string>;
  siteContext?: SiteContext;
  /** Optional mocked catalogue payload override for previews and isolated stories. */
  catalogueOverride?: Partial<CatalogueResponse>;
}

function resolveDefaultSiteContext(override?: SiteContext): SiteContext {
  if (override) {
    return override;
  }
  if (typeof window !== 'undefined' && window.location) {
    const resolved = resolveSite(
      window.location.hostname || 'localhost',
      window.location.protocol || 'http:',
      window.location.port || '',
      window.location.pathname || '/furniture'
    );
    return resolved.site === 'wondergarten' ? resolved : { ...resolved, site: 'wondergarten' };
  }
  return {
    site: 'wondergarten',
    mainOrigin: 'https://schoolmart.in',
    basename: '',
  };
}

function resolveCataloguePdfLink(brochureSlug?: string): {
  href: string;
  openInNewTab: boolean;
} | null {
  const safeSlug = validBrochureSlug(brochureSlug);
  if (safeSlug) {
    return { href: brochureHandoffUrl(safeSlug), openInNewTab: true };
  }
  return null;
}

/**
 * Wondergarten Filterable Furniture Catalogue page following Wireframe Section E.3.
 * Reuses `useWondergartenCatalogue`, `mainProductUrl`, and shared `CatalogueProduct` records.
 */
export function FurnitureCataloguePage({
  pageData,
  adminEditUrl,
  publishedPaths: publishedPathsProp,
  siteContext: siteContextProp,
  catalogueOverride,
}: FurnitureCataloguePageProps) {
  const navState = useWondergartenNavigation();
  const catalogueQuery = useWondergartenCatalogue();

  const publishedPaths = publishedPathsProp ?? navState.publishedPaths;
  const resolvedSiteContext = useMemo(
    () => resolveDefaultSiteContext(siteContextProp),
    [siteContextProp]
  );

  const config = useMemo(
    () => resolveWgFurnitureCatalogueConfig(pageData, { publishedPaths }),
    [pageData, publishedPaths]
  );

  const [drawerOpen, setDrawerOpen] = useState(false);

  const heroHeadingId = useId();
  const explorerHeadingId = useId();
  const collectionsHeadingId = useId();
  const drawerId = useId();

  const { filters, category, page, update } = catalogueQuery;
  const effectiveData = catalogueOverride ?? catalogueQuery.data;
  const isInitialLoading = !catalogueOverride && catalogueQuery.isLoading;
  const isRefreshing = !catalogueOverride && catalogueQuery.isFetching && !catalogueQuery.isLoading;
  const queryError = catalogueOverride ? null : catalogueQuery.error;

  const errorInfo = useMemo(() => extractCatalogueErrorInfo(queryError), [queryError]);

  const products = useMemo(
    () => (effectiveData?.products ?? []).filter(isProductAvailableForCatalogue),
    [effectiveData?.products]
  );

  const totalCount = effectiveData?.total ?? products.length;
  const currentPage = effectiveData?.page ?? page;
  const totalPages = Math.max(1, effectiveData?.totalPages ?? 1);
  const pageSize = 12;

  const availableFacets: WgCatalogueFilterConfig = useMemo(
    () => ({
      ageGroups: mergeFacetOptions(
        effectiveData?.facets?.ageGroups,
        config.filterFacets.filters.ageGroups,
        filters.ageGroups
      ),
      productTypes: mergeFacetOptions(
        effectiveData?.facets?.productTypes,
        config.filterFacets.filters.productTypes,
        filters.productTypes
      ),
      materials: mergeFacetOptions(
        effectiveData?.facets?.materials,
        config.filterFacets.filters.materials,
        filters.materials
      ),
      rooms: mergeFacetOptions(
        effectiveData?.facets?.rooms,
        config.filterFacets.filters.rooms,
        filters.rooms
      ),
      learningPurposes: mergeFacetOptions(
        effectiveData?.facets?.learningPurposes,
        config.filterFacets.filters.learningPurposes,
        filters.learningPurposes
      ),
    }),
    [effectiveData?.facets, config.filterFacets.filters, filters]
  );

  const activeFilterCount = countActiveCatalogueFilters(filters, category);

  const handleSelectCategory = (nextSlug: string) => {
    const normalized = category.toLowerCase() === nextSlug.toLowerCase() ? '' : nextSlug;
    update({ category: normalized });
  };

  const handleToggleFacet = (facetKey: CatalogueFacetKey, optionValue: string) => {
    const currentList = filters[facetKey];
    const targetLower = optionValue.toLowerCase();
    const exists = currentList.some((entry) => entry.toLowerCase() === targetLower);
    const updatedFacet = exists
      ? currentList.filter((entry) => entry.toLowerCase() !== targetLower)
      : [...currentList, optionValue];

    const nextFilters: CatalogueFilters = {
      ...filters,
      [facetKey]: updatedFacet,
    };
    update({ filters: nextFilters });
  };

  const restoreFilterFocus = () => {
    const dialog = document.getElementById(drawerId);
    if (dialog?.contains(document.activeElement)) {
      dialog.querySelector<HTMLButtonElement>('[data-apply-filters]')?.focus();
    } else {
      document.getElementById(explorerHeadingId)?.focus();
    }
  };

  const handleClearAll = () => {
    restoreFilterFocus();
    update({ filters: { ...EMPTY_CATALOGUE_FILTERS }, category: '' });
  };

  const handlePageChange = (targetPage: number) => {
    const clamped = Math.max(1, Math.min(totalPages, targetPage));
    if (clamped !== currentPage) {
      update({ page: clamped });
    }
  };

  const activeCategoryLabel = useMemo(() => {
    if (!category) return null;
    const match = config.filterFacets.categoryOptions.find(
      (opt) => opt.slug.toLowerCase() === category.toLowerCase()
    );
    return match?.label ?? category;
  }, [category, config.filterFacets.categoryOptions]);

  const narrowingCategories = useMemo(
    () => config.filterFacets.categoryOptions.filter((opt) => Boolean(opt.slug)),
    [config.filterFacets.categoryOptions]
  );

  const pdfAction = resolveCataloguePdfLink(config.hero.brochureSlug);
  const heroPrimaryHref =
    config.hero.primaryCta &&
    config.hero.primaryCta.visible !== false &&
    isCatalogueDestinationPublished(config.hero.primaryCta.href, publishedPaths)
      ? resolveCatalogueDestination(config.hero.primaryCta.href, resolvedSiteContext, {
          openInNewTab: config.hero.primaryCta.openInNewTab,
        })
      : null;

  const collectionsCtaHref =
    config.featuredCollections.cta &&
    config.featuredCollections.cta.visible !== false &&
    isCatalogueDestinationPublished(config.featuredCollections.cta.href, publishedPaths)
      ? resolveCatalogueDestination(config.featuredCollections.cta.href, resolvedSiteContext, {
          openInNewTab: config.featuredCollections.cta.openInNewTab,
        })
      : null;

  const hasHeroImage = Boolean(config.hero.heroImage?.src);
  const startItemIndex = totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItemIndex = totalCount === 0 ? 0 : Math.min(totalCount, startItemIndex + products.length - 1);
  const paginationItems = buildPaginationItems(currentPage, totalPages);

  return (
    <WondergartenShell as="div" surface="canvas" className="wg-catalogue-page">
      {adminEditUrl && isAdminSession() && (
        <div className="wg-cat-admin-bar">
          <div className="wg-container wg-cat-admin-inner">
            <span>CMS Preview · Furniture Catalogue</span>
            <a
              href={adminEditUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="wg-cat-admin-link"
            >
              <Pencil size={13} aria-hidden="true" />
              <span>Edit Catalogue in CMS</span>
            </a>
          </div>
        </div>
      )}

      {/* 1. Editorial Intro Hero */}
      {config.hero.visible !== false && (
        <SectionBand
          id="catalogue-hero"
          surface="warm"
          decorativeShape="warm-glow"
          spacing="hero"
          ariaLabelledBy={heroHeadingId}
        >
          <div className={hasHeroImage ? 'wg-cat-hero-grid' : 'wg-cat-hero-grid wg-cat-hero-grid--single'}>
            <div className="wg-cat-hero-copy">
              <SectionHeading
                id={heroHeadingId}
                as="h1"
                showEyebrowLine
                eyebrow={config.hero.heading.eyebrow}
                title={config.hero.heading.title}
                accentWord={config.hero.heading.accentWord}
                subtitle={config.hero.heading.subtitle}
              />

              {(heroPrimaryHref || pdfAction) && (
                <div className="wg-cat-hero-actions">
                  {heroPrimaryHref && config.hero.primaryCta && (
                    <ActionButton
                      variant="navy"
                      size="lg"
                      href={heroPrimaryHref.href}
                      openInNewTab={heroPrimaryHref.target === '_blank'}
                      icon={<ArrowRight size={16} />}
                      iconPosition="end"
                    >
                      {config.hero.primaryCta.label}
                    </ActionButton>
                  )}
                  {pdfAction && (
                    <ActionButton
                      variant="yellow"
                      size="lg"
                      href={pdfAction.href}
                      openInNewTab={pdfAction.openInNewTab}
                      icon={<Download size={16} />}
                    >
                      Download Full Catalogue PDF
                    </ActionButton>
                  )}
                </div>
              )}
            </div>

            {hasHeroImage && config.hero.heroImage && (
              <div className="wg-cat-hero-media">
                <WondergartenMedia
                  src={config.hero.heroImage.src}
                  alt={config.hero.heroImage.alt || config.hero.heading.title}
                  frame="rounded"
                  aspect="landscape"
                  priority
                />
              </div>
            )}
          </div>
        </SectionBand>
      )}

      {/* 2. Filterable Furniture Catalogue Explorer */}
      {config.filterFacets.visible !== false && (
        <SectionBand
          id="catalogue-explorer"
          surface="canvas"
          ariaLabelledBy={explorerHeadingId}
        >
          <h2 id={explorerHeadingId} tabIndex={-1} className="wg-visually-hidden">
            Browse and filter kindergarten furniture
          </h2>

          {/* Category Quick Selection Strip */}
          {config.filterFacets.showCategorySelector !== false &&
            config.filterFacets.categoryOptions.length > 0 && (
              <div
                className="wg-cat-categories-bar"
                role="group"
                aria-label="Furniture categories"
              >
                {config.filterFacets.categoryOptions.map((option) => {
                  const isPressed =
                    option.slug === ''
                      ? category === ''
                      : category.toLowerCase() === option.slug.toLowerCase();
                  return (
                    <button
                      key={option.id}
                      type="button"
                      className="wg-cat-category-pill"
                      aria-pressed={isPressed}
                      onClick={() => handleSelectCategory(option.slug)}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            )}

          {/* Toolbar: Mobile Filter Trigger + Live Result Count + Clear Action */}
          <div className="wg-cat-toolbar">
            <div className="wg-cat-toolbar-left">
              <ActionButton
                variant="outline"
                size="sm"
                className="wg-cat-mobile-trigger"
                aria-expanded={drawerOpen}
                aria-controls={drawerId}
                onClick={() => setDrawerOpen(true)}
                icon={<SlidersHorizontal size={15} />}
              >
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className="wg-cat-filter-count">{activeFilterCount}</span>
                )}
              </ActionButton>

              <p className="wg-cat-result-summary" role="status" aria-live="polite">
                {isInitialLoading
                  ? 'Loading furniture catalogue...'
                  : errorInfo.isOverload422
                    ? 'Select a furniture category to view matching items.'
                    : products.length === 0
                      ? '0 furniture products found'
                      : `Showing ${startItemIndex}-${endItemIndex} of ${totalCount} products`}
              </p>

              {isRefreshing && (
                <span className="wg-cat-updating-badge" role="status">
                  Updating...
                </span>
              )}
            </div>

            {activeFilterCount > 0 && (
              <button type="button" className="wg-cat-clear-link" onClick={handleClearAll}>
                Clear all filters
              </button>
            )}
          </div>

          {/* Active Filters Chips */}
          {activeFilterCount > 0 && (
            <div className="wg-cat-active-chips" role="group" aria-label="Active filters">
              {activeCategoryLabel && (
                <button
                  type="button"
                  className="wg-cat-chip"
                  onClick={() => { restoreFilterFocus(); update({ category: '' }); }}
                >
                  <span>Category: {activeCategoryLabel}</span>
                  <X size={13} aria-hidden="true" />
                </button>
              )}

              {CATALOGUE_FACET_KEYS.flatMap((facetKey) =>
                filters[facetKey].map((value) => (
                  <button
                    key={`${facetKey}-${value}`}
                    type="button"
                    className="wg-cat-chip"
                    onClick={() => { restoreFilterFocus(); handleToggleFacet(facetKey, value); }}
                  >
                    <span>
                      {FACET_LABELS[facetKey]}: {value}
                    </span>
                    <X size={13} aria-hidden="true" />
                  </button>
                ))
              )}
            </div>
          )}

          {/* Sidebar + Responsive Grid */}
          <div className="wg-cat-workspace">
            <FurnitureCatalogueFilters
              filters={filters}
              availableFacets={availableFacets}
              onToggleFacet={handleToggleFacet}
              onClearAll={handleClearAll}
              activeCount={activeFilterCount}
              drawerOpen={drawerOpen}
              onCloseDrawer={() => setDrawerOpen(false)}
              drawerId={drawerId}
            />

            <div className="wg-cat-results-col" aria-busy={isInitialLoading || isRefreshing}>
              {isInitialLoading ? (
                <WondergartenLoadingState
                  count={6}
                  variant="cards"
                  statusLabel="Loading furniture products"
                />
              ) : errorInfo.isOverload422 ? (
                <div className="wg-cat-overload-card" role="alert">
                  <AlertTriangle size={28} aria-hidden="true" />
                  <h3 className="wg-cat-overload-title">Narrow Down Your Selection</h3>
                  <p className="wg-cat-overload-copy">
                    {errorInfo.message || config.filterFacets.overloadMessage}
                  </p>
                  {narrowingCategories.length > 0 && (
                    <div className="wg-cat-overload-actions" aria-label="Choose a category to narrow results">
                      {narrowingCategories.slice(0, 6).map((cat) => (
                        <ActionButton
                          key={cat.id}
                          variant="navy"
                          size="sm"
                          onClick={() => update({ category: cat.slug, page: 1 })}
                        >
                          {cat.label}
                        </ActionButton>
                      ))}
                    </div>
                  )}
                  {activeFilterCount > 0 && (
                    <ActionButton variant="outline" size="sm" onClick={handleClearAll}>
                      Reset All Filters
                    </ActionButton>
                  )}
                </div>
              ) : queryError ? (
                <WondergartenErrorState
                  title="Unable to load furniture products right now."
                  message={errorInfo.message ?? 'Please retry or request a custom institutional quote.'}
                  onRetry={() => void catalogueQuery.refetch()}
                  fallbackAction={{ label: 'Request Bulk Quote', href: '/request-quote' }}
                />
              ) : totalCount > 0 && currentPage > totalPages ? (
                <WondergartenEmptyState icon="furniture" title="This page is no longer available"
                  description="The catalogue has changed. Return to the first page to see matching products."
                  primaryAction={{ label: 'First page', onClick: () => update({ page: 1 }) }} />
              ) : products.length === 0 ? (
                <WondergartenEmptyState
                  icon="furniture"
                  title={config.filterFacets.emptyMessage}
                  description={
                    activeFilterCount > 0
                      ? 'Try clearing one or more filters or switching categories to explore available classroom furniture.'
                      : 'Published early-learning furniture records will appear here once added in the catalogue.'
                  }
                  primaryAction={
                    activeFilterCount > 0
                      ? { label: 'Clear all filters', onClick: handleClearAll }
                      : { label: 'Reload Catalogue', onClick: () => void catalogueQuery.refetch() }
                  }
                  secondaryAction={{ label: 'Request Bulk Quote', href: '/request-quote' }}
                />
              ) : (
                <>
                  <ul className="wg-cat-grid" aria-label="Furniture products">
                    {products.map((product) => (
                      <li key={product.id}>
                        <FurnitureCatalogueCard product={product} />
                      </li>
                    ))}
                  </ul>

                  {totalPages > 1 && (
                    <nav className="wg-cat-pagination" aria-label="Catalogue pagination">
                      <button
                        type="button"
                        className="wg-cat-page-btn"
                        disabled={currentPage <= 1}
                        aria-label="Previous page"
                        onClick={() => handlePageChange(currentPage - 1)}
                      >
                        <ChevronLeft size={16} aria-hidden="true" />
                        <span>Previous</span>
                      </button>

                      {paginationItems.map((item, idx) =>
                        item === 'ellipsis' ? (
                          <span key={`ellipsis-${idx}`} className="wg-cat-page-ellipsis" aria-hidden="true">
                            &hellip;
                          </span>
                        ) : (
                          <button
                            key={item}
                            type="button"
                            className="wg-cat-page-btn"
                            aria-label={`Page ${item}`}
                            aria-current={item === currentPage ? 'page' : undefined}
                            onClick={() => handlePageChange(item)}
                          >
                            {item}
                          </button>
                        )
                      )}

                      <button
                        type="button"
                        className="wg-cat-page-btn"
                        disabled={currentPage >= totalPages}
                        aria-label="Next page"
                        onClick={() => handlePageChange(currentPage + 1)}
                      >
                        <span>Next</span>
                        <ChevronRight size={16} aria-hidden="true" />
                      </button>
                    </nav>
                  )}
                </>
              )}
            </div>
          </div>
        </SectionBand>
      )}

      {/* 3. Featured Collections & Consultation CTA */}
      {config.featuredCollections.visible !== false &&
        (config.featuredCollections.collections.length > 0 || collectionsCtaHref) && (
          <SectionBand
            id="catalogue-collections"
            surface="white"
            ariaLabelledBy={collectionsHeadingId}
          >
            <div className="wg-cat-collections-head">
              <SectionHeading
                id={collectionsHeadingId}
                eyebrow={config.featuredCollections.heading.eyebrow}
                title={config.featuredCollections.heading.title}
                accentWord={config.featuredCollections.heading.accentWord}
                subtitle={config.featuredCollections.heading.subtitle}
              />
            </div>

            {config.featuredCollections.collections.length > 0 && (
              <div className="wg-cat-collections-grid">
                {config.featuredCollections.collections.map((item) => {
                  const dest = item.href
                    ? resolveCatalogueDestination(item.href, resolvedSiteContext)
                    : null;
                  return (
                    <MediaCard
                      key={item.id}
                      variant="category"
                      title={item.title}
                      subtitle={item.subtitle}
                      badge={item.badge}
                      image={item.image}
                      imageAlt={item.alt || item.title}
                      href={dest?.href}
                      openInNewTab={dest?.target === '_blank'}
                    />
                  );
                })}
              </div>
            )}

            {collectionsCtaHref && config.featuredCollections.cta && (
              <CtaBanner
                variant="navy-hill"
                className="wg-cat-closing-banner"
                title="Need a Full-Campus Furniture Package?"
                subtitle="Share your classroom count and student ages for custom quantity pricing, CAD placement, and consolidated delivery."
                primaryAction={{
                  label: config.featuredCollections.cta.label,
                  href: collectionsCtaHref.href,
                  openInNewTab: collectionsCtaHref.target === '_blank',
                  visible: true,
                }}
              />
            )}
          </SectionBand>
        )}
    </WondergartenShell>
  );
}

export default FurnitureCataloguePage;
