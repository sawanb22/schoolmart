import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import { ActionButton } from './WondergartenActions';
import { ToneIconBadge, WondergartenMedia } from './WondergartenMedia';
import { WondergartenEmptyState } from './WondergartenStates';
import {
  resolvePublishedPlayHref,
  type PlaySolutionCategoryId,
  type PlaySolutionCategoryItem,
} from './playSolutionsConfig';
import './playSolutions.css';

export interface PlaySolutionsCategoryPickerProps {
  categories: readonly PlaySolutionCategoryItem[];
  selectedId?: PlaySolutionCategoryId | null;
  onSelect?: (id: PlaySolutionCategoryId) => void;
  onQuote?: (id: PlaySolutionCategoryId) => void;
  publishedPaths?: ReadonlySet<string>;
}

export function PlaySolutionsCategoryPicker({
  categories,
  selectedId,
  onSelect,
  onQuote,
  publishedPaths,
}: PlaySolutionsCategoryPickerProps) {
  const baseId = useId();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [internalSelected, setInternalSelected] = useState<PlaySolutionCategoryId | null>(null);

  const candidateId = selectedId !== undefined ? selectedId : internalSelected;
  const activeIndex = Math.max(
    0,
    categories.findIndex((item) => item.id === candidateId)
  );
  const active = categories[activeIndex] ?? null;

  function selectByIndex(index: number, moveFocus = false) {
    const target = categories[index];
    if (!target) return;
    if (selectedId === undefined) {
      setInternalSelected(target.id);
    }
    onSelect?.(target.id);
    if (moveFocus) {
      tabRefs.current[index]?.focus();
    }
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (categories.length === 0) return;
    const lastIndex = categories.length - 1;
    let nextIndex: number | null = null;

    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = index >= lastIndex ? 0 : index + 1;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = index <= 0 ? lastIndex : index - 1;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = lastIndex;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      selectByIndex(nextIndex, true);
    }
  }

  if (categories.length === 0 || !active) {
    return (
      <div className="space-y-4">
        <WondergartenEmptyState
          icon="play"
          title="No play categories are published yet"
          description="Play solution categories will appear here once enabled in CMS page settings."
        />
        <ActionButton variant="navy" disabled>
          Request a quote
        </ActionButton>
      </div>
    );
  }

  const activeTabId = `${baseId}-tab-${active.id}`;
  const activePanelId = `${baseId}-panel-${active.id}`;
  const hasImage = Boolean(active.image?.src?.trim());
  const visibleHighlights = active.highlights.map((point) => point.trim()).filter(Boolean);
  const hasAgeGuidance = active.ageGuidance.trim().length > 0;
  const hasSafetyInfo = active.safetyInfo.trim().length > 0;
  const resolvedProductHref = resolvePublishedPlayHref(active.productGroupHref, publishedPaths);

  return (
    <div>
      <div role="tablist" aria-label="Play solution categories" className="wg-play-tablist">
        {categories.map((category, index) => {
          const isSelected = category.id === active.id;
          return (
            <button
              key={category.id}
              ref={(element) => {
                tabRefs.current[index] = element;
              }}
              id={`${baseId}-tab-${category.id}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`${baseId}-panel-${category.id}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => selectByIndex(index, false)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
              className="wg-play-tab"
            >
              <ToneIconBadge icon={category.icon} tone={category.tone} size="md" shape="circle" />
              <span className="wg-play-tab-text">
                <span className="wg-play-tab-title">{category.title}</span>
                {category.tagline.trim() ? (
                  <span className="wg-play-tab-tagline">{category.tagline}</span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={activePanelId}
        aria-labelledby={activeTabId}
        tabIndex={0}
        className={`wg-play-panel ${hasImage ? 'wg-play-panel--with-media' : ''}`}
      >
        {hasImage ? (
          <div className="min-w-0">
            <WondergartenMedia
              src={active.image.src}
              alt={active.image.alt || `${active.title} environment`}
              frame="rounded"
              aspect="landscape"
            />
          </div>
        ) : null}

        <div className="min-w-0">
          {active.tagline.trim() ? (
            <span className="wg-play-panel-badge">{active.tagline}</span>
          ) : null}
          <h2 className="wg-play-panel-title">{active.title}</h2>
          {active.description.trim() ? (
            <p className="wg-play-panel-desc">{active.description}</p>
          ) : null}

          {visibleHighlights.length > 0 ? (
            <ul className="wg-play-highlights">
              {visibleHighlights.map((point, idx) => (
                <li key={`${active.id}-hl-${idx}`} className="wg-play-highlight-item">
                  <CheckCircle2
                    size={16}
                    className="mt-0.5 shrink-0 text-[var(--wg-ink)]"
                    aria-hidden="true"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          ) : null}

          <div className="wg-play-safety-card" aria-label="Documented safety guidance">
            <p className="wg-play-safety-title">
              <ShieldCheck size={16} aria-hidden="true" />
              <span>Documented Safety &amp; Age Guidance</span>
            </p>
            <div className="wg-play-safety-meta">
              {hasAgeGuidance ? (
                <p>
                  <strong>Approved age guidance:</strong> {active.ageGuidance}
                </p>
              ) : null}
              {hasSafetyInfo ? <p>{active.safetyInfo}</p> : null}
              {!hasAgeGuidance && !hasSafetyInfo ? (
                <p>
                  Documented safety specifications and approved age guidance appear here when
                  configured in the CMS for {active.title}.
                </p>
              ) : null}
            </div>
          </div>

          <div className="wg-play-panel-actions">
            <ActionButton
              variant="navy"
              disabled={!active || !onQuote}
              onClick={() => active && onQuote?.(active.id)}
              icon={<ArrowRight size={16} />}
              iconPosition="end"
            >
              {`Request a quote — ${active.title}`}
            </ActionButton>

            {resolvedProductHref && active.productGroupLabel.trim() ? (
              <ActionButton variant="outline" href={resolvedProductHref}>
                {active.productGroupLabel}
              </ActionButton>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
