import { RotateCcw } from 'lucide-react';
import {
  AGE_WISE_FURNITURE_CATEGORY_CATALOG,
  AGE_WISE_RESOURCE_CATALOG,
  AGE_WISE_ROOM_CATALOG,
  APPROVED_AGE_RANGES,
  DEFAULT_AGE_WISE_CONFIG,
  ageWiseConfig,
  extractAgeWiseValue,
  isApprovedAgeLabel,
  isCleanAgeWiseHref,
  type AgeWiseConfig,
  type AgeWiseFurnitureRef,
  type AgeWiseResourceRef,
  type AgeWiseRoomRef,
  type AgeWiseStageItem,
} from '@/components/wondergarten/ageWiseConfig';
import { isValidProductSlug } from '@/components/wondergarten/learningResourcesConfig';
import {
  WgEditorSection,
  WgLinkFieldEditor,
  WgMediaPickerField,
  WgRepeatableListEditor,
  WgTextField,
} from './WgEditorFields';

export interface AgeWiseEditorProps {
  value?: unknown;
  pageData?: Record<string, unknown> | null;
  onChange: (data: AgeWiseConfig) => void;
}

function getLinkError(rawHref: string): string | undefined {
  const trimmed = rawHref.trim();
  if (!trimmed) return undefined;
  if (/^\/p(?:[/?#]|$)/i.test(trimmed)) {
    return 'Legacy /p/ URLs are not permitted. Use a clean route like /kindergarten-planner.';
  }
  if (!isCleanAgeWiseHref(trimmed)) {
    return 'Enter a clean internal path, #section anchor, or valid https:// URL.';
  }
  return undefined;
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

export function AgeWiseEditor({ value, pageData, onChange }: AgeWiseEditorProps) {
  const rawInput = value !== undefined ? value : extractAgeWiseValue(pageData);
  const config = ageWiseConfig(rawInput);

  const updateStage = (stageIndex: number, patch: Partial<AgeWiseStageItem>) => {
    onChange({
      ...config,
      stages: config.stages.map((stage, index) =>
        index === stageIndex ? { ...stage, ...patch } : stage
      ),
    });
  };

  const updateRoomRef = (
    stageIndex: number,
    refIndex: number,
    patch: Partial<AgeWiseRoomRef>
  ) => {
    const stage = config.stages[stageIndex];
    if (!stage) return;
    updateStage(stageIndex, {
      rooms: stage.rooms.map((item, idx) => (idx === refIndex ? { ...item, ...patch } : item)),
    });
  };

  const updateFurnitureRef = (
    stageIndex: number,
    refIndex: number,
    patch: Partial<AgeWiseFurnitureRef>
  ) => {
    const stage = config.stages[stageIndex];
    if (!stage) return;
    updateStage(stageIndex, {
      furniture: stage.furniture.map((item, idx) =>
        idx === refIndex ? { ...item, ...patch } : item
      ),
    });
  };

  const updateResourceRef = (
    stageIndex: number,
    refIndex: number,
    patch: Partial<AgeWiseResourceRef>
  ) => {
    const stage = config.stages[stageIndex];
    if (!stage) return;
    updateStage(stageIndex, {
      resources: stage.resources.map((item, idx) =>
        idx === refIndex ? { ...item, ...patch } : item
      ),
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
        <p className="text-xs font-semibold text-slate-700">
          Approved Wondergarten stages: Toddler / Playgroup (2–3 Years), Nursery (3–4 Years), LKG
          (4–5 Years), and UKG (5–6 Years).
        </p>
        <button
          type="button"
          onClick={() => onChange(ageWiseConfig(DEFAULT_AGE_WISE_CONFIG))}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset Age-Wise Solutions
        </button>
      </div>

      <WgEditorSection
        title="Hero & Page Introduction"
        visible={config.hero.visible}
        onVisibleChange={(visible) =>
          onChange({ ...config, hero: { ...config.hero, visible } })
        }
        defaultOpen
      >
        <WgTextField
          label="Eyebrow"
          value={config.hero.heading.eyebrow}
          onChange={(eyebrow) =>
            onChange({
              ...config,
              hero: { ...config.hero, heading: { ...config.hero.heading, eyebrow } },
            })
          }
        />
        <WgTextField
          label="Page heading"
          value={config.hero.heading.title}
          onChange={(title) =>
            onChange({
              ...config,
              hero: { ...config.hero, heading: { ...config.hero.heading, title } },
            })
          }
        />
        <WgTextField
          label="Introduction"
          multiline
          value={config.hero.heading.subtitle}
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
          onChange={(heroImage) =>
            onChange({ ...config, hero: { ...config.hero, heroImage } })
          }
        />
        <WgLinkFieldEditor
          label="Primary Action"
          value={config.hero.primaryCta}
          showVisibilityToggle
          error={getLinkError(config.hero.primaryCta.href)}
          onChange={(primaryCta) =>
            onChange({ ...config, hero: { ...config.hero, primaryCta } })
          }
        />
        <WgLinkFieldEditor
          label="Secondary Action"
          value={config.hero.secondaryCta}
          showVisibilityToggle
          error={getLinkError(config.hero.secondaryCta.href)}
          onChange={(secondaryCta) =>
            onChange({ ...config, hero: { ...config.hero, secondaryCta } })
          }
        />
      </WgEditorSection>

      <WgEditorSection title="Section Headings & Missing-Reference Notice" lazyMount>
        <WgTextField
          label="Stage switcher heading"
          value={config.stagesHeading.title}
          onChange={(title) =>
            onChange({ ...config, stagesHeading: { ...config.stagesHeading, title } })
          }
        />
        <WgTextField
          label="Rooms section heading"
          value={config.roomsHeading.title}
          onChange={(title) =>
            onChange({ ...config, roomsHeading: { ...config.roomsHeading, title } })
          }
        />
        <WgTextField
          label="Furniture section heading"
          value={config.furnitureHeading.title}
          onChange={(title) =>
            onChange({ ...config, furnitureHeading: { ...config.furnitureHeading, title } })
          }
        />
        <WgTextField
          label="Learning resources section heading"
          value={config.resourcesHeading.title}
          onChange={(title) =>
            onChange({ ...config, resourcesHeading: { ...config.resourcesHeading, title } })
          }
        />
        <WgTextField
          label="Missing item notice title"
          value={config.missingItemTitle}
          onChange={(missingItemTitle) => onChange({ ...config, missingItemTitle })}
        />
        <WgTextField
          label="Missing item notice message"
          multiline
          value={config.missingItemMessage}
          onChange={(missingItemMessage) => onChange({ ...config, missingItemMessage })}
        />
      </WgEditorSection>

      {config.stages.map((stage, stageIndex) => {
        const ageValid = isApprovedAgeLabel(stage.ageRange);
        return (
          <WgEditorSection
            key={stage.id}
            title={`${stage.title || 'Stage ' + (stageIndex + 1)} (${stage.ageRange})`}
            visible={stage.visible}
            onVisibleChange={(visible) => updateStage(stageIndex, { visible })}
            lazyMount
          >
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <WgTextField
                label="Stage title"
                value={stage.title}
                onChange={(title) => updateStage(stageIndex, { title })}
              />
              <WgTextField
                label="Age range"
                helperText={`Approved range for ${stage.id.toUpperCase()}: ${APPROVED_AGE_RANGES[stage.id]}`}
                error={
                  !ageValid
                    ? `Use an approved early-years age range (e.g. ${APPROVED_AGE_RANGES[stage.id]}).`
                    : undefined
                }
                value={stage.ageRange}
                onChange={(ageRange) => updateStage(stageIndex, { ageRange })}
              />
            </div>

            <WgTextField
              label="Stage summary"
              multiline
              value={stage.summary}
              onChange={(summary) => updateStage(stageIndex, { summary })}
            />

            <WgTextField
              label="Planning CTA label"
              value={stage.ctaLabel}
              onChange={(ctaLabel) => updateStage(stageIndex, { ctaLabel })}
            />

            <WgMediaPickerField
              label="Stage image"
              value={stage.media}
              onChange={(media) => updateStage(stageIndex, { media })}
            />

            <WgRepeatableListEditor<AgeWiseRoomRef>
              title="Room References"
              items={stage.rooms}
              itemLabel={(roomRef, refIndex) => roomRef.roomKey || `Room ${refIndex + 1}`}
              addLabel="Add room reference"
              onAdd={() =>
                updateStage(stageIndex, {
                  rooms: [
                    ...stage.rooms,
                    {
                      id: `${stage.id}-room-${stage.rooms.length + 1}`,
                      roomKey: AGE_WISE_ROOM_CATALOG[0]?.key ?? 'wonder-room',
                      note: '',
                      visible: true,
                    },
                  ],
                })
              }
              onRemove={(refIndex) =>
                updateStage(stageIndex, {
                  rooms: stage.rooms.filter((_, idx) => idx !== refIndex),
                })
              }
              onMove={(fromIndex, toIndex) =>
                updateStage(stageIndex, { rooms: moveItem(stage.rooms, fromIndex, toIndex) })
              }
              onToggleVisible={(refIndex, visible) =>
                updateRoomRef(stageIndex, refIndex, { visible })
              }
              renderItem={(roomRef, refIndex) => (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label
                      htmlFor={`room-key-${stage.id}-${roomRef.id}`}
                      className="block text-xs font-bold text-slate-700"
                    >
                      Referenced learning space
                    </label>
                    <select
                      id={`room-key-${stage.id}-${roomRef.id}`}
                      value={roomRef.roomKey}
                      onChange={(event) =>
                        updateRoomRef(stageIndex, refIndex, { roomKey: event.target.value })
                      }
                      className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 shadow-2xs"
                    >
                      {!AGE_WISE_ROOM_CATALOG.some((r) => r.key === roomRef.roomKey) &&
                      roomRef.roomKey ? (
                        <option value={roomRef.roomKey}>{roomRef.roomKey} (unmatched)</option>
                      ) : null}
                      {AGE_WISE_ROOM_CATALOG.map((room) => (
                        <option key={room.key} value={room.key}>
                          {room.title} ({room.key})
                        </option>
                      ))}
                    </select>
                  </div>
                  <WgTextField
                    label="Age-stage note"
                    value={roomRef.note}
                    onChange={(note) => updateRoomRef(stageIndex, refIndex, { note })}
                  />
                </div>
              )}
            />

            <WgRepeatableListEditor<AgeWiseFurnitureRef>
              title="Furniture References"
              items={stage.furniture}
              itemLabel={(furnRef, refIndex) =>
                furnRef.productSlug ||
                furnRef.fallbackLabel ||
                furnRef.categorySlug ||
                `Furniture ${refIndex + 1}`
              }
              addLabel="Add furniture reference"
              onAdd={() =>
                updateStage(stageIndex, {
                  furniture: [
                    ...stage.furniture,
                    {
                      id: `${stage.id}-furn-${stage.furniture.length + 1}`,
                      categorySlug:
                        AGE_WISE_FURNITURE_CATEGORY_CATALOG[0]?.slug ??
                        'kindergarten-tables-chairs',
                      productSlug: '',
                      fallbackLabel: '',
                      note: '',
                      visible: true,
                    },
                  ],
                })
              }
              onRemove={(refIndex) =>
                updateStage(stageIndex, {
                  furniture: stage.furniture.filter((_, idx) => idx !== refIndex),
                })
              }
              onMove={(fromIndex, toIndex) =>
                updateStage(stageIndex, {
                  furniture: moveItem(stage.furniture, fromIndex, toIndex),
                })
              }
              onToggleVisible={(refIndex, visible) =>
                updateFurnitureRef(stageIndex, refIndex, { visible })
              }
              renderItem={(furnRef, refIndex) => (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label
                      htmlFor={`furn-cat-${stage.id}-${furnRef.id}`}
                      className="block text-xs font-bold text-slate-700"
                    >
                      Furniture category reference
                    </label>
                    <select
                      id={`furn-cat-${stage.id}-${furnRef.id}`}
                      value={furnRef.categorySlug}
                      onChange={(event) =>
                        updateFurnitureRef(stageIndex, refIndex, {
                          categorySlug: event.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 shadow-2xs"
                    >
                      {AGE_WISE_FURNITURE_CATEGORY_CATALOG.map((cat) => (
                        <option key={cat.slug} value={cat.slug}>
                          {cat.label} ({cat.slug})
                        </option>
                      ))}
                    </select>
                  </div>
                  <WgTextField
                    label="Optional product slug"
                    helperText="Optional lowercase kebab-case slug (overrides category card when matched)."
                    error={
                      furnRef.productSlug && !isValidProductSlug(furnRef.productSlug)
                        ? 'Use lowercase letters, numbers, and hyphens only.'
                        : undefined
                    }
                    value={furnRef.productSlug}
                    onChange={(productSlug) =>
                      updateFurnitureRef(stageIndex, refIndex, { productSlug })
                    }
                  />
                  <WgTextField
                    label="Fallback label"
                    value={furnRef.fallbackLabel}
                    onChange={(fallbackLabel) =>
                      updateFurnitureRef(stageIndex, refIndex, { fallbackLabel })
                    }
                  />
                  <WgTextField
                    label="Age-stage note"
                    value={furnRef.note}
                    onChange={(note) => updateFurnitureRef(stageIndex, refIndex, { note })}
                  />
                </div>
              )}
            />

            <WgRepeatableListEditor<AgeWiseResourceRef>
              title="Resource References"
              items={stage.resources}
              itemLabel={(resRef, refIndex) =>
                resRef.fallbackLabel || resRef.groupKey || `Resource ${refIndex + 1}`
              }
              addLabel="Add resource reference"
              onAdd={() =>
                updateStage(stageIndex, {
                  resources: [
                    ...stage.resources,
                    {
                      id: `${stage.id}-res-${stage.resources.length + 1}`,
                      groupKey: AGE_WISE_RESOURCE_CATALOG[0]?.key ?? 'montessori',
                      productSlug: '',
                      fallbackLabel: '',
                      note: '',
                      visible: true,
                    },
                  ],
                })
              }
              onRemove={(refIndex) =>
                updateStage(stageIndex, {
                  resources: stage.resources.filter((_, idx) => idx !== refIndex),
                })
              }
              onMove={(fromIndex, toIndex) =>
                updateStage(stageIndex, {
                  resources: moveItem(stage.resources, fromIndex, toIndex),
                })
              }
              onToggleVisible={(refIndex, visible) =>
                updateResourceRef(stageIndex, refIndex, { visible })
              }
              renderItem={(resRef, refIndex) => (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label
                      htmlFor={`res-group-${stage.id}-${resRef.id}`}
                      className="block text-xs font-bold text-slate-700"
                    >
                      Learning resource discipline
                    </label>
                    <select
                      id={`res-group-${stage.id}-${resRef.id}`}
                      value={resRef.groupKey}
                      onChange={(event) =>
                        updateResourceRef(stageIndex, refIndex, { groupKey: event.target.value })
                      }
                      className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 shadow-2xs"
                    >
                      {!AGE_WISE_RESOURCE_CATALOG.some((r) => r.key === resRef.groupKey) &&
                      resRef.groupKey ? (
                        <option value={resRef.groupKey}>{resRef.groupKey} (unmatched)</option>
                      ) : null}
                      {AGE_WISE_RESOURCE_CATALOG.map((group) => (
                        <option key={group.key} value={group.key}>
                          {group.title} ({group.key})
                        </option>
                      ))}
                    </select>
                  </div>
                  <WgTextField
                    label="Optional kit product slug"
                    helperText="Optional lowercase kebab-case slug referencing a published learning kit."
                    error={
                      resRef.productSlug && !isValidProductSlug(resRef.productSlug)
                        ? 'Use lowercase letters, numbers, and hyphens only.'
                        : undefined
                    }
                    value={resRef.productSlug}
                    onChange={(productSlug) =>
                      updateResourceRef(stageIndex, refIndex, { productSlug })
                    }
                  />
                  <WgTextField
                    label="Fallback label"
                    value={resRef.fallbackLabel}
                    onChange={(fallbackLabel) =>
                      updateResourceRef(stageIndex, refIndex, { fallbackLabel })
                    }
                  />
                  <WgTextField
                    label="Age-stage note"
                    value={resRef.note}
                    onChange={(note) => updateResourceRef(stageIndex, refIndex, { note })}
                  />
                </div>
              )}
            />
          </WgEditorSection>
        );
      })}

      <WgEditorSection
        title="Closing Consultation Banner"
        visible={config.closingCta.visible}
        onVisibleChange={(visible) =>
          onChange({ ...config, closingCta: { ...config.closingCta, visible } })
        }
        lazyMount
      >
        <WgTextField
          label="Banner heading"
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
          label="Banner copy"
          multiline
          value={config.closingCta.heading.subtitle}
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
        <WgLinkFieldEditor
          label="Consultation CTA"
          value={config.closingCta.primaryCta}
          showVisibilityToggle
          error={getLinkError(config.closingCta.primaryCta.href)}
          onChange={(primaryCta) =>
            onChange({ ...config, closingCta: { ...config.closingCta, primaryCta } })
          }
        />
        <WgMediaPickerField
          label="Banner image"
          value={config.closingCta.image}
          onChange={(image) =>
            onChange({ ...config, closingCta: { ...config.closingCta, image } })
          }
        />
      </WgEditorSection>
    </div>
  );
}

export default AgeWiseEditor;
