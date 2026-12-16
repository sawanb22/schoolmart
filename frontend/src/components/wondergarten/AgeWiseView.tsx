import { useId } from 'react';
import { AlertTriangle, ArrowRight } from 'lucide-react';
import type { CatalogueProduct } from '@/hooks/useWondergartenCatalogue';
import { ActionButton, CtaBanner, WondergartenLink } from './WondergartenActions';
import { SectionBand, SectionHeading, WondergartenShell } from './WondergartenLayout';
import { WondergartenMedia } from './WondergartenMedia';
import {
  WondergartenEmptyState,
  WondergartenErrorState,
  WondergartenLoadingState,
} from './WondergartenStates';
import { AgeWiseStageExplorer } from './AgeWiseStageExplorer';
import {
  resolvePublishedAgeWiseHref,
  resolveStageFurniture,
  resolveStageResources,
  resolveStageRooms,
  type AgeWiseConfig,
  type AgeWiseStageId,
} from './ageWiseConfig';
import './ageWise.css';

export interface AgeWiseViewProps {
  config: AgeWiseConfig;
  selectedId: AgeWiseStageId | null;
  onSelectStage: (id: AgeWiseStageId) => void;
  onPlanStage?: (id: AgeWiseStageId) => void;
  publishedPaths?: ReadonlySet<string>;
  products?: readonly CatalogueProduct[];
  productsLoading?: boolean;
  productsError?: boolean;
  onRetryProducts?: () => void;
  isPreview?: boolean;
}

function formatInrPrice(price: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(price);
}

export function AgeWiseView({
  config,
  selectedId,
  onSelectStage,
  onPlanStage,
  publishedPaths,
  products = [],
  productsLoading = false,
  productsError = false,
  onRetryProducts,
  isPreview = false,
}: AgeWiseViewProps) {
  const explorerHeadingId = useId();
  const roomsHeadingId = useId();
  const furnitureHeadingId = useId();
  const resourcesHeadingId = useId();

  const visibleStages = config.stages.filter((stage) => stage.visible && stage.title.trim());
  const activeStage =
    visibleStages.find((stage) => stage.id === selectedId) ?? visibleStages[0] ?? null;

  const hasHeroImage = Boolean(config.hero.heroImage?.src?.trim());
  const heroPrimaryHref = resolvePublishedAgeWiseHref(config.hero.primaryCta.href, publishedPaths);
  const heroSecondaryHref = resolvePublishedAgeWiseHref(
    config.hero.secondaryCta.href,
    publishedPaths
  );
  const plannerHref = !isPreview && resolvePublishedAgeWiseHref('/kindergarten-planner', publishedPaths);
  const allFurnitureHref = resolvePublishedAgeWiseHref('/furniture', publishedPaths);
  const allSpacesHref = resolvePublishedAgeWiseHref('/learning-spaces', publishedPaths);
  const allResourcesHref = resolvePublishedAgeWiseHref('/learning-resources', publishedPaths);
  const closingCtaHref = resolvePublishedAgeWiseHref(
    config.closingCta.primaryCta.href,
    publishedPaths
  );

  const resolvedRooms = activeStage ? resolveStageRooms(activeStage.rooms, publishedPaths) : [];
  const resolvedFurniture = activeStage
    ? resolveStageFurniture(activeStage.furniture, products, publishedPaths)
    : [];
  const resolvedResources = activeStage
    ? resolveStageResources(activeStage.resources, products, publishedPaths)
    : [];

  return (
    <WondergartenShell as="article" className="wg-age-page" skipTargetId="age-wise-explorer">
      {config.hero.visible ? (
        <SectionBand surface="warm" spacing="hero">
          <div
            className={`wg-age-hero-grid ${hasHeroImage ? 'wg-age-hero-grid--with-media' : ''}`}
          >
            <div className="min-w-0">
              {config.hero.heading.eyebrow.trim() ? (
                <p className="wg-age-eyebrow">{config.hero.heading.eyebrow}</p>
              ) : null}

              <h1 className="wg-age-hero-title">
                {config.hero.heading.title.trim() || 'Age-Wise Learning Solutions.'}
              </h1>

              {config.hero.heading.subtitle.trim() ? (
                <p className="wg-age-hero-subtitle">{config.hero.heading.subtitle}</p>
              ) : null}

              {config.hero.primaryCta.visible !== false || config.hero.secondaryCta.visible !== false ? (
                <div className="wg-age-hero-actions">
                  {config.hero.primaryCta.visible !== false && heroPrimaryHref ? (
                    <ActionButton variant="navy" disabled={isPreview} href={heroPrimaryHref}>
                      {config.hero.primaryCta.label || 'Explore Age Stages'}
                    </ActionButton>
                  ) : null}
                  {config.hero.secondaryCta.visible !== false && heroSecondaryHref ? (
                    <ActionButton variant="outline" disabled={isPreview} href={heroSecondaryHref}>
                      {config.hero.secondaryCta.label || 'Plan by Age Group'}
                    </ActionButton>
                  ) : null}
                </div>
              ) : null}
            </div>

            {hasHeroImage ? (
              <div className="wg-age-hero-visual min-w-0">
                <WondergartenMedia
                  src={config.hero.heroImage.src}
                  alt={config.hero.heroImage.alt || config.hero.heading.title}
                  frame="plain"
                  aspect="landscape"
                  priority
                />
              </div>
            ) : null}
          </div>
        </SectionBand>
      ) : <h1 className="sr-only">Age-Wise Learning Solutions</h1>}

      <SectionBand
        id="age-wise-explorer"
        surface="canvas"
        ariaLabelledBy={explorerHeadingId}
        className="scroll-mt-24"
      >
        <SectionHeading
          id={explorerHeadingId}
          eyebrow={config.stagesHeading.eyebrow}
          title={config.stagesHeading.title}
          subtitle={config.stagesHeading.subtitle}
        />

        <AgeWiseStageExplorer
          stages={visibleStages}
          selectedId={activeStage?.id ?? null}
          onSelectStage={onSelectStage}
          onPlanStage={onPlanStage}
          plannerHref={plannerHref || undefined}
        />
      </SectionBand>

      {activeStage ? (
        <>
          <SectionBand id="age-wise-rooms" surface="white" ariaLabelledBy={roomsHeadingId}>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <SectionHeading
                id={roomsHeadingId}
                eyebrow={config.roomsHeading.eyebrow}
                title={`${config.roomsHeading.title} (${activeStage.title})`}
                subtitle={config.roomsHeading.subtitle}
              />
              {allSpacesHref ? (
                <ActionButton variant="outline" href={allSpacesHref}>
                  Explore All Spaces
                </ActionButton>
              ) : null}
            </div>

            {resolvedRooms.length === 0 ? (
              <div className="mt-6">
                <WondergartenEmptyState
                  icon="architecture"
                  title={`No learning rooms linked for ${activeStage.title} yet`}
                  description="Add room references in the CMS editor or explore all Wondergarten learning spaces."
                  primaryAction={
                    allSpacesHref
                      ? { label: 'Explore All Learning Spaces', href: allSpacesHref }
                      : undefined
                  }
                />
              </div>
            ) : (
              <div className="wg-age-collection-grid">
                {resolvedRooms.map((room) =>
                  room.status === 'missing' ? (
                    <article
                      key={room.id}
                      data-ref-status="missing"
                      className="wg-age-ref-card wg-age-ref-card--missing"
                    >
                      <span className="wg-age-ref-badge-missing">
                        <AlertTriangle size={14} aria-hidden="true" />
                        <span>{config.missingItemTitle}</span>
                      </span>
                      <h3 className="wg-age-ref-heading">{room.title}</h3>
                      <p className="wg-age-ref-copy">{config.missingItemMessage}</p>
                      {allSpacesHref ? (
                        <div className="wg-age-ref-footer">
                          <WondergartenLink href={allSpacesHref} className="wg-age-ref-action">
                            Browse learning spaces
                          </WondergartenLink>
                        </div>
                      ) : null}
                    </article>
                  ) : (
                    <article
                      key={room.id}
                      data-ref-status="available"
                      className={`wg-age-ref-card ${room.href ? 'wg-age-ref-card--clickable' : ''}`}
                    >
                      {room.image ? (
                        <img
                          src={room.image}
                          alt={room.alt || room.title}
                          className="wg-age-ref-media"
                          loading="lazy"
                        />
                      ) : null}
                      <p className="wg-age-ref-eyebrow">Learning Space</p>
                      <h3 className="wg-age-ref-heading">
                        {room.href ? (
                          <WondergartenLink href={room.href} className="wg-age-ref-link">
                            {room.title}
                          </WondergartenLink>
                        ) : (
                          room.title
                        )}
                      </h3>
                      {room.subtitle ? <p className="wg-age-ref-copy">{room.subtitle}</p> : null}
                      {room.note ? <p className="wg-age-ref-note">{room.note}</p> : null}
                    </article>
                  )
                )}
              </div>
            )}
          </SectionBand>

          <SectionBand id="age-wise-furniture" surface="warm" ariaLabelledBy={furnitureHeadingId}>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <SectionHeading
                id={furnitureHeadingId}
                eyebrow={config.furnitureHeading.eyebrow}
                title={`${config.furnitureHeading.title} (${activeStage.ageRange})`}
                subtitle={config.furnitureHeading.subtitle}
              />
              {allFurnitureHref ? (
                <ActionButton variant="outline" href={allFurnitureHref}>
                  Browse Furniture Catalogue
                </ActionButton>
              ) : null}
            </div>

            {productsError && resolvedFurniture.some((item) => item.kind === 'product') ? (
              <div className="mt-6">
                <WondergartenErrorState
                  title="Unable to verify live furniture products right now"
                  message="Check your connection or retry loading product references."
                  onRetry={onRetryProducts}
                  fallbackAction={
                    allFurnitureHref
                      ? { label: 'Open Furniture Catalogue', href: allFurnitureHref }
                      : undefined
                  }
                />
              </div>
            ) : productsLoading && resolvedFurniture.some((item) => item.kind === 'product') ? (
              <WondergartenLoadingState
                count={2}
                variant="cards"
                statusLabel={`Loading furniture references for ${activeStage.title}`}
                className="mt-6"
              />
            ) : resolvedFurniture.length === 0 ? (
              <div className="mt-6">
                <WondergartenEmptyState
                  icon="furniture"
                  title={`No furniture items linked for ${activeStage.title} yet`}
                  description="Assign catalogue categories or published product slugs in the editor, or browse the main furniture catalogue."
                  primaryAction={
                    allFurnitureHref
                      ? { label: 'Browse Furniture Catalogue', href: allFurnitureHref }
                      : undefined
                  }
                />
              </div>
            ) : (
              <div className="wg-age-collection-grid">
                {resolvedFurniture.map((item) =>
                  item.status === 'missing' ? (
                    <article
                      key={item.id}
                      data-ref-status="missing"
                      className="wg-age-ref-card wg-age-ref-card--missing"
                    >
                      <span className="wg-age-ref-badge-missing">
                        <AlertTriangle size={14} aria-hidden="true" />
                        <span>{config.missingItemTitle}</span>
                      </span>
                      <h3 className="wg-age-ref-heading">{item.title}</h3>
                      <p className="wg-age-ref-copy">{config.missingItemMessage}</p>
                      {allFurnitureHref ? (
                        <div className="wg-age-ref-footer">
                          <WondergartenLink href={allFurnitureHref} className="wg-age-ref-action">
                            Explore furniture catalogue
                          </WondergartenLink>
                        </div>
                      ) : null}
                    </article>
                  ) : (
                    <article
                      key={item.id}
                      data-ref-status="available"
                      className={`wg-age-ref-card ${item.href ? 'wg-age-ref-card--clickable' : ''}`}
                    >
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.alt || item.title}
                          className="wg-age-ref-media"
                          loading="lazy"
                        />
                      ) : null}
                      <p className="wg-age-ref-eyebrow">
                        {item.kind === 'product' ? item.badge || 'Catalogue Product' : 'Furniture Category'}
                      </p>
                      <h3 className="wg-age-ref-heading">
                        {item.href ? (
                          <WondergartenLink
                            href={item.href}
                            openInNewTab={item.kind === 'product'}
                            className="wg-age-ref-link"
                          >
                            {item.title}
                          </WondergartenLink>
                        ) : (
                          item.title
                        )}
                      </h3>
                      {item.subtitle ? <p className="wg-age-ref-copy">{item.subtitle}</p> : null}
                      {typeof item.price === 'number' && item.price > 0 ? (
                        <p className="text-sm font-extrabold text-[var(--wg-ink)]">
                          {formatInrPrice(item.price)}
                        </p>
                      ) : null}
                      {item.note ? <p className="wg-age-ref-note">{item.note}</p> : null}
                    </article>
                  )
                )}
              </div>
            )}
          </SectionBand>

          <SectionBand id="age-wise-resources" surface="canvas" ariaLabelledBy={resourcesHeadingId}>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <SectionHeading
                id={resourcesHeadingId}
                eyebrow={config.resourcesHeading.eyebrow}
                title={`${config.resourcesHeading.title} (${activeStage.title})`}
                subtitle={config.resourcesHeading.subtitle}
              />
              {allResourcesHref ? (
                <ActionButton variant="outline" href={allResourcesHref}>
                  Explore Learning Resources
                </ActionButton>
              ) : null}
            </div>

            {resolvedResources.length === 0 ? (
              <div className="mt-6">
                <WondergartenEmptyState
                  icon="resources"
                  title={`No learning resource groups linked for ${activeStage.title} yet`}
                  description="Select Montessori, STEM, Sensory, or Activity resource collections in the CMS editor."
                  primaryAction={
                    allResourcesHref
                      ? { label: 'Explore Learning Resources', href: allResourcesHref }
                      : undefined
                  }
                />
              </div>
            ) : (
              <div className="wg-age-collection-grid">
                {resolvedResources.map((res) =>
                  res.status === 'missing' ? (
                    <article
                      key={res.id}
                      data-ref-status="missing"
                      className="wg-age-ref-card wg-age-ref-card--missing"
                    >
                      <span className="wg-age-ref-badge-missing">
                        <AlertTriangle size={14} aria-hidden="true" />
                        <span>{config.missingItemTitle}</span>
                      </span>
                      <h3 className="wg-age-ref-heading">{res.title}</h3>
                      <p className="wg-age-ref-copy">{config.missingItemMessage}</p>
                      {allResourcesHref ? (
                        <div className="wg-age-ref-footer">
                          <WondergartenLink href={allResourcesHref} className="wg-age-ref-action">
                            Browse learning resources
                          </WondergartenLink>
                        </div>
                      ) : null}
                    </article>
                  ) : (
                    <article
                      key={res.id}
                      data-ref-status={res.productMissing ? 'partial-missing' : 'available'}
                      className={`wg-age-ref-card ${res.href ? 'wg-age-ref-card--clickable' : ''}`}
                    >
                      {res.image ? (
                        <img
                          src={res.image}
                          alt={res.alt || res.title}
                          className="wg-age-ref-media"
                          loading="lazy"
                        />
                      ) : null}
                      <p className="wg-age-ref-eyebrow">{res.eyebrow || 'Learning Resource Group'}</p>
                      <h3 className="wg-age-ref-heading">
                        {res.href ? (
                          <WondergartenLink href={res.href} className="wg-age-ref-link">
                            {res.title}
                          </WondergartenLink>
                        ) : (
                          res.title
                        )}
                      </h3>
                      {res.summary ? <p className="wg-age-ref-copy">{res.summary}</p> : null}
                      {res.productName && res.productHref ? (
                        <div className="wg-age-ref-footer">
                          <WondergartenLink
                            href={res.productHref}
                            openInNewTab
                            className="wg-age-ref-action"
                          >
                            <span>View kit: {res.productName}</span>
                            <ArrowRight size={14} aria-hidden="true" />
                          </WondergartenLink>
                        </div>
                      ) : res.productMissing ? (
                        <span className="wg-age-ref-badge-missing">
                          <AlertTriangle size={14} aria-hidden="true" />
                          <span>Referenced kit currently unavailable</span>
                        </span>
                      ) : null}
                      {res.note ? <p className="wg-age-ref-note">{res.note}</p> : null}
                    </article>
                  )
                )}
              </div>
            )}
          </SectionBand>
        </>
      ) : null}

      {config.closingCta.visible ? (
        <SectionBand surface="sky" spacing="compact">
          <CtaBanner
            variant="navy-hill"
            eyebrow={config.closingCta.heading.eyebrow}
            title={
              config.closingCta.heading.title ||
              'Designing Classrooms Across Multiple Age Groups?'
            }
            subtitle={config.closingCta.heading.subtitle}
            image={config.closingCta.image.src || undefined}
            imageAlt={config.closingCta.image.alt}
            primaryAction={
              activeStage && !isPreview && onPlanStage && closingCtaHref === '/request-quote'
                ? {
                    label: config.closingCta.primaryCta.label || 'Request Age-Wise Consultation',
                    onClick: () => onPlanStage(activeStage.id),
                    visible: config.closingCta.primaryCta.visible !== false,
                  }
                : !isPreview && closingCtaHref
                  ? {
                      label: config.closingCta.primaryCta.label || 'Request Age-Wise Consultation',
                      href: closingCtaHref,
                      visible: config.closingCta.primaryCta.visible !== false,
                    }
                  : undefined
            }
            secondaryAction={
              plannerHref
                ? {
                    label: 'Open Kindergarten Planner',
                    href: plannerHref,
                  }
                : undefined
            }
          />
        </SectionBand>
      ) : null}
    </WondergartenShell>
  );
}
