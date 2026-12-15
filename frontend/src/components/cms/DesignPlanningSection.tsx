import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import {
  ToneIconBadge,
  WondergartenEmptyState,
  WondergartenLink,
  type WgIconKey,
  type WgTone,
} from '@/components/wondergarten';
import type {
  KindergartenDesignPlanningConfig,
  KindergartenPlanningPillarConfig,
  KindergartenPlanningVisualKey,
} from './kindergarten-config';
import { DesignPlanningVisual } from './DesignPlanningVisual';

export interface DesignPlanningSectionProps {
  planning: KindergartenDesignPlanningConfig;
}

const PILLAR_ICON_MAP: Record<KindergartenPlanningVisualKey, WgIconKey> = {
  philosophy: 'curriculum',
  curriculum: 'resources',
  'classroom-layouts': 'design',
  'floor-plans': 'architecture',
  '3d-visualisation': 'tech',
};

const PILLAR_TONE_MAP: Record<KindergartenPlanningVisualKey, WgTone> = {
  philosophy: 'sun',
  curriculum: 'mint',
  'classroom-layouts': 'sky',
  'floor-plans': 'lavender',
  '3d-visualisation': 'sky',
};

function findPillarIndexForHash(
  hash: string,
  pillars: KindergartenPlanningPillarConfig[]
): number {
  const cleanHash = hash.replace(/^#/, '').trim().toLowerCase();
  if (!cleanHash || pillars.length === 0) {
    return -1;
  }
  return pillars.findIndex(
    (pillar) =>
      pillar.anchorId.toLowerCase() === cleanHash || pillar.id.toLowerCase() === cleanHash
  );
}

export function DesignPlanningSection({ planning }: DesignPlanningSectionProps) {
  const { hash } = useLocation();
  const baseId = useId();
  const headingId = `${baseId}-heading`;
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [trackedHash, setTrackedHash] = useState(hash);
  const [selectedIndex, setSelectedIndex] = useState(() => {
    const matched = findPillarIndexForHash(hash, planning.pillars);
    return matched >= 0 ? matched : 0;
  });

  const pillars = planning.pillars;

  if (hash !== trackedHash) {
    setTrackedHash(hash);
    const matched = findPillarIndexForHash(hash, pillars);
    if (matched >= 0) {
      setSelectedIndex(matched);
    }
  }

  if (planning.visible === false) {
    return null;
  }

  const safeSelectedIndex =
    pillars.length > 0 ? Math.min(Math.max(selectedIndex, 0), pillars.length - 1) : 0;

  const activateTab = (nextIndex: number, moveFocus = false) => {
    if (pillars.length === 0) return;
    const bounded = ((nextIndex % pillars.length) + pillars.length) % pillars.length;
    setSelectedIndex(bounded);
    const targetButton = tabRefs.current[bounded];
    if (targetButton) {
      if (moveFocus) {
        targetButton.focus();
      }
      if (typeof targetButton.scrollIntoView === 'function') {
        targetButton.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    }
  };

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (pillars.length === 0) return;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      activateTab(index + 1, true);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      activateTab(index - 1, true);
    } else if (event.key === 'Home') {
      event.preventDefault();
      activateTab(0, true);
    } else if (event.key === 'End') {
      event.preventDefault();
      activateTab(pillars.length - 1, true);
    }
  };

  const uniqueAnchors = Array.from(
    new Set(pillars.map((pillar) => pillar.anchorId).filter(Boolean))
  );

  return (
    <section
      id="planning"
      className="kg-planning-section"
      aria-labelledby={headingId}
    >
      {uniqueAnchors.map((anchorId) => (
        <span
          key={anchorId}
          id={anchorId}
          className="kg-planning-anchor"
          aria-hidden="true"
        />
      ))}

      <div className="kg-wrap">
        <div className="kg-planning-header">
          <p className="kg-eyebrow">
            {planning.eyebrow}{' '}
            <span className="kg-eyebrow-line" aria-hidden="true" />
          </p>
          <h2 id={headingId} className="kg-section-title kg-planning-title">
            {planning.title}
          </h2>
          <p className="kg-section-copy kg-planning-subtitle">{planning.subtitle}</p>
        </div>

        {pillars.length === 0 ? (
          <WondergartenEmptyState
            icon="architecture"
            title="Design and planning modules are being updated."
            description="Connect with our spatial team for tailored kindergarten philosophy, floor plans, and 3D classroom concepts."
            primaryAction={{ label: 'Book Planning Consultation', href: '/request-quote' }}
          />
        ) : (
          <div className="kg-planning-studio">
            <div
              role="tablist"
              aria-label="Design and planning capabilities"
              className="kg-planning-tablist"
            >
              {pillars.map((pillar, index) => {
                const isSelected = index === safeSelectedIndex;
                const tabId = `${baseId}-tab-${pillar.id}`;
                return (
                  <button
                    key={pillar.id}
                    ref={(el) => {
                      tabRefs.current[index] = el;
                    }}
                    id={tabId}
                    aria-controls={tabId + "-panel"}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    tabIndex={isSelected ? 0 : -1}
                    className="kg-planning-tab"
                    onClick={() => activateTab(index)}
                    onKeyDown={(event) => handleTabKeyDown(event, index)}
                  >
                    <ToneIconBadge
                      icon={PILLAR_ICON_MAP[pillar.visualKey]}
                      tone={PILLAR_TONE_MAP[pillar.visualKey]}
                      size="md"
                      shape="circle"
                      className="kg-planning-tab-icon"
                    />
                    <span className="kg-planning-tab-copy">
                      <span className="kg-planning-tab-title">{pillar.title}</span>
                      <span className="kg-planning-tab-tagline">{pillar.tagline}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            {pillars.map((pillar, index) => {
              const isSelected = index === safeSelectedIndex;
              const tabId = `${baseId}-tab-${pillar.id}`;
              return (
                <div
                  key={pillar.id}
                  role="tabpanel"
                  id={tabId + "-panel"}
                  aria-labelledby={tabId}
                  tabIndex={0}
                  hidden={!isSelected}
                  className="kg-planning-panel"
                >
                  <div className="kg-planning-panel-inner">
                    <div className="kg-planning-panel-copy">
                      <span className="kg-tone-badge wg-tone-badge--sky kg-planning-badge">
                        {pillar.badge}
                      </span>
                      <h3 className="kg-planning-panel-title">{pillar.title}</h3>
                      <p className="kg-planning-panel-summary">{pillar.summary}</p>

                      {pillar.metrics.length > 0 && (
                        <div className="kg-planning-metrics" aria-label={`${pillar.title} specifications`}>
                          {pillar.metrics.map((metric) => (
                            <span key={metric} className="kg-planning-metric-pill">
                              {metric}
                            </span>
                          ))}
                        </div>
                      )}

                      {pillar.highlights.length > 0 && (
                        <ul className="kg-planning-highlights">
                          {pillar.highlights.map((item) => (
                            <li key={item} className="kg-planning-highlight-item">
                              <CheckCircle2
                                size={16}
                                className="kg-planning-highlight-check"
                                aria-hidden="true"
                              />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      )}

                      {pillar.ctaLabel && (
                        <div className="kg-planning-panel-actions">
                          <WondergartenLink
                            href={pillar.ctaHref}
                            fallbackHref="/request-quote"
                            className="kg-btn-dark"
                          >
                            <span>{pillar.ctaLabel}</span>
                            <ArrowRight size={15} aria-hidden="true" />
                          </WondergartenLink>
                        </div>
                      )}
                    </div>

                    <div className="kg-planning-panel-visual">
                      <DesignPlanningVisual
                        visualKey={pillar.visualKey}
                        title={pillar.title}
                        image={pillar.image}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
