import { useId, useMemo, useState, type ReactNode } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Pencil,
  Sparkles,
} from 'lucide-react';
import { isAdminSession } from '@/lib/auth-session';
import { cn } from '@/lib/utils';
import { resolveSite, type SiteContext } from '@/lib/site-routing';
import { useWondergartenNavigation } from '@/hooks/useWondergartenNavigation';
import {
  useWondergartenProjects,
  type WondergartenProject,
} from '@/hooks/useWondergartenProjects';
import { ActionButton, CircleLinkCta, WondergartenLink } from './WondergartenActions';
import {
  BeforeAfterShowcase,
  DetailDialog,
  FeatureCard,
  MediaCard,
  StepSequence,
} from './WondergartenCards';
import { SectionBand, SectionHeading, WondergartenShell } from './WondergartenLayout';
import { ToneIconBadge, WondergartenMedia } from './WondergartenMedia';
import { WondergartenLoadingState } from './WondergartenStates';
import {
  isHomepageDestinationPublished,
  mergeHomepageProjects,
  resolveHomepageDestination,
  resolveWgHomeConfig,
} from './homeConfig';
import type { WgFeatureItem, WgLinkField, WgShowcaseItem } from './contracts';
import './wondergarten.css';

export interface WondergartenHomePageProps {
  page?: {
    id?: number;
    title: string;
    slug: string;
    template?: string | null;
  };
  pageData?: Record<string, unknown> | null;
  adminEditUrl?: string;
  publishedPaths?: ReadonlySet<string>;
  siteContext?: SiteContext;
  liveProjects?: WondergartenProject[];
}

interface HomeDetailModalState {
  badge?: string;
  title: string;
  description: string;
  bullets?: string[];
  secondaryHref?: string | null;
  secondaryLabel?: string;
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
      window.location.pathname || '/'
    );
    return resolved.site === 'wondergarten' ? resolved : { ...resolved, site: 'wondergarten' };
  }
  return {
    site: 'wondergarten',
    mainOrigin: 'https://schoolmart.in',
    basename: '',
  };
}

interface HomeActionLinkProps {
  link?: WgLinkField | null;
  variant?: 'yellow' | 'navy' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  siteContext: SiteContext;
  publishedPaths?: ReadonlySet<string>;
  asCircleCta?: boolean;
  icon?: ReactNode;
  className?: string;
}

function HomeActionLink({
  link,
  variant = 'navy',
  size = 'md',
  siteContext,
  publishedPaths,
  asCircleCta = false,
  icon,
  className,
}: HomeActionLinkProps) {
  if (!link || link.visible === false || !link.label.trim()) {
    return null;
  }
  if (!isHomepageDestinationPublished(link.href, publishedPaths)) {
    return null;
  }
  const resolved = resolveHomepageDestination(link.href, siteContext, {
    openInNewTab: link.openInNewTab,
  });
  if (!resolved) {
    return null;
  }

  if (asCircleCta) {
    return (
      <CircleLinkCta
        label={link.label}
        href={resolved.href}
        openInNewTab={resolved.target === '_blank'}
        icon={icon}
        className={className}
      />
    );
  }

  return (
    <ActionButton
      variant={variant}
      size={size}
      href={resolved.href}
      openInNewTab={resolved.target === '_blank'}
      icon={icon ?? <ArrowRight size={16} />}
      iconPosition="end"
      className={className}
    >
      {link.label}
    </ActionButton>
  );
}

function resolveClickableDestination(
  rawHref: string | undefined,
  siteContext: SiteContext,
  publishedPaths?: ReadonlySet<string>
) {
  if (!rawHref || !isHomepageDestinationPublished(rawHref, publishedPaths)) {
    return null;
  }
  const destination = resolveHomepageDestination(rawHref, siteContext);
  return destination ? { href: destination.href, openInNewTab: destination.target === '_blank' } : null;
}

export function WondergartenHomePage({
  pageData,
  adminEditUrl,
  publishedPaths: publishedPathsProp,
  siteContext: siteContextProp,
  liveProjects: liveProjectsProp,
}: WondergartenHomePageProps) {
  const navState = useWondergartenNavigation();
  const projectsQuery = useWondergartenProjects();

  const publishedPaths = publishedPathsProp ?? navState.publishedPaths;
  const resolvedSiteContext = useMemo(
    () => resolveDefaultSiteContext(siteContextProp),
    [siteContextProp]
  );

  const effectivePageData = useMemo(() => {
    if (pageData && Object.keys(pageData).length > 0) {
      return pageData;
    }
    return navState.pageData as Record<string, unknown>;
  }, [pageData, navState.pageData]);

  const config = useMemo(
    () => resolveWgHomeConfig(effectivePageData, { publishedPaths }),
    [effectivePageData, publishedPaths]
  );

  const [heroSlideIndex, setHeroSlideIndex] = useState(0);
  const [detailModal, setDetailModal] = useState<HomeDetailModalState | null>(null);

  const heroHeadingId = useId();
  const solutionsHeadingId = useId();
  const roomsHeadingId = useId();
  const pedagogyHeadingId = useId();
  const furnitureHeadingId = useId();
  const techHeadingId = useId();
  const activityHeadingId = useId();
  const beforeAfterHeadingId = useId();
  const processHeadingId = useId();
  const ageHeadingId = useId();
  const projectsHeadingId = useId();
  const diffHeadingId = useId();
  const closingHeadingId = useId();

  const heroSlides = useMemo(() => {
    const slides = config.hero.heroSlides?.filter((slide) => Boolean(slide.src)) ?? [];
    return slides.length > 0 ? slides : [config.hero.heroMedia];
  }, [config.hero.heroMedia, config.hero.heroSlides]);

  const safeSlideIndex = heroSlideIndex % Math.max(1, heroSlides.length);
  const activeHeroSlide = heroSlides[safeSlideIndex] ?? config.hero.heroMedia;

  const liveProjectsList = liveProjectsProp ?? projectsQuery.projects;
  const showcaseProjects = useMemo(
    () => mergeHomepageProjects(liveProjectsList, config.ageGroupsProjects.projects),
    [liveProjectsList, config.ageGroupsProjects.projects]
  );

  const showBeforeAfter =
    config.beforeAfter.visible !== false && config.beforeAfter.items.length > 0;
  const showSetupProcess =
    config.setupProcess.visible !== false && config.setupProcess.steps.length > 0;

  const openFeatureModal = (item: WgFeatureItem, categoryBadge: string) => {
    setDetailModal({
      badge: categoryBadge,
      title: item.title,
      description:
        item.description ||
        `${item.title} crafted with Wondergarten architectural safety, child-scale ergonomics, and Montessori-friendly clarity.`,
      secondaryHref: resolveClickableDestination('/request-quote', resolvedSiteContext, publishedPaths)?.href,
      secondaryLabel: 'Plan Your Campus',
    });
  };

  const openShowcaseModal = (item: WgShowcaseItem, categoryBadge: string) => {
    setDetailModal({
      badge: item.location ? `${categoryBadge} · ${item.location}` : categoryBadge,
      title: item.title,
      description:
        item.subtitle ||
        `Explore how ${item.title} integrates daylight, child-height birch storage, and purposeful learning zones.`,
      bullets: item.highlights,
      secondaryHref: resolveClickableDestination('/request-quote', resolvedSiteContext, publishedPaths)?.href,
      secondaryLabel: 'Get a Free Consultation',
    });
  };

  return (
    <WondergartenShell as="div" surface="canvas" className="wg-home-page">
      {adminEditUrl && isAdminSession() && (
        <div className="wg-home-admin-bar">
          <div className="wg-container wg-home-admin-inner">
            <a
              href={adminEditUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="wg-home-admin-link"
            >
              <Pencil size={13} aria-hidden="true" />
              <span>Edit Homepage in CMS</span>
            </a>
          </div>
        </div>
      )}

      {/* 1. Hero Showcase */}
      {config.hero.visible !== false && (
        <SectionBand
          id="hero"
          surface="warm"
          decorativeShape="warm-glow"
          spacing="hero"
          ariaLabelledBy={heroHeadingId}
          className="wg-home-hero"
        >
          <div className="wg-home-hero-grid">
            <div className="wg-home-hero-copy">
              <SectionHeading
                id={heroHeadingId}
                as="h1"
                showEyebrowLine
                eyebrow={config.hero.heading.eyebrow}
                title={config.hero.heading.title}
                accentWord={config.hero.heading.title.replace(/\.$/, '').endsWith(config.hero.heading.accentWord ?? '') ? config.hero.heading.accentWord : undefined}
                subtitle={config.hero.heading.subtitle}
              />

              <div className="wg-home-hero-actions">
                <HomeActionLink
                  link={config.hero.primaryCta}
                  variant="navy"
                  size="lg"
                  siteContext={resolvedSiteContext}
                  publishedPaths={publishedPaths}
                />
                <HomeActionLink
                  link={config.hero.secondaryCta}
                  variant="yellow"
                  size="lg"
                  siteContext={resolvedSiteContext}
                  publishedPaths={publishedPaths}
                />
              </div>

              {config.hero.highlights && config.hero.highlights.length > 0 && (
                <ul className="wg-home-hero-pillars" aria-label="Wondergarten key standards">
                  {config.hero.highlights.map((highlight) => (
                    <li key={highlight} className="wg-home-hero-pillar">
                      <CheckCircle2 size={15} className="wg-home-hero-pillar-icon" aria-hidden="true" />
                      <span>{highlight}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="wg-home-hero-stage">
              <div className="wg-home-hero-orbit wg-home-hero-orbit--sky" aria-hidden="true" />
              <div className="wg-home-hero-orbit wg-home-hero-orbit--sun" aria-hidden="true" />
              <div className="wg-home-hero-frame">
                <WondergartenMedia
                  src={activeHeroSlide.src}
                  alt={activeHeroSlide.alt || config.hero.heading.title}
                  frame="plain"
                  aspect="landscape"
                  priority
                  imgClassName="wg-home-hero-img"
                />
                <div className="wg-home-hero-caption">
                  <ToneIconBadge icon="award" tone="sun" size="sm" />
                  <span>Ages 1.5 – 6 Years · Turnkey Studio Design</span>
                </div>
              </div>

              {heroSlides.length > 1 && (
                <nav className="wg-home-hero-dots" aria-label="Hero showcase views">
                  {heroSlides.map((slide, idx) => (
                    <button
                      key={`${slide.src}-${idx}`}
                      type="button"
                      className="wg-home-hero-dot"
                      aria-current={idx === safeSlideIndex ? 'true' : undefined}
                      aria-label={`View showcase visual ${idx + 1} of ${heroSlides.length}`}
                      onClick={() => setHeroSlideIndex(idx)}
                    />
                  ))}
                </nav>
              )}
            </div>
          </div>
        </SectionBand>
      )}

      {/* 2. Eight Solution Categories */}
      {config.solutionCategories.visible !== false && config.solutionCategories.items.length > 0 && (
        <SectionBand
          id="solutions"
          surface="white"
          ariaLabelledBy={solutionsHeadingId}
          className="wg-home-solutions"
        >
          <SectionHeading
            id={solutionsHeadingId}
            align="center"
            eyebrow={config.solutionCategories.heading.eyebrow}
            title={config.solutionCategories.heading.title}
            accentWord={config.solutionCategories.heading.accentWord}
            subtitle={config.solutionCategories.heading.subtitle}
          />

          <div className="wg-home-solutions-grid">
            {config.solutionCategories.items.map((item) => {
              const targetLink = resolveClickableDestination(
                item.href,
                resolvedSiteContext,
                publishedPaths
              );
              const inner = (
                <>
                  <div className="wg-home-solution-top">
                    <ToneIconBadge icon={item.icon ?? 'sparkles'} tone={item.tone ?? 'sky'} size="md" />
                    <span className="wg-home-solution-arrow" aria-hidden="true">
                      <ArrowRight size={15} />
                    </span>
                  </div>
                  <h3 className="wg-home-solution-title">{item.title}</h3>
                  {item.description && (
                    <p className="wg-home-solution-desc">{item.description}</p>
                  )}
                </>
              );

              if (targetLink) {
                return (
                  <WondergartenLink
                    key={item.id}
                    {...targetLink}
                    className="wg-home-solution-card wg-home-solution-card--interactive"
                  >
                    {inner}
                  </WondergartenLink>
                );
              }

              return (
                <button
                  key={item.id}
                  type="button"
                  className="wg-home-solution-card wg-home-solution-card--interactive wg-home-card-btn"
                  onClick={() => openFeatureModal(item, 'Solution Discipline')}
                >
                  {inner}
                </button>
              );
            })}
          </div>
        </SectionBand>
      )}

      {/* 3. Seven Featured Learning Rooms */}
      {config.featuredRooms.visible !== false && config.featuredRooms.items.length > 0 && (
        <SectionBand
          id="rooms"
          surface="warm"
          ariaLabelledBy={roomsHeadingId}
          className="wg-home-rooms"
        >
          <div className="wg-home-section-header-row">
            <SectionHeading
              id={roomsHeadingId}
              eyebrow={config.featuredRooms.heading.eyebrow}
              title={config.featuredRooms.heading.title}
              accentWord={config.featuredRooms.heading.accentWord}
              subtitle={config.featuredRooms.heading.subtitle}
            />
            <div className="wg-home-section-header-action">
              <HomeActionLink
                link={config.featuredRooms.cta}
                asCircleCta
                siteContext={resolvedSiteContext}
                publishedPaths={publishedPaths}
              />
            </div>
          </div>

          <div className="wg-home-rooms-grid">
            {config.featuredRooms.items.map((room) => {
              const roomLink = resolveClickableDestination(
                room.href,
                resolvedSiteContext,
                publishedPaths
              );
              const body = (
                <>
                  <div className="wg-home-room-media">
                    <WondergartenMedia
                      src={room.image}
                      alt={room.alt || room.title}
                      frame="plain"
                      aspect="card"
                    />
                    {room.badge && roomLink && (
                      <span className="wg-home-room-badge wg-tone-badge wg-tone-badge--sun">
                        {room.badge}
                      </span>
                    )}
                  </div>
                  <div className="wg-home-room-body">
                    <h3 className="wg-home-room-title">{room.title}</h3>
                    {room.subtitle && <p className="wg-home-room-subtitle">{room.subtitle}</p>}
                  </div>
                </>
              );

              if (roomLink) {
                return (
                  <WondergartenLink
                    key={room.id}
                    {...roomLink}
                    className="wg-home-room-card wg-home-room-card--interactive"
                  >
                    {body}
                  </WondergartenLink>
                );
              }

              return (
                <button
                  key={room.id}
                  type="button"
                  className="wg-home-room-card wg-home-room-card--interactive wg-home-card-btn"
                  onClick={() => openShowcaseModal(room, 'Signature Learning Space')}
                >
                  {body}
                </button>
              );
            })}
          </div>
        </SectionBand>
      )}

      {/* 4. Teaching Approaches & Learning Sequence */}
      {config.teachingApproaches.visible !== false && (
        <SectionBand
          id="pedagogy"
          surface="sky"
          decorativeShape="sky-cloud"
          ariaLabelledBy={pedagogyHeadingId}
          className="wg-home-pedagogy"
        >
          <SectionHeading
            id={pedagogyHeadingId}
            align="center"
            eyebrow={config.teachingApproaches.heading.eyebrow}
            title={config.teachingApproaches.heading.title}
            accentWord={config.teachingApproaches.heading.accentWord}
            subtitle={config.teachingApproaches.heading.subtitle}
          />

          {config.teachingApproaches.items.length > 0 && (
            <div className="wg-home-pedagogy-grid">
              {config.teachingApproaches.items.map((item) => {
                const approachLink = resolveClickableDestination(
                  item.href,
                  resolvedSiteContext,
                  publishedPaths
                );
                return (
                  <FeatureCard
                    key={item.id}
                    variant="elevated"
                    title={item.title}
                    description={item.description}
                    icon={item.icon ?? 'curriculum'}
                    tone={item.tone ?? 'sky'}
                    {...approachLink}
                    className="wg-home-pedagogy-card"
                  />
                );
              })}
            </div>
          )}

          {config.teachingApproaches.sequenceSteps.length > 0 && (
            <div className="wg-home-sequence-panel">
              {config.teachingApproaches.sequenceTitle && (
                <p className="wg-home-sequence-kicker">
                  {config.teachingApproaches.sequenceTitle}
                </p>
              )}
              <ol className="wg-home-sequence-flow" aria-label="Learning space progression">
                {config.teachingApproaches.sequenceSteps.map((step, index) => (
                  <li key={step.id} className="wg-home-sequence-node">
                    <div className={cn('wg-home-sequence-pill', `wg-tone-badge--${step.tone || 'sky'}`)}>
                      <span className="wg-home-sequence-num">
                        {String(step.stepNumber ?? index + 1).padStart(2, '0')}
                      </span>
                      <span className="wg-home-sequence-label">{step.label}</span>
                    </div>
                    {index < config.teachingApproaches.sequenceSteps.length - 1 && (
                      <ArrowRight
                        size={15}
                        className="wg-home-sequence-arrow"
                        aria-hidden="true"
                      />
                    )}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </SectionBand>
      )}

      {/* 5A. Ergonomic Furniture System */}
      {config.furnitureTechActivity.visible !== false &&
        config.furnitureTechActivity.furnitureItems.length > 0 && (
          <SectionBand
            id="furniture"
            surface="white"
            ariaLabelledBy={furnitureHeadingId}
            className="wg-home-furniture"
          >
            <div className="wg-home-section-header-row">
              <SectionHeading
                id={furnitureHeadingId}
                eyebrow={config.furnitureTechActivity.heading.eyebrow}
                title={config.furnitureTechActivity.heading.title}
                accentWord={config.furnitureTechActivity.heading.accentWord}
                subtitle={config.furnitureTechActivity.heading.subtitle}
              />
              <div className="wg-home-section-header-action">
                <HomeActionLink
                  link={config.furnitureTechActivity.furnitureCta}
                  variant="outline"
                  siteContext={resolvedSiteContext}
                  publishedPaths={publishedPaths}
                />
              </div>
            </div>

            <div className="wg-home-furniture-grid">
              {config.furnitureTechActivity.furnitureItems.map((item) => {
                const furnLink = resolveClickableDestination(
                  item.href,
                  resolvedSiteContext,
                  publishedPaths
                );
                const inner = (
                  <>
                    <ToneIconBadge icon={item.icon ?? 'furniture'} tone={item.tone ?? 'sun'} size="md" />
                    <span className="wg-home-furniture-title">{item.title}</span>
                    <ArrowRight size={15} className="wg-home-furniture-arrow" aria-hidden="true" />
                  </>
                );

                if (furnLink) {
                  return (
                    <WondergartenLink key={item.id} {...furnLink} className="wg-home-furniture-tile">
                      {inner}
                    </WondergartenLink>
                  );
                }

                return (
                  <button
                    key={item.id}
                    type="button"
                    className="wg-home-furniture-tile wg-home-card-btn"
                    onClick={() => openFeatureModal(item, 'Kindergarten Furniture')}
                  >
                    {inner}
                  </button>
                );
              })}
            </div>
          </SectionBand>
        )}

      {/* 5B. Smart Technology & Experiential Activity Groups */}
      {config.furnitureTechActivity.visible !== false &&
        (config.furnitureTechActivity.techItems.length > 0 ||
          config.furnitureTechActivity.activityItems.length > 0) && (
          <SectionBand
            id="technology"
            surface="warm"
            ariaLabelledBy={techHeadingId}
            className="wg-home-tech-activity"
          >
            <div className="wg-home-tech-activity-grid">
              {/* Left: Smart Early Learning Tech */}
              <div className="wg-home-eco-card">
                {config.furnitureTechActivity.techHeading && (
                  <SectionHeading
                    id={techHeadingId}
                    eyebrow={config.furnitureTechActivity.techHeading.eyebrow}
                    title={config.furnitureTechActivity.techHeading.title}
                    accentWord={config.furnitureTechActivity.techHeading.accentWord}
                    subtitle={config.furnitureTechActivity.techHeading.subtitle}
                  />
                )}

                {config.furnitureTechActivity.techMedia?.src && (
                  <div className="wg-home-eco-media">
                    <WondergartenMedia
                      src={config.furnitureTechActivity.techMedia.src}
                      alt={
                        config.furnitureTechActivity.techMedia.alt ||
                        'Interactive kindergarten classroom technology'
                      }
                      frame="rounded"
                      aspect="landscape"
                    />
                  </div>
                )}

                <ul className="wg-home-tech-list">
                  {config.furnitureTechActivity.techItems.map((techItem) => (
                    <li key={techItem.id} className="wg-home-tech-item">
                      <ToneIconBadge
                        icon={techItem.icon ?? 'tech'}
                        tone={techItem.tone ?? 'sky'}
                        size="sm"
                      />
                      <span>{techItem.title}</span>
                    </li>
                  ))}
                </ul>

                <div className="wg-home-eco-action">
                  <HomeActionLink
                    link={config.furnitureTechActivity.techCta}
                    asCircleCta
                    siteContext={resolvedSiteContext}
                    publishedPaths={publishedPaths}
                  />
                </div>
              </div>

              {/* Right: Experiential Activity Groups */}
              <div id="activities" className="wg-home-eco-card">
                {config.furnitureTechActivity.activityHeading && (
                  <SectionHeading
                    id={activityHeadingId}
                    eyebrow={config.furnitureTechActivity.activityHeading.eyebrow}
                    title={config.furnitureTechActivity.activityHeading.title}
                    accentWord={config.furnitureTechActivity.activityHeading.accentWord}
                    subtitle={config.furnitureTechActivity.activityHeading.subtitle}
                  />
                )}

                <div className="wg-home-activity-grid">
                  {config.furnitureTechActivity.activityItems.map((activity) => {
                    const actLink = resolveClickableDestination(
                      activity.href,
                      resolvedSiteContext,
                      publishedPaths
                    );
                    const inner = (
                      <>
                        <ToneIconBadge
                          icon={activity.icon ?? 'discovery'}
                          tone={activity.tone ?? 'mint'}
                          size="md"
                        />
                        <span className="wg-home-activity-title">{activity.title}</span>
                      </>
                    );

                    if (actLink) {
                      return (
                        <WondergartenLink key={activity.id} {...actLink} className="wg-home-activity-tile">
                          {inner}
                        </WondergartenLink>
                      );
                    }

                    return (
                      <div key={activity.id} className="wg-home-activity-tile">
                        {inner}
                      </div>
                    );
                  })}
                </div>

                <div className="wg-home-eco-action">
                  <HomeActionLink
                    link={config.furnitureTechActivity.activityCta}
                    asCircleCta
                    siteContext={resolvedSiteContext}
                    publishedPaths={publishedPaths}
                  />
                </div>
              </div>
            </div>
          </SectionBand>
        )}

      {/* 6. Before & After Transformation + Turnkey Setup Process */}
      {(showBeforeAfter || showSetupProcess) && (
        <SectionBand
          id={showBeforeAfter ? 'transformations' : 'process'}
          surface="white"
          ariaLabelledBy={showBeforeAfter ? beforeAfterHeadingId : processHeadingId}
          className="wg-home-transform-process"
        >
          <div
            className={cn(
              'wg-home-transform-grid',
              (!showBeforeAfter || !showSetupProcess) && 'wg-home-transform-grid--single'
            )}
          >
            {showBeforeAfter && (
              <div className="wg-home-transform-col">
                <SectionHeading
                  id={beforeAfterHeadingId}
                  eyebrow={config.beforeAfter.heading.eyebrow}
                  title={config.beforeAfter.heading.title}
                  accentWord={config.beforeAfter.heading.accentWord}
                  subtitle={config.beforeAfter.heading.subtitle}
                />
                <div className="wg-home-transform-stack">
                  {config.beforeAfter.items.map((pair, idx) => (
                    <BeforeAfterShowcase
                      key={pair.id || `ba-${idx}`}
                      beforeLabel="Before"
                      afterLabel="After"
                      beforeImage={pair.beforeImage}
                      beforeAlt={pair.beforeAlt}
                      afterImage={pair.afterImage}
                      afterAlt={pair.afterAlt}
                      caption={pair.caption || pair.label}
                      mode="toggle"
                    />
                  ))}
                </div>
              </div>
            )}

            {showSetupProcess && (
              <div id={showBeforeAfter ? 'process' : undefined} className="wg-home-process-col">
                <SectionHeading
                  id={processHeadingId}
                  eyebrow={config.setupProcess.heading.eyebrow}
                  title={config.setupProcess.heading.title}
                  accentWord={config.setupProcess.heading.accentWord}
                  subtitle={config.setupProcess.heading.subtitle}
                />
                <div className="wg-home-process-steps">
                  <StepSequence
                    steps={config.setupProcess.steps}
                    variant="numbered-grid"
                    ariaLabel="Eight-step turnkey setup process"
                  />
                </div>
                <div className="wg-home-process-cta">
                  <HomeActionLink
                    link={config.setupProcess.cta}
                    asCircleCta
                    siteContext={resolvedSiteContext}
                    publishedPaths={publishedPaths}
                  />
                </div>
              </div>
            )}
          </div>
        </SectionBand>
      )}

      {/* 7A. Age-Wise Learning Solutions */}
      {config.ageGroupsProjects.visible !== false &&
        config.ageGroupsProjects.ageGroups.length > 0 && (
          <SectionBand
            id="age-groups"
            surface="warm"
            ariaLabelledBy={ageHeadingId}
            className="wg-home-ages"
          >
            <SectionHeading
              id={ageHeadingId}
              align="center"
              eyebrow={config.ageGroupsProjects.heading.eyebrow}
              title={config.ageGroupsProjects.heading.title}
              accentWord={config.ageGroupsProjects.heading.accentWord}
              subtitle={config.ageGroupsProjects.heading.subtitle}
            />

            <div className="wg-home-ages-grid">
              {config.ageGroupsProjects.ageGroups.map((stage) => {
                const stageLink = resolveClickableDestination(
                  stage.href,
                  resolvedSiteContext,
                  publishedPaths
                );
                return (
                  <FeatureCard
                    key={stage.id}
                    variant="elevated"
                    title={stage.title}
                    description={stage.description}
                    icon={stage.icon ?? 'age'}
                    tone={stage.tone ?? 'sun'}
                    {...stageLink}
                    onClick={
                      stageLink
                        ? undefined
                        : () => openFeatureModal(stage, 'Age-Wise Learning Environment')
                    }
                    className="wg-home-age-card"
                  />
                );
              })}
            </div>
          </SectionBand>
        )}

      {/* 7B. Completed Campus Projects Showcase */}
      {config.ageGroupsProjects.visible !== false && (
        <SectionBand
          id="projects"
          surface="white"
          ariaLabelledBy={projectsHeadingId}
          className="wg-home-projects"
        >
          <div className="wg-home-section-header-row">
            <SectionHeading
              id={projectsHeadingId}
              eyebrow={config.ageGroupsProjects.projectsHeading?.eyebrow ?? 'Schoolmart'}
              title={config.ageGroupsProjects.projectsHeading?.title ?? 'Our Projects.'}
              accentWord={config.ageGroupsProjects.projectsHeading?.accentWord ?? 'Projects'}
              subtitle={config.ageGroupsProjects.projectsHeading?.subtitle}
            />
            <div className="wg-home-section-header-action">
              <HomeActionLink
                link={config.ageGroupsProjects.cta}
                variant="navy"
                siteContext={resolvedSiteContext}
                publishedPaths={publishedPaths}
              />
            </div>
          </div>

          {projectsQuery.isLoading && showcaseProjects.length === 0 ? (
            <WondergartenLoadingState count={4} variant="cards" statusLabel="Loading campus projects" />
          ) : (
            <div className="wg-home-projects-grid">
              {showcaseProjects.map((project) => {
                const projectLink = resolveClickableDestination(
                  project.href,
                  resolvedSiteContext,
                  publishedPaths
                );

                return (
                  <MediaCard
                    key={project.id}
                    variant="project"
                    title={project.title}
                    subtitle={project.subtitle}
                    location={project.location}
                    image={project.image}
                    imageAlt={project.alt || project.title}
                    {...projectLink}
                    onClick={
                      projectLink
                        ? undefined
                        : () => openShowcaseModal(project, 'Completed Campus')
                    }
                    className="wg-home-project-card"
                  />
                );
              })}
            </div>
          )}
        </SectionBand>
      )}

      {/* 8A. Why Wondergarten? Differentiators */}
      {config.differentiatorsCta.visible !== false &&
        config.differentiatorsCta.differentiators.length > 0 && (
          <SectionBand
            id="differentiators"
            surface="sky"
            ariaLabelledBy={diffHeadingId}
            className="wg-home-diff"
          >
            <SectionHeading
              id={diffHeadingId}
              align="center"
              eyebrow={config.differentiatorsCta.heading.eyebrow}
              title={config.differentiatorsCta.heading.title}
              accentWord={config.differentiatorsCta.heading.accentWord}
              subtitle={config.differentiatorsCta.heading.subtitle}
            />

            <div className="wg-home-diff-grid">
              {config.differentiatorsCta.differentiators.map((diff) => (
                <article key={diff.id} className="wg-home-diff-card">
                  <ToneIconBadge icon={diff.icon ?? 'award'} tone={diff.tone ?? 'sun'} size="md" />
                  <h3 className="wg-home-diff-title">{diff.title}</h3>
                  {diff.description && <p className="wg-home-diff-desc">{diff.description}</p>}
                </article>
              ))}
            </div>
          </SectionBand>
        )}

      {/* 8B. Closing Consultation Banner */}
      {config.differentiatorsCta.visible !== false && (
        <SectionBand
          id="consultation"
          surface="white"
          spacing="compact"
          ariaLabelledBy={closingHeadingId}
          className="wg-home-closing-band"
        >
          <div className="wg-home-closing-card">
            <div className="wg-home-closing-glow" aria-hidden="true" />
            <div className="wg-home-closing-copy">
              {config.differentiatorsCta.closingHeading.eyebrow && (
                <p className="wg-home-closing-eyebrow">
                  <Sparkles size={14} aria-hidden="true" />
                  <span>{config.differentiatorsCta.closingHeading.eyebrow}</span>
                </p>
              )}
              <h2 id={closingHeadingId} className="wg-home-closing-title">
                {config.differentiatorsCta.closingHeading.title}
              </h2>
              {config.differentiatorsCta.closingHeading.subtitle && (
                <p className="wg-home-closing-subtitle">
                  {config.differentiatorsCta.closingHeading.subtitle}
                </p>
              )}
              <div className="wg-home-closing-actions">
                <HomeActionLink
                  link={config.differentiatorsCta.closingCta}
                  variant="yellow"
                  size="lg"
                  siteContext={resolvedSiteContext}
                  publishedPaths={publishedPaths}
                />
              </div>
            </div>

            {config.differentiatorsCta.closingImage?.src && (
              <div className="wg-home-closing-media">
                <WondergartenMedia
                  src={config.differentiatorsCta.closingImage.src}
                  alt={
                    config.differentiatorsCta.closingImage.alt ||
                    config.differentiatorsCta.closingHeading.title
                  }
                  frame="rounded"
                  aspect="landscape"
                />
              </div>
            )}
          </div>
        </SectionBand>
      )}

      {/* Accessible Detail Dialog for showcase items whose dedicated sub-pages are not yet published */}
      <DetailDialog
        open={Boolean(detailModal)}
        onClose={() => setDetailModal(null)}
        badge={detailModal?.badge}
        title={detailModal?.title ?? ''}
        description={detailModal?.description ?? ''}
        bullets={detailModal?.bullets}
        secondaryAction={
          detailModal?.secondaryHref && detailModal?.secondaryLabel
            ? { label: detailModal.secondaryLabel, href: detailModal.secondaryHref }
            : undefined
        }
      />
    </WondergartenShell>
  );
}

export default WondergartenHomePage;
