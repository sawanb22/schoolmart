import { useId } from 'react';
import { ArrowRight, Building2, Camera, MapPin } from 'lucide-react';
import { ActionButton } from './WondergartenActions';
import { SectionBand, SectionHeading, WondergartenShell } from './WondergartenLayout';
import {
  WondergartenEmptyState,
  WondergartenErrorState,
  WondergartenLoadingState,
} from './WondergartenStates';
import { ProjectsMediaBox } from './ProjectsMediaBox';
import {
  PROJECTS_ROUTE_PATH,
  resolvePublishedProjectsHref,
  type ProjectsPageConfig,
  type ResolvedProjectEntry,
} from './projectsConfig';
import './projects.css';

export const ALL_PROJECT_CATEGORIES = 'All Projects';

export interface ProjectsViewProps {
  config: ProjectsPageConfig;
  projects: readonly ResolvedProjectEntry[];
  totalPublishedCount: number;
  categories: readonly string[];
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  projectsLoading?: boolean;
  projectsError?: boolean;
  onRetryProjects?: () => void;
  onConsult?: (projectTitle?: string, projectLocation?: string) => void;
  publishedPaths?: ReadonlySet<string>;
  isPreview?: boolean;
}

export function ProjectsView({
  config,
  projects,
  totalPublishedCount,
  categories,
  selectedCategory,
  onSelectCategory,
  projectsLoading = false,
  projectsError = false,
  onRetryProjects,
  onConsult,
  publishedPaths,
  isPreview = false,
}: ProjectsViewProps) {
  const heroHeadingId = useId();
  const galleryHeadingId = useId();
  const consultHeadingId = useId();

  const { hero, gallerySection, consultationSection } = config;
  const hasHeroImage = Boolean(hero.heroImage?.src?.trim());
  const designPlanningHref = resolvePublishedProjectsHref(
    '/design-planning',
    publishedPaths,
    isPreview
  );

  return (
    <WondergartenShell as="article" skipTargetId="wg-projects-gallery">
      {isPreview ? (
        <div className="wg-container pt-4">
          <div className="wg-proj-preview-banner" role="status">
            Preview mode active — unpublished case studies show with a Draft badge and outbound quote redirects are disabled.
          </div>
        </div>
      ) : null}

      <section className="wg-proj-hero wg-section wg-section--hero" aria-labelledby={heroHeadingId}>
        <div className="wg-container">
          <div className={`wg-proj-hero-grid ${hasHeroImage ? 'wg-proj-hero-grid--with-media' : ''}`}>
            <div className="min-w-0">
              {hero.eyebrow.trim() ? (
                <p className="wg-proj-eyebrow-pill">{hero.eyebrow}</p>
              ) : null}

              <h1 id={heroHeadingId} className="wg-proj-title">
                {hero.title}
              </h1>

              {hero.subtitle.trim() ? (
                <p className="wg-proj-subtitle">{hero.subtitle}</p>
              ) : null}

              <div className="wg-proj-hero-actions">
                <ActionButton variant="navy" href="#wg-projects-gallery">
                  Browse Projects
                </ActionButton>
                {hero.primaryCta.visible !== false ? (
                  <ActionButton
                    variant="yellow"
                    disabled={!onConsult}
                    onClick={() => onConsult?.()}
                    icon={<ArrowRight size={16} />}
                    iconPosition="end"
                  >
                    {hero.primaryCta.label.trim() || 'Discuss Your Campus Brief'}
                  </ActionButton>
                ) : null}
              </div>
            </div>

            {hasHeroImage ? (
              <div className="wg-proj-hero-frame min-w-0">
                <ProjectsMediaBox
                  src={hero.heroImage.src}
                  alt={hero.heroImage.alt || hero.title}
                  aspect="hero"
                  priority
                  missingTitle="Showcase image pending"
                  missingDescription="Upload a portfolio hero photograph in the CMS editor."
                />
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {gallerySection.visible !== false ? (
        <SectionBand
          id="wg-projects-gallery"
          surface="warm"
          ariaLabelledBy={galleryHeadingId}
          className="scroll-mt-24"
        >
          <SectionHeading
            id={galleryHeadingId}
            as="h2"
            eyebrow={gallerySection.heading.eyebrow}
            title={gallerySection.heading.title}
            accentWord={gallerySection.heading.accentWord}
            subtitle={gallerySection.heading.subtitle}
          />

          {gallerySection.showCategoryFilters && categories.length > 1 ? (
            <div className="wg-proj-filter-bar">
              <div
                className="wg-proj-filter-chips"
                role="group"
                aria-label="Filter projects by category"
              >
                {categories.map((category) => {
                  const isActive = category === selectedCategory;
                  return (
                    <button
                      key={category}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => onSelectCategory(category)}
                      className="wg-proj-filter-chip"
                    >
                      {category}
                    </button>
                  );
                })}
              </div>
              <p className="wg-proj-filter-count" aria-live="polite">
                Showing {projects.length} of {totalPublishedCount}{' '}
                {totalPublishedCount === 1 ? 'project' : 'projects'}
              </p>
            </div>
          ) : null}

          {projectsError && projects.length === 0 ? (
            <div className="mt-6">
              <WondergartenErrorState
                title="Unable to load published projects right now"
                message="Please try refreshing the portfolio list or contact our planning team directly."
                onRetry={onRetryProjects}
                fallbackAction={
                  designPlanningHref
                    ? { label: 'Explore Design & Planning', href: designPlanningHref }
                    : undefined
                }
              />
            </div>
          ) : projectsLoading && projects.length === 0 ? (
            <WondergartenLoadingState
              count={3}
              variant="cards"
              statusLabel="Loading published campus projects"
              className="mt-6"
            />
          ) : projects.length === 0 ? (
            <div className="mt-6">
              <WondergartenEmptyState
                icon="architecture"
                title={
                  totalPublishedCount > 0
                    ? 'No published projects in this category'
                    : 'No published projects available yet'
                }
                description={
                  totalPublishedCount > 0
                    ? gallerySection.emptyMessage
                    : 'Approved campus case studies are currently drafted or unpublished. Request a consultation for relevant portfolio references.'
                }
                primaryAction={
                  totalPublishedCount > 0 && selectedCategory !== ALL_PROJECT_CATEGORIES
                    ? {
                        label: 'Show All Projects',
                        onClick: () => onSelectCategory(ALL_PROJECT_CATEGORIES),
                      }
                    : designPlanningHref
                      ? { label: 'Explore Design & Planning', href: designPlanningHref }
                      : { label: 'Reload Portfolio', href: PROJECTS_ROUTE_PATH }
                }
                secondaryAction={
                  onConsult
                    ? { label: 'Request Consultation', onClick: () => onConsult() }
                    : undefined
                }
              />
            </div>
          ) : (
            <div className="wg-proj-grid">
              {projects.map((project) => {
                const photoCount = project.gallery.length;
                return (
                  <article key={project.slug} className="wg-proj-card">
                    <div className="wg-proj-card-media-wrap">
                      <ProjectsMediaBox
                        src={project.heroImage.src}
                        alt={project.heroImage.alt || project.title}
                        aspect="card"
                        missingTitle="Project photo unavailable"
                        missingDescription="Case study photography is being prepared."
                      />
                      {photoCount > 0 ? (
                        <span className="wg-proj-photo-badge">
                          <Camera size={12} aria-hidden="true" />
                          <span>
                            {photoCount} {photoCount === 1 ? 'photo' : 'photos'}
                          </span>
                        </span>
                      ) : null}
                    </div>

                    <div className="wg-proj-card-body">
                      {(project.category || !project.published) ? (
                        <div className="wg-proj-card-badges">
                          {project.category ? (
                            <span className="wg-tone-badge wg-tone-badge--sky">
                              {project.category}
                            </span>
                          ) : null}
                          {isPreview && !project.published ? (
                            <span className="wg-proj-draft-pill">Draft</span>
                          ) : null}
                        </div>
                      ) : null}

                      <h3 className="wg-proj-card-title">{project.title}</h3>

                      {(project.schoolName || project.location) ? (
                        <div className="wg-proj-card-meta-list">
                          {project.schoolName ? (
                            <span className="wg-proj-card-meta-item">
                              <Building2 size={13} aria-hidden="true" />
                              <span>{project.schoolName}</span>
                            </span>
                          ) : null}
                          {project.location ? (
                            <span className="wg-proj-card-meta-item">
                              <MapPin size={13} aria-hidden="true" />
                              <span>{project.location}</span>
                            </span>
                          ) : null}
                        </div>
                      ) : null}

                      {project.brief ? (
                        <p className="wg-proj-card-copy">{project.brief}</p>
                      ) : null}

                      <div className="wg-proj-card-footer">
                        <ActionButton
                          variant="navy"
                          size="sm"
                          href={project.detailHref}
                          icon={<ArrowRight size={15} />}
                          iconPosition="end"
                        >
                          View Case Study
                        </ActionButton>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </SectionBand>
      ) : null}

      {consultationSection.visible !== false ? (
        <SectionBand
          id="projects-consultation"
          surface="sky"
          spacing="compact"
          ariaLabelledBy={consultHeadingId}
        >
          {consultationSection.note.trim() ? (
            <div className="wg-proj-note mb-6">
              <span aria-hidden="true" className="wg-proj-note-dot" />
              <p>{consultationSection.note}</p>
            </div>
          ) : null}

          <div className="wg-cta-banner wg-cta-banner--card wg-cta-banner--card-single">
            <div className="wg-cta-banner-card-body">
              <h2 id={consultHeadingId} className="wg-cta-banner-title">
                {consultationSection.heading.title}
              </h2>
              {consultationSection.heading.subtitle ? (
                <p className="wg-cta-banner-copy">{consultationSection.heading.subtitle}</p>
              ) : null}
              <div className="wg-cta-banner-actions">
                <ActionButton
                  variant="yellow"
                  size="lg"
                  disabled={!onConsult}
                  onClick={() => onConsult?.()}
                  icon={<ArrowRight size={17} />}
                  iconPosition="end"
                >
                  {consultationSection.ctaLabel.trim() || 'Book a Project Consultation'}
                </ActionButton>
              </div>
            </div>
          </div>
        </SectionBand>
      ) : null}
    </WondergartenShell>
  );
}
