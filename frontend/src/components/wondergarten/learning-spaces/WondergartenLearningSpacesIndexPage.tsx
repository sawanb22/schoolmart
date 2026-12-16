import { useId, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Pencil } from 'lucide-react';
import { isAdminSession } from '@/lib/auth-session';
import type { SiteContext } from '@/lib/site-routing';
import { useWondergartenNavigation } from '@/hooks/useWondergartenNavigation';
import { ActionButton, CtaBanner } from '../WondergartenActions';
import { FeatureCard } from '../WondergartenCards';
import {
  ResponsiveGrid,
  SectionBand,
  SectionHeading,
  SplitLayout,
  WondergartenShell,
} from '../WondergartenLayout';
import { WondergartenEmptyState } from '../WondergartenStates';
import {
  isLearningSpaceDestinationPublished,
  resolveLearningSpaceDestination,
  resolveLearningSpaceSiteContext,
  resolveLearningSpacesIndexConfig,
  resolveSafeAdminEditUrl,
  roomKeyToPath,
  type WgLearningSpacesIndexCard,
} from './learningSpacesConfig';
import { LearningSpaceMediaBox, SpaceActionLink } from './learningSpacesShared';
import './learningSpaces.css';

export interface WondergartenLearningSpacesIndexPageProps {
  page?: {
    id?: number;
    title: string;
    slug: string;
    template?: string | null;
    published?: boolean;
  };
  pageData?: Record<string, unknown> | null;
  adminEditUrl?: string;
  publishedPaths?: ReadonlySet<string>;
  siteContext?: SiteContext;
  isPreview?: boolean;
}

const ALL_CATEGORIES = 'All Spaces';

/**
 * Public Learning Spaces directory (`/learning-spaces`) showcasing the seven
 * homepage learning environments with category filtering, unpublished filtering,
 * missing-media fallbacks, and clean destination URLs.
 */
export function WondergartenLearningSpacesIndexPage({
  page,
  pageData,
  adminEditUrl,
  publishedPaths: publishedPathsProp,
  siteContext: siteContextProp,
  isPreview = false,
}: WondergartenLearningSpacesIndexPageProps) {
  const navState = useWondergartenNavigation();
  const [selectedCategory, setSelectedCategory] = useState<string>(ALL_CATEGORIES);

  const heroHeadingId = useId();
  const spacesHeadingId = useId();
  const integrationHeadingId = useId();

  const siteContext = useMemo(
    () => resolveLearningSpaceSiteContext(siteContextProp),
    [siteContextProp]
  );

  const effectivePublishedPaths =
    publishedPathsProp ?? navState.publishedPaths;

  const config = useMemo(
    () =>
      resolveLearningSpacesIndexConfig(pageData, {
        publishedPaths: effectivePublishedPaths,
        isPreview,
      }),
    [pageData, effectivePublishedPaths, isPreview]
  );

  const categories = useMemo(() => {
    const tags = Array.from(
      new Set(
        config.spacesSection.spaces
          .map((space) => space.categoryTag)
          .filter((tag): tag is string => Boolean(tag && tag.trim()))
      )
    );
    return [ALL_CATEGORIES, ...tags];
  }, [config.spacesSection.spaces]);

  const activeCategory = categories.includes(selectedCategory)
    ? selectedCategory
    : ALL_CATEGORIES;

  const filteredSpaces = useMemo<WgLearningSpacesIndexCard[]>(() => {
    if (activeCategory === ALL_CATEGORIES) {
      return config.spacesSection.spaces;
    }
    return config.spacesSection.spaces.filter((space) => space.categoryTag === activeCategory);
  }, [config.spacesSection.spaces, activeCategory]);

  const showAdminEdit = isAdminSession();
  const resolvedAdminEditUrl = resolveSafeAdminEditUrl(adminEditUrl, page?.id);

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

  return (
    <WondergartenShell className="wg-learning-spaces-index">
      {isPreview && (
        <div className="wg-container" style={{ paddingTop: '1rem' }}>
          <div className="wg-ls-preview-banner" role="status">
            <span>Preview mode active — unpublished learning spaces and draft actions remain visible here.</span>
          </div>
        </div>
      )}

      {config.hero.visible !== false && (
        <SectionBand
          id="ls-hero"
          surface="canvas"
          decorativeShape="sky-cloud"
          spacing="hero"
          ariaLabelledBy={heroHeadingId}
        >
          <div className="wg-ls-topbar">
            <nav aria-label="Breadcrumb" className="wg-ls-breadcrumb">
              <a href={resolveLearningSpaceDestination('/', siteContext)?.href ?? '/'} className="wg-ls-breadcrumb-link">
                Home
              </a>
              <span aria-hidden="true" className="wg-ls-breadcrumb-sep">
                /
              </span>
              <span className="wg-ls-breadcrumb-current" aria-current="page">
                Learning Spaces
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
                <span>Edit Spaces Index</span>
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
                  eyebrow={config.hero.heading.eyebrow}
                  showEyebrowLine
                  title={config.hero.heading.title}
                  accentWord={config.hero.heading.accentWord}
                  subtitle={config.hero.heading.subtitle}
                />

                {config.hero.highlights && config.hero.highlights.length > 0 && (
                  <ul className="wg-ls-hero-highlights">
                    {config.hero.highlights.map((highlight) => (
                      <li key={highlight} className="wg-ls-hero-highlight">
                        <CheckCircle2 size={15} aria-hidden="true" />
                        <span>{highlight}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="wg-ls-hero-actions">
                  <SpaceActionLink
                    link={config.hero.primaryCta}
                    variant="navy"
                    size="lg"
                    siteContext={siteContext}
                    publishedPaths={effectivePublishedPaths}
                    isPreview={isPreview}
                  />
                  <SpaceActionLink
                    link={config.hero.secondaryCta}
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
                src={config.hero.heroMedia.src}
                alt={config.hero.heroMedia.alt}
                frame="blob"
                aspect="hero-blob"
                priority
                emptyTitle="Learning spaces showcase image pending"
                emptyDescription="Upload an index hero photo in the CMS to feature your flagship preschool room."
              />
            </div>
          </SplitLayout>
        </SectionBand>
      )}

      {config.spacesSection.visible !== false && (
        <SectionBand id="spaces-catalog" surface="warm" ariaLabelledBy={spacesHeadingId}>
          <SectionHeading
            id={spacesHeadingId}
            as="h2"
            eyebrow={config.spacesSection.heading.eyebrow}
            title={config.spacesSection.heading.title}
            accentWord={config.spacesSection.heading.accentWord}
            subtitle={config.spacesSection.heading.subtitle}
          />

          {config.spacesSection.spaces.length > 0 && (
            <div className="wg-ls-filter-bar">
              <div className="wg-ls-filter-chips" role="group" aria-label="Filter learning spaces by focus area">
                {categories.map((category) => {
                  const isActive = category === activeCategory;
                  return (
                    <button
                      key={category}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setSelectedCategory(category)}
                      className={`wg-ls-filter-chip ${isActive ? 'wg-ls-filter-chip--active' : ''}`.trim()}
                    >
                      {category}
                    </button>
                  );
                })}
              </div>
              <p className="wg-ls-filter-count" aria-live="polite">
                Showing {filteredSpaces.length} of {config.spacesSection.spaces.length} spaces
              </p>
            </div>
          )}

          {filteredSpaces.length === 0 ? (
            <WondergartenEmptyState
              icon="architecture"
              title="No published learning spaces available"
              description={
                config.spacesSection.spaces.length > 0
                  ? config.spacesSection.emptyMessage || 'Try selecting All Spaces to inspect every room concept.'
                  : 'Learning space records are currently drafted or unpublished. Check back soon or request a tailored campus plan.'
              }
              primaryAction={
                config.spacesSection.spaces.length > 0 && activeCategory !== ALL_CATEGORIES
                  ? { label: 'Show All Spaces', onClick: () => setSelectedCategory(ALL_CATEGORIES) }
                  : {
                      label: 'Explore Design & Planning',
                      href: resolveLearningSpaceDestination('/design-planning', siteContext)?.href,
                    }
              }
              secondaryAction={{
                label: 'Request a Quote',
                href: resolveLearningSpaceDestination('/request-quote', siteContext)?.href,
              }}
            />
          ) : (
            <div className="wg-ls-spaces-grid">
              {filteredSpaces.map((space) => {
                const roomHref =
                  resolveLearningSpaceDestination(
                    space.href || roomKeyToPath(space.key),
                    siteContext
                  )?.href ?? roomKeyToPath(space.key);

                return (
                  <article key={space.id} className="wg-ls-room-card">
                    <div className="wg-ls-room-card-media">
                      <LearningSpaceMediaBox
                        src={space.image}
                        alt={space.alt || space.title}
                        frame="plain"
                        aspect="landscape"
                        compactEmpty
                        emptyTitle={`${space.title} photo unavailable`}
                        emptyDescription="Add a photograph for this learning space in the CMS."
                      />
                    </div>

                    <div className="wg-ls-room-card-body">
                      <div className="wg-ls-room-card-meta">
                        <span className="wg-ls-room-card-tag">{space.categoryTag}</span>
                        {space.ageRange && (
                          <span className="wg-ls-room-card-stat">{space.ageRange}</span>
                        )}
                        {space.footprint && (
                          <span className="wg-ls-room-card-stat">· {space.footprint}</span>
                        )}
                      </div>

                      <h3 className="wg-ls-room-card-title">{space.title}</h3>
                      {space.subtitle && (
                        <p className="wg-ls-room-card-copy">{space.subtitle}</p>
                      )}

                      {space.highlights && space.highlights.length > 0 && (
                        <ul className="wg-ls-room-card-highlights">
                          {space.highlights.slice(0, 3).map((point, idx) => (
                            <li key={`${space.id}-hl-${idx}`}>
                              <CheckCircle2 size={14} aria-hidden="true" />
                              <span>{point}</span>
                            </li>
                          ))}
                        </ul>
                      )}

                      <div className="wg-ls-room-card-footer">
                        <ActionButton
                          variant="navy"
                          size="sm"
                          href={roomHref}
                          icon={<ArrowRight size={15} />}
                          iconPosition="end"
                        >
                          Explore Space
                        </ActionButton>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </SectionBand>
      )}

      {config.planningIntegration.visible !== false && (
        <SectionBand id="planning-integration" surface="canvas" ariaLabelledBy={integrationHeadingId}>
          <SplitLayout
            ratio="sidebar-wide"
            intro={
              <div>
                <SectionHeading
                  id={integrationHeadingId}
                  as="h2"
                  eyebrow={config.planningIntegration.heading.eyebrow}
                  title={config.planningIntegration.heading.title}
                  accentWord={config.planningIntegration.heading.accentWord}
                  subtitle={config.planningIntegration.heading.subtitle}
                />
                {config.planningIntegration.cta && (
                  <div className="wg-ls-section-cta">
                    <SpaceActionLink
                      link={config.planningIntegration.cta}
                      siteContext={siteContext}
                      publishedPaths={effectivePublishedPaths}
                      isPreview={isPreview}
                      asCircleCta
                    />
                  </div>
                )}
              </div>
            }
          >
            <ResponsiveGrid columns={3} minItemWidth="210px" gap="md">
              {config.planningIntegration.pillars.map((pillar) => (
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
          </SplitLayout>
        </SectionBand>
      )}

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
    </WondergartenShell>
  );
}

export default WondergartenLearningSpacesIndexPage;
