import { RotateCcw } from 'lucide-react';
import {
  DEFAULT_LEARNING_RESOURCES_CONFIG,
  extractLearningResourcesValue,
  isValidProductSlug,
  learningResourcesConfig,
  type LearningResourcesConfig,
  type WgDownloadableResourceItem,
  type WgLearningOutcomeItem,
  type WgLearningResourceGroup,
  type WgLearningResourceProductRef,
} from '@/components/wondergarten/learningResourcesConfig';
import {
  WgEditorSection,
  WgLinkFieldEditor,
  WgMediaPickerField,
  WgRepeatableListEditor,
  WgTextField,
} from './WgEditorFields';

export interface LearningResourcesEditorProps {
  /** Direct specialist field value (matches #14 TechnologyEditor convention). */
  value?: unknown;
  /** Optional full pageData object if mounted via spread props. */
  pageData?: Record<string, unknown> | null;
  onChange: (data: LearningResourcesConfig) => void;
}

function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  if (from === to || to < 0 || to >= items.length || from < 0 || from >= items.length) {
    return [...items];
  }
  const next = [...items];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}

export function LearningResourcesEditor({
  value,
  pageData,
  onChange,
}: LearningResourcesEditorProps) {
  const rawInput = value !== undefined ? value : extractLearningResourcesValue(pageData);
  const config = learningResourcesConfig(rawInput);

  const updateGroup = (groupIndex: number, patch: Partial<WgLearningResourceGroup>) => {
    onChange({
      ...config,
      groups: config.groups.map((group, idx) =>
        idx === groupIndex ? { ...group, ...patch } : group
      ),
    });
  };

  const updateOutcome = (
    groupIndex: number,
    outcomeIndex: number,
    patch: Partial<WgLearningOutcomeItem>
  ) => {
    const group = config.groups[groupIndex];
    if (!group) return;
    updateGroup(groupIndex, {
      outcomes: group.outcomes.map((item, idx) =>
        idx === outcomeIndex ? { ...item, ...patch } : item
      ),
    });
  };

  const updateProductRef = (
    groupIndex: number,
    refIndex: number,
    patch: Partial<WgLearningResourceProductRef>
  ) => {
    const group = config.groups[groupIndex];
    if (!group) return;
    updateGroup(groupIndex, {
      productRefs: group.productRefs.map((item, idx) =>
        idx === refIndex ? { ...item, ...patch } : item
      ),
    });
  };

  const updateDownloadItem = (
    itemIndex: number,
    patch: Partial<WgDownloadableResourceItem>
  ) => {
    onChange({
      ...config,
      downloadableSection: {
        ...config.downloadableSection,
        items: config.downloadableSection.items.map((item, idx) =>
          idx === itemIndex ? { ...item, ...patch } : item
        ),
      },
    });
  };

  const resetDefaults = () => {
    onChange(learningResourcesConfig(DEFAULT_LEARNING_RESOURCES_CONFIG));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
        <div>
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
            Learning Resources Sections
          </h4>
          <p className="text-xs text-slate-500">
            Configure Montessori, STEM, sensory and activity groups, linked products, and separate PDF downloads.
          </p>
        </div>
        <button
          type="button"
          onClick={resetDefaults}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset Learning Resources</span>
        </button>
      </div>

      <WgEditorSection
        title="Hero & Material Intro"
        visible={config.hero.visible}
        onVisibleChange={(visible) => onChange({ ...config, hero: { ...config.hero, visible } })}
        defaultOpen
      >
        <WgTextField
          label="Hero Eyebrow"
          value={config.hero.heading.eyebrow || ''}
          onChange={(eyebrow) =>
            onChange({
              ...config,
              hero: { ...config.hero, heading: { ...config.hero.heading, eyebrow } },
            })
          }
        />
        <WgTextField
          label="Page heading"
          required
          value={config.hero.heading.title}
          onChange={(title) =>
            onChange({
              ...config,
              hero: { ...config.hero, heading: { ...config.hero.heading, title } },
            })
          }
        />
        <WgTextField
          label="Accent Word"
          value={config.hero.heading.accentWord || ''}
          onChange={(accentWord) =>
            onChange({
              ...config,
              hero: { ...config.hero, heading: { ...config.hero.heading, accentWord } },
            })
          }
        />
        <WgTextField
          label="Introduction"
          multiline
          value={config.hero.heading.subtitle || ''}
          onChange={(subtitle) =>
            onChange({
              ...config,
              hero: { ...config.hero, heading: { ...config.hero.heading, subtitle } },
            })
          }
        />
        <WgMediaPickerField
          label="Hero image"
          value={config.hero.heroImage}
          onChange={(heroImage) => onChange({ ...config, hero: { ...config.hero, heroImage } })}
        />
        <div className="grid gap-4 md:grid-cols-2">
          <WgLinkFieldEditor
            label="Primary Hero CTA"
            value={config.hero.primaryCta}
            onChange={(primaryCta) =>
              onChange({ ...config, hero: { ...config.hero, primaryCta } })
            }
          />
          <WgLinkFieldEditor
            label="Secondary Hero CTA"
            value={config.hero.secondaryCta}
            onChange={(secondaryCta) =>
              onChange({ ...config, hero: { ...config.hero, secondaryCta } })
            }
          />
        </div>
      </WgEditorSection>

      <WgEditorSection
        title="Material Groups Header & Missing-Product Copy"
        defaultOpen={false}
      >
        <WgTextField
          label="Groups Eyebrow"
          value={config.groupsHeading.eyebrow || ''}
          onChange={(eyebrow) =>
            onChange({ ...config, groupsHeading: { ...config.groupsHeading, eyebrow } })
          }
        />
        <WgTextField
          label="Groups Heading"
          value={config.groupsHeading.title}
          onChange={(title) =>
            onChange({ ...config, groupsHeading: { ...config.groupsHeading, title } })
          }
        />
        <WgTextField
          label="Groups Intro"
          multiline
          value={config.groupsHeading.subtitle || ''}
          onChange={(subtitle) =>
            onChange({ ...config, groupsHeading: { ...config.groupsHeading, subtitle } })
          }
        />
        <WgTextField
          label="Missing Product Badge Label"
          value={config.missingProductLabel}
          onChange={(missingProductLabel) => onChange({ ...config, missingProductLabel })}
        />
        <WgTextField
          label="Missing Product Message"
          multiline
          value={config.missingProductMessage}
          onChange={(missingProductMessage) => onChange({ ...config, missingProductMessage })}
        />
        <WgTextField
          label="Empty Linked Inventory Message"
          value={config.emptyInventoryMessage}
          onChange={(emptyInventoryMessage) => onChange({ ...config, emptyInventoryMessage })}
        />
      </WgEditorSection>

      {config.groups.map((group, groupIndex) => (
        <WgEditorSection
          key={group.id}
          title={group.title || `Material Group ${groupIndex + 1}`}
          visible={group.visible}
          onVisibleChange={(visible) => updateGroup(groupIndex, { visible })}
        >
          <div className="grid gap-4 md:grid-cols-2">
            <WgTextField
              label="Group Title"
              required
              value={group.title}
              onChange={(title) => updateGroup(groupIndex, { title })}
            />
            <WgTextField
              label="Group Eyebrow"
              value={group.eyebrow}
              onChange={(eyebrow) => updateGroup(groupIndex, { eyebrow })}
            />
          </div>

          <WgTextField
            label="Age Range"
            helperText="Use approved age guidance only. Leave blank if unavailable."
            value={group.ageRange}
            onChange={(ageRange) => updateGroup(groupIndex, { ageRange })}
          />

          <WgTextField
            label="Curriculum Summary"
            multiline
            value={group.summary}
            onChange={(summary) => updateGroup(groupIndex, { summary })}
          />

          <WgMediaPickerField
            label={`${group.title || 'Group'} image`}
            value={group.media}
            onChange={(media) => updateGroup(groupIndex, { media })}
          />

          <WgRepeatableListEditor
            title="Intended Learning Outcomes"
            items={group.outcomes}
            itemLabel={(item, idx) => item.title || `Outcome ${idx + 1}`}
            addLabel="Add Outcome"
            emptyMessage="No learning outcomes added yet."
            onAdd={() =>
              updateGroup(groupIndex, {
                outcomes: [
                  ...group.outcomes,
                  {
                    id: `${group.id}-outcome-${Date.now()}`,
                    title: '',
                    description: '',
                    visible: true,
                  },
                ],
              })
            }
            onRemove={(idx) =>
              updateGroup(groupIndex, {
                outcomes: group.outcomes.filter((_, i) => i !== idx),
              })
            }
            onMove={(from, to) =>
              updateGroup(groupIndex, {
                outcomes: moveItem(group.outcomes, from, to),
              })
            }
            onToggleVisible={(idx, visible) => updateOutcome(groupIndex, idx, { visible })}
            renderItem={(item, idx) => (
              <div className="space-y-3">
                <WgTextField
                  label="Outcome Title"
                  value={item.title}
                  onChange={(title) => updateOutcome(groupIndex, idx, { title })}
                />
                <WgTextField
                  label="Outcome Description"
                  multiline
                  value={item.description}
                  onChange={(description) => updateOutcome(groupIndex, idx, { description })}
                />
              </div>
            )}
          />

          <WgRepeatableListEditor
            title="Linked Inventory Products"
            items={group.productRefs}
            itemLabel={(item, idx) =>
              item.fallbackLabel?.trim() || item.slug?.trim() || `Product Ref ${idx + 1}`
            }
            addLabel="Link Product Slug"
            emptyMessage="No linked inventory product slugs yet."
            onAdd={() =>
              updateGroup(groupIndex, {
                productRefs: [
                  ...group.productRefs,
                  {
                    id: `${group.id}-ref-${Date.now()}`,
                    slug: '',
                    fallbackLabel: '',
                    note: '',
                    visible: true,
                  },
                ],
              })
            }
            onRemove={(idx) =>
              updateGroup(groupIndex, {
                productRefs: group.productRefs.filter((_, i) => i !== idx),
              })
            }
            onMove={(from, to) =>
              updateGroup(groupIndex, {
                productRefs: moveItem(group.productRefs, from, to),
              })
            }
            onToggleVisible={(idx, visible) => updateProductRef(groupIndex, idx, { visible })}
            renderItem={(item, idx) => {
              const hasInvalidSlug =
                item.slug.trim().length > 0 && !isValidProductSlug(item.slug.trim());
              return (
                <div className="space-y-3">
                  <WgTextField
                    label="Product Slug"
                    value={item.slug}
                    placeholder="e.g. montessori-pink-tower"
                    helperText="Kebab-case slug from active catalogue inventory (resolved automatically to /product/<slug>; never use /p/)."
                    error={
                      hasInvalidSlug
                        ? 'Enter a clean lowercase kebab-case slug (a-z, 0-9, hyphens only).'
                        : undefined
                    }
                    onChange={(slug) => updateProductRef(groupIndex, idx, { slug })}
                  />
                  <WgTextField
                    label="Fallback Label (shown if unavailable)"
                    value={item.fallbackLabel || ''}
                    onChange={(fallbackLabel) =>
                      updateProductRef(groupIndex, idx, { fallbackLabel })
                    }
                  />
                  <WgTextField
                    label="Classroom Usage Note"
                    value={item.note || ''}
                    onChange={(note) => updateProductRef(groupIndex, idx, { note })}
                  />
                </div>
              );
            }}
          />
        </WgEditorSection>
      ))}

      <WgEditorSection
        title="Downloadable Resources (Separate Section)"
        visible={config.downloadableSection.visible}
        onVisibleChange={(visible) =>
          onChange({
            ...config,
            downloadableSection: { ...config.downloadableSection, visible },
          })
        }
      >
        <WgTextField
          label="Downloads Section Title"
          value={config.downloadableSection.heading.title}
          onChange={(title) =>
            onChange({
              ...config,
              downloadableSection: {
                ...config.downloadableSection,
                heading: { ...config.downloadableSection.heading, title },
              },
            })
          }
        />
        <WgTextField
          label="Downloads Section Subtitle"
          multiline
          value={config.downloadableSection.heading.subtitle || ''}
          onChange={(subtitle) =>
            onChange({
              ...config,
              downloadableSection: {
                ...config.downloadableSection,
                heading: { ...config.downloadableSection.heading, subtitle },
              },
            })
          }
        />
        <WgTextField
          label="Login & Access Note"
          value={config.downloadableSection.note}
          onChange={(note) =>
            onChange({
              ...config,
              downloadableSection: { ...config.downloadableSection, note },
            })
          }
        />
        <WgRepeatableListEditor
          title="Downloadable PDF Resources"
          items={config.downloadableSection.items}
          itemLabel={(item, idx) => item.title || `PDF Resource ${idx + 1}`}
          addLabel="Add PDF Resource"
          emptyMessage="No downloadable resource PDFs configured yet."
          onAdd={() =>
            onChange({
              ...config,
              downloadableSection: {
                ...config.downloadableSection,
                items: [
                  ...config.downloadableSection.items,
                  {
                    id: `lr-doc-${Date.now()}`,
                    title: '',
                    brochureSlug: '',
                    visible: true,
                  },
                ],
              },
            })
          }
          onRemove={(idx) =>
            onChange({
              ...config,
              downloadableSection: {
                ...config.downloadableSection,
                items: config.downloadableSection.items.filter((_, i) => i !== idx),
              },
            })
          }
          onMove={(from, to) =>
            onChange({
              ...config,
              downloadableSection: {
                ...config.downloadableSection,
                items: moveItem(config.downloadableSection.items, from, to),
              },
            })
          }
          onToggleVisible={(idx, visible) => updateDownloadItem(idx, { visible })}
          renderItem={(item, idx) => (
            <div className="space-y-3">
              <WgTextField
                label="Guide Title"
                value={item.title}
                onChange={(title) => updateDownloadItem(idx, { title })}
              />
              <WgTextField
                label="Catalogue brochure slug"
                value={item.brochureSlug}
                onChange={(brochureSlug) => updateDownloadItem(idx, { brochureSlug })}
                helperText="Enter the published catalogue slug, for example classroom-guide."
              />
            </div>
          )}
        />
      </WgEditorSection>

      <WgEditorSection
        title="Closing Consultation CTA"
        visible={config.closingCta.visible}
        onVisibleChange={(visible) =>
          onChange({ ...config, closingCta: { ...config.closingCta, visible } })
        }
      >
        <WgTextField
          label="CTA Headline"
          value={config.closingCta.heading.title}
          onChange={(title) =>
            onChange({
              ...config,
              closingCta: {
                ...config.closingCta,
                heading: { ...config.closingCta.heading, title },
              },
            })
          }
        />
        <WgTextField
          label="CTA Description"
          multiline
          value={config.closingCta.heading.subtitle || ''}
          onChange={(subtitle) =>
            onChange({
              ...config,
              closingCta: {
                ...config.closingCta,
                heading: { ...config.closingCta.heading, subtitle },
              },
            })
          }
        />
        <WgMediaPickerField
          label="Closing Banner Image"
          value={config.closingCta.image}
          onChange={(image) =>
            onChange({ ...config, closingCta: { ...config.closingCta, image } })
          }
        />
        <div className="grid gap-4 md:grid-cols-2">
          <WgLinkFieldEditor
            label="Primary Action"
            value={config.closingCta.primaryCta}
            onChange={(primaryCta) =>
              onChange({ ...config, closingCta: { ...config.closingCta, primaryCta } })
            }
          />
          <WgLinkFieldEditor
            label="Secondary Action"
            value={config.closingCta.secondaryCta}
            onChange={(secondaryCta) =>
              onChange({ ...config, closingCta: { ...config.closingCta, secondaryCta } })
            }
          />
        </div>
      </WgEditorSection>
    </div>
  );
}

export default LearningResourcesEditor;
