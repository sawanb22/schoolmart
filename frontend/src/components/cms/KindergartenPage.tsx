import { ProductHeart } from '../wondergarten/WondergartenAccount';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, MapPin, Pencil, RefreshCw, X } from 'lucide-react';
import api from '@/api/client';
import MediaImage from '@/components/ui/media-image';
import { safeHref } from '@/lib/richtext-normalizer';
import { isAdminSession } from '@/lib/auth-session';
import {
  BrochureList,
  CtaBanner,
  DetailDialog,
  FeatureCard,
  QuoteCarousel,
  SectionBand,
  StepSequence,
  WondergartenEmptyState,
  WondergartenErrorState,
  WondergartenLink,
  WondergartenLoadingState,
  WondergartenShell,
} from '@/components/wondergarten';
import type { GenericPageData } from './GenericPageRenderer';
import { DesignPlanningSection } from './DesignPlanningSection';
import {
  resolveKindergartenConfig,
  type KindergartenProductCardConfig,
  type KindergartenZoneConfig,
} from './kindergarten-config';
import './kindergarten-page.css';

export interface KindergartenPageProps {
  page?: { id?: number; title: string; slug: string; template?: string | null };
  pageData?: GenericPageData;
  adminEditUrl?: string;
  showPlanning?: boolean;
}

interface LiveKindergartenProduct {
  id: number | string;
  name: string;
  slug: string;
  price?: number | null;
  imageUrl?: string | null;
  category?: {
    id?: number | string;
    name?: string;
    slug?: string;
  } | null;
}

interface DialogDetails {
  badge: string;
  title: string;
  description: string;
  bullets: string[];
  categorySlugToActivate?: string | null;
  actionHref?: string | null;
  actionLabel?: string;
}

function formatInrPrice(price: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(price);
}

function normalizeProductsPayload(payload: unknown): LiveKindergartenProduct[] {
  if (Array.isArray(payload)) {
    return payload.filter(
      (item): item is LiveKindergartenProduct => Boolean(item && typeof item === 'object')
    );
  }
  if (
    payload &&
    typeof payload === 'object' &&
    Array.isArray((payload as { products?: unknown }).products)
  ) {
    return (payload as { products: unknown[] }).products.filter(
      (item): item is LiveKindergartenProduct => Boolean(item && typeof item === 'object')
    );
  }
  return [];
}

function matchZoneCategorySlug(
  zone: KindergartenZoneConfig,
  categories: KindergartenProductCardConfig[]
): string | null {
  if (categories.length === 0) return null;
  const haystack = `${zone.id} ${zone.title} ${zone.icon}`.toLowerCase();
  const matchers: Array<[RegExp, RegExp]> = [
    [/play|active/, /soft-play|play/],
    [/reading|book|nook/, /reading/],
    [/creative|art|craft|table/, /tables|chairs|creative/],
    [/discovery|lab|storage|stem/, /storage|discovery/],
  ];
  for (const [zonePattern, catPattern] of matchers) {
    if (zonePattern.test(haystack)) {
      const found = categories.find((card) =>
        catPattern.test(`${card.id} ${card.title} ${card.categorySlug}`.toLowerCase())
      );
      if (found) return found.categorySlug;
    }
  }
  return categories[0].categorySlug;
}

export default function KindergartenPage({ page, pageData, adminEditUrl, showPlanning = false }: KindergartenPageProps) {
  const config = useMemo(
    () => resolveKindergartenConfig(pageData as Record<string, unknown> | undefined),
    [pageData]
  );

  const [activeCategorySlug, setActiveCategorySlug] = useState<string | null>(null);
  const [projectStatus, setProjectStatus] = useState('');
  const [canPrevProject, setCanPrevProject] = useState(false);
  const [canNextProject, setCanNextProject] = useState(
    () => config.projectsSection.items.length > 1
  );
  const [dialogDetails, setDialogDetails] = useState<DialogDetails | null>(null);

  const trackRef = useRef<HTMLDivElement>(null);
  const prevBtnRef = useRef<HTMLButtonElement>(null);
  const nextBtnRef = useRef<HTMLButtonElement>(null);
  const productsSectionRef = useRef<HTMLElement>(null);

  const mainHeadingId = useId();
  const shelfId = useId();

  const showAdminEdit = isAdminSession();
  const resolvedAdminEditUrl = safeHref(
    adminEditUrl || (page?.id ? `/admin/pages/${page.id}/edit` : undefined)
  );

  const hasValidBrochures = useMemo(
    () =>
      config.productsSection.brochures.some((brochure) => {
        const validUrl = safeHref(brochure.fileUrl);
        return Boolean(validUrl && /^(\/(?!\/)|https?:)/i.test(validUrl));
      }),
    [config.productsSection.brochures]
  );

  const activeCategoryCard = useMemo(
    () =>
      config.productsSection.categories.find((c) => c.categorySlug === activeCategorySlug) ?? null,
    [config.productsSection.categories, activeCategorySlug]
  );

  const {
    data: rawProductsResponse,
    isLoading: isProductsLoading,
    isFetching: isProductsFetching,
    isError: isProductsError,
    refetch: refetchProducts,
  } = useQuery({
    queryKey: ['kindergarten-products', activeCategorySlug],
    queryFn: () =>
      api
        .get('/products', { params: { category: activeCategorySlug, limit: 48 } })
        .then((res) => res.data),
    enabled: Boolean(activeCategorySlug),
  });

  const liveProducts = useMemo(
    () => normalizeProductsPayload(rawProductsResponse),
    [rawProductsResponse]
  );

  const shelfLiveStatus = useMemo(() => {
    if (!activeCategorySlug) return '';
    const categoryTitle = activeCategoryCard?.title || activeCategorySlug;
    if (isProductsLoading) return `Loading ${categoryTitle} products.`;
    if (isProductsError) return `Unable to load ${categoryTitle} products.`;
    return `Showing ${liveProducts.length} ${liveProducts.length === 1 ? 'item' : 'items'} in ${categoryTitle}.`;
  }, [
    activeCategorySlug,
    activeCategoryCard,
    isProductsLoading,
    isProductsError,
    liveProducts.length,
  ]);

  const updateProjectArrows = () => {
    const track = trackRef.current;
    if (!track) return;
    if (track.scrollWidth === 0 && track.clientWidth === 0) return;
    const maxScroll = track.scrollWidth - track.clientWidth;
    const nextCanPrev = track.scrollLeft > 8;
    const nextCanNext = track.scrollLeft < maxScroll - 8;

    if (!nextCanPrev && document.activeElement === prevBtnRef.current && nextCanNext) {
      nextBtnRef.current?.focus();
    } else if (!nextCanNext && document.activeElement === nextBtnRef.current && nextCanPrev) {
      prevBtnRef.current?.focus();
    }

    setCanPrevProject(nextCanPrev);
    setCanNextProject(nextCanNext);
  };

  useEffect(() => {
    updateProjectArrows();
    window.addEventListener('resize', updateProjectArrows);
    return () => window.removeEventListener('resize', updateProjectArrows);
  }, [config.projectsSection.items.length]);

  const scrollProjectsBy = (direction: -1 | 1) => {
    const track = trackRef.current;
    if (!track || config.projectsSection.items.length === 0) return;
    const firstCard = track.firstElementChild as HTMLElement | null;
    const step = (firstCard?.offsetWidth || 300) + 20;
    const target = track.scrollLeft + direction * step;
    if (typeof track.scrollBy === 'function') {
      // Let the track's CSS opt into smooth scrolling only with no motion preference.
      track.scrollBy({ left: direction * step, behavior: 'auto' });
    } else {
      track.scrollLeft = target;
    }

    const approxIndex = Math.max(
      1,
      Math.min(
        config.projectsSection.items.length,
        Math.round(target / step) + 1
      )
    );
    setProjectStatus(
      `Showing project ${approxIndex} of ${config.projectsSection.items.length}`
    );
  };

  const handleCategoryCardClick = (categorySlug: string) => {
    setActiveCategorySlug((prev) => (prev === categorySlug ? null : categorySlug));
  };

  const handleActivateCategoryFromDialog = (categorySlug: string) => {
    setActiveCategorySlug(categorySlug);
    setDialogDetails(null);
    const el = productsSectionRef.current;
    if (el && typeof el.scrollIntoView === 'function') {
      const reducedMotion =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    }
  };

  const projects = config.projectsSection.items;

  return (
    <WondergartenShell as="article" id="top" className="kg-page">
      {showAdminEdit && resolvedAdminEditUrl && (
        <div className="kg-wrap kg-admin-bar">
          <WondergartenLink href={resolvedAdminEditUrl} className="kg-admin-edit-link">
            <Pencil size={14} aria-hidden="true" />
            <span>Edit Kindergarten Page</span>
          </WondergartenLink>
        </div>
      )}

      {/* 1. Hero Section */}
      <section className="kg-hero" aria-labelledby={mainHeadingId}>
        <div className="kg-wrap kg-hero-grid">
          <div>
            <div className="kg-hero-kicker-row">
              <svg
                className="kg-hero-sparkle"
                viewBox="0 0 36 36"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M18 4L19 14M7 11L15 17M4 23L14 21"
                  stroke="currentColor"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              </svg>
              <p className="kg-eyebrow">{config.hero.eyebrow}</p>
            </div>

            <h1 id={mainHeadingId} tabIndex={-1} className="kg-hero-title">
              {config.hero.headlineLine1}
              <br />
              {config.hero.headlineAccentWord}
              <span className="kg-hero-dot">.</span>
            </h1>

            <p className="kg-hero-subtitle">{config.hero.subtitle}</p>

            <WondergartenLink
              href={config.hero.ctaHref}
              fallbackHref="#products"
              className="kg-btn-yellow"
            >
              {config.hero.ctaLabel} <ArrowRight size={17} aria-hidden="true" />
            </WondergartenLink>
          </div>

          <div className="kg-hero-media-stage">
            <div className="kg-hero-ambient" aria-hidden="true" />
            <div className="kg-hero-photo-backdrop" aria-hidden="true" />
            <div className="kg-hero-photo-frame">
              <MediaImage
                src={config.hero.image}
                alt={`${config.hero.headlineLine1} ${config.hero.headlineAccentWord} — ${config.hero.eyebrow}`}
                priority
              />
            </div>
          </div>
        </div>
      </section>

      {/* 1b. Section E.1 Design & Planning Studio Pillars */}
      {showPlanning && <DesignPlanningSection planning={config.planningSection} />}

      {/* 2. Our Products + Inline Expandable Live DB Shelf */}
      <section id="products" ref={productsSectionRef} className="kg-split-section kg-products-section">
        <div className="kg-wrap">
          <div className="kg-split-grid">
            <div>
              <p className="kg-eyebrow">
                {config.productsSection.eyebrow}{' '}
                <span className="kg-eyebrow-line" aria-hidden="true" />
              </p>
              <h2 className="kg-section-title">{config.productsSection.title}</h2>
              <p className="kg-section-copy">{config.productsSection.subtitle}</p>
              <WondergartenLink
                href={config.productsSection.viewAllHref}
                fallbackHref="/furniture"
                className="kg-circle-cta"
              >
                <span>{config.productsSection.viewAllLabel}</span>
                <span className="kg-circle-cta-ring" aria-hidden="true">
                  <ArrowRight size={14} />
                </span>
              </WondergartenLink>
            </div>

            <div className="kg-products-grid">
              {config.productsSection.categories.map((product) => {
                const isActive = activeCategorySlug === product.categorySlug;
                const isSvg = product.image.toLowerCase().includes('.svg');
                return (
                  <button
                    key={product.id}
                    type="button"
                    className={`kg-product-card${isActive ? ' kg-product-card--active' : ''}`}
                    aria-expanded={isActive}
                    aria-controls={isActive ? shelfId : undefined}
                    onClick={() => handleCategoryCardClick(product.categorySlug)}
                  >
                    <div className="kg-product-stage">
                      <MediaImage
                        src={product.image}
                        alt={product.title}
                        loading="lazy"
                        className={isSvg ? 'kg-product-stage-img--svg' : undefined}
                      />
                    </div>
                    <div className="kg-product-meta">
                      <span className="kg-product-name">{product.title}</span>
                      <ArrowRight size={16} className="kg-product-arrow" aria-hidden="true" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {activeCategorySlug && (
            <div id={shelfId} className="kg-shelf">
              <div className="kg-shelf-header">
                <div className="kg-shelf-heading-group">
                  <h3 className="kg-shelf-title">
                    {activeCategoryCard?.title || activeCategorySlug}
                  </h3>
                  {!isProductsLoading && !isProductsError && (
                    <span className="kg-shelf-count">
                      {liveProducts.length} {liveProducts.length === 1 ? 'item' : 'items'}
                    </span>
                  )}
                </div>

                <div className="kg-shelf-controls">
                  <button
                    type="button"
                    className="kg-shelf-refresh-btn"
                    onClick={() => void refetchProducts()}
                    disabled={isProductsFetching}
                  >
                    <RefreshCw
                      size={14}
                      aria-hidden="true"
                      className={isProductsFetching ? 'animate-spin' : undefined}
                    />
                    <span>Refresh Items</span>
                  </button>
                  <button
                    type="button"
                    className="kg-shelf-close-btn"
                    aria-label="Close product shelf"
                    onClick={() => setActiveCategorySlug(null)}
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="kg-shelf-pills" role="group" aria-label="Filter product categories">
                {config.productsSection.categories.map((cat) => {
                  const isSelected = cat.categorySlug === activeCategorySlug;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      className="kg-shelf-pill"
                      aria-pressed={isSelected}
                      onClick={() => setActiveCategorySlug(cat.categorySlug)}
                    >
                      {cat.title}
                    </button>
                  );
                })}
              </div>

              <div className="kg-shelf-body">
                {isProductsLoading ? (
                  <WondergartenLoadingState
                    count={4}
                    variant="cards"
                    statusLabel=""
                  />
                ) : isProductsError ? (
                  <WondergartenErrorState
                    title="Unable to load products right now."
                    message="Please refresh items or browse the full SchoolMart furniture catalogue."
                    onRetry={() => void refetchProducts()}
                    retryLabel="Try Again"
                    fallbackAction={{ label: 'Browse Furniture', href: '/furniture' }}
                  />
                ) : liveProducts.length === 0 ? (
                  <WondergartenEmptyState
                    title="No products added in this category yet."
                    description="Explore our full furniture collection or request a custom kindergarten quote."
                    primaryAction={{ label: 'Browse Furniture', href: '/furniture' }}
                    secondaryAction={{ label: 'Request a Quote', href: '/request-quote' }}
                  />
                ) : (
                  <div className="kg-live-grid">
                    {liveProducts.map((item) => {
                      const productHref = item.slug ? `/product/${item.slug}` : '/furniture';
                      return (
                        <div className="wg-save-host" key={String(item.id ?? item.slug ?? item.name)}>
                          <ProductHeart id={item.id} name={item.name} />
                          <Link
                            to={productHref}
                            className="kg-live-card"
                          >
                            <div className="kg-live-media">
                              <MediaImage
                                src={item.imageUrl || undefined}
                                alt={item.name}
                                loading="lazy"
                              />
                            </div>
                            <div className="kg-live-body">
                              {item.category?.name && (
                                <span className="kg-live-cat">{item.category.name}</span>
                              )}
                              <h4 className="kg-live-title">{item.name}</h4>
                              {typeof item.price === 'number' && item.price > 0 && (
                                <p className="kg-live-price">{formatInrPrice(item.price)}</p>
                              )}
                            </div>
                          </Link>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          <p className="kg-visually-hidden" role="status" aria-live="polite">
            {shelfLiveStatus}
          </p>
        </div>
      </section>

      {/* 2b. Kindergarten Catalogues & Brochures */}
      {hasValidBrochures && (
        <section id="brochures" className="kg-split-section kg-brochures-section">
          <div className="kg-wrap kg-split-grid">
            <div>
              <p className="kg-eyebrow">
                Brochures{' '}
                <span className="kg-eyebrow-line" aria-hidden="true" />
              </p>
              <h2 className="kg-section-title">Kindergarten Catalogues</h2>
              <p className="kg-section-copy">
                Product specifications, safety finishes, and planning guides in PDF.
              </p>
            </div>

            <div>
              <h3 className="kg-visually-hidden">Kindergarten Catalogues &amp; Brochures</h3>
              <BrochureList
                brochures={config.productsSection.brochures}
                className="kg-brochures"
              />
            </div>
          </div>
        </section>
      )}

      {/* 3. Our Projects Carousel */}
      <section id="projects" className="kg-split-section">
        <div className="kg-wrap kg-split-grid">
          <div>
            <p className="kg-eyebrow">
              {config.projectsSection.eyebrow}{' '}
              <span className="kg-eyebrow-line" aria-hidden="true" />
            </p>
            <h2 className="kg-section-title">{config.projectsSection.title}</h2>
            <p className="kg-section-copy">{config.projectsSection.subtitle}</p>
            <WondergartenLink
              href={config.projectsSection.ctaHref}
              fallbackHref="/request-quote"
              className="kg-btn-dark"
            >
              {config.projectsSection.ctaLabel} <ArrowRight size={16} aria-hidden="true" />
            </WondergartenLink>
          </div>

          <div
            className="kg-projects-carousel"
            role="region"
            aria-roledescription="carousel"
            aria-label="Kindergarten projects showcase"
          >
            <div
              ref={trackRef}
              className="kg-projects-track"
              tabIndex={0}
              role="group"
              aria-label="Completed kindergarten project cards"
              onScroll={updateProjectArrows}
            >
              {projects.map((project, index) => {
                const projectHref = safeHref(project.href);
                const slideLabel = `${index + 1} of ${projects.length}: ${project.name} in ${project.city}`;
                const cardBody = (
                  <>
                    <div className="kg-project-media">
                      <MediaImage
                        src={project.image}
                        alt={`${project.name} kindergarten project in ${project.city}`}
                        loading="lazy"
                      />
                    </div>
                    <div className="kg-project-body">
                      <MapPin size={16} className="kg-project-pin" aria-hidden="true" />
                      <div>
                        <p className="kg-project-title">{project.name}</p>
                        <p className="kg-project-city">{project.city}</p>
                      </div>
                    </div>
                  </>
                );

                if (projectHref) {
                  return (
                    <WondergartenLink
                      key={project.id}
                      href={projectHref}
                      className="kg-project-card"
                      aria-roledescription="slide"
                      aria-label={slideLabel}
                    >
                      {cardBody}
                    </WondergartenLink>
                  );
                }

                return (
                  <button
                    key={project.id}
                    type="button"
                    className="kg-project-card"
                    aria-roledescription="slide"
                    aria-label={slideLabel}
                    onClick={() =>
                      setDialogDetails({
                        badge: `Project · ${project.city}`,
                        title: project.name,
                        description: project.summary,
                        bullets: [],
                        actionHref: safeHref(config.projectsSection.ctaHref) || '/request-quote',
                        actionLabel: config.projectsSection.ctaLabel,
                      })
                    }
                  >
                    {cardBody}
                  </button>
                );
              })}
            </div>

            <p className="kg-visually-hidden" role="status" aria-live="polite">
              {projectStatus}
            </p>

            <div className="kg-carousel-controls">
              <button
                ref={prevBtnRef}
                type="button"
                className="kg-icon-circle-btn"
                aria-label="Previous project"
                disabled={!canPrevProject}
                onClick={() => scrollProjectsBy(-1)}
              >
                <ArrowLeft size={15} aria-hidden="true" />
              </button>
              <button
                ref={nextBtnRef}
                type="button"
                className="kg-icon-circle-btn"
                aria-label="Next project"
                disabled={!canNextProject}
                onClick={() => scrollProjectsBy(1)}
              >
                <ArrowRight size={15} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Design by Zones */}
      <section id="zones" className="kg-zones-section">
        <div className="kg-zones-cloud" aria-hidden="true" />
        <div className="kg-wrap kg-split-grid">
          <div>
            <p className="kg-eyebrow">{config.zonesSection.eyebrow}</p>
            <h2 className="kg-section-title">{config.zonesSection.title}</h2>
            <p className="kg-section-copy">{config.zonesSection.subtitle}</p>
            <WondergartenLink
              href={config.zonesSection.ctaHref}
              fallbackHref="/furniture"
              className="kg-circle-cta"
            >
              <span>{config.zonesSection.ctaLabel}</span>
              <span className="kg-circle-cta-ring" aria-hidden="true">
                <ArrowRight size={14} />
              </span>
            </WondergartenLink>
          </div>

          <div className="kg-zones-grid">
            {config.zonesSection.items.map((zone) => {
              const matchedSlug = matchZoneCategorySlug(zone, config.productsSection.categories);
              const safeZoneHref = safeHref(zone.href);
              return (
                <FeatureCard
                  key={zone.id}
                  variant="arched"
                  className="kg-zone-card"
                  title={zone.title}
                  icon={zone.icon}
                  image={zone.image}
                  imageAlt={`${zone.title} kindergarten learning zone`}
                  onClick={() =>
                    setDialogDetails({
                      badge: 'Learning Zone',
                      title: zone.title,
                      description: `Key elements included in SchoolMart's ${zone.title} layout:`,
                      bullets: zone.highlights,
                      categorySlugToActivate: matchedSlug,
                      actionHref: safeZoneHref,
                      actionLabel: 'Browse Catalogue',
                    })
                  }
                />
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. Our Process */}
      <section id="process" className="kg-split-section">
        <div className="kg-wrap kg-process-grid">
          <div>
            <p className="kg-eyebrow">
              {config.processSection.eyebrow}{' '}
              <span className="kg-eyebrow-line" aria-hidden="true" />
            </p>
            <h2 className="kg-section-title">{config.processSection.title}</h2>
            <p className="kg-section-copy">{config.processSection.subtitle}</p>
            <WondergartenLink
              href={config.processSection.ctaHref}
              fallbackHref="/contact-us"
              className="kg-circle-cta"
            >
              <span>{config.processSection.ctaLabel}</span>
              <span className="kg-circle-cta-ring" aria-hidden="true">
                <ArrowRight size={14} />
              </span>
            </WondergartenLink>
          </div>

          <StepSequence
            steps={config.processSection.steps}
            variant="horizontal-badges"
            ariaLabel="Kindergarten design and installation process"
            className="kg-process-steps"
            onStepClick={(step, index) =>
              setDialogDetails({
                badge: `Step 0${index + 1}`,
                title: step.label,
                description: step.description || '',
                bullets: [],
                actionHref: safeHref(config.processSection.ctaHref) || '/contact-us',
                actionLabel: config.processSection.ctaLabel,
              })
            }
          />

          <div className="kg-process-photo">
            <MediaImage
              src={config.processSection.image}
              alt="Completed early-learning classroom corner with child-sized birch furniture"
              loading="lazy"
            />
          </div>
        </div>
      </section>

      {/* 6. Client Testimonials */}
      {config.testimonialsSection.items.length > 0 && (
        <section className="kg-split-section">
          <div className="kg-wrap kg-split-grid">
            <div>
              <p className="kg-eyebrow">{config.testimonialsSection.eyebrow}</p>
              <h2 className="kg-section-title">{config.testimonialsSection.title}</h2>
            </div>

            <QuoteCarousel
              items={config.testimonialsSection.items}
              ariaLabel="Client testimonials"
              className="kg-testimonial-card"
            />
          </div>
        </section>
      )}

      {/* 7. Bottom CTA Banner */}
      {showPlanning ? (
        <SectionBand id="contact" surface="canvas" spacing="compact">
          <CtaBanner
            variant="navy-hill"
            title={config.bottomCta.title}
            subtitle={config.bottomCta.subtitle}
            primaryAction={{
              label: config.bottomCta.buttonLabel,
              href: config.bottomCta.buttonHref,
              fallbackHref: '/contact-us',
            }}
            image={config.bottomCta.image}
            imageAlt="Natural solid beechwood child-sized kindergarten chair"
            mediaAspect="auto"
          />
        </SectionBand>
      ) : (
        <section id="contact" className="kg-cta-section">
          <div className="kg-cta-wave-bg">
            <div className="kg-cta-navy-hill">
              <h2 className="kg-cta-title">{config.bottomCta.title}</h2>
              <p className="kg-cta-sub">{config.bottomCta.subtitle}</p>
              <WondergartenLink
                href={config.bottomCta.buttonHref}
                fallbackHref="/contact-us"
                className="kg-btn-yellow"
              >
                {config.bottomCta.buttonLabel} <ArrowRight size={17} aria-hidden="true" />
              </WondergartenLink>
            </div>

            <div className="kg-cta-visual">
              <div className="kg-cta-chair-halo" aria-hidden="true" />
              <MediaImage
                className="kg-cta-chair"
                src={config.bottomCta.image}
                alt="Natural solid beechwood child-sized kindergarten chair"
                loading="lazy"
              />
            </div>
          </div>
        </section>
      )}

      {/* Native Accessible <dialog> for Zone / Process / Unlinked Project Details */}
      <DetailDialog
        open={Boolean(dialogDetails)}
        onClose={() => setDialogDetails(null)}
        className="kg-dialog"
        badge={dialogDetails?.badge}
        title={dialogDetails?.title ?? ''}
        description={dialogDetails?.description ?? ''}
        bullets={dialogDetails?.bullets}
        primaryAction={
          dialogDetails?.categorySlugToActivate
            ? {
                label: 'Explore Matching Products',
                onClick: () =>
                  handleActivateCategoryFromDialog(dialogDetails.categorySlugToActivate!),
              }
            : undefined
        }
        secondaryAction={
          dialogDetails?.actionHref
            ? {
                label: dialogDetails.actionLabel || 'Learn More',
                href: dialogDetails.actionHref,
              }
            : undefined
        }
      />
    </WondergartenShell>
  );
}
