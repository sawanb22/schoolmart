import { useId } from 'react';
import { ArrowRight } from 'lucide-react';
import type { CatalogueProduct } from '@/hooks/useWondergartenCatalogue';
import type { WondergartenProject } from '@/hooks/useWondergartenProjects';
import { ActionButton } from './WondergartenActions';
import { MediaCard } from './WondergartenCards';
import { SectionBand, SectionHeading, WondergartenShell } from './WondergartenLayout';
import { WondergartenMedia } from './WondergartenMedia';
import { WondergartenEmptyState, WondergartenLoadingState } from './WondergartenStates';
import { PlaySolutionsCategoryPicker } from './PlaySolutionsCategoryPicker';
import {
  filterProductsForPlayCategory,
  filterProjectsForPlayCategory,
  resolvePublishedPlayHref,
  type PlaySolutionCategoryId,
  type PlaySolutionsConfig,
} from './playSolutionsConfig';
import './playSolutions.css';

export interface PlaySolutionsViewProps {
  config: PlaySolutionsConfig;
  selectedId: PlaySolutionCategoryId | null;
  onSelectCategory: (id: PlaySolutionCategoryId) => void;
  onQuote?: (id: PlaySolutionCategoryId) => void;
  publishedPaths?: ReadonlySet<string>;
  products?: readonly CatalogueProduct[];
  productsLoading?: boolean;
  projects?: readonly WondergartenProject[];
  projectsLoading?: boolean;
  buildProductHref?: (slug: string) => string;
}

export function PlaySolutionsView({
  config,
  selectedId,
  onSelectCategory,
  onQuote,
  publishedPaths,
  products = [],
  productsLoading = false,
  projects = [],
  projectsLoading = false,
  buildProductHref,
}: PlaySolutionsViewProps) {
  const explorerHeadingId = useId();
  const productsHeadingId = useId();
  const projectsHeadingId = useId();

  const { hero, categories, productsSection, projectsSection, quoteNote } = config;
  const hasHeroImage = Boolean(hero.heroImage?.src?.trim());
  const visibleCategories = categories.filter((item) => item.visible && item.title.trim());
  const activeCategory =
    visibleCategories.find((item) => item.id === selectedId) ?? visibleCategories[0];

  const matchingProducts = filterProductsForPlayCategory(products, activeCategory);
  const matchingProjects = filterProjectsForPlayCategory(projects, activeCategory);

  const categoryProductGroupHref = activeCategory
    ? resolvePublishedPlayHref(activeCategory.productGroupHref, publishedPaths)
    : '';
  const allFurnitureHref = resolvePublishedPlayHref('/furniture', publishedPaths);
  const allProjectsHref = resolvePublishedPlayHref('/completed-projects', publishedPaths);

  return (
    <WondergartenShell as="article" skipTargetId="play-solutions-explorer">
      <section className="wg-play-hero wg-section wg-section--hero">
        <div className="wg-container">
          <div
            className={`wg-play-hero-grid ${hasHeroImage ? 'wg-play-hero-grid--with-media' : ''}`}
          >
            <div className="min-w-0">
              {hero.heading.eyebrow.trim() ? (
                <p className="wg-play-eyebrow">{hero.heading.eyebrow}</p>
              ) : null}

              <h1 className="wg-play-hero-title">{hero.heading.title}</h1>

              {hero.heading.subtitle.trim() ? (
                <p className="wg-play-hero-subtitle">{hero.heading.subtitle}</p>
              ) : null}

              {visibleCategories.length > 0 ? (
                <div className="wg-play-hero-actions">
                  <ActionButton variant="navy" href="#play-solutions-explorer">
                    Explore Play Categories
                  </ActionButton>
                  <ActionButton
                    variant="yellow"
                    disabled={!activeCategory || !onQuote}
                    onClick={() => activeCategory && onQuote?.(activeCategory.id)}
                    icon={<ArrowRight size={16} />}
                    iconPosition="end"
                  >
                    {activeCategory ? `Quote ${activeCategory.title}` : 'Request a quote'}
                  </ActionButton>
                </div>
              ) : null}
            </div>

            {hasHeroImage ? (
              <div className="wg-play-hero-frame min-w-0">
                <div className="wg-play-hero-media">
                  <WondergartenMedia
                    src={hero.heroImage.src}
                    alt={hero.heroImage.alt || hero.heading.title}
                    frame="plain"
                    aspect="landscape"
                    priority
                  />
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <SectionBand
        id="play-solutions-explorer"
        surface="canvas"
        ariaLabelledBy={explorerHeadingId}
        className="scroll-mt-24"
      >
        <h2 id={explorerHeadingId} className="wg-visually-hidden">
          Play Solution Categories
        </h2>
        <div className="wg-play-explorer-card">
          <PlaySolutionsCategoryPicker
            categories={visibleCategories}
            selectedId={activeCategory?.id ?? null}
            onSelect={onSelectCategory}
            onQuote={onQuote}
            publishedPaths={publishedPaths}
          />
        </div>
      </SectionBand>

      {quoteNote.trim() && visibleCategories.length > 0 ? (
        <SectionBand surface="white" spacing="compact">
          <div className="wg-play-note">
            <span aria-hidden="true" className="wg-play-note-dot" />
            <p>{quoteNote}</p>
          </div>
        </SectionBand>
      ) : null}

      {productsSection.visible && visibleCategories.length > 0 ? (
        <SectionBand surface="warm" ariaLabelledBy={productsHeadingId}>
          <div className="wg-play-ref-header">
            <SectionHeading
              id={productsHeadingId}
              eyebrow={productsSection.heading.eyebrow}
              title={productsSection.heading.title}
              subtitle={productsSection.heading.subtitle}
            />
            {categoryProductGroupHref && activeCategory?.productGroupLabel.trim() ? (
              <ActionButton variant="outline" href={categoryProductGroupHref}>
                {activeCategory.productGroupLabel}
              </ActionButton>
            ) : allFurnitureHref ? (
              <ActionButton variant="outline" href={allFurnitureHref}>
                Browse Full Catalogue
              </ActionButton>
            ) : null}
          </div>

          {productsLoading ? (
            <WondergartenLoadingState
              count={3}
              variant="cards"
              statusLabel={`Loading products for ${activeCategory?.title ?? 'play solutions'}`}
              className="mt-6"
            />
          ) : matchingProducts.length > 0 ? (
            <div className="wg-play-ref-grid">
              {matchingProducts.map((product) => (
                <MediaCard
                  key={product.id}
                  variant="product"
                  title={product.name}
                  subtitle={product.category?.name}
                  price={product.price}
                  image={product.imageUrl ?? ''}
                  imageAlt={product.name}
                  href={
                    buildProductHref
                      ? buildProductHref(product.slug)
                      : `/product/${encodeURIComponent(product.slug)}`
                  }
                  openInNewTab={false}
                />
              ))}
            </div>
          ) : (
            <div className="mt-6">
              <WondergartenEmptyState
                icon="furniture"
                title={`No specific ${activeCategory?.title ?? 'play'} catalogue SKUs matched yet`}
                description="Published products tagged to this play category will appear here automatically. You can also browse the related product group or request a custom campus brief."
                primaryAction={
                  categoryProductGroupHref
                    ? {
                        label: activeCategory?.productGroupLabel || 'Browse Product Group',
                        href: categoryProductGroupHref,
                      }
                    : allFurnitureHref
                      ? { label: 'Browse All Furniture', href: allFurnitureHref }
                      : undefined
                }
              />
            </div>
          )}
        </SectionBand>
      ) : null}

      {projectsSection.visible && visibleCategories.length > 0 ? (
        <SectionBand surface="white" ariaLabelledBy={projectsHeadingId}>
          <div className="wg-play-ref-header">
            <SectionHeading
              id={projectsHeadingId}
              eyebrow={projectsSection.heading.eyebrow}
              title={projectsSection.heading.title}
              subtitle={projectsSection.heading.subtitle}
            />
            {allProjectsHref ? (
              <ActionButton variant="outline" href={allProjectsHref}>
                View Completed Projects
              </ActionButton>
            ) : null}
          </div>

          {projectsLoading ? (
            <WondergartenLoadingState
              count={3}
              variant="cards"
              statusLabel={`Loading campus projects for ${activeCategory?.title ?? 'play solutions'}`}
              className="mt-6"
            />
          ) : matchingProjects.length > 0 ? (
            <div className="wg-play-ref-grid">
              {matchingProjects.map((project) => (
                <MediaCard
                  key={project.slug}
                  variant="project"
                  title={project.title}
                  badge={project.category || undefined}
                  subtitle={project.description || undefined}
                  image={project.images[0] ?? ''}
                  imageAlt={project.title}
                  href={project.href}
                />
              ))}
            </div>
          ) : (
            <div className="mt-6">
              <WondergartenEmptyState
                icon="architecture"
                title="No published campus play projects linked yet"
                description="Approved Schoolmart completed projects appear here automatically without fabricated case studies."
                primaryAction={
                  allProjectsHref
                    ? { label: 'Explore Completed Projects', href: allProjectsHref }
                    : undefined
                }
              />
            </div>
          )}
        </SectionBand>
      ) : null}

      <SectionBand surface="sky" spacing="compact">
        <div className="wg-cta-banner wg-cta-banner--card wg-cta-banner--card-single">
          <div className="wg-cta-banner-card-body">
            <h2 className="wg-cta-banner-title">
              {activeCategory
                ? `Ready to Plan ${activeCategory.title}?`
                : 'Planning Your Play Environments?'}
            </h2>
            <p className="wg-cta-banner-copy">
              Send your room dimensions, age groups, and selected play category directly to the
              Schoolmart planning team.
            </p>
            <div className="wg-cta-banner-actions">
              <ActionButton
                variant="yellow"
                disabled={!activeCategory || !onQuote}
                onClick={() => activeCategory && onQuote?.(activeCategory.id)}
                icon={<ArrowRight size={17} />}
                iconPosition="end"
              >
                {activeCategory
                  ? `Request a quote — ${activeCategory.title}`
                  : 'Request a quote'}
              </ActionButton>
            </div>
          </div>
        </div>
      </SectionBand>
    </WondergartenShell>
  );
}
