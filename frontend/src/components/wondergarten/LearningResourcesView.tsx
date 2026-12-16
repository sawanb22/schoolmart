import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import type { CatalogueProduct } from '@/hooks/useWondergartenCatalogue';
import { ActionButton, CtaBanner } from './WondergartenActions';
import { brochureHandoffUrl } from '@/lib/brochure-handoff';
import { SectionBand, SectionHeading, WondergartenShell } from './WondergartenLayout';
import { WondergartenMedia } from './WondergartenMedia';
import { WondergartenEmptyState } from './WondergartenStates';
import { LearningResourcesGroupCard } from './LearningResourcesGroupCard';
import { isCleanPublishedLink, type LearningResourcesConfig } from './learningResourcesConfig';
import './learning-resources.css';

export interface LearningResourcesViewProps {
  config: LearningResourcesConfig;
  inventoryProducts?: readonly CatalogueProduct[];
  inventoryLoading?: boolean;
  inventoryError?: boolean;
  onRetryInventory?: () => void;
  isPreview?: boolean;
  publishedPaths?: ReadonlySet<string>;
}

const ALL_GROUPS_TAB = 'all';

export function LearningResourcesView({
  config,
  inventoryProducts = [],
  inventoryLoading = false,
  inventoryError = false,
  onRetryInventory,
  isPreview,
  publishedPaths,
}: LearningResourcesViewProps) {
  const heroTitleId = useId();
  const groupsTitleId = useId();
  const panelId = useId();
  const downloadsTitleId = useId();
  const [selectedGroupId, setSelectedGroupId] = useState<string>(ALL_GROUPS_TAB);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const visibleGroups = useMemo(
    () => config.groups.filter((group) => group.visible !== false && group.title.trim().length > 0),
    [config.groups]
  );

  const effectiveTabId = useMemo(() => {
    if (selectedGroupId === ALL_GROUPS_TAB) {
      return ALL_GROUPS_TAB;
    }
    return visibleGroups.some((group) => group.id === selectedGroupId)
      ? selectedGroupId
      : ALL_GROUPS_TAB;
  }, [selectedGroupId, visibleGroups]);

  const displayedGroups = useMemo(
    () =>
      effectiveTabId === ALL_GROUPS_TAB
        ? visibleGroups
        : visibleGroups.filter((group) => group.id === effectiveTabId),
    [effectiveTabId, visibleGroups]
  );

  const tabs = useMemo(
    () => [
      { id: ALL_GROUPS_TAB, label: 'All materials', count: visibleGroups.length },
      ...visibleGroups.map((group) => ({
        id: group.id,
        label: group.title,
        count: group.outcomes.filter((o) => o.visible !== false && o.title.trim()).length,
      })),
    ],
    [visibleGroups]
  );

  const validDownloadables = useMemo(
    () =>
      config.downloadableSection.items.filter(
        (item) => item.visible !== false && item.title.trim() && item.brochureSlug
      ),
    [config.downloadableSection.items]
  );

  const showPrimaryHeroCta = isCleanPublishedLink(config.hero.primaryCta, publishedPaths);
  const showSecondaryHeroCta =
    config.downloadableSection.visible !== false &&
    isCleanPublishedLink(config.hero.secondaryCta, publishedPaths);

  const showPrimaryClosingCta = isCleanPublishedLink(config.closingCta.primaryCta, publishedPaths);
  const showSecondaryClosingCta = isCleanPublishedLink(
    config.closingCta.secondaryCta,
    publishedPaths
  );

  function activateTab(index: number) {
    const target = tabs[index];
    if (!target) return;
    setSelectedGroupId(target.id);
    const btn = tabRefs.current[index];
    btn?.focus();
    btn?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (tabs.length <= 1) return;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      activateTab((index + 1) % tabs.length);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      activateTab((index - 1 + tabs.length) % tabs.length);
    } else if (event.key === 'Home') {
      event.preventDefault();
      activateTab(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      activateTab(tabs.length - 1);
    }
  }

  const hasHeroImage = Boolean(config.hero.heroImage.src?.trim());
  const selectedTabDomId = `wg-lr-tab-${effectiveTabId}`;

  return (
    <WondergartenShell
      as="article"
      surface="canvas"
      skipTargetId="learning-resources-content"
      className="wg-lr-page"
    >
      {config.hero.visible === false && <h1 className="sr-only">Learning Resources</h1>}
      <SectionBand
        visible={config.hero.visible}
        surface="sky"
        decorativeShape="sky-cloud"
        spacing="hero"
        ariaLabelledBy={heroTitleId}
      >
        <div className={`wg-lr-hero-grid ${hasHeroImage ? '' : 'wg-lr-hero-grid--single'}`}>
          <div className="min-w-0">
            <SectionHeading
              id={heroTitleId}
              as="h1"
              eyebrow={config.hero.heading.eyebrow}
              showEyebrowLine
              title={config.hero.heading.title || 'Learning Resources'}
              accentWord={config.hero.heading.accentWord}
              subtitle={config.hero.heading.subtitle}
            />

            {(showPrimaryHeroCta || showSecondaryHeroCta) && (
              <div className="wg-lr-hero-actions">
                {showPrimaryHeroCta && (
                  <ActionButton
                    variant="yellow"
                    href={config.hero.primaryCta.href}
                    openInNewTab={config.hero.primaryCta.openInNewTab}
                  >
                    {config.hero.primaryCta.label}
                  </ActionButton>
                )}
                {showSecondaryHeroCta && (
                  <ActionButton
                    variant="outline"
                    href={config.hero.secondaryCta.href}
                    openInNewTab={config.hero.secondaryCta.openInNewTab}
                  >
                    {config.hero.secondaryCta.label}
                  </ActionButton>
                )}
              </div>
            )}
          </div>

          {hasHeroImage && (
            <div className="wg-lr-hero-visual">
              <WondergartenMedia
                src={config.hero.heroImage.src}
                alt={config.hero.heroImage.alt || config.hero.heading.title}
                frame="blob"
                aspect="hero-blob"
                priority
              />
            </div>
          )}
        </div>
      </SectionBand>

      <SectionBand
        id="learning-resources-content"
        surface="canvas"
        ariaLabelledBy={groupsTitleId}
      >
        <SectionHeading
          id={groupsTitleId}
          as="h2"
          eyebrow={config.groupsHeading.eyebrow}
          showEyebrowLine
          title={config.groupsHeading.title}
          accentWord={config.groupsHeading.accentWord}
          subtitle={config.groupsHeading.subtitle}
        />

        {visibleGroups.length === 0 ? (
          <div className="wg-lr-panel">
            <WondergartenEmptyState
              icon="resources"
              title={config.emptyGroupsMessage}
              primaryAction={publishedPaths?.has('/furniture') ? { label: 'Browse Furniture Catalogue', href: '/furniture' } : undefined}
              secondaryAction={{ label: 'Request Quote', href: '/request-quote' }}
            />
          </div>
        ) : (
          <>
            <div className="wg-lr-tabs-wrap">
              <div
                role="tablist"
                aria-label="Learning resource groups"
                className="wg-lr-tablist"
              >
                {tabs.map((tab, index) => {
                  const selected = effectiveTabId === tab.id;
                  return (
                    <button
                      key={tab.id}
                      ref={(el) => {
                        tabRefs.current[index] = el;
                      }}
                      id={`wg-lr-tab-${tab.id}`}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      aria-controls={panelId}
                      tabIndex={selected ? 0 : -1}
                      onClick={() => setSelectedGroupId(tab.id)}
                      onKeyDown={(event) => handleTabKeyDown(event, index)}
                      className="wg-lr-tab"
                    >
                      <span>{tab.label}</span>
                      <span className="wg-lr-tab-count" aria-hidden="true">
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              role="tabpanel"
              id={panelId}
              aria-labelledby={selectedTabDomId}
              className="wg-lr-panel wg-lr-groups-stack"
            >
              {displayedGroups.map((group) => (
                <LearningResourcesGroupCard
                  key={group.id}
                  group={group}
                  inventoryProducts={inventoryProducts}
                  inventoryLoading={inventoryLoading}
                  inventoryError={inventoryError}
                  onRetryInventory={onRetryInventory}
                  missingProductLabel={config.missingProductLabel}
                  missingProductMessage={config.missingProductMessage}
                  emptyInventoryMessage={config.emptyInventoryMessage}
                  publishedPaths={publishedPaths}
                />
              ))}
            </div>
          </>
        )}
      </SectionBand>

      <SectionBand
        id="downloadable-resources"
        visible={config.downloadableSection.visible}
        surface="warm"
        ariaLabelledBy={downloadsTitleId}
      >
        <div className="wg-lr-downloads-shell">
          <div className="min-w-0">
            <SectionHeading
              id={downloadsTitleId}
              as="h2"
              eyebrow={config.downloadableSection.heading.eyebrow}
              showEyebrowLine
              title={config.downloadableSection.heading.title}
              accentWord={config.downloadableSection.heading.accentWord}
              subtitle={config.downloadableSection.heading.subtitle}
            />
            {config.downloadableSection.note.trim() ? (
              <p className="wg-lr-downloads-note">{config.downloadableSection.note}</p>
            ) : null}
          </div>

          <div className="wg-lr-downloads-panel">
            {validDownloadables.length > 0 ? (
              <ul className="space-y-3">
                {validDownloadables.map(item => (
                  <li key={item.id}>
                    <ActionButton disabled={isPreview} href={isPreview ? undefined : brochureHandoffUrl(item.brochureSlug)}>{item.title}</ActionButton>
                  </li>
                ))}
              </ul>
            ) : (
              <WondergartenEmptyState
                icon="reading"
                title={config.downloadableSection.emptyMessage}
              />
            )}
          </div>
        </div>
      </SectionBand>

      <SectionBand visible={config.closingCta.visible} surface="canvas" spacing="compact">
        <CtaBanner
          variant="navy-hill"
          eyebrow={config.closingCta.heading.eyebrow}
          title={config.closingCta.heading.title}
          subtitle={config.closingCta.heading.subtitle}
          image={config.closingCta.image.src || undefined}
          imageAlt={config.closingCta.image.alt}
          primaryAction={
            showPrimaryClosingCta
              ? {
                  label: config.closingCta.primaryCta.label,
                  href: config.closingCta.primaryCta.href,
                  openInNewTab: config.closingCta.primaryCta.openInNewTab,
                }
              : undefined
          }
          secondaryAction={
            showSecondaryClosingCta
              ? {
                  label: config.closingCta.secondaryCta.label,
                  href: config.closingCta.secondaryCta.href,
                  openInNewTab: config.closingCta.secondaryCta.openInNewTab,
                }
              : undefined
          }
        />
      </SectionBand>
    </WondergartenShell>
  );
}

export default LearningResourcesView;
