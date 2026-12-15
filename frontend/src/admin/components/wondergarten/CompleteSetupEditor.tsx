import { AlertTriangle, RotateCcw } from 'lucide-react';
import {
  WONDERGARTEN_TONES,
  type WgTone,
} from '@/components/wondergarten/tokens';
import {
  assessPackageCompleteness,
  completeSetupConfig,
  DEFAULT_COMPLETE_SETUP_CONFIG,
  extractCompleteSetupValue,
  isCleanCompleteSetupHref,
  isValidSetupSlug,
  type CompleteSetupBeforeAfterItem,
  type CompleteSetupConfig,
  type CompleteSetupCriterion,
  type CompleteSetupPackageItem,
  type CompleteSetupStageItem,
} from '@/components/wondergarten/completeSetupConfig';
import {
  WgEditorSection,
  WgLinkFieldEditor,
  WgMediaPickerField,
  WgRepeatableListEditor,
  WgTextField,
} from './WgEditorFields';

export interface CompleteSetupEditorProps {
  value?: unknown;
  pageData?: Record<string, unknown> | null;
  onChange: (next: CompleteSetupConfig) => void;
}

function getSetupHrefError(rawHref: string): string | undefined {
  const trimmed = rawHref.trim();
  if (!trimmed) {
    return undefined;
  }
  if (/^\/p(?:[/?#]|$)/i.test(trimmed)) {
    return 'Legacy /p/ URLs are not permitted. Use a clean route like /kindergarten-planner.';
  }
  if (!isCleanCompleteSetupHref(trimmed)) {
    return 'Enter a clean internal path (e.g. /kindergarten-planner), #section anchor, or https:// URL.';
  }
  return undefined;
}

function getSlugInputError(rawSlug: string): string | undefined {
  const trimmed = rawSlug.trim();
  if (!trimmed) {
    return 'A clean package slug (e.g. signature-wing-setup) is required before passing to the planner.';
  }
  if (/^\/p(?:[/?#]|$)/i.test(trimmed)) {
    return 'Legacy /p/ paths are not allowed as package slugs.';
  }
  if (!isValidSetupSlug(trimmed)) {
    return 'Use lowercase letters, numbers, and single hyphens only (no leading or trailing hyphens).';
  }
  return undefined;
}

function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) {
    return [...items];
  }
  const next = [...items];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}

function generateItemId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export function CompleteSetupEditor({ value, pageData, onChange }: CompleteSetupEditorProps) {
  const rawInput = value !== undefined ? value : extractCompleteSetupValue(pageData);
  const config = completeSetupConfig(rawInput);
  const { hero, journey, transformations, packagesSection, closingCta } = config;

  const visibleCriteria = packagesSection.criteria.filter(
    (item) => item.visible !== false && item.label.trim().length > 0
  );

  const updateStage = (index: number, patch: Partial<CompleteSetupStageItem>) => {
    onChange({
      ...config,
      journey: {
        ...journey,
        stages: journey.stages.map((item, idx) => (idx === index ? { ...item, ...patch } : item)),
      },
    });
  };

  const updateTransformation = (
    index: number,
    patch: Partial<CompleteSetupBeforeAfterItem>
  ) => {
    onChange({
      ...config,
      transformations: {
        ...transformations,
        items: transformations.items.map((item, idx) =>
          idx === index ? { ...item, ...patch } : item
        ),
      },
    });
  };

  const updateCriterion = (index: number, patch: Partial<CompleteSetupCriterion>) => {
    onChange({
      ...config,
      packagesSection: {
        ...packagesSection,
        criteria: packagesSection.criteria.map((item, idx) =>
          idx === index ? { ...item, ...patch } : item
        ),
      },
    });
  };

  const updatePackage = (index: number, patch: Partial<CompleteSetupPackageItem>) => {
    onChange({
      ...config,
      packagesSection: {
        ...packagesSection,
        packages: packagesSection.packages.map((item, idx) =>
          idx === index ? { ...item, ...patch } : item
        ),
      },
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
        <p className="text-xs font-semibold text-slate-700">
          Edit turnkey stages & order, before/after room visuals, setup packages, and planner handoff slugs.
        </p>
        <button
          type="button"
          onClick={() => onChange(completeSetupConfig(DEFAULT_COMPLETE_SETUP_CONFIG))}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset defaults</span>
        </button>
      </div>

      <WgEditorSection
        title="Hero & Turnkey Summary"
        defaultOpen
        visible={hero.visible}
        onVisibleChange={(visible) =>
          onChange({ ...config, hero: { ...hero, visible } })
        }
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <WgTextField
            label="Hero eyebrow"
            value={hero.heading.eyebrow}
            onChange={(eyebrow) =>
              onChange({
                ...config,
                hero: { ...hero, heading: { ...hero.heading, eyebrow } },
              })
            }
          />
          <WgTextField
            label="Highlighted phrase"
            value={hero.heading.accentWord}
            onChange={(accentWord) =>
              onChange({
                ...config,
                hero: { ...hero, heading: { ...hero.heading, accentWord } },
              })
            }
          />
        </div>

        <WgTextField
          label="Hero title"
          required
          value={hero.heading.title}
          onChange={(title) =>
            onChange({
              ...config,
              hero: { ...hero, heading: { ...hero.heading, title } },
            })
          }
        />

        <WgTextField
          label="Hero subtitle"
          multiline
          value={hero.heading.subtitle}
          onChange={(subtitle) =>
            onChange({
              ...config,
              hero: { ...hero, heading: { ...hero.heading, subtitle } },
            })
          }
        />

        <WgTextField
          label="Hero highlights (one per line)"
          multiline
          rows={3}
          value={hero.highlights.join('\n')}
          onChange={(raw) =>
            onChange({
              ...config,
              hero: { ...hero, highlights: raw.split('\n') },
            })
          }
        />

        <WgMediaPickerField
          label="Hero image"
          value={hero.heroImage}
          onChange={(heroImage) =>
            onChange({
              ...config,
              hero: { ...hero, heroImage },
            })
          }
        />

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          <WgLinkFieldEditor
            label="Primary Hero CTA"
            value={hero.primaryCta}
            showVisibilityToggle
            error={getSetupHrefError(hero.primaryCta.href)}
            onChange={(primaryCta) =>
              onChange({ ...config, hero: { ...hero, primaryCta } })
            }
          />
          <WgLinkFieldEditor
            label="Secondary Hero CTA"
            value={hero.secondaryCta}
            showVisibilityToggle
            error={getSetupHrefError(hero.secondaryCta.href)}
            onChange={(secondaryCta) =>
              onChange({ ...config, hero: { ...hero, secondaryCta } })
            }
          />
        </div>
      </WgEditorSection>

      <WgEditorSection
        title="Assessment-to-Handover Stages"
        badge={`${journey.stages.filter((s) => s.visible).length} active`}
        lazyMount
        visible={journey.visible}
        onVisibleChange={(visible) =>
          onChange({ ...config, journey: { ...journey, visible } })
        }
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <WgTextField
            label="Process eyebrow"
            value={journey.heading.eyebrow}
            onChange={(eyebrow) =>
              onChange({
                ...config,
                journey: { ...journey, heading: { ...journey.heading, eyebrow } },
              })
            }
          />
          <WgTextField
            label="Highlighted phrase"
            value={journey.heading.accentWord}
            onChange={(accentWord) =>
              onChange({
                ...config,
                journey: { ...journey, heading: { ...journey.heading, accentWord } },
              })
            }
          />
        </div>

        <WgTextField
          label="Process section title"
          value={journey.heading.title}
          onChange={(title) =>
            onChange({
              ...config,
              journey: { ...journey, heading: { ...journey.heading, title } },
            })
          }
        />

        <WgTextField
          label="Process section subtitle"
          multiline
          value={journey.heading.subtitle}
          onChange={(subtitle) =>
            onChange({
              ...config,
              journey: { ...journey, heading: { ...journey.heading, subtitle } },
            })
          }
        />

        <WgRepeatableListEditor<CompleteSetupStageItem>
          title="Process Stages (Order Controls Public Step Sequence)"
          items={journey.stages}
          addLabel="Add stage"
          itemLabel={(stage, index) => `${String(index + 1).padStart(2, '0')}. ${stage.label || 'Untitled stage'}`}
          onAdd={() =>
            onChange({
              ...config,
              journey: {
                ...journey,
                stages: [
                  ...journey.stages,
                  {
                    id: generateItemId('stage'),
                    label: '',
                    phaseSummary: '',
                    description: '',
                    deliverables: [],
                    tone: 'sky',
                    icon: 'setup',
                    visible: true,
                  },
                ],
              },
            })
          }
          onRemove={(index) =>
            onChange({
              ...config,
              journey: {
                ...journey,
                stages: journey.stages.filter((_, idx) => idx !== index),
              },
            })
          }
          onMove={(fromIndex, toIndex) =>
            onChange({
              ...config,
              journey: {
                ...journey,
                stages: moveItem(journey.stages, fromIndex, toIndex),
              },
            })
          }
          onToggleVisible={(index, visible) => updateStage(index, { visible })}
          renderItem={(stage, index) => (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <WgTextField
                  label="Stage title"
                  required
                  value={stage.label}
                  onChange={(label) => updateStage(index, { label })}
                />
                <WgTextField
                  label="Phase badge"
                  value={stage.phaseSummary}
                  onChange={(phaseSummary) => updateStage(index, { phaseSummary })}
                />
              </div>
              <WgTextField
                label="Stage description"
                multiline
                rows={2}
                value={stage.description}
                onChange={(description) => updateStage(index, { description })}
              />
              <WgTextField
                label="Key deliverables (one per line)"
                multiline
                rows={3}
                value={stage.deliverables.join('\n')}
                onChange={(raw) =>
                  updateStage(index, { deliverables: raw.split('\n') })
                }
              />
            </div>
          )}
        />
      </WgEditorSection>

      <WgEditorSection
        title="Before & After Transformations"
        badge={`${transformations.items.filter((i) => i.visible).length} pairs`}
        lazyMount
        visible={transformations.visible}
        onVisibleChange={(visible) =>
          onChange({
            ...config,
            transformations: { ...transformations, visible },
          })
        }
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <WgTextField
            label="Section eyebrow"
            value={transformations.heading.eyebrow}
            onChange={(eyebrow) =>
              onChange({
                ...config,
                transformations: {
                  ...transformations,
                  heading: { ...transformations.heading, eyebrow },
                },
              })
            }
          />
          <WgTextField
            label="Highlighted phrase"
            value={transformations.heading.accentWord}
            onChange={(accentWord) =>
              onChange({
                ...config,
                transformations: {
                  ...transformations,
                  heading: { ...transformations.heading, accentWord },
                },
              })
            }
          />
        </div>

        <WgTextField
          label="Transformations title"
          value={transformations.heading.title}
          onChange={(title) =>
            onChange({
              ...config,
              transformations: {
                ...transformations,
                heading: { ...transformations.heading, title },
              },
            })
          }
        />

        <WgTextField
          label="Transformations subtitle"
          multiline
          value={transformations.heading.subtitle}
          onChange={(subtitle) =>
            onChange({
              ...config,
              transformations: {
                ...transformations,
                heading: { ...transformations.heading, subtitle },
              },
            })
          }
        />

        <WgRepeatableListEditor<CompleteSetupBeforeAfterItem>
          title="Before / After Media Pairs"
          items={transformations.items}
          addLabel="Add comparison pair"
          itemLabel={(item, idx) => item.label || `Transformation ${idx + 1}`}
          onAdd={() =>
            onChange({
              ...config,
              transformations: {
                ...transformations,
                items: [
                  ...transformations.items,
                  {
                    id: generateItemId('setup-ba'),
                    label: '',
                    beforeLabel: 'Before',
                    afterLabel: 'After',
                    beforeImage: '',
                    beforeAlt: '',
                    afterImage: '',
                    afterAlt: '',
                    caption: '',
                    mode: 'split',
                    visible: true,
                  },
                ],
              },
            })
          }
          onRemove={(index) =>
            onChange({
              ...config,
              transformations: {
                ...transformations,
                items: transformations.items.filter((_, idx) => idx !== index),
              },
            })
          }
          onMove={(fromIndex, toIndex) =>
            onChange({
              ...config,
              transformations: {
                ...transformations,
                items: moveItem(transformations.items, fromIndex, toIndex),
              },
            })
          }
          onToggleVisible={(index, visible) => updateTransformation(index, { visible })}
          renderItem={(item, index) => (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <WgTextField
                  label="Comparison title"
                  value={item.label}
                  onChange={(label) => updateTransformation(index, { label })}
                />
                <div className="space-y-1.5">
                  <label
                    htmlFor={`ba-mode-${item.id}`}
                    className="block text-xs font-bold text-slate-700"
                  >
                    Display layout
                  </label>
                  <select
                    id={`ba-mode-${item.id}`}
                    value={item.mode}
                    onChange={(event) =>
                      updateTransformation(index, {
                        mode: event.target.value === 'toggle' ? 'toggle' : 'split',
                      })
                    }
                    className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 shadow-2xs"
                  >
                    <option value="split">Side-by-side comparison</option>
                    <option value="toggle">Interactive Before / After toggle</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
                  <WgTextField
                    label="Before badge label"
                    value={item.beforeLabel}
                    onChange={(beforeLabel) => updateTransformation(index, { beforeLabel })}
                  />
                  <WgMediaPickerField
                    label="Before image"
                    value={{ src: item.beforeImage, alt: item.beforeAlt }}
                    onChange={(nextMedia) =>
                      updateTransformation(index, {
                        beforeImage: nextMedia.src,
                        beforeAlt: nextMedia.alt,
                      })
                    }
                  />
                </div>

                <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
                  <WgTextField
                    label="After badge label"
                    value={item.afterLabel}
                    onChange={(afterLabel) => updateTransformation(index, { afterLabel })}
                  />
                  <WgMediaPickerField
                    label="After image"
                    value={{ src: item.afterImage, alt: item.afterAlt }}
                    onChange={(nextMedia) =>
                      updateTransformation(index, {
                        afterImage: nextMedia.src,
                        afterAlt: nextMedia.alt,
                      })
                    }
                  />
                </div>
              </div>

              <WgTextField
                label="Caption"
                value={item.caption}
                onChange={(caption) => updateTransformation(index, { caption })}
              />
            </div>
          )}
        />
      </WgEditorSection>

      <WgEditorSection
        title="Packages & Comparison Matrix"
        badge={`${packagesSection.packages.filter((p) => p.visible).length} packages`}
        lazyMount
        visible={packagesSection.visible}
        onVisibleChange={(visible) =>
          onChange({
            ...config,
            packagesSection: { ...packagesSection, visible },
          })
        }
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <WgTextField
            label="Packages eyebrow"
            value={packagesSection.heading.eyebrow}
            onChange={(eyebrow) =>
              onChange({
                ...config,
                packagesSection: {
                  ...packagesSection,
                  heading: { ...packagesSection.heading, eyebrow },
                },
              })
            }
          />
          <WgTextField
            label="Packages heading"
            value={packagesSection.heading.title}
            onChange={(title) =>
              onChange({
                ...config,
                packagesSection: {
                  ...packagesSection,
                  heading: { ...packagesSection.heading, title },
                },
              })
            }
          />
        </div>

        <WgTextField
          label="Packages subtitle"
          multiline
          value={packagesSection.heading.subtitle}
          onChange={(subtitle) =>
            onChange({
              ...config,
              packagesSection: {
                ...packagesSection,
                heading: { ...packagesSection.heading, subtitle },
              },
            })
          }
        />

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <WgTextField
            label="Comparison table title"
            value={packagesSection.comparisonHeading}
            onChange={(comparisonHeading) =>
              onChange({
                ...config,
                packagesSection: { ...packagesSection, comparisonHeading },
              })
            }
          />
          <WgTextField
            label="Incomplete package badge label"
            value={packagesSection.incompleteBadgeLabel}
            onChange={(incompleteBadgeLabel) =>
              onChange({
                ...config,
                packagesSection: { ...packagesSection, incompleteBadgeLabel },
              })
            }
          />
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <WgTextField
            label="Planner handoff CTA label"
            helperText="Shown when /kindergarten-planner is published and package slug is valid."
            value={packagesSection.plannerButtonLabel}
            onChange={(plannerButtonLabel) =>
              onChange({
                ...config,
                packagesSection: { ...packagesSection, plannerButtonLabel },
              })
            }
          />
          <WgTextField
            label="Consultation fallback CTA label"
            helperText="Used whenever the planner is unpublished or a package lacks a valid slug."
            value={packagesSection.consultationFallbackLabel}
            onChange={(consultationFallbackLabel) =>
              onChange({
                ...config,
                packagesSection: { ...packagesSection, consultationFallbackLabel },
              })
            }
          />
        </div>

        <WgRepeatableListEditor<CompleteSetupCriterion>
          title="Comparison Rows (Scope Areas)"
          items={packagesSection.criteria}
          addLabel="Add scope criterion"
          itemLabel={(criterion, index) => criterion.label || `Criterion ${index + 1}`}
          onAdd={() =>
            onChange({
              ...config,
              packagesSection: {
                ...packagesSection,
                criteria: [
                  ...packagesSection.criteria,
                  {
                    id: generateItemId('crit'),
                    label: '',
                    description: '',
                    visible: true,
                  },
                ],
              },
            })
          }
          onRemove={(index) =>
            onChange({
              ...config,
              packagesSection: {
                ...packagesSection,
                criteria: packagesSection.criteria.filter((_, idx) => idx !== index),
              },
            })
          }
          onMove={(fromIndex, toIndex) =>
            onChange({
              ...config,
              packagesSection: {
                ...packagesSection,
                criteria: moveItem(packagesSection.criteria, fromIndex, toIndex),
              },
            })
          }
          onToggleVisible={(index, visible) => updateCriterion(index, { visible })}
          renderItem={(criterion, index) => (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <WgTextField
                label="Row label"
                required
                value={criterion.label}
                onChange={(label) => updateCriterion(index, { label })}
              />
              <WgTextField
                label="Short helper description"
                value={criterion.description}
                onChange={(description) => updateCriterion(index, { description })}
              />
            </div>
          )}
        />

        <WgRepeatableListEditor<CompleteSetupPackageItem>
          title="Complete Setup Packages"
          items={packagesSection.packages}
          addLabel="Add package"
          itemLabel={(pkg, index) => pkg.title || `Package ${index + 1}`}
          onAdd={() =>
            onChange({
              ...config,
              packagesSection: {
                ...packagesSection,
                packages: [
                  ...packagesSection.packages,
                  {
                    id: generateItemId('pkg'),
                    slug: '',
                    badge: '',
                    title: '',
                    tagline: '',
                    summary: '',
                    recommendedFor: '',
                    highlights: [],
                    comparisonValues: {},
                    tone: 'sky',
                    ctaLabel: '',
                    visible: true,
                  },
                ],
              },
            })
          }
          onRemove={(index) =>
            onChange({
              ...config,
              packagesSection: {
                ...packagesSection,
                packages: packagesSection.packages.filter((_, idx) => idx !== index),
              },
            })
          }
          onMove={(fromIndex, toIndex) =>
            onChange({
              ...config,
              packagesSection: {
                ...packagesSection,
                packages: moveItem(packagesSection.packages, fromIndex, toIndex),
              },
            })
          }
          onToggleVisible={(index, visible) => updatePackage(index, { visible })}
          renderItem={(pkg, index) => {
            const status = assessPackageCompleteness(pkg, visibleCriteria);
            const slugError = getSlugInputError(pkg.slug);
            return (
              <div className="space-y-3">
                {!status.isComplete ? (
                  <p className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      Incomplete package: missing {status.missingFields.join(', ')}. Public UI shows safe fallbacks until filled.
                    </span>
                  </p>
                ) : null}

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <WgTextField
                    label="Package title"
                    required
                    value={pkg.title}
                    onChange={(title) => updatePackage(index, { title })}
                  />
                  <WgTextField
                    label="Public package slug"
                    required
                    placeholder="e.g. signature-wing-setup"
                    error={slugError}
                    helperText="Passed as /kindergarten-planner?package=<slug> when planner is published."
                    value={pkg.slug}
                    onChange={(rawSlug) =>
                      updatePackage(index, {
                        slug: rawSlug.toLowerCase().replace(/[^a-z0-9-]+/g, '-'),
                      })
                    }
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  <WgTextField
                    label="Tier badge"
                    value={pkg.badge}
                    onChange={(badge) => updatePackage(index, { badge })}
                  />
                  <WgTextField
                    label="Custom CTA label (optional)"
                    value={pkg.ctaLabel}
                    onChange={(ctaLabel) => updatePackage(index, { ctaLabel })}
                  />
                  <div className="space-y-1.5">
                    <label
                      htmlFor={`pkg-tone-${pkg.id}`}
                      className="block text-xs font-bold text-slate-700"
                    >
                      Accent tone
                    </label>
                    <select
                      id={`pkg-tone-${pkg.id}`}
                      value={pkg.tone}
                      onChange={(event) =>
                        updatePackage(index, { tone: event.target.value as WgTone })
                      }
                      className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 shadow-2xs"
                    >
                      {WONDERGARTEN_TONES.map((tone) => (
                        <option key={tone} value={tone}>
                          {tone}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <WgTextField
                  label="Tagline"
                  value={pkg.tagline}
                  onChange={(tagline) => updatePackage(index, { tagline })}
                />

                <WgTextField
                  label="Recommended campus fit"
                  value={pkg.recommendedFor}
                  onChange={(recommendedFor) => updatePackage(index, { recommendedFor })}
                />

                <WgTextField
                  label="Package summary"
                  multiline
                  rows={2}
                  value={pkg.summary}
                  onChange={(summary) => updatePackage(index, { summary })}
                />

                <WgTextField
                  label="Included deliverables (one per line)"
                  multiline
                  rows={4}
                  value={pkg.highlights.join('\n')}
                  onChange={(raw) =>
                    updatePackage(index, { highlights: raw.split('\n') })
                  }
                />

                {packagesSection.criteria.length > 0 ? (
                  <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
                    <p className="text-xs font-extrabold text-slate-800">
                      Comparison Matrix Values
                    </p>
                    <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                      {packagesSection.criteria.map((criterion) => (
                        <WgTextField
                          key={`${pkg.id}-${criterion.id}`}
                          label={criterion.label || criterion.id}
                          placeholder="Leave empty if to be confirmed"
                          value={pkg.comparisonValues[criterion.id] ?? ''}
                          onChange={(nextVal) =>
                            updatePackage(index, {
                              comparisonValues: {
                                ...pkg.comparisonValues,
                                [criterion.id]: nextVal,
                              },
                            })
                          }
                        />
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            );
          }}
        />
      </WgEditorSection>

      <WgEditorSection
        title="Closing Consultation & Planner Banner"
        lazyMount
        visible={closingCta.visible}
        onVisibleChange={(visible) =>
          onChange({ ...config, closingCta: { ...closingCta, visible } })
        }
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <WgTextField
            label="Closing eyebrow"
            value={closingCta.heading.eyebrow}
            onChange={(eyebrow) =>
              onChange({
                ...config,
                closingCta: {
                  ...closingCta,
                  heading: { ...closingCta.heading, eyebrow },
                },
              })
            }
          />
          <WgTextField
            label="Closing headline"
            value={closingCta.heading.title}
            onChange={(title) =>
              onChange({
                ...config,
                closingCta: {
                  ...closingCta,
                  heading: { ...closingCta.heading, title },
                },
              })
            }
          />
        </div>

        <WgTextField
          label="Closing subtitle"
          multiline
          value={closingCta.heading.subtitle}
          onChange={(subtitle) =>
            onChange({
              ...config,
              closingCta: {
                ...closingCta,
                heading: { ...closingCta.heading, subtitle },
              },
            })
          }
        />

        <WgMediaPickerField
          label="Closing banner image"
          value={closingCta.image}
          onChange={(image) =>
            onChange({ ...config, closingCta: { ...closingCta, image } })
          }
        />

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          <WgLinkFieldEditor
            label="Primary Banner Action (Planner)"
            value={closingCta.primaryCta}
            showVisibilityToggle
            error={getSetupHrefError(closingCta.primaryCta.href)}
            onChange={(primaryCta) =>
              onChange({ ...config, closingCta: { ...closingCta, primaryCta } })
            }
          />
          <WgLinkFieldEditor
            label="Secondary Banner Action (Consultation Fallback)"
            value={closingCta.secondaryCta}
            showVisibilityToggle
            error={getSetupHrefError(closingCta.secondaryCta.href)}
            onChange={(secondaryCta) =>
              onChange({ ...config, closingCta: { ...closingCta, secondaryCta } })
            }
          />
        </div>
      </WgEditorSection>
    </div>
  );
}

export default CompleteSetupEditor;
