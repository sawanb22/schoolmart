import { useEffect, useId, useRef, type KeyboardEvent } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { ActionButton } from './WondergartenActions';
import { ToneIconBadge, WondergartenMedia } from './WondergartenMedia';
import { WondergartenEmptyState } from './WondergartenStates';
import type { AgeWiseStageId, AgeWiseStageItem } from './ageWiseConfig';
import './ageWise.css';

export interface AgeWiseStageExplorerProps {
  stages: readonly AgeWiseStageItem[];
  selectedId: AgeWiseStageId | null;
  onSelectStage: (id: AgeWiseStageId) => void;
  onPlanStage?: (id: AgeWiseStageId) => void;
  plannerHref?: string;
}

export function AgeWiseStageExplorer({
  stages,
  selectedId,
  onSelectStage,
  onPlanStage,
  plannerHref,
}: AgeWiseStageExplorerProps) {
  const baseId = useId();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const activeIndex = Math.max(
    0,
    stages.findIndex((item) => item.id === selectedId)
  );
  const activeStage = stages[activeIndex] ?? null;

  useEffect(() => {
    if (!activeStage) return;
    const tabButton = tabRefs.current[activeIndex];
    tabButton?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }, [activeIndex, activeStage]);

  function selectByIndex(index: number, moveFocus = false) {
    const target = stages[index];
    if (!target) return;
    onSelectStage(target.id);
    const tabButton = tabRefs.current[index];
    tabButton?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    if (moveFocus) {
      tabButton?.focus();
    }
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (stages.length === 0) return;
    const lastIndex = stages.length - 1;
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

  if (stages.length === 0 || !activeStage) {
    return (
      <div className="wg-age-panel">
        <WondergartenEmptyState
          icon="age"
          title="No age-wise stages are published yet"
          description="Use the stage editor to enable Toddler / Playgroup, Nursery, LKG, or UKG learning configurations."
        />
        <div className="mt-4">
          <ActionButton variant="navy" disabled>
            Plan age-wise classroom
          </ActionButton>
        </div>
      </div>
    );
  }

  const activeTabId = `${baseId}-tab-${activeStage.id}`;
  const visibleHighlights = activeStage.highlights.map((item) => item.trim()).filter(Boolean);
  const hasMedia = Boolean(activeStage.media?.src?.trim());

  return (
    <div>
      <div role="tablist" aria-label="Age-wise learning stages" className="wg-age-tablist">
        {stages.map((stage, index) => {
          const isSelected = stage.id === activeStage.id;
          return (
            <button
              key={stage.id}
              ref={(element) => {
                tabRefs.current[index] = element;
              }}
              id={`${baseId}-tab-${stage.id}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => selectByIndex(index, false)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
              className="wg-age-tab"
            >
              <ToneIconBadge icon={stage.icon} tone={stage.tone} size="md" shape="circle" />
              <span className="wg-age-tab-text">
                <span className="wg-age-tab-title">{stage.title}</span>
                {stage.ageRange.trim() ? (
                  <span className="wg-age-tab-age">{stage.ageRange}</span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>

      <div
        id={`${baseId}-panel-${activeStage.id}`}
        role="tabpanel"
        aria-labelledby={activeTabId}
        className="wg-age-panel"
      >
        <div
          className={`wg-age-stage-grid ${hasMedia ? 'wg-age-stage-grid--with-media' : ''}`}
        >
          <div className="min-w-0">
            <div className="wg-age-stage-badges">
              {activeStage.ageRange.trim() ? (
                <span className="wg-age-stage-pill">{activeStage.ageRange}</span>
              ) : null}
              <span className="wg-age-ref-eyebrow">Approved Early-Years Stage</span>
            </div>

            <h3 className="wg-age-stage-title">{activeStage.title}</h3>

            {activeStage.summary.trim() ? (
              <p className="wg-age-stage-summary">{activeStage.summary}</p>
            ) : null}

            {visibleHighlights.length > 0 ? (
              <ul className="wg-age-stage-highlights">
                {visibleHighlights.map((point, index) => (
                  <li key={`${activeStage.id}-hl-${index}`} className="wg-age-stage-highlight">
                    <CheckCircle2
                      size={18}
                      aria-hidden="true"
                      className="mt-0.5 shrink-0 text-[var(--wg-ink)]"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            ) : null}

            <div className="wg-age-stage-actions">
              <ActionButton
                variant="navy"
                disabled={!onPlanStage}
                onClick={() => onPlanStage?.(activeStage.id)}
                icon={<ArrowRight size={16} />}
                iconPosition="end"
              >
                {activeStage.ctaLabel.trim() || `Plan ${activeStage.title} Room`}
              </ActionButton>

              {plannerHref ? (
                <ActionButton variant="outline" href={plannerHref}>
                  Open Kindergarten Planner
                </ActionButton>
              ) : null}
            </div>
          </div>

          {hasMedia ? (
            <div className="wg-age-stage-media">
              <WondergartenMedia
                src={activeStage.media.src}
                alt={activeStage.media.alt || `${activeStage.title} classroom view`}
                frame="plain"
                aspect="landscape"
              />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
