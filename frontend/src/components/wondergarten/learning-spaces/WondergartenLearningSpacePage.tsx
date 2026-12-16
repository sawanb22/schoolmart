import { useId, useMemo, useState, type KeyboardEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Expand,
  Pencil,
} from 'lucide-react';
import { isAdminSession } from '@/lib/auth-session';
import type { SiteContext } from '@/lib/site-routing';
import { useWondergartenNavigation } from '@/hooks/useWondergartenNavigation';
import { ActionButton, CtaBanner, WondergartenLink } from '../WondergartenActions';
import { DetailDialog, FeatureCard, MediaCard } from '../WondergartenCards';
import {
  ResponsiveGrid,
  SectionBand,
  SectionHeading,
  SplitLayout,
  WondergartenShell,
} from '../WondergartenLayout';
import { ToneIconBadge, type WgIconKey } from '../WondergartenMedia';
import { WondergartenEmptyState } from '../WondergartenStates';
import {
  DEFAULT_LEARNING_SPACES_CATALOG,
  LEARNING_SPACES_BASE_PATH,
  extractRoomKeyFromSlugOrPath,
  isLearningSpaceDestinationPublished,
  isLearningSpacePublished,
  resolveLearningSpaceDestination,
  resolveLearningSpaceRoomConfig,
  resolveLearningSpaceSiteContext,
  resolveSafeAdminEditUrl,
  roomKeyToPath,
  type WgLearningSpaceRoomContract,
  type WgRoomProductItem,
} from './learningSpacesConfig';
import { LearningSpaceMediaBox, SpaceActionLink } from './learningSpacesShared';
import './learningSpaces.css';

export interface WondergartenLearningSpacePageProps {
  page?: {
    id?: number;
    title: string;
    slug: string;
    template?: string | null;
    published?: boolean;
  };
  pageData?: Record<string, unknown> | null;
  roomKey?: string;
  adminEditUrl?: string;
  publishedPaths?: ReadonlySet<string>;
  siteContext?: SiteContext;
  isPreview?: boolean;
  siblingSpaces?: readonly WgLearningSpaceRoomContract[];
}

interface RoomJumpTile {
  id: string;
  label: string;
  href: string;
  icon: WgIconKey;
  tone: 'sun' | 'sky' | 'mint' | 'lavender';
}

const ROOM_SECTION_TILES: readonly RoomJumpTile[] = [
  { id: 'jump-why', label: 'Why This Room Matters', href: '#why-it-matters', icon: 'curriculum', tone: 'sun' },
  { id: 'jump-explore', label: 'Explore the Room', href: '#explore-room', icon: 'creative', tone: 'sky' },
  { id: 'jump-plan', label: 'Room Planning', href: '#room-planning', icon: 'design', tone: 'mint' },
  { id: 'jump-products', label: 'Products in This Room', href: '#products-in-room', icon: 'furniture', tone: 'lavender' },
  { id: 'jump-activities', label: 'Activities & Experiences', href: '#activities-experiences', icon: 'play', tone: 'sun' },
];

/**
 * Reusable Learning Space Detail Template following Wireframe E.2
 * (`/learning-spaces/wonder-room` and `/learning-spaces/<key>`).
 */
export function WondergartenLearningSpacePage({
  page,
  pageData,
  roomKey,
  adminEditUrl,
  publishedPaths: publishedPathsProp,
  siteContext: siteContextProp,
  isPreview = false,
  siblingSpaces,
}: WondergartenLearningSpacePageProps) {
  const navState = useWondergartenNavigation();
  const [activeSlide, setActiveSlide] = useState(0);
  const [inspectProduct, setInspectProduct] = useState<WgRoomProductItem | null>(null);
  const [inspectGalleryOpen, setInspectGalleryOpen] = useState(false);

  const heroHeadingId = useId();
  const whyHeadingId = useId();
  const exploreHeadingId = useId();
  const planHeadingId = useId();
  const productsHeadingId = useId();
  const activitiesHeadingId = useId();
  const siblingsHeadingId = useId();

  const siteContext = useMemo(
    () => resolveLearningSpaceSiteContext(siteContextProp),
    [siteContextProp]
  );

  const effectivePublishedPaths =
    publishedPathsProp ?? navState.publishedPaths;

  const resolvedKey = roomKey || extractRoomKeyFromSlugOrPath(page?.slug);

  const config = useMemo(
    () =>
      resolveLearningSpaceRoomConfig(pageData, {
        roomKey: resolvedKey,
        publishedPaths: effectivePublishedPaths,
        isPreview,
        pagePublished: page?.published,
      }),
    [pageData, resolvedKey, effectivePublishedPaths, isPreview, page?.published]
  );

  const isPublished = isLearningSpacePublished(
    { key: config.key, published: config.published },
    publishedPathsProp,
    isPreview
  );

  const showAdminEdit = isAdminSession();
  const resolvedAdminEditUrl = resolveSafeAdminEditUrl(adminEditUrl, page?.id);

  const indexHref =
    resolveLearningSpaceDestination(LEARNING_SPACES_BASE_PATH, siteContext)?.href ??
    LEARNING_SPACES_BASE_PATH;
  const homeHref = resolveLearningSpaceDestination('/', siteContext)?.href ?? '/';
  const quoteHref =
    resolveLearningSpaceDestination('/request-quote', siteContext)?.href ?? '/request-quote';

  const visibleSiblingSpaces = useMemo(() => {
    const pool = siblingSpaces ?? DEFAULT_LEARNING_SPACES_CATALOG;
    return pool
      .filter((item) => item.key !== config.key)
      .filter((item) => isLearningSpacePublished(item, effectivePublishedPaths, isPreview))
      .slice(0, 6);
  }, [siblingSpaces, config.key, effectivePublishedPaths, isPreview]);

  const gallery = config.galleryAndPlan.gallery;
  const safeSlideIndex = gallery.length > 0 ? Math.min(activeSlide, gallery.length - 1) : 0;
  const currentSlide = gallery[safeSlideIndex] ?? null;

  const closingHref = useMemo(() => {
    if (!config.closingCta.cta.label.trim() || config.closingCta.cta.visible === false) {
      return null;
    }
    if (!isPreview && !isLearningSpaceDestinationPublished(config.closingCta.cta.href, effectivePublishedPaths)) {
      return null;
    }
    return (
      resolveLearningSpaceDestination(config.closingCta.cta.href, siteContext, {
        openInNewTab: config.closingCta.cta.openInNewTab,
      })?.href ?? null
    );
  }, [config.closingCta.cta, effectivePublishedPaths, isPreview, siteContext]);

  const handleThumbKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (gallery.length <= 1) return;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      setActiveSlide((index + 1) % gallery.length);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setActiveSlide((index - 1 + gallery.length) % gallery.length);
    } else if (event.key === 'Home') {
      event.preventDefault();
      setActiveSlide(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      setActiveSlide(gallery.length - 1);
    }
  };

  if (!isPublished) {
    const unpublishedTitle =
      config.roomOverview.heading.title.split('—')[0].trim() || 'Learning Space Unavailable';
    return (
      <WondergartenShell className="wg-learning-space-page wg-learning-space-page--unpublished">
        <SectionBand surface="canvas" spacing="hero" ariaLabelledBy={heroHeadingId}>
          <div className="wg-ls-topbar">
            <nav aria-label="Breadcrumb" className="wg-ls-breadcrumb">
              <a href={homeHref} className="wg-ls-breadcrumb-link">
                Home
              </a>
              <span aria-hidden="true" className="wg-ls-breadcrumb-sep">
                /
              </span>
              <a href={indexHref} className="wg-ls-breadcrumb-link">
                Learning Spaces
              </a>
              <span aria-hidden="true" className="wg-ls-breadcrumb-sep">
                /
              </span>
              <span className="wg-ls-breadcrumb-current" aria-current="page">
                {unpublishedTitle}
              </span>
            </nav>
          </div>

          <SectionHeading
            id={heroHeadingId}
            as="h1"
            eyebrow="Room Status"
            title={unpublishedTitle}
            subtitle="This learning space is currently unpublished."
          />

          <div style={{ marginTop: '1.5rem' }}>
            <WondergartenEmptyState
              icon="architecture"
              title="This learning space is not published yet"
              description="Our curriculum and architectural studio is updating this room profile. Explore published signature spaces or ask for a tailored layout briefing."
              primaryAction={{ label: 'Browse Learning Spaces', href: indexHref }}
              secondaryAction={{ label: 'Request Space Consultation', href: quoteHref }}
            />
          </div>
        </SectionBand>
      </WondergartenShell>
    );
  }

  const shortRoomName = config.roomOverview.heading.title.split('—')[0].trim();

  return (
    <WondergartenShell className="wg-learning-space-page">
      {isPreview && !config.published && (
        <div className="wg-container" style={{ paddingTop: '1rem' }}>
          <div className="wg-ls-preview-banner" role="status">
            <span>
              Draft preview — this room ({shortRoomName}) is currently unpublished on the public site.
            </span>
          </div>
        </div>
      )}

      {/* Hero + Wireframe E.2 5-Tile Anchor Strip */}
      <SectionBand
        id="room-hero"
        surface="canvas"
        decorativeShape="sky-cloud"
        spacing="hero"
        ariaLabelledBy={heroHeadingId}
      >
        <div className="wg-ls-topbar">
          <nav aria-label="Breadcrumb" className="wg-ls-breadcrumb">
            <WondergartenLink href={homeHref} className="wg-ls-breadcrumb-link">
              Home
            </WondergartenLink>
            <span aria-hidden="true" className="wg-ls-breadcrumb-sep">
              /
            </span>
            <WondergartenLink href={indexHref} className="wg-ls-breadcrumb-link">
              Learning Spaces
            </WondergartenLink>
            <span aria-hidden="true" className="wg-ls-breadcrumb-sep">
              /
            </span>
            <span className="wg-ls-breadcrumb-current" aria-current="page">
              {shortRoomName}
            </span>
          </nav>

          {showAdminEdit && resolvedAdminEditUrl && (
            <a
              href={resolvedAdminEditUrl}
              target="_blank"
              rel="noreferrer"
              className="wg-ls-admin-link"
            >
              <Pencil size={13} aria-hidden="true" />
              <span>Edit Learning Space</span>
            </a>
          )}
        </div>

        <SplitLayout
          ratio="hero"
          intro={
            <div>
              <SectionHeading
                id={heroHeadingId}
                as="h1"
                eyebrow={config.roomOverview.heading.eyebrow}
                showEyebrowLine
                title={config.roomOverview.heading.title}
                accentWord={config.roomOverview.heading.accentWord}
                subtitle={config.roomOverview.heading.subtitle}
              />

              {config.roomOverview.metrics.length > 0 && (
                <div className="wg-ls-metrics-bar" aria-label="Key room specifications">
                  {config.roomOverview.metrics.map((metric) => (
                    <div key={metric.id} className="wg-ls-metric-pill">
                      <ToneIconBadge icon={metric.icon} tone="sky" size="sm" shape="circle" />
                      <div>
                        <span className="wg-ls-metric-label">{metric.label}</span>
                        <span className="wg-ls-metric-value">{metric.value}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="wg-ls-hero-actions">
                <SpaceActionLink
                  link={config.roomOverview.primaryCta}
                  variant="navy"
                  size="lg"
                  siteContext={siteContext}
                  publishedPaths={effectivePublishedPaths}
                  isPreview={isPreview}
                />
                <SpaceActionLink
                  link={config.roomOverview.secondaryCta}
                  variant="yellow"
                  size="lg"
                  siteContext={siteContext}
                  publishedPaths={effectivePublishedPaths}
                  isPreview={isPreview}
                />
              </div>
            </div>
          }
        >
          <div className="wg-ls-hero-visual-wrap">
            <LearningSpaceMediaBox
              src={config.roomOverview.heroImage.src}
              alt={config.roomOverview.heroImage.alt || shortRoomName}
              frame="blob"
              aspect="hero-blob"
              priority
              emptyTitle={`${shortRoomName} hero visual pending`}
              emptyDescription="Upload a sunlit photograph of this room inside the CMS Overview panel."
              emptyIcon="architecture"
            />
          </div>
        </SplitLayout>

        <nav className="wg-ls-jump-nav" aria-label="Learning space sections">
          <div className="wg-ls-jump-grid">
            {ROOM_SECTION_TILES.map((tile) => (
              <a key={tile.id} href={tile.href} className="wg-ls-jump-card">
                <ToneIconBadge icon={tile.icon} tone={tile.tone} size="md" shape="circle" />
                <span className="wg-ls-jump-label">{tile.label}</span>
              </a>
            ))}
          </div>
        </nav>
      </SectionBand>

      {/* Section 1: Why This Room Matters */}
      {config.roomOverview.visible !== false && (
        <SectionBand id="why-it-matters" surface="warm" ariaLabelledBy={whyHeadingId}>
          <SplitLayout
            ratio="sidebar-wide"
            intro={
              <SectionHeading
                id={whyHeadingId}
                as="h2"
                eyebrow="Why This Room Matters"
                title="Developmental Purpose & Spatial Impact."
                accentWord="Impact"
                subtitle="Translating early-childhood pedagogy into safe, joyful architectural geometry."
              />
            }
          >
            {!config.roomOverview.purpose && config.roomOverview.outcomePillars.length === 0 ? (
              <WondergartenEmptyState
                icon="curriculum"
                title="Room purpose summary not added yet"
                description="Add a developmental purpose statement and outcome pillars inside the Room Overview section."
              />
            ) : (
              <div className="space-y-5">
                {config.roomOverview.purpose && (
                  <div className="wg-ls-purpose-card">
                    <p className="wg-ls-purpose-text">{config.roomOverview.purpose}</p>
                  </div>
                )}

                {config.roomOverview.outcomePillars.length > 0 && (
                  <ResponsiveGrid columns={2} minItemWidth="220px" gap="md">
                    {config.roomOverview.outcomePillars.map((pillar) => (
                      <FeatureCard
                        key={pillar.id}
                        variant="elevated"
                        title={pillar.title}
                        description={pillar.description}
                        icon={pillar.icon}
                        tone={pillar.tone}
                      />
                    ))}
                  </ResponsiveGrid>
                )}
              </div>
            )}
          </SplitLayout>
        </SectionBand>
      )}

      {/* Section 2: Explore the Room (Gallery) */}
      {config.galleryAndPlan.visible !== false && (
        <SectionBand id="explore-room" surface="canvas" ariaLabelledBy={exploreHeadingId}>
          <SectionHeading
            id={exploreHeadingId}
            as="h2"
            eyebrow={config.galleryAndPlan.galleryHeading.eyebrow}
            title={config.galleryAndPlan.galleryHeading.title}
            accentWord={config.galleryAndPlan.galleryHeading.accentWord}
            subtitle={config.galleryAndPlan.galleryHeading.subtitle}
          />

          {gallery.length === 0 ? (
            <div style={{ marginTop: '1.5rem' }}>
              <WondergartenEmptyState
                icon="creative"
                title="No room gallery views configured yet"
                description="Add room photographs inside the Room Gallery & Floor Plan panel in CMS to showcase interior corners."
                primaryAction={{ label: 'Plan This Space', href: quoteHref }}
              />
            </div>
          ) : (
            <div
              className="wg-ls-gallery-shell"
              role="region"
              aria-roledescription="carousel"
              aria-label={`${shortRoomName} photo gallery`}
            >
              <div className="wg-ls-gallery-stage">
                <LearningSpaceMediaBox
                  src={currentSlide?.src}
                  alt={currentSlide?.alt || `${shortRoomName} gallery view ${safeSlideIndex + 1}`}
                  frame="plain"
                  aspect="landscape"
                  emptyTitle="Gallery slide image unavailable"
                  emptyDescription={
                    currentSlide?.caption ||
                    'Add a valid image asset for this gallery slide inside the CMS editor.'
                  }
                />

                <div className="wg-ls-gallery-caption-bar">
                  <div className="wg-ls-gallery-meta" aria-live="polite">
                    {currentSlide?.zoneTag && (
                      <span className="wg-ls-gallery-tag">{currentSlide.zoneTag}</span>
                    )}
                    <p className="wg-ls-gallery-caption">
                      {currentSlide?.caption || currentSlide?.alt || `${shortRoomName} interior view`}
                    </p>
                  </div>

                  <div className="wg-ls-gallery-controls">
                    <span className="wg-ls-gallery-counter">
                      {safeSlideIndex + 1} / {gallery.length}
                    </span>
                    <button
                      type="button"
                      className="wg-ls-gallery-arrow"
                      aria-label="Previous room view"
                      disabled={gallery.length <= 1}
                      onClick={() =>
                        setActiveSlide((safeSlideIndex - 1 + gallery.length) % gallery.length)
                      }
                    >
                      <ArrowLeft size={16} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="wg-ls-gallery-arrow"
                      aria-label="Next room view"
                      disabled={gallery.length <= 1}
                      onClick={() => setActiveSlide((safeSlideIndex + 1) % gallery.length)}
                    >
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="wg-ls-gallery-arrow"
                      aria-label="View room image notes"
                      onClick={() => setInspectGalleryOpen(true)}
                    >
                      <Expand size={15} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>

              {gallery.length > 1 && (
                <div className="wg-ls-gallery-thumbs" role="group" aria-label="Room views">
                  {gallery.map((slide, idx) => {
                    const isActive = idx === safeSlideIndex;
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        aria-pressed={isActive}
                        aria-label={`View slide ${idx + 1}: ${slide.zoneTag || slide.caption || slide.alt}`}
                        onClick={() => setActiveSlide(idx)}
                        onKeyDown={(event) => handleThumbKeyDown(event, idx)}
                        className={`wg-ls-thumb-btn ${isActive ? 'wg-ls-thumb-btn--active' : ''}`.trim()}
                      >
                        <LearningSpaceMediaBox
                          src={slide.src}
                          alt={slide.alt || `Slide ${idx + 1}`}
                          frame="rounded"
                          aspect="landscape"
                          compactEmpty
                          emptyTitle={`View ${idx + 1}`}
                          emptyDescription="Image missing"
                        />
                        <span className="wg-ls-thumb-label">
                          {slide.zoneTag || slide.caption || `View ${idx + 1}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </SectionBand>
      )}

      {/* Section 3: Room Planning & Annotated Floor Plan */}
      {config.galleryAndPlan.visible !== false && (
        <SectionBand id="room-planning" surface="sky" ariaLabelledBy={planHeadingId}>
          <SectionHeading
            id={planHeadingId}
            as="h2"
            eyebrow={config.galleryAndPlan.planHeading.eyebrow}
            title={config.galleryAndPlan.planHeading.title}
            accentWord={config.galleryAndPlan.planHeading.accentWord}
            subtitle={config.galleryAndPlan.planHeading.subtitle}
          />

          <div style={{ marginTop: '1.75rem' }}>
            <SplitLayout
              ratio="even"
              intro={
                <div className="wg-ls-plan-frame">
                  <LearningSpaceMediaBox
                    src={config.galleryAndPlan.floorPlan.src}
                    alt={
                      config.galleryAndPlan.floorPlan.alt ||
                      `${shortRoomName} annotated architectural floor plan`
                    }
                    frame="plain"
                    aspect="auto"
                    emptyTitle="Annotated floor plan unavailable"
                    emptyDescription="Upload a 2D/3D schematic image in Room Gallery & Floor Plan or request a bespoke campus CAD drawing."
                    emptyIcon="design"
                  />
                </div>
              }
            >
              <div>
                {config.galleryAndPlan.floorPlanNotes && (
                  <div className="wg-ls-plan-notes">
                    <h3 className="wg-ls-plan-notes-heading">Architectural Layout Guidance</h3>
                    <p className="wg-ls-plan-notes-copy">{config.galleryAndPlan.floorPlanNotes}</p>
                  </div>
                )}

                {config.galleryAndPlan.spatialZones.length === 0 &&
                !config.galleryAndPlan.floorPlanNotes ? (
                  <WondergartenEmptyState
                    icon="design"
                    title="Spatial zone notes pending"
                    description="Add floor plan guidance and learning zones inside the CMS editor or request a site-specific architectural layout."
                    primaryAction={{ label: 'Request Custom Plan', href: quoteHref }}
                  />
                ) : (
                  <div className="wg-ls-zone-list">
                    {config.galleryAndPlan.spatialZones.map((zone) => (
                      <article key={zone.id} className="wg-ls-zone-card">
                        <ToneIconBadge
                          icon={zone.icon ?? 'design'}
                          tone={zone.tone ?? 'sky'}
                          size="md"
                          shape="circle"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="wg-ls-zone-head">
                            <h3 className="wg-ls-zone-title">{zone.title}</h3>
                            {zone.areaShare && (
                              <span className="wg-ls-zone-badge">{zone.areaShare}</span>
                            )}
                            {zone.capacityNote && (
                              <span className="wg-ls-room-card-stat">· {zone.capacityNote}</span>
                            )}
                          </div>
                          {zone.description && <p className="wg-ls-zone-desc">{zone.description}</p>}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </SplitLayout>
          </div>
        </SectionBand>
      )}

      {/* Section 4: Products in This Room (Related Inventory) */}
      {config.inventoryAndActivities.visible !== false && (
        <SectionBand id="products-in-room" surface="canvas" ariaLabelledBy={productsHeadingId}>
          <SectionHeading
            id={productsHeadingId}
            as="h2"
            eyebrow={config.inventoryAndActivities.productsHeading.eyebrow}
            title={config.inventoryAndActivities.productsHeading.title}
            accentWord={config.inventoryAndActivities.productsHeading.accentWord}
            subtitle={config.inventoryAndActivities.productsHeading.subtitle}
          />

          <div style={{ marginTop: '1.75rem' }}>
            {config.inventoryAndActivities.inventory.length === 0 ? (
              <WondergartenEmptyState
                icon="furniture"
                title="No furniture items linked to this room yet"
                description="Assign signature tables, shelves, or soft-play modules in CMS or browse the full early-years catalogue."
                primaryAction={{
                  label: 'Browse Full Furniture Catalogue',
                  href: resolveLearningSpaceDestination('/furniture', siteContext)?.href,
                }}
              />
            ) : (
              <ResponsiveGrid columns={4} minItemWidth="230px" gap="md">
                {config.inventoryAndActivities.inventory.map((product) => {
                  const cleanProductHref = product.href
                    ? resolveLearningSpaceDestination(product.href, siteContext)?.href
                    : undefined;
                  const metaLine = [product.dimensions, product.ageGroup]
                    .filter(Boolean)
                    .join(' · ');

                  return (
                    <MediaCard
                      key={product.id}
                      variant="product"
                      title={product.title}
                      badge={product.category}
                      code={product.code}
                      subtitle={metaLine || undefined}
                      summary={product.summary}
                      price={product.price}
                      image={product.image}
                      imageAlt={product.alt || product.title}
                      href={cleanProductHref}
                      onClick={cleanProductHref ? undefined : () => setInspectProduct(product)}
                    />
                  );
                })}
              </ResponsiveGrid>
            )}
          </div>
        </SectionBand>
      )}

      {/* Section 5: Activities & Experiences */}
      {config.inventoryAndActivities.visible !== false && (
        <SectionBand id="activities-experiences" surface="warm" ariaLabelledBy={activitiesHeadingId}>
          <SectionHeading
            id={activitiesHeadingId}
            as="h2"
            eyebrow={config.inventoryAndActivities.activitiesHeading.eyebrow}
            title={config.inventoryAndActivities.activitiesHeading.title}
            accentWord={config.inventoryAndActivities.activitiesHeading.accentWord}
            subtitle={config.inventoryAndActivities.activitiesHeading.subtitle}
          />

          {config.inventoryAndActivities.activities.length === 0 &&
          config.inventoryAndActivities.experiences.length === 0 ? (
            <div style={{ marginTop: '1.5rem' }}>
              <WondergartenEmptyState
                icon="play"
                title="Activities schedule not configured yet"
                description="Add hands-on classroom activities and learning experiences inside the CMS editor."
              />
            </div>
          ) : (
            <>
              {config.inventoryAndActivities.activities.length > 0 && (
                <div style={{ marginTop: '1.75rem' }}>
                  <ResponsiveGrid columns={2} minItemWidth="260px" gap="md">
                    {config.inventoryAndActivities.activities.map((activity) => (
                      <article key={activity.id} className="wg-ls-activity-card">
                        <div className="wg-ls-activity-top">
                          <span className="wg-ls-activity-domain">{activity.domain}</span>
                          <ToneIconBadge
                            icon={activity.icon ?? 'play'}
                            tone={activity.tone ?? 'mint'}
                            size="sm"
                            shape="circle"
                          />
                        </div>

                        <h3 className="wg-ls-activity-title">{activity.title}</h3>

                        {(activity.ageGroup || activity.format) && (
                          <div className="wg-ls-activity-meta">
                            {activity.ageGroup && <span>Age: {activity.ageGroup}</span>}
                            {activity.format && <span>Format: {activity.format}</span>}
                          </div>
                        )}

                        {activity.description && (
                          <p className="wg-ls-activity-desc">{activity.description}</p>
                        )}

                        {activity.outcomes && activity.outcomes.length > 0 && (
                          <ul className="wg-ls-activity-outcomes">
                            {activity.outcomes.map((outcome) => (
                              <li key={outcome}>{outcome}</li>
                            ))}
                          </ul>
                        )}
                      </article>
                    ))}
                  </ResponsiveGrid>
                </div>
              )}

              {config.inventoryAndActivities.experiences.length > 0 && (
                <div className="wg-ls-experiences-band">
                  <h3 className="wg-ls-experiences-title">Key Child Experiences Fostered</h3>
                  <ul className="wg-ls-experiences-list">
                    {config.inventoryAndActivities.experiences.map((exp, idx) => (
                      <li key={`exp-${idx}`}>
                        <CheckCircle2 size={16} aria-hidden="true" />
                        <span>{exp}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}

          <div className="wg-ls-section-cta">
            <SpaceActionLink
              link={config.inventoryAndActivities.cta}
              variant="navy"
              size="lg"
              siteContext={siteContext}
              publishedPaths={effectivePublishedPaths}
              isPreview={isPreview}
            />
            <ActionButton variant="outline" size="lg" href={indexHref}>
              Compare All Learning Spaces
            </ActionButton>
          </div>
        </SectionBand>
      )}

      {/* Sibling Published Learning Spaces Switcher */}
      {visibleSiblingSpaces.length > 0 && (
        <SectionBand id="other-learning-spaces" surface="canvas" ariaLabelledBy={siblingsHeadingId}>
          <SectionHeading
            id={siblingsHeadingId}
            as="h2"
            eyebrow="Explore More Rooms"
            title="Pair With Companion Learning Spaces."
            accentWord="Learning Spaces"
            subtitle="Combine specialty studios across your campus floor plate."
          />

          <div style={{ marginTop: '1.5rem' }}>
            <ResponsiveGrid columns={3} minItemWidth="230px" gap="md">
              {visibleSiblingSpaces.map((sibling) => {
                const siblingTitle = sibling.roomOverview.heading.title.split('—')[0].trim();
                const siblingHref =
                  resolveLearningSpaceDestination(roomKeyToPath(sibling.key), siteContext)?.href ??
                  roomKeyToPath(sibling.key);

                return (
                  <MediaCard
                    key={sibling.key}
                    variant="space"
                    title={siblingTitle}
                    badge={sibling.categoryTag}
                    subtitle={sibling.ageRange}
                    image={sibling.roomOverview.heroImage.src}
                    imageAlt={sibling.roomOverview.heroImage.alt || siblingTitle}
                    href={siblingHref}
                  />
                );
              })}
            </ResponsiveGrid>
          </div>
        </SectionBand>
      )}

      {/* Closing Consultation CTA Banner */}
      {config.closingCta.visible !== false && closingHref && (
        <SectionBand surface="warm" spacing="compact">
          <CtaBanner
            variant="navy-hill"
            eyebrow={config.closingCta.heading.eyebrow}
            title={config.closingCta.heading.title}
            subtitle={config.closingCta.heading.subtitle}
            primaryAction={{
              label: config.closingCta.cta.label,
              href: closingHref,
              openInNewTab: config.closingCta.cta.openInNewTab,
            }}
            image={config.closingCta.image?.src}
            imageAlt={config.closingCta.image?.alt}
          />
        </SectionBand>
      )}

      {/* Quick Product Details Modal (when product has no external/published route) */}
      <DetailDialog
        open={Boolean(inspectProduct)}
        onClose={() => setInspectProduct(null)}
        badge={inspectProduct?.category || inspectProduct?.code}
        title={inspectProduct?.title || ''}
        description={
          inspectProduct?.summary ||
          'Ask the design team for product details and available sizes.'
        }
        bullets={[
          ...(inspectProduct?.code ? [`SKU Code: ${inspectProduct.code}`] : []),
          ...(inspectProduct?.dimensions ? [`Dimensions: ${inspectProduct.dimensions}`] : []),
          ...(inspectProduct?.ageGroup ? [`Recommended Age: ${inspectProduct.ageGroup}`] : []),
        ]}
        secondaryAction={{
          label: 'Request Product Quote',
          href: quoteHref,
        }}
      />

      {/* Gallery Image Details Modal */}
      <DetailDialog
        open={inspectGalleryOpen && Boolean(currentSlide)}
        onClose={() => setInspectGalleryOpen(false)}
        badge={currentSlide?.zoneTag || shortRoomName}
        title={`${shortRoomName} — Spatial View ${safeSlideIndex + 1}`}
        description={
          currentSlide?.caption ||
          currentSlide?.alt ||
          'Child-centered architectural layout balancing natural light and supervised play zones.'
        }
        secondaryAction={{
          label: 'Plan This Room',
          href: quoteHref,
        }}
      />
    </WondergartenShell>
  );
}

export default WondergartenLearningSpacePage;
