import { useId } from 'react';
import { AlertTriangle, ArrowLeft, ArrowRight, Check, Sparkles } from 'lucide-react';
import { ActionButton, CtaBanner } from './WondergartenActions';
import { BeforeAfterShowcase } from './WondergartenCards';
import { SectionBand, SectionHeading, WondergartenShell } from './WondergartenLayout';
import { WondergartenMedia } from './WondergartenMedia';
import { WondergartenEmptyState } from './WondergartenStates';
import {
  assessPackageCompleteness,
  buildSetupConsultationHref,
  buildSetupPlannerHref,
  cleanSetupSlug,
  COMPLETE_SETUP_PLANNER_PATH,
  isPlannerPublished,
  resolvePublishedSetupHref,
  toCompleteSetupBannerAction,
  type CompleteSetupConfig,
} from './completeSetupConfig';
import './completeSetup.css';

const EMPTY_PUBLISHED_PATHS: ReadonlySet<string> = new Set();

export interface CompleteSetupViewProps {
  config: CompleteSetupConfig;
  selectedStageId: string | null;
  onSelectStage: (stageId: string) => void;
  selectedPackageId: string | null;
  onSelectPackage: (packageId: string) => void;
  publishedPaths?: ReadonlySet<string>;
  isPreview?: boolean;
}

export function CompleteSetupView({
  config,
  selectedStageId,
  onSelectStage,
  selectedPackageId,
  onSelectPackage,
  publishedPaths = EMPTY_PUBLISHED_PATHS,
  isPreview = false,
}: CompleteSetupViewProps) {
  const heroHeadingId = useId();
  const journeyHeadingId = useId();
  const transformHeadingId = useId();
  const packagesHeadingId = useId();
  const compareCaptionId = useId();

  const { hero, journey, transformations, packagesSection, closingCta } = config;
  const hasHeroImage = Boolean(hero.heroImage.src.trim());
  const visibleHighlights = hero.highlights.filter((item) => item.trim().length > 0);
  const heroPrimaryHref = resolvePublishedSetupHref(hero.primaryCta.href, publishedPaths);
  const heroSecondaryRawHref = hero.secondaryCta.href.trim();
  const heroSecondaryHref =
    heroSecondaryRawHref === '/request-quote'
      ? buildSetupConsultationHref(null)
      : resolvePublishedSetupHref(heroSecondaryRawHref, publishedPaths);

  const visibleStages = journey.stages.filter(
    (stage) => stage.visible !== false && stage.label.trim().length > 0
  );
  const activeStageIndex = Math.max(
    0,
    visibleStages.findIndex((stage) => stage.id === selectedStageId)
  );
  const activeStage = visibleStages[activeStageIndex] ?? null;

  const visibleTransformations = transformations.items.filter(
    (item) =>
      item.visible !== false &&
      (item.label.trim().length > 0 ||
        item.beforeImage.trim().length > 0 ||
        item.afterImage.trim().length > 0)
  );

  const visibleCriteria = packagesSection.criteria.filter(
    (criterion) => criterion.visible !== false && criterion.label.trim().length > 0
  );
  const visiblePackages = packagesSection.packages.filter(
    (pkg) => pkg.visible !== false && pkg.title.trim().length > 0
  );
  const activePackage =
    visiblePackages.find((pkg) => pkg.id === selectedPackageId) ?? visiblePackages[0] ?? null;
  const activePackageIndex = activePackage
    ? visiblePackages.findIndex((pkg) => pkg.id === activePackage.id)
    : -1;

  const plannerPublished = isPlannerPublished(publishedPaths);
  const activePlannerHref = !isPreview
    ? buildSetupPlannerHref(activePackage?.slug, publishedPaths)
    : null;
  const activeConsultationHref = !isPreview
    ? buildSetupConsultationHref(activePackage)
    : '';

  const fallbackPrimaryAction = !isPreview
    ? toCompleteSetupBannerAction(closingCta.primaryCta)
    : undefined;
  const fallbackSecondaryAction = !isPreview
    ? toCompleteSetupBannerAction(closingCta.secondaryCta)
    : undefined;

  const resolvedBannerPrimary = isPreview
    ? undefined
    : activePlannerHref
      ? {
          label:
            closingCta.primaryCta.label.trim() ||
            packagesSection.plannerButtonLabel ||
            'Open Kindergarten Planner',
          href: activePlannerHref,
          visible: true,
        }
      : plannerPublished && fallbackPrimaryAction?.href === COMPLETE_SETUP_PLANNER_PATH
        ? fallbackPrimaryAction
        : {
            label:
              (closingCta.secondaryCta.visible !== false &&
                closingCta.secondaryCta.label.trim()) ||
              packagesSection.consultationFallbackLabel ||
              'Request Setup Consultation',
            href: buildSetupConsultationHref(activePackage),
            visible: true,
          };

  const resolvedBannerSecondary = isPreview
    ? undefined
    : resolvedBannerPrimary?.href.startsWith(COMPLETE_SETUP_PLANNER_PATH)
      ? {
          label:
            (closingCta.secondaryCta.visible !== false &&
              closingCta.secondaryCta.label.trim()) ||
            packagesSection.consultationFallbackLabel ||
            'Request Consultation',
          href: buildSetupConsultationHref(activePackage),
          visible: true,
        }
      : fallbackSecondaryAction &&
          fallbackSecondaryAction.href !== '/request-quote' &&
          resolvePublishedSetupHref(fallbackSecondaryAction.href, publishedPaths)
        ? {
            label: fallbackSecondaryAction.label,
            href: resolvePublishedSetupHref(fallbackSecondaryAction.href, publishedPaths),
            visible: true,
          }
        : undefined;

  return (
    <WondergartenShell as="article" className="wg-setup-page" skipTargetId="setup-packages">
      {isPreview ? (
        <div className="wg-container pt-4">
          <p
            role="status"
            className="rounded-2xl border border-[var(--wg-ink)]/20 bg-[var(--wg-sky)] px-4 py-3 text-sm font-semibold text-[var(--wg-ink)]"
          >
            Preview mode — draft Complete Setup content is shown here with outbound redirects paused.
          </p>
        </div>
      ) : null}

      {hero.visible ? (
        <SectionBand
          id="setup-hero"
          surface="warm"
          decorativeShape="warm-glow"
          spacing="hero"
          ariaLabelledBy={heroHeadingId}
        >
          <div
            className={`wg-setup-hero-grid ${hasHeroImage ? 'wg-setup-hero-grid--with-media' : ''}`}
          >
            <div className="min-w-0">
              <SectionHeading
                id={heroHeadingId}
                as="h1"
                eyebrow={hero.heading.eyebrow}
                showEyebrowLine
                title={hero.heading.title || 'From Empty Shell to Launch-Ready Kindergarten.'}
                accentWord={hero.heading.accentWord}
                subtitle={hero.heading.subtitle}
              />

              {visibleHighlights.length > 0 ? (
                <ul className="wg-setup-hero-highlights" aria-label="Turnkey delivery pillars">
                  {visibleHighlights.map((highlight, idx) => (
                    <li key={`${idx}-${highlight}`} className="wg-setup-hero-highlight">
                      <Sparkles size={13} aria-hidden="true" />
                      <span>{highlight}</span>
                    </li>
                  ))}
                </ul>
              ) : null}

              <div className="wg-setup-hero-actions">
                {hero.primaryCta.visible !== false && heroPrimaryHref ? (
                  <ActionButton variant="navy" size="lg" href={heroPrimaryHref}>
                    {hero.primaryCta.label.trim() || 'Compare Setup Packages'}
                  </ActionButton>
                ) : null}
                {hero.secondaryCta.visible !== false && heroSecondaryHref && !isPreview ? (
                  <ActionButton
                    variant="outline"
                    size="lg"
                    href={heroSecondaryHref}
                    icon={<ArrowRight size={16} />}
                    iconPosition="end"
                  >
                    {hero.secondaryCta.label.trim() || 'Book a Campus Assessment'}
                  </ActionButton>
                ) : null}
              </div>
            </div>

            {hasHeroImage ? (
              <div className="wg-setup-hero-media min-w-0">
                <div className="wg-setup-hero-frame">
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
        </SectionBand>
      ) : (
        <h1 className="wg-visually-hidden">
          {hero.heading.title || 'Complete Kindergarten Setup'}
        </h1>
      )}

      {journey.visible ? (
        <SectionBand
          id="setup-process"
          surface="canvas"
          ariaLabelledBy={journeyHeadingId}
        >
          <SectionHeading
            id={journeyHeadingId}
            eyebrow={journey.heading.eyebrow}
            title={journey.heading.title || 'Eight Coordinated Delivery Stages.'}
            accentWord={journey.heading.accentWord}
            subtitle={journey.heading.subtitle}
          />

          {visibleStages.length === 0 ? (
            <div className="mt-8">
              <WondergartenEmptyState
                icon="setup"
                title="Setup process stages are being updated"
                description="Speak with the Wondergarten planning team for an assessment-to-handover walkthrough."
                primaryAction={
                  !isPreview
                    ? { label: 'Request Consultation', href: buildSetupConsultationHref(null) }
                    : undefined
                }
              />
            </div>
          ) : (
            <>
              <ol className="wg-setup-stage-rail" aria-label="Assessment to handover stages">
                {visibleStages.map((stage, index) => {
                  const isActive = activeStage?.id === stage.id;
                  return (
                    <li key={stage.id}>
                      <button
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => onSelectStage(stage.id)}
                        className="wg-setup-stage-tab"
                      >
                        <span className="wg-setup-stage-num">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <span className="min-w-0">{stage.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>

              {activeStage ? (
                <div className="wg-setup-spotlight" aria-live="polite">
                  <div className="wg-setup-spotlight-head">
                    <div className="min-w-0">
                      <p className="wg-setup-spotlight-meta">
                        <span>
                          Stage {String(activeStageIndex + 1).padStart(2, '0')} of{' '}
                          {String(visibleStages.length).padStart(2, '0')}
                        </span>
                        {activeStage.phaseSummary.trim() ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{activeStage.phaseSummary}</span>
                          </>
                        ) : null}
                      </p>
                      <h3 className="wg-setup-spotlight-title">{activeStage.label}</h3>
                    </div>

                    {visibleStages.length > 1 ? (
                      <div className="flex shrink-0 items-center gap-2">
                        <ActionButton
                          variant="icon-circle"
                          aria-label="Previous setup stage"
                          disabled={activeStageIndex <= 0}
                          onClick={() =>
                            activeStageIndex > 0 &&
                            onSelectStage(visibleStages[activeStageIndex - 1].id)
                          }
                          icon={<ArrowLeft size={16} />}
                        />
                        <ActionButton
                          variant="icon-circle"
                          aria-label="Next setup stage"
                          disabled={activeStageIndex >= visibleStages.length - 1}
                          onClick={() =>
                            activeStageIndex < visibleStages.length - 1 &&
                            onSelectStage(visibleStages[activeStageIndex + 1].id)
                          }
                          icon={<ArrowRight size={16} />}
                        />
                      </div>
                    ) : null}
                  </div>

                  {activeStage.description.trim() ? (
                    <p className="wg-setup-spotlight-desc">{activeStage.description}</p>
                  ) : null}

                  {activeStage.deliverables.filter((item) => item.trim()).length > 0 ? (
                    <ul className="wg-setup-deliverables" aria-label={`${activeStage.label} deliverables`}>
                      {activeStage.deliverables
                        .filter((item) => item.trim())
                        .map((item, idx) => (
                          <li key={`${activeStage.id}-deliv-${idx}`} className="wg-setup-deliverable-item">
                            <Check size={16} className="mt-0.5 shrink-0 text-[var(--wg-ink)]" aria-hidden="true" />
                            <span>{item}</span>
                          </li>
                        ))}
                    </ul>
                  ) : null}
                </div>
              ) : null}

              <ol className="wg-setup-stage-grid" aria-label="Full stage overview">
                {visibleStages.map((stage, index) => {
                  const isActive = activeStage?.id === stage.id;
                  return (
                    <li
                      key={`${stage.id}-card`}
                      className={`wg-setup-stage-card ${isActive ? 'wg-setup-stage-card--active' : ''}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="wg-setup-stage-num">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        {stage.phaseSummary.trim() ? (
                          <span className="wg-tone-badge wg-tone-badge--sky">
                            {stage.phaseSummary}
                          </span>
                        ) : null}
                      </div>
                      <h3 className="mt-3 text-base font-bold text-[var(--wg-ink)]">
                        {stage.label}
                      </h3>
                      {stage.description.trim() ? (
                        <p className="mt-1.5 flex-1 text-sm leading-relaxed text-[var(--wg-ink-body)]">
                          {stage.description}
                        </p>
                      ) : null}
                    </li>
                  );
                })}
              </ol>
            </>
          )}
        </SectionBand>
      ) : null}

      {transformations.visible ? (
        <SectionBand
          id="setup-transformations"
          surface="white"
          ariaLabelledBy={transformHeadingId}
        >
          <SectionHeading
            id={transformHeadingId}
            eyebrow={transformations.heading.eyebrow}
            title={transformations.heading.title || 'See Empty Spaces Reimagined.'}
            accentWord={transformations.heading.accentWord}
            subtitle={transformations.heading.subtitle}
          />

          {visibleTransformations.length === 0 ? (
            <div className="mt-8">
              <WondergartenEmptyState
                icon="design"
                title="Before & after media comparisons coming soon"
                description="Add transformation photos or concept boards in the Complete Setup CMS editor."
              />
            </div>
          ) : (
            <div className="wg-setup-ba-stack">
              {visibleTransformations.map((item) => (
                <div key={item.id} className="wg-setup-ba-card">
                  {item.label.trim() ? (
                    <h3 className="wg-setup-ba-label">{item.label}</h3>
                  ) : null}
                  <BeforeAfterShowcase
                    beforeLabel={item.beforeLabel.trim() || 'Before'}
                    afterLabel={item.afterLabel.trim() || 'After'}
                    beforeImage={item.beforeImage}
                    beforeAlt={item.beforeAlt || item.beforeLabel || 'Before setup'}
                    afterImage={item.afterImage}
                    afterAlt={item.afterAlt || item.afterLabel || 'After setup'}
                    caption={item.caption}
                    mode={item.mode}
                  />
                </div>
              ))}
            </div>
          )}
        </SectionBand>
      ) : null}

      {packagesSection.visible ? (
        <SectionBand
          id="setup-packages"
          surface="sky"
          ariaLabelledBy={packagesHeadingId}
        >
          <SectionHeading
            id={packagesHeadingId}
            eyebrow={packagesSection.heading.eyebrow}
            title={packagesSection.heading.title || 'Compare Complete Setup Packages.'}
            accentWord={packagesSection.heading.accentWord}
            subtitle={packagesSection.heading.subtitle}
          />

          {visiblePackages.length === 0 ? (
            <div className="mt-8">
              <WondergartenEmptyState
                icon="architecture"
                title="No setup packages published yet"
                description="Packages can be authored and published inside the Complete Setup editor, or request a bespoke turnkey quote."
                primaryAction={
                  !isPreview
                    ? {
                        label:
                          packagesSection.consultationFallbackLabel ||
                          'Request Setup Consultation',
                        href: buildSetupConsultationHref(null),
                      }
                    : undefined
                }
              />
            </div>
          ) : (
            <>
              <div className="wg-setup-pkg-grid">
                {visiblePackages.map((pkg) => {
                  const isSelected = activePackage?.id === pkg.id;
                  const status = assessPackageCompleteness(pkg, visibleCriteria);
                  const cleanPkgSlug = cleanSetupSlug(pkg.slug);
                  const pkgPlannerHref = !isPreview
                    ? buildSetupPlannerHref(cleanPkgSlug, publishedPaths)
                    : null;
                  const pkgConsultationHref = !isPreview
                    ? buildSetupConsultationHref(pkg)
                    : '';
                  const filledHighlights = pkg.highlights.filter((item) => item.trim().length > 0);

                  return (
                    <article
                      key={pkg.id}
                      data-package-slug={cleanPkgSlug || undefined}
                      data-package-complete={status.isComplete ? 'true' : 'false'}
                      className={`wg-setup-pkg-card ${isSelected ? 'wg-setup-pkg-card--selected' : ''}`}
                    >
                      <div className="wg-setup-pkg-top">
                        {pkg.badge.trim() ? (
                          <span className={`wg-tone-badge wg-tone-badge--${pkg.tone}`}>
                            {pkg.badge}
                          </span>
                        ) : (
                          <span className="wg-tone-badge wg-tone-badge--sky">Setup Scope</span>
                        )}

                        {!status.isComplete ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-900">
                            <AlertTriangle size={12} aria-hidden="true" />
                            <span>
                              {packagesSection.incompleteBadgeLabel.trim() || 'Details incomplete'}
                            </span>
                          </span>
                        ) : null}
                      </div>

                      <h3 className="wg-setup-pkg-title">{pkg.title}</h3>
                      {pkg.tagline.trim() ? (
                        <p className="wg-setup-pkg-tagline">{pkg.tagline}</p>
                      ) : null}
                      {pkg.summary.trim() ? (
                        <p className="wg-setup-pkg-summary">{pkg.summary}</p>
                      ) : (
                        <p className="wg-setup-pkg-summary text-[var(--wg-ink-muted)] italic">
                          Package summary pending confirmation.
                        </p>
                      )}

                      {pkg.recommendedFor.trim() ? (
                        <p className="mt-3 text-xs font-semibold text-[var(--wg-ink-muted)]">
                          Best suited for: {pkg.recommendedFor}
                        </p>
                      ) : null}

                      {filledHighlights.length > 0 ? (
                        <ul className="wg-setup-pkg-list" aria-label={`${pkg.title} deliverables`}>
                          {filledHighlights.map((line, idx) => (
                            <li key={`${pkg.id}-hl-${idx}`} className="wg-setup-pkg-item">
                              <Check
                                size={15}
                                className="mt-0.5 shrink-0 text-[var(--wg-ink)]"
                                aria-hidden="true"
                              />
                              <span>{line}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="wg-setup-pkg-incomplete-note">
                          Included deliverables are being finalised in CMS. Contact our team for a custom scope sheet.
                        </p>
                      )}

                      {plannerPublished && !status.canLaunchPlanner ? (
                        <p className="wg-setup-pkg-incomplete-note">
                          Planner handoff requires a public package slug. Request a direct consultation meanwhile.
                        </p>
                      ) : null}

                      <div className="wg-setup-pkg-actions">
                        <button
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => onSelectPackage(pkg.id)}
                          className="w-full rounded-full border-2 border-[var(--wg-ink)] bg-white px-4 py-2 text-xs font-bold text-[var(--wg-ink)] transition hover:bg-[var(--wg-canvas-soft)]"
                        >
                          {isSelected ? `Selected: ${pkg.title}` : `Select ${pkg.title}`}
                        </button>

                        {pkgPlannerHref ? (
                          <ActionButton
                            variant="yellow"
                            href={pkgPlannerHref}
                            icon={<ArrowRight size={16} />}
                            iconPosition="end"
                          >
                            {pkg.ctaLabel.trim() ||
                              packagesSection.plannerButtonLabel ||
                              'Continue in Kindergarten Planner'}
                          </ActionButton>
                        ) : null}

                        {pkgPlannerHref ? (
                          <ActionButton variant="outline" size="sm" href={pkgConsultationHref}>
                            {packagesSection.consultationFallbackLabel ||
                              'Request Setup Consultation'}
                          </ActionButton>
                        ) : (
                          <ActionButton
                            variant="navy"
                            href={isPreview ? undefined : pkgConsultationHref}
                            disabled={isPreview}
                            icon={<ArrowRight size={16} />}
                            iconPosition="end"
                          >
                            {packagesSection.consultationFallbackLabel ||
                              'Request Setup Consultation'}
                          </ActionButton>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>

              {activePackage ? (
                <div className="wg-setup-handoff-bar" aria-live="polite">
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[var(--wg-ink-muted)]">
                      Selected Setup Package
                    </p>
                    <p className="text-base font-extrabold text-[var(--wg-ink)]">
                      {activePackage.title}
                      {cleanSetupSlug(activePackage.slug) ? (
                        <span className="ml-2 text-xs font-semibold text-[var(--wg-ink-muted)]">
                          ({cleanSetupSlug(activePackage.slug)})
                        </span>
                      ) : null}
                    </p>
                  </div>

                  {!isPreview ? (
                    <div className="flex flex-wrap items-center gap-2.5">
                      {activePlannerHref ? (
                        <ActionButton
                          variant="yellow"
                          href={activePlannerHref}
                          icon={<ArrowRight size={16} />}
                          iconPosition="end"
                        >
                          {packagesSection.plannerButtonLabel ||
                            'Continue in Kindergarten Planner'}
                        </ActionButton>
                      ) : (
                        <ActionButton
                          variant="navy"
                          href={activeConsultationHref}
                          icon={<ArrowRight size={16} />}
                          iconPosition="end"
                        >
                          {packagesSection.consultationFallbackLabel ||
                            'Request Setup Consultation'}
                        </ActionButton>
                      )}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {visibleCriteria.length > 0 ? (
                <div
                  role="region"
                  tabIndex={0}
                  aria-labelledby={compareCaptionId}
                  className="wg-setup-compare-wrap"
                >
                  <table className="wg-setup-compare-table">
                    <caption id={compareCaptionId}>
                      {packagesSection.comparisonHeading.trim() ||
                        'Side-by-Side Scope Comparison'}
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col">Scope Area</th>
                        {visiblePackages.map((pkg, pkgIdx) => (
                          <th
                            key={pkg.id}
                            scope="col"
                            className={
                              pkgIdx === activePackageIndex ? 'bg-[var(--wg-sun-soft)]' : undefined
                            }
                          >
                            {pkg.title}
                            {pkgIdx === activePackageIndex ? ' (Selected)' : ''}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {visibleCriteria.map((criterion) => (
                        <tr key={criterion.id}>
                          <th scope="row">
                            <span>{criterion.label}</span>
                            {criterion.description.trim() ? (
                              <span className="mt-0.5 block text-xs font-normal text-[var(--wg-ink-muted)]">
                                {criterion.description}
                              </span>
                            ) : null}
                          </th>
                          {visiblePackages.map((pkg, pkgIdx) => {
                            const rawCell = pkg.comparisonValues[criterion.id];
                            const hasValue = typeof rawCell === 'string' && rawCell.trim().length > 0;
                            const isActiveCol = pkgIdx === activePackageIndex;
                            return (
                              <td
                                key={`${criterion.id}-${pkg.id}`}
                                data-package-label={pkg.title}
                                className={[
                                  isActiveCol ? 'wg-setup-compare-cell--selected' : '',
                                  !hasValue ? 'wg-setup-compare-cell--missing' : '',
                                ]
                                  .filter(Boolean)
                                  .join(' ')}
                              >
                                {hasValue ? rawCell : 'To be confirmed'}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </>
          )}
        </SectionBand>
      ) : null}

      {closingCta.visible ? (
        <SectionBand id="setup-closing" surface="canvas" spacing="compact">
          <CtaBanner
            variant="navy-hill"
            title={
              closingCta.heading.title.trim() ||
              'Ready to Map Your Kindergarten Setup?'
            }
            subtitle={closingCta.heading.subtitle}
            image={closingCta.image.src || undefined}
            imageAlt={closingCta.image.alt}
            primaryAction={resolvedBannerPrimary}
            secondaryAction={resolvedBannerSecondary}
          />
        </SectionBand>
      ) : null}
    </WondergartenShell>
  );
}

export default CompleteSetupView;
