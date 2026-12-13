import { useEffect, useId, useMemo, useRef, useState, type AnchorHTMLAttributes, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Download,
  FileText,
  FlaskConical,
  Lightbulb,
  Lock,
  MapPin,
  Palette,
  Pencil,
  PencilRuler,
  PersonStanding,
  RefreshCw,
  Wrench,
  X,
} from 'lucide-react';
import api from '@/api/client';
import MediaImage from '@/components/ui/media-image';
import { useRequireLogin } from '@/components/common/LoginGate';
import { protectedFileUrl } from '@/lib/protected-file-url';
import { safeHref } from '@/lib/richtext-normalizer';
import { isAdminSession } from '@/lib/auth-session';
import type { GenericPageData } from './GenericPageRenderer';
import {
  resolveKindergartenConfig,
  type KindergartenProcessTone,
  type KindergartenProductCardConfig,
  type KindergartenZoneConfig,
  type KindergartenZoneIcon,
} from './kindergarten-config';
import './kindergarten-page.css';

export interface KindergartenPageProps {
  page?: { id?: number; title: string; slug: string; template?: string | null };
  pageData?: GenericPageData;
  adminEditUrl?: string;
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

function KindergartenLink({
  href,
  fallbackHref,
  className,
  children,
  ...rest
}: {
  href?: string | null;
  fallbackHref?: string;
  className?: string;
  children: ReactNode;
} & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'className' | 'children'>) {
  const valid = safeHref(href) ?? (fallbackHref ? safeHref(fallbackHref) : null);
  if (!valid) return null;

  if (valid.startsWith('/')) {
    return (
      <Link to={valid} className={className} {...rest}>
        {children}
      </Link>
    );
  }

  if (valid.startsWith('#')) {
    return (
      <a href={valid} className={className} {...rest}>
        {children}
      </a>
    );
  }

  const isHttp = /^https?:/i.test(valid);
  return (
    <a
      href={valid}
      className={className}
      {...(isHttp ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      {...rest}
    >
      {children}
    </a>
  );
}

function ZoneIcon({ icon }: { icon: KindergartenZoneIcon }) {
  switch (icon) {
    case 'play':
      return <PersonStanding size={24} strokeWidth={1.75} aria-hidden="true" />;
    case 'creative':
      return <Palette size={24} strokeWidth={1.75} aria-hidden="true" />;
    case 'reading':
      return <BookOpen size={24} strokeWidth={1.75} aria-hidden="true" />;
    case 'discovery':
      return <FlaskConical size={24} strokeWidth={1.75} aria-hidden="true" />;
  }
}

function ProcessIcon({ tone }: { tone: KindergartenProcessTone }) {
  switch (tone) {
    case 'plan':
      return <Lightbulb size={28} strokeWidth={1.75} aria-hidden="true" />;
    case 'design':
      return <PencilRuler size={28} strokeWidth={1.75} aria-hidden="true" />;
    case 'install':
      return <Wrench size={28} strokeWidth={1.75} aria-hidden="true" />;
  }
}

export default function KindergartenPage({ page, pageData, adminEditUrl }: KindergartenPageProps) {
  const config = useMemo(
    () => resolveKindergartenConfig(pageData as Record<string, unknown> | undefined),
    [pageData]
  );

  const [activeCategorySlug, setActiveCategorySlug] = useState<string | null>(null);
  const [testimonialIndex, setTestimonialIndex] = useState(0);
  const [projectStatus, setProjectStatus] = useState('');
  const [canPrevProject, setCanPrevProject] = useState(false);
  const [canNextProject, setCanNextProject] = useState(
    () => config.projectsSection.items.length > 1
  );
  const [dialogDetails, setDialogDetails] = useState<DialogDetails | null>(null);
  const [loginPromptBrochure, setLoginPromptBrochure] = useState<{
    id: string;
    title: string;
  } | null>(null);

  const trackRef = useRef<HTMLDivElement>(null);
  const prevBtnRef = useRef<HTMLButtonElement>(null);
  const nextBtnRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const productsSectionRef = useRef<HTMLElement>(null);
  const pointerStartedOutsideRef = useRef(false);

  const dialogTitleId = useId();
  const mainHeadingId = useId();
  const shelfId = useId();
  const brochureBannerId = useId();

  const { loggedIn, loginHref, registerHref } = useRequireLogin();
  const showAdminEdit = isAdminSession();
  const resolvedAdminEditUrl = safeHref(
    adminEditUrl || (page?.id ? `/admin/pages/${page.id}/edit` : undefined)
  );

  const validBrochures = useMemo(
    () =>
      config.productsSection.brochures
        .map((brochure) => {
          const validUrl = safeHref(brochure.fileUrl);
          const isBrochureUrl = Boolean(validUrl && /^(\/(?!\/)|https?:)/i.test(validUrl));
          return isBrochureUrl && validUrl ? { ...brochure, safeUrl: validUrl } : null;
        })
        .filter((item): item is NonNullable<typeof item> => item !== null),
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

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (dialogDetails) {
      if (typeof dialog.showModal === 'function') {
        if (!dialog.open) dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    } else if (typeof dialog.close === 'function') {
      if (dialog.open) dialog.close();
    } else {
      dialog.removeAttribute('open');
    }
  }, [dialogDetails]);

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
    if (typeof track.scrollBy === 'function') {
      track.scrollBy({ left: direction * step, behavior: 'smooth' });
    } else {
      track.scrollLeft += direction * step;
    }

    const approxIndex = Math.max(
      1,
      Math.min(
        config.projectsSection.items.length,
        Math.round((track.scrollLeft + direction * step) / step) + 1
      )
    );
    setProjectStatus(
      `Showing project ${approxIndex} of ${config.projectsSection.items.length}`
    );
  };

  const testimonials = config.testimonialsSection.items;
  const activeTestimonial =
    testimonials.length > 0 ? testimonials[testimonialIndex % testimonials.length] : null;

  const cycleTestimonial = (delta: -1 | 1) => {
    if (testimonials.length <= 1) return;
    setTestimonialIndex((prev) => (prev + delta + testimonials.length) % testimonials.length);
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

  const isPointerOutsideDialog = (
    e: React.PointerEvent<HTMLDialogElement>,
    dialog: HTMLDialogElement
  ): boolean => {
    const rect = dialog.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      return e.target === dialog;
    }
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };

  const projects = config.projectsSection.items;

  return (
    <article className="kg-page" id="top">
      {showAdminEdit && resolvedAdminEditUrl && (
        <div className="kg-wrap kg-admin-bar">
          <KindergartenLink href={resolvedAdminEditUrl} className="kg-admin-edit-link">
            <Pencil size={14} aria-hidden="true" />
            <span>Edit Kindergarten Page</span>
          </KindergartenLink>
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

            <KindergartenLink
              href={config.hero.ctaHref}
              fallbackHref="#products"
              className="kg-btn-yellow"
            >
              {config.hero.ctaLabel} <ArrowRight size={17} aria-hidden="true" />
            </KindergartenLink>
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
              <KindergartenLink
                href={config.productsSection.viewAllHref}
                fallbackHref="/furniture"
                className="kg-circle-cta"
              >
                <span>{config.productsSection.viewAllLabel}</span>
                <span className="kg-circle-cta-ring" aria-hidden="true">
                  <ArrowRight size={14} />
                </span>
              </KindergartenLink>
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
                  <div className="kg-shelf-loading" aria-label="Loading products">
                    <div className="kg-shelf-skeleton" />
                    <div className="kg-shelf-skeleton" />
                    <div className="kg-shelf-skeleton" />
                    <div className="kg-shelf-skeleton" />
                  </div>
                ) : isProductsError ? (
                  <div className="kg-shelf-empty">
                    <p className="kg-shelf-empty-title">Unable to load products right now.</p>
                    <p className="kg-shelf-empty-copy">
                      Please refresh items or browse the full SchoolMart furniture catalogue.
                    </p>
                    <div className="kg-shelf-empty-actions">
                      <button
                        type="button"
                        className="kg-btn-dark"
                        onClick={() => void refetchProducts()}
                      >
                        Try Again
                      </button>
                      <Link to="/furniture" className="kg-btn-yellow">
                        Browse Furniture
                      </Link>
                    </div>
                  </div>
                ) : liveProducts.length === 0 ? (
                  <div className="kg-shelf-empty">
                    <p className="kg-shelf-empty-title">No products added in this category yet.</p>
                    <p className="kg-shelf-empty-copy">
                      Explore our full furniture collection or request a custom kindergarten quote.
                    </p>
                    <div className="kg-shelf-empty-actions">
                      <Link to="/furniture" className="kg-btn-dark">
                        Browse Furniture
                      </Link>
                      <Link to="/request-quote" className="kg-btn-yellow">
                        Request a Quote
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="kg-live-grid">
                    {liveProducts.map((item) => {
                      const productHref = item.slug ? `/product/${item.slug}` : '/furniture';
                      return (
                        <Link
                          key={String(item.id ?? item.slug ?? item.name)}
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
      {validBrochures.length > 0 && (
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

            <div className="kg-brochures">
              <h3 className="kg-visually-hidden">Kindergarten Catalogues &amp; Brochures</h3>
              <ul className="kg-brochure-list">
                {validBrochures.map((brochure) => {
                  const isPromptOpen =
                    !loggedIn && loginPromptBrochure?.id === brochure.id;
                  return (
                    <li key={brochure.id} className="kg-brochure-item">
                      <span className="kg-brochure-name">
                        <FileText size={15} aria-hidden="true" />
                        <span>{brochure.title}</span>
                      </span>
                      {loggedIn ? (
                        <a
                          href={
                            brochure.safeUrl.includes('/uploads/')
                              ? protectedFileUrl(brochure.safeUrl)
                              : brochure.safeUrl
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="kg-brochure-btn"
                        >
                          <Download size={14} aria-hidden="true" />
                          <span>
                            Download
                            <span className="kg-visually-hidden">
                              {' '}
                              {brochure.title} PDF
                            </span>
                          </span>
                        </a>
                      ) : (
                        <button
                          type="button"
                          className={`kg-brochure-btn${
                            isPromptOpen ? ' kg-brochure-btn--active' : ''
                          }`}
                          aria-expanded={isPromptOpen}
                          aria-controls={isPromptOpen ? brochureBannerId : undefined}
                          onClick={() =>
                            setLoginPromptBrochure({
                              id: brochure.id,
                              title: brochure.title,
                            })
                          }
                        >
                          <Download size={14} aria-hidden="true" />
                          <span>
                            Download
                            <span className="kg-visually-hidden">
                              {' '}
                              {brochure.title} PDF
                            </span>
                          </span>
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>

              {!loggedIn && loginPromptBrochure && (
                <div
                  id={brochureBannerId}
                  className="kg-brochure-login-banner"
                  role="status"
                  aria-live="polite"
                >
                  <div className="kg-brochure-login-copy">
                    <span className="kg-brochure-login-icon" aria-hidden="true">
                      <Lock size={14} />
                    </span>
                    <span className="kg-brochure-login-text">
                      <strong>Log in to download</strong>
                      <span className="kg-brochure-login-doc">
                        {' '}
                        &middot; {loginPromptBrochure.title}
                      </span>
                    </span>
                  </div>

                  <div className="kg-brochure-login-actions">
                    <Link to={loginHref} className="kg-brochure-login-cta">
                      Log in
                    </Link>
                    <Link to={registerHref} className="kg-brochure-login-signup">
                      Sign up
                    </Link>
                    <button
                      type="button"
                      className="kg-brochure-login-close"
                      aria-label="Close login prompt"
                      onClick={() => setLoginPromptBrochure(null)}
                    >
                      <X size={14} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}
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
            <KindergartenLink
              href={config.projectsSection.ctaHref}
              fallbackHref="/request-quote"
              className="kg-btn-dark"
            >
              {config.projectsSection.ctaLabel} <ArrowRight size={16} aria-hidden="true" />
            </KindergartenLink>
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
                    <KindergartenLink
                      key={project.id}
                      href={projectHref}
                      className="kg-project-card"
                      aria-roledescription="slide"
                      aria-label={slideLabel}
                    >
                      {cardBody}
                    </KindergartenLink>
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
            <KindergartenLink
              href={config.zonesSection.ctaHref}
              fallbackHref="/furniture"
              className="kg-circle-cta"
            >
              <span>{config.zonesSection.ctaLabel}</span>
              <span className="kg-circle-cta-ring" aria-hidden="true">
                <ArrowRight size={14} />
              </span>
            </KindergartenLink>
          </div>

          <div className="kg-zones-grid">
            {config.zonesSection.items.map((zone) => {
              const matchedSlug = matchZoneCategorySlug(zone, config.productsSection.categories);
              const safeZoneHref = safeHref(zone.href);
              return (
                <button
                  key={zone.id}
                  type="button"
                  className="kg-zone-card"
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
                >
                  <div className="kg-zone-photo-wrap">
                    <MediaImage
                      src={zone.image}
                      alt={`${zone.title} kindergarten learning zone`}
                      loading="lazy"
                    />
                    <svg
                      className="kg-zone-arch-notch"
                      viewBox="0 0 240 42"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M0 42 L0 36 Q120 -6 240 36 L240 42 Z"
                        fill="#ffffff"
                      />
                    </svg>
                  </div>
                  <div className="kg-zone-icon-badge">
                    <ZoneIcon icon={zone.icon} />
                  </div>
                  <span className="kg-zone-title">{zone.title}</span>
                </button>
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
            <KindergartenLink
              href={config.processSection.ctaHref}
              fallbackHref="/contact-us"
              className="kg-circle-cta"
            >
              <span>{config.processSection.ctaLabel}</span>
              <span className="kg-circle-cta-ring" aria-hidden="true">
                <ArrowRight size={14} />
              </span>
            </KindergartenLink>
          </div>

          <ol
            className="kg-process-steps"
            aria-label="Kindergarten design and installation process"
          >
            {config.processSection.steps.map((step, index) => (
              <li key={step.id} className="kg-process-step-item">
                <button
                  type="button"
                  className="kg-process-step-btn"
                  onClick={() =>
                    setDialogDetails({
                      badge: `Step 0${index + 1}`,
                      title: step.label,
                      description: step.description,
                      bullets: [],
                      actionHref: safeHref(config.processSection.ctaHref) || '/contact-us',
                      actionLabel: config.processSection.ctaLabel,
                    })
                  }
                >
                  <span className={`kg-process-circle kg-process-circle--${step.tone}`}>
                    <ProcessIcon tone={step.tone} />
                  </span>
                  <span className="kg-process-label">{step.label}</span>
                </button>
                {index < config.processSection.steps.length - 1 && (
                  <ArrowRight size={17} className="kg-process-connector" aria-hidden="true" />
                )}
              </li>
            ))}
          </ol>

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
      {activeTestimonial && (
        <section className="kg-split-section">
          <div className="kg-wrap kg-split-grid">
            <div>
              <p className="kg-eyebrow">{config.testimonialsSection.eyebrow}</p>
              <h2 className="kg-section-title">{config.testimonialsSection.title}</h2>
            </div>

            <div
              className="kg-testimonial-card"
              role="region"
              aria-roledescription="carousel"
              aria-label="Client testimonials"
            >
              <div aria-live="polite">
                <span className="kg-quote-mark" aria-hidden="true">
                  &ldquo;
                </span>
                <blockquote className="kg-quote-body">
                  <p className="kg-quote-text">&ldquo;{activeTestimonial.quote}&rdquo;</p>
                </blockquote>
                <p className="kg-quote-author">&mdash; {activeTestimonial.author}</p>
                {activeTestimonial.role && (
                  <p className="kg-quote-role">{activeTestimonial.role}</p>
                )}
              </div>

              <div className="kg-testimonial-avatar">
                {activeTestimonial.avatar ? (
                  <MediaImage
                    src={activeTestimonial.avatar}
                    alt={`Portrait of ${activeTestimonial.author}`}
                    loading="lazy"
                  />
                ) : (
                  <span aria-hidden="true">{activeTestimonial.initials}</span>
                )}
              </div>

              <div className="kg-testimonial-arrows">
                <button
                  type="button"
                  className="kg-ghost-arrow-btn"
                  aria-label="Previous testimonial"
                  disabled={testimonials.length <= 1}
                  onClick={() => cycleTestimonial(-1)}
                >
                  <ArrowLeft size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="kg-ghost-arrow-btn"
                  aria-label="Next testimonial"
                  disabled={testimonials.length <= 1}
                  onClick={() => cycleTestimonial(1)}
                >
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 7. Bottom CTA Banner */}
      <section id="contact" className="kg-cta-section">
        <div className="kg-cta-wave-bg">
          <div className="kg-cta-navy-hill">
            <h2 className="kg-cta-title">{config.bottomCta.title}</h2>
            <p className="kg-cta-sub">{config.bottomCta.subtitle}</p>
            <KindergartenLink
              href={config.bottomCta.buttonHref}
              fallbackHref="/contact-us"
              className="kg-btn-yellow"
            >
              {config.bottomCta.buttonLabel} <ArrowRight size={17} aria-hidden="true" />
            </KindergartenLink>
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

      {/* Native Accessible <dialog> for Zone / Process / Unlinked Project Details */}
      <dialog
        ref={dialogRef}
        className="kg-dialog"
        aria-labelledby={dialogTitleId}
        {...({ closedby: 'any' } as Record<string, string>)}
        onClose={() => {
          if (dialogDetails !== null) setDialogDetails(null);
        }}
        onCancel={(e) => {
          e.preventDefault();
          setDialogDetails(null);
        }}
        onPointerDown={(e) => {
          const dialog = dialogRef.current;
          pointerStartedOutsideRef.current = Boolean(
            dialog && isPointerOutsideDialog(e, dialog)
          );
        }}
        onPointerUp={(e) => {
          const dialog = dialogRef.current;
          if (
            dialog &&
            pointerStartedOutsideRef.current &&
            isPointerOutsideDialog(e, dialog)
          ) {
            setDialogDetails(null);
          }
          pointerStartedOutsideRef.current = false;
        }}
      >
        {dialogDetails && (
          <div className="kg-dialog-inner">
            <div className="kg-dialog-header">
              <div>
                <span className="kg-dialog-badge">{dialogDetails.badge}</span>
                <h2 id={dialogTitleId} className="kg-dialog-title">
                  {dialogDetails.title}
                </h2>
              </div>
              <button
                type="button"
                className="kg-dialog-close"
                aria-label="Close details"
                autoFocus
                onClick={() => setDialogDetails(null)}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <p className="kg-dialog-desc">{dialogDetails.description}</p>

            {dialogDetails.bullets.length > 0 && (
              <ul className="kg-dialog-list">
                {dialogDetails.bullets.map((bullet, idx) => (
                  <li key={idx}>{bullet}</li>
                ))}
              </ul>
            )}

            {(dialogDetails.categorySlugToActivate || dialogDetails.actionHref) && (
              <div className="kg-dialog-actions">
                {dialogDetails.categorySlugToActivate && (
                  <button
                    type="button"
                    className="kg-btn-yellow"
                    onClick={() =>
                      handleActivateCategoryFromDialog(dialogDetails.categorySlugToActivate!)
                    }
                  >
                    Explore Matching Products <ArrowRight size={16} aria-hidden="true" />
                  </button>
                )}
                {dialogDetails.actionHref && (
                  <KindergartenLink
                    href={dialogDetails.actionHref}
                    className="kg-btn-dark"
                    onClick={() => setDialogDetails(null)}
                  >
                    {dialogDetails.actionLabel || 'Learn More'}
                  </KindergartenLink>
                )}
              </div>
            )}
          </div>
        )}
      </dialog>
    </article>
  );
}
