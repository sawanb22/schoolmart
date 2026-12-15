import { useMemo } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  WG_EDITOR_CONTRACT_REGISTRY,
  type WgFeatureItem,
  type WgHeadingBlock,
  type WgLinkField,
  type WgMediaField,
} from '@/components/wondergarten/contracts';
import { WONDERGARTEN_TONES, type WgTone } from '@/components/wondergarten/tokens';
import { WONDERGARTEN_ICON_MAP, type WgIconKey } from '@/components/wondergarten/WondergartenMedia';
import {
  DEFAULT_LEARNING_SPACES_CATALOG,
  DEFAULT_LEARNING_SPACES_INDEX_CONFIG,
  extractRoomKeyFromSlugOrPath,
  findRoomPresetByKey,
  isCleanLearningSpaceHref,
  normalizeLearningSpaceKey,
  roomKeyToPath,
  roomKeyToSlug,
  type WgLearningSpaceRoomContract,
  type WgLearningSpacesIndexCard,
  type WgLearningSpacesIndexContract,
  type WgRoomActivityItem,
  type WgRoomGalleryItem,
  type WgRoomMetric,
  type WgRoomProductItem,
  type WgRoomZoneSpec,
} from '@/components/wondergarten/learning-spaces';
import {
  WgEditorSection,
  WgLinkFieldEditor,
  WgMediaPickerField,
  WgRepeatableListEditor,
  WgTextField,
} from '../WgEditorFields';

export interface WondergartenLearningSpacesEditorProps {
  mode?: 'room' | 'index';
  roomKey?: string;
  pageSlug?: string;
  value?: Partial<WgLearningSpaceRoomContract> | Partial<WgLearningSpacesIndexContract> | null;
  pageData?: Record<string, unknown> | null;
  onChange: (next: WgLearningSpaceRoomContract | WgLearningSpacesIndexContract) => void;
}

const roomSchemaById = Object.fromEntries(
  WG_EDITOR_CONTRACT_REGISTRY['learning-space'].map((section) => [section.id, section])
);

const ICON_OPTIONS = Object.keys(WONDERGARTEN_ICON_MAP) as WgIconKey[];

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function cloneJson<T>(obj: T): T {
  if (typeof structuredClone === 'function') {
    return structuredClone(obj);
  }
  return JSON.parse(JSON.stringify(obj)) as T;
}

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function getSpaceHrefError(rawHref?: string): string | undefined {
  if (!rawHref || !rawHref.trim()) {
    return undefined;
  }
  const trimmed = rawHref.trim();
  if (!isCleanLearningSpaceHref(trimmed)) {
    if (/^\/p(?:[/?#]|$)/i.test(trimmed)) {
      return 'Legacy /p/ paths are not allowed. Use a clean route like /learning-spaces/wonder-room.';
    }
    return 'Enter a clean internal path (e.g. /learning-spaces/wonder-room), #section, or valid https:// URL.';
  }
  return undefined;
}

function draftHeading(raw: unknown, fallback: WgHeadingBlock): WgHeadingBlock {
  const src = isPlainObject(raw) ? raw : {};
  return {
    eyebrow: typeof src.eyebrow === 'string' ? src.eyebrow : (fallback.eyebrow ?? ''),
    title: typeof src.title === 'string' ? src.title : fallback.title,
    accentWord: typeof src.accentWord === 'string' ? src.accentWord : (fallback.accentWord ?? ''),
    subtitle: typeof src.subtitle === 'string' ? src.subtitle : (fallback.subtitle ?? ''),
  };
}

function draftLink(raw: unknown, fallback: WgLinkField): WgLinkField {
  const src = isPlainObject(raw) ? raw : {};
  return {
    label: typeof src.label === 'string' ? src.label : fallback.label,
    href: typeof src.href === 'string' ? src.href : fallback.href,
    ...(typeof src.openInNewTab === 'boolean'
      ? { openInNewTab: src.openInNewTab }
      : typeof fallback.openInNewTab === 'boolean'
        ? { openInNewTab: fallback.openInNewTab }
        : {}),
    visible: typeof src.visible === 'boolean' ? src.visible : (fallback.visible ?? true),
  };
}

function draftMedia(raw: unknown, fallback: WgMediaField): WgMediaField {
  const src = isPlainObject(raw) ? raw : {};
  return {
    src: typeof src.src === 'string' ? src.src : fallback.src,
    alt: typeof src.alt === 'string' ? src.alt : fallback.alt,
  };
}

function draftRoomConfig(
  rawValue: Partial<WgLearningSpaceRoomContract> | null | undefined,
  rawPageData: Record<string, unknown> | null | undefined,
  roomKey?: string,
  pageSlug?: string
): WgLearningSpaceRoomContract {
  const nested = isPlainObject(rawPageData)
    ? isPlainObject(rawPageData.wondergartenLearningSpace)
      ? rawPageData.wondergartenLearningSpace
      : isPlainObject(rawPageData.learningSpaceLayout)
        ? rawPageData.learningSpaceLayout
        : rawPageData
    : {};
  const source: Record<string, unknown> = isPlainObject(rawValue)
    ? (rawValue as Record<string, unknown>)
    : nested;

  const inferredKey =
    (typeof source.key === 'string' && normalizeLearningSpaceKey(source.key)) ||
    normalizeLearningSpaceKey(roomKey) ||
    extractRoomKeyFromSlugOrPath(pageSlug);

  const preset = findRoomPresetByKey(inferredKey);
  const resolvedKey = inferredKey || preset.key;

  const rawOverview = isPlainObject(source.roomOverview) ? source.roomOverview : {};
  const rawGalleryPlan = isPlainObject(source.galleryAndPlan) ? source.galleryAndPlan : {};
  const rawInvAct = isPlainObject(source.inventoryAndActivities)
    ? source.inventoryAndActivities
    : {};
  const rawClosing = isPlainObject(source.closingCta) ? source.closingCta : {};

  return {
    key: resolvedKey,
    slug: typeof source.slug === 'string' ? source.slug : roomKeyToSlug(resolvedKey),
    published: typeof source.published === 'boolean' ? source.published : preset.published,
    categoryTag:
      typeof source.categoryTag === 'string' ? source.categoryTag : preset.categoryTag,
    ageRange: typeof source.ageRange === 'string' ? source.ageRange : (preset.ageRange ?? ''),
    footprint: typeof source.footprint === 'string' ? source.footprint : (preset.footprint ?? ''),
    capacity: typeof source.capacity === 'string' ? source.capacity : (preset.capacity ?? ''),
    roomOverview: {
      visible: typeof rawOverview.visible === 'boolean' ? rawOverview.visible : true,
      heading: draftHeading(rawOverview.heading, preset.roomOverview.heading),
      purpose:
        typeof rawOverview.purpose === 'string'
          ? rawOverview.purpose
          : preset.roomOverview.purpose,
      heroImage: draftMedia(rawOverview.heroImage, preset.roomOverview.heroImage),
      primaryCta: draftLink(rawOverview.primaryCta, preset.roomOverview.primaryCta),
      secondaryCta: draftLink(
        rawOverview.secondaryCta,
        preset.roomOverview.secondaryCta ?? { label: 'Explore All Spaces', href: '/learning-spaces', visible: true }
      ),
      metrics: Array.isArray(rawOverview.metrics)
        ? rawOverview.metrics.filter(isPlainObject).map((m, idx) => ({
            id: typeof m.id === 'string' && m.id ? m.id : `metric-${idx + 1}`,
            label: typeof m.label === 'string' ? m.label : '',
            value: typeof m.value === 'string' ? m.value : '',
            icon: (typeof m.icon === 'string' ? m.icon : 'age') as WgIconKey,
            visible: typeof m.visible === 'boolean' ? m.visible : true,
          }))
        : cloneJson(preset.roomOverview.metrics),
      outcomePillars: Array.isArray(rawOverview.outcomePillars)
        ? rawOverview.outcomePillars.filter(isPlainObject).map((p, idx) => ({
            id: typeof p.id === 'string' && p.id ? p.id : `pillar-${idx + 1}`,
            title: typeof p.title === 'string' ? p.title : '',
            description: typeof p.description === 'string' ? p.description : '',
            icon: (typeof p.icon === 'string' ? p.icon : 'curriculum') as WgIconKey,
            tone: (typeof p.tone === 'string' ? p.tone : 'sky') as WgTone,
            visible: typeof p.visible === 'boolean' ? p.visible : true,
          }))
        : cloneJson(preset.roomOverview.outcomePillars),
    },
    galleryAndPlan: {
      visible: typeof rawGalleryPlan.visible === 'boolean' ? rawGalleryPlan.visible : true,
      galleryHeading: draftHeading(
        rawGalleryPlan.galleryHeading,
        preset.galleryAndPlan.galleryHeading
      ),
      gallery: Array.isArray(rawGalleryPlan.gallery)
        ? rawGalleryPlan.gallery.filter(isPlainObject).map((g, idx) => ({
            id: typeof g.id === 'string' && g.id ? g.id : `gallery-${idx + 1}`,
            src: typeof g.src === 'string' ? g.src : '',
            alt: typeof g.alt === 'string' ? g.alt : '',
            caption: typeof g.caption === 'string' ? g.caption : '',
            zoneTag: typeof g.zoneTag === 'string' ? g.zoneTag : '',
            visible: typeof g.visible === 'boolean' ? g.visible : true,
          }))
        : cloneJson(preset.galleryAndPlan.gallery),
      planHeading: draftHeading(rawGalleryPlan.planHeading, preset.galleryAndPlan.planHeading),
      floorPlan: draftMedia(rawGalleryPlan.floorPlan, preset.galleryAndPlan.floorPlan),
      floorPlanNotes:
        typeof rawGalleryPlan.floorPlanNotes === 'string'
          ? rawGalleryPlan.floorPlanNotes
          : preset.galleryAndPlan.floorPlanNotes,
      spatialZones: Array.isArray(rawGalleryPlan.spatialZones)
        ? rawGalleryPlan.spatialZones.filter(isPlainObject).map((z, idx) => ({
            id: typeof z.id === 'string' && z.id ? z.id : `zone-${idx + 1}`,
            title: typeof z.title === 'string' ? z.title : '',
            description: typeof z.description === 'string' ? z.description : '',
            areaShare: typeof z.areaShare === 'string' ? z.areaShare : '',
            capacityNote: typeof z.capacityNote === 'string' ? z.capacityNote : '',
            icon: (typeof z.icon === 'string' ? z.icon : 'design') as WgIconKey,
            tone: (typeof z.tone === 'string' ? z.tone : 'mint') as WgTone,
            visible: typeof z.visible === 'boolean' ? z.visible : true,
          }))
        : cloneJson(preset.galleryAndPlan.spatialZones),
    },
    inventoryAndActivities: {
      visible: typeof rawInvAct.visible === 'boolean' ? rawInvAct.visible : true,
      productsHeading: draftHeading(
        rawInvAct.productsHeading,
        preset.inventoryAndActivities.productsHeading
      ),
      inventory: Array.isArray(rawInvAct.inventory)
        ? rawInvAct.inventory.filter(isPlainObject).map((item, idx) => ({
            id: typeof item.id === 'string' && item.id ? item.id : `inv-${idx + 1}`,
            title: typeof item.title === 'string' ? item.title : '',
            code: typeof item.code === 'string' ? item.code : '',
            category: typeof item.category === 'string' ? item.category : '',
            dimensions: typeof item.dimensions === 'string' ? item.dimensions : '',
            ageGroup: typeof item.ageGroup === 'string' ? item.ageGroup : '',
            image: typeof item.image === 'string' ? item.image : '',
            alt: typeof item.alt === 'string' ? item.alt : '',
            summary: typeof item.summary === 'string' ? item.summary : '',
            href: typeof item.href === 'string' ? item.href : '',
            visible: typeof item.visible === 'boolean' ? item.visible : true,
          }))
        : cloneJson(preset.inventoryAndActivities.inventory),
      activitiesHeading: draftHeading(
        rawInvAct.activitiesHeading,
        preset.inventoryAndActivities.activitiesHeading
      ),
      activities: Array.isArray(rawInvAct.activities)
        ? rawInvAct.activities.filter(isPlainObject).map((act, idx) => ({
            id: typeof act.id === 'string' && act.id ? act.id : `act-${idx + 1}`,
            title: typeof act.title === 'string' ? act.title : '',
            domain: typeof act.domain === 'string' ? act.domain : '',
            ageGroup: typeof act.ageGroup === 'string' ? act.ageGroup : '',
            format: typeof act.format === 'string' ? act.format : '',
            description: typeof act.description === 'string' ? act.description : '',
            outcomes: Array.isArray(act.outcomes)
              ? act.outcomes.filter((entry): entry is string => typeof entry === 'string')
              : [],
            icon: (typeof act.icon === 'string' ? act.icon : 'play') as WgIconKey,
            tone: (typeof act.tone === 'string' ? act.tone : 'sky') as WgTone,
            visible: typeof act.visible === 'boolean' ? act.visible : true,
          }))
        : cloneJson(preset.inventoryAndActivities.activities),
      experiences: Array.isArray(rawInvAct.experiences)
        ? rawInvAct.experiences.filter((entry): entry is string => typeof entry === 'string')
        : [...preset.inventoryAndActivities.experiences],
      cta: draftLink(rawInvAct.cta, preset.inventoryAndActivities.cta),
    },
    closingCta: {
      visible: typeof rawClosing.visible === 'boolean' ? rawClosing.visible : true,
      heading: draftHeading(rawClosing.heading, preset.closingCta.heading),
      cta: draftLink(rawClosing.cta, preset.closingCta.cta),
      image: draftMedia(
        rawClosing.image,
        preset.closingCta.image ?? {
          src: '/images/wondergarten/home/closing-consultation.jpg',
          alt: 'Consultation corner',
        }
      ),
    },
  };
}

function draftIndexConfig(
  rawValue: Partial<WgLearningSpacesIndexContract> | null | undefined,
  rawPageData: Record<string, unknown> | null | undefined
): WgLearningSpacesIndexContract {
  const nested = isPlainObject(rawPageData)
    ? isPlainObject(rawPageData.wondergartenLearningSpacesIndex)
      ? rawPageData.wondergartenLearningSpacesIndex
      : isPlainObject(rawPageData.learningSpacesIndex)
        ? rawPageData.learningSpacesIndex
        : rawPageData
    : {};
  const source: Record<string, unknown> = isPlainObject(rawValue)
    ? (rawValue as Record<string, unknown>)
    : nested;

  const rawHero = isPlainObject(source.hero) ? source.hero : {};
  const rawSpaces = isPlainObject(source.spacesSection) ? source.spacesSection : {};
  const rawIntegration = isPlainObject(source.planningIntegration)
    ? source.planningIntegration
    : {};
  const rawClosing = isPlainObject(source.closingCta) ? source.closingCta : {};

  return {
    hero: {
      visible: typeof rawHero.visible === 'boolean' ? rawHero.visible : true,
      heading: draftHeading(rawHero.heading, DEFAULT_LEARNING_SPACES_INDEX_CONFIG.hero.heading),
      primaryCta: draftLink(
        rawHero.primaryCta,
        DEFAULT_LEARNING_SPACES_INDEX_CONFIG.hero.primaryCta
      ),
      secondaryCta: draftLink(
        rawHero.secondaryCta,
        DEFAULT_LEARNING_SPACES_INDEX_CONFIG.hero.secondaryCta!
      ),
      heroMedia: draftMedia(rawHero.heroMedia, DEFAULT_LEARNING_SPACES_INDEX_CONFIG.hero.heroMedia),
      highlights: Array.isArray(rawHero.highlights)
        ? rawHero.highlights.filter((e): e is string => typeof e === 'string')
        : [...(DEFAULT_LEARNING_SPACES_INDEX_CONFIG.hero.highlights ?? [])],
    },
    spacesSection: {
      visible: typeof rawSpaces.visible === 'boolean' ? rawSpaces.visible : true,
      heading: draftHeading(
        rawSpaces.heading,
        DEFAULT_LEARNING_SPACES_INDEX_CONFIG.spacesSection.heading
      ),
      emptyMessage:
        typeof rawSpaces.emptyMessage === 'string'
          ? rawSpaces.emptyMessage
          : DEFAULT_LEARNING_SPACES_INDEX_CONFIG.spacesSection.emptyMessage,
      spaces: Array.isArray(rawSpaces.spaces)
        ? rawSpaces.spaces.filter(isPlainObject).map((s, idx) => ({
            id: typeof s.id === 'string' && s.id ? s.id : `space-card-${idx + 1}`,
            key: typeof s.key === 'string' ? s.key : `space-${idx + 1}`,
            title: typeof s.title === 'string' ? s.title : '',
            subtitle: typeof s.subtitle === 'string' ? s.subtitle : '',
            badge: typeof s.badge === 'string' ? s.badge : '',
            categoryTag: typeof s.categoryTag === 'string' ? s.categoryTag : 'Signature Room',
            ageRange: typeof s.ageRange === 'string' ? s.ageRange : '',
            footprint: typeof s.footprint === 'string' ? s.footprint : '',
            image: typeof s.image === 'string' ? s.image : '',
            alt: typeof s.alt === 'string' ? s.alt : '',
            href: typeof s.href === 'string' ? s.href : '',
            highlights: Array.isArray(s.highlights)
              ? s.highlights.filter((h): h is string => typeof h === 'string')
              : [],
            published: typeof s.published === 'boolean' ? s.published : true,
            visible: typeof s.visible === 'boolean' ? s.visible : true,
          }))
        : cloneJson(DEFAULT_LEARNING_SPACES_INDEX_CONFIG.spacesSection.spaces),
    },
    planningIntegration: {
      visible: typeof rawIntegration.visible === 'boolean' ? rawIntegration.visible : true,
      heading: draftHeading(
        rawIntegration.heading,
        DEFAULT_LEARNING_SPACES_INDEX_CONFIG.planningIntegration.heading
      ),
      pillars: Array.isArray(rawIntegration.pillars)
        ? rawIntegration.pillars.filter(isPlainObject).map((p, idx) => ({
            id: typeof p.id === 'string' && p.id ? p.id : `int-${idx + 1}`,
            title: typeof p.title === 'string' ? p.title : '',
            description: typeof p.description === 'string' ? p.description : '',
            icon: (typeof p.icon === 'string' ? p.icon : 'architecture') as WgIconKey,
            tone: (typeof p.tone === 'string' ? p.tone : 'sky') as WgTone,
            visible: typeof p.visible === 'boolean' ? p.visible : true,
          }))
        : cloneJson(DEFAULT_LEARNING_SPACES_INDEX_CONFIG.planningIntegration.pillars),
      cta: draftLink(
        rawIntegration.cta,
        DEFAULT_LEARNING_SPACES_INDEX_CONFIG.planningIntegration.cta!
      ),
    },
    closingCta: {
      visible: typeof rawClosing.visible === 'boolean' ? rawClosing.visible : true,
      heading: draftHeading(
        rawClosing.heading,
        DEFAULT_LEARNING_SPACES_INDEX_CONFIG.closingCta.heading
      ),
      cta: draftLink(rawClosing.cta, DEFAULT_LEARNING_SPACES_INDEX_CONFIG.closingCta.cta),
      image: draftMedia(
        rawClosing.image,
        DEFAULT_LEARNING_SPACES_INDEX_CONFIG.closingCta.image!
      ),
    },
  };
}

function HeadingEditorGroup({
  heading,
  onChange,
  titleLabel = 'Heading Title',
}: {
  heading: WgHeadingBlock;
  onChange: (next: WgHeadingBlock) => void;
  titleLabel?: string;
}) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <WgTextField
          label="Eyebrow / Zone Category"
          value={heading.eyebrow ?? ''}
          onChange={(eyebrow) => onChange({ ...heading, eyebrow })}
        />
        <WgTextField
          label="Highlighted Word"
          value={heading.accentWord ?? ''}
          onChange={(accentWord) => onChange({ ...heading, accentWord })}
        />
      </div>
      <WgTextField
        label={titleLabel}
        required
        value={heading.title}
        onChange={(title) => onChange({ ...heading, title })}
      />
      <WgTextField
        label="Subtitle"
        multiline
        rows={2}
        value={heading.subtitle ?? ''}
        onChange={(subtitle) => onChange({ ...heading, subtitle })}
      />
    </div>
  );
}

/**
 * Reusable CMS Editor for both individual Learning Space room records
 * (`WG_EDITOR_CONTRACT_REGISTRY['learning-space']`) and the `/learning-spaces` index directory.
 */
export function WondergartenLearningSpacesEditor({
  mode = 'room',
  roomKey,
  pageSlug,
  value,
  pageData,
  onChange,
}: WondergartenLearningSpacesEditorProps) {
  const roomDraft = useMemo(
    () =>
      mode === 'room'
        ? draftRoomConfig(
            value as Partial<WgLearningSpaceRoomContract> | undefined,
            pageData,
            roomKey,
            pageSlug
          )
        : null,
    [mode, value, pageData, roomKey, pageSlug]
  );

  const indexDraft = useMemo(
    () =>
      mode === 'index'
        ? draftIndexConfig(value as Partial<WgLearningSpacesIndexContract> | undefined, pageData)
        : null,
    [mode, value, pageData]
  );

  if (mode === 'index' && indexDraft) {
    const commitIndex = (next: WgLearningSpacesIndexContract) => onChange(next);
    const updateSpace = (idx: number, patch: Partial<WgLearningSpacesIndexCard>) => {
      const next = [...indexDraft.spacesSection.spaces];
      next[idx] = { ...next[idx], ...patch };
      commitIndex({ ...indexDraft, spacesSection: { ...indexDraft.spacesSection, spaces: next } });
    };

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-5 py-4">
          <div>
            <h4 className="text-sm font-black text-slate-900">Learning Spaces Index Settings</h4>
            <p className="text-xs text-slate-500">
              Manage the directory hero, the seven featured spaces cards, and consultation links.
            </p>
          </div>
          <button
            type="button"
            onClick={() => commitIndex(cloneJson(DEFAULT_LEARNING_SPACES_INDEX_CONFIG))}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Index Defaults</span>
          </button>
        </div>

        <WgEditorSection
          title="Directory Hero & Actions"
          subtitle="Headline, intro copy, featured spaces actions, and hero photograph."
          visible={indexDraft.hero.visible}
          onVisibleChange={(visible) => commitIndex({ ...indexDraft, hero: { ...indexDraft.hero, visible } })}
          defaultOpen
        >
          <HeadingEditorGroup
            heading={indexDraft.hero.heading}
            titleLabel="Index Headline"
            onChange={(heading) => commitIndex({ ...indexDraft, hero: { ...indexDraft.hero, heading } })}
          />
          <WgLinkFieldEditor
            label="Primary Hero Action"
            value={indexDraft.hero.primaryCta}
            error={getSpaceHrefError(indexDraft.hero.primaryCta.href)}
            showVisibilityToggle
            onChange={(primaryCta) =>
              commitIndex({ ...indexDraft, hero: { ...indexDraft.hero, primaryCta } })
            }
          />
          {indexDraft.hero.secondaryCta && (
            <WgLinkFieldEditor
              label="Secondary Planning Action"
              value={indexDraft.hero.secondaryCta}
              error={getSpaceHrefError(indexDraft.hero.secondaryCta.href)}
              showVisibilityToggle
              onChange={(secondaryCta) =>
                commitIndex({ ...indexDraft, hero: { ...indexDraft.hero, secondaryCta } })
              }
            />
          )}
          <WgMediaPickerField
            label="Directory Hero Visual"
            value={indexDraft.hero.heroMedia}
            onChange={(heroMedia) =>
              commitIndex({ ...indexDraft, hero: { ...indexDraft.hero, heroMedia } })
            }
          />
        </WgEditorSection>

        <WgEditorSection
          title="Learning Spaces Directory Grid"
          subtitle="Curated cards for Wonder Room, Art Studio, Rumpus Room, Maker Space, Story Room, Sensorial Room, and Discovery Room."
          badge={`${indexDraft.spacesSection.spaces.length} spaces`}
          visible={indexDraft.spacesSection.visible}
          onVisibleChange={(visible) =>
            commitIndex({
              ...indexDraft,
              spacesSection: { ...indexDraft.spacesSection, visible },
            })
          }
          lazyMount
        >
          <HeadingEditorGroup
            heading={indexDraft.spacesSection.heading}
            titleLabel="Directory Section Title"
            onChange={(heading) =>
              commitIndex({ ...indexDraft, spacesSection: { ...indexDraft.spacesSection, heading } })
            }
          />
          <WgRepeatableListEditor
            title="Learning Space Cards"
            items={indexDraft.spacesSection.spaces}
            addLabel="Add Space Card"
            itemLabel={(item) => item.title || item.key}
            onAdd={() =>
              commitIndex({
                ...indexDraft,
                spacesSection: {
                  ...indexDraft.spacesSection,
                  spaces: [
                    ...indexDraft.spacesSection.spaces,
                    {
                      id: generateId('ls-card'),
                      key: 'new-room',
                      title: 'New Learning Space',
                      subtitle: '',
                      categoryTag: 'Flagship & Multi-Zone',
                      ageRange: '3 – 6 Years',
                      footprint: '35 – 50 sq m',
                      image: '',
                      alt: '',
                      href: '/learning-spaces/new-room',
                      published: true,
                      visible: true,
                    },
                  ],
                },
              })
            }
            onRemove={(idx) =>
              commitIndex({
                ...indexDraft,
                spacesSection: {
                  ...indexDraft.spacesSection,
                  spaces: indexDraft.spacesSection.spaces.filter((_, i) => i !== idx),
                },
              })
            }
            renderItem={(space, idx) => (
              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <WgTextField
                    label="Room Title"
                    required
                    value={space.title}
                    onChange={(title) => updateSpace(idx, { title })}
                  />
                  <WgTextField
                    label="URL Key"
                    required
                    value={space.key}
                    onChange={(key) => {
                      const cleanKey = normalizeLearningSpaceKey(key) || key;
                      updateSpace(idx, { key: cleanKey, href: roomKeyToPath(cleanKey) });
                    }}
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  <WgTextField
                    label="Category Tag"
                    value={space.categoryTag}
                    onChange={(categoryTag) => updateSpace(idx, { categoryTag })}
                  />
                  <WgTextField
                    label="Age Range"
                    value={space.ageRange ?? ''}
                    onChange={(ageRange) => updateSpace(idx, { ageRange })}
                  />
                  <WgTextField
                    label="Footprint"
                    value={space.footprint ?? ''}
                    onChange={(footprint) => updateSpace(idx, { footprint })}
                  />
                </div>
                <WgTextField
                  label="Destination Route"
                  value={space.href ?? ''}
                  error={getSpaceHrefError(space.href)}
                  onChange={(href) => updateSpace(idx, { href })}
                />
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={space.published !== false}
                    onChange={(e) => updateSpace(idx, { published: e.target.checked })}
                  />
                  <span>Published on live directory</span>
                </label>
                <WgMediaPickerField
                  label="Space Thumbnail"
                  value={{ src: space.image, alt: space.alt ?? '' }}
                  onChange={(m) => updateSpace(idx, { image: m.src, alt: m.alt })}
                />
              </div>
            )}
          />
        </WgEditorSection>

        <WgEditorSection
          title="Closing Consultation Banner"
          visible={indexDraft.closingCta.visible}
          onVisibleChange={(visible) =>
            commitIndex({ ...indexDraft, closingCta: { ...indexDraft.closingCta, visible } })
          }
          lazyMount
        >
          <HeadingEditorGroup
            heading={indexDraft.closingCta.heading}
            titleLabel="Closing Heading"
            onChange={(heading) =>
              commitIndex({ ...indexDraft, closingCta: { ...indexDraft.closingCta, heading } })
            }
          />
          <WgLinkFieldEditor
            label="Consultation CTA"
            value={indexDraft.closingCta.cta}
            error={getSpaceHrefError(indexDraft.closingCta.cta.href)}
            onChange={(cta) =>
              commitIndex({ ...indexDraft, closingCta: { ...indexDraft.closingCta, cta } })
            }
          />
        </WgEditorSection>
      </div>
    );
  }

  // Room Template Mode (WG_EDITOR_CONTRACT_REGISTRY['learning-space'])
  const config = roomDraft!;
  const commit = (next: WgLearningSpaceRoomContract) => onChange(next);

  const overviewSchema = roomSchemaById['room-overview'];
  const galleryPlanSchema = roomSchemaById['gallery-and-plan'];
  const invActSchema = roomSchemaById['inventory-and-activities'];

  const updatePillar = (idx: number, patch: Partial<WgFeatureItem>) => {
    const next = [...config.roomOverview.outcomePillars];
    next[idx] = { ...next[idx], ...patch };
    commit({ ...config, roomOverview: { ...config.roomOverview, outcomePillars: next } });
  };

  const updateMetric = (idx: number, patch: Partial<WgRoomMetric>) => {
    const next = [...config.roomOverview.metrics];
    next[idx] = { ...next[idx], ...patch };
    commit({ ...config, roomOverview: { ...config.roomOverview, metrics: next } });
  };

  const updateGallery = (idx: number, patch: Partial<WgRoomGalleryItem>) => {
    const next = [...config.galleryAndPlan.gallery];
    next[idx] = { ...next[idx], ...patch };
    commit({ ...config, galleryAndPlan: { ...config.galleryAndPlan, gallery: next } });
  };

  const updateZone = (idx: number, patch: Partial<WgRoomZoneSpec>) => {
    const next = [...config.galleryAndPlan.spatialZones];
    next[idx] = { ...next[idx], ...patch };
    commit({ ...config, galleryAndPlan: { ...config.galleryAndPlan, spatialZones: next } });
  };

  const updateInventory = (idx: number, patch: Partial<WgRoomProductItem>) => {
    const next = [...config.inventoryAndActivities.inventory];
    next[idx] = { ...next[idx], ...patch };
    commit({
      ...config,
      inventoryAndActivities: { ...config.inventoryAndActivities, inventory: next },
    });
  };

  const updateActivity = (idx: number, patch: Partial<WgRoomActivityItem>) => {
    const next = [...config.inventoryAndActivities.activities];
    next[idx] = { ...next[idx], ...patch };
    commit({
      ...config,
      inventoryAndActivities: { ...config.inventoryAndActivities, activities: next },
    });
  };

  return (
    <div className="space-y-5">
      {/* Identity, Publication Status & Preset Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-5 py-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="text-sm font-black text-slate-900">Learning Space Room Template</h4>
            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 font-mono text-[11px] font-bold text-blue-800">
              {roomKeyToPath(config.key)}
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Configure room purpose, gallery, 2D floor plan, related furniture inventory, and activities.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700">
            <input
              type="checkbox"
              checked={config.published}
              onChange={(e) => commit({ ...config, published: e.target.checked })}
            />
            <span>Published Room</span>
          </label>

          <select
            aria-label="Load homepage room preset"
            value={config.key}
            onChange={(e) => commit(cloneJson(findRoomPresetByKey(e.target.value)))}
            className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700"
          >
            {DEFAULT_LEARNING_SPACES_CATALOG.map((preset) => (
              <option key={preset.key} value={preset.key}>
                Preset: {preset.roomOverview.heading.title.split('—')[0].trim()}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => commit(cloneJson(findRoomPresetByKey(config.key)))}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Room Defaults</span>
          </button>
        </div>
      </div>

      {/* Section 1: WG_EDITOR_CONTRACT_REGISTRY['learning-space'][0] -> room-overview */}
      <WgEditorSection
        title={overviewSchema.title}
        subtitle={overviewSchema.description}
        visible={config.roomOverview.visible}
        onVisibleChange={(visible) =>
          commit({ ...config, roomOverview: { ...config.roomOverview, visible } })
        }
        defaultOpen
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <WgTextField
            label="Room URL Key"
            required
            value={config.key}
            onChange={(key) => {
              const normalized = normalizeLearningSpaceKey(key) || key;
              commit({ ...config, key: normalized, slug: roomKeyToSlug(normalized) });
            }}
          />
          <WgTextField
            label="Focus Category Tag"
            value={config.categoryTag}
            onChange={(categoryTag) => commit({ ...config, categoryTag })}
          />
          <WgTextField
            label="Age Range"
            value={config.ageRange ?? ''}
            onChange={(ageRange) => commit({ ...config, ageRange })}
          />
        </div>

        <HeadingEditorGroup
          heading={config.roomOverview.heading}
          titleLabel="Room Title"
          onChange={(heading) =>
            commit({ ...config, roomOverview: { ...config.roomOverview, heading } })
          }
        />

        <WgTextField
          label="Developmental Purpose"
          required
          multiline
          rows={4}
          value={config.roomOverview.purpose}
          onChange={(purpose) =>
            commit({ ...config, roomOverview: { ...config.roomOverview, purpose } })
          }
        />

        <WgMediaPickerField
          label="Room Hero Photo"
          value={config.roomOverview.heroImage}
          onChange={(heroImage) =>
            commit({ ...config, roomOverview: { ...config.roomOverview, heroImage } })
          }
        />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <WgLinkFieldEditor
            label="Primary Room CTA"
            value={config.roomOverview.primaryCta}
            error={getSpaceHrefError(config.roomOverview.primaryCta.href)}
            showVisibilityToggle
            onChange={(primaryCta) =>
              commit({ ...config, roomOverview: { ...config.roomOverview, primaryCta } })
            }
          />
          {config.roomOverview.secondaryCta && (
            <WgLinkFieldEditor
              label="Secondary Back / Spaces Link"
              value={config.roomOverview.secondaryCta}
              error={getSpaceHrefError(config.roomOverview.secondaryCta.href)}
              showVisibilityToggle
              onChange={(secondaryCta) =>
                commit({ ...config, roomOverview: { ...config.roomOverview, secondaryCta } })
              }
            />
          )}
        </div>

        <WgRepeatableListEditor
          title="Room Spec Badges"
          items={config.roomOverview.metrics}
          addLabel="Add Spec Badge"
          itemLabel={(item) => `${item.label}: ${item.value}`}
          onAdd={() =>
            commit({
              ...config,
              roomOverview: {
                ...config.roomOverview,
                metrics: [
                  ...config.roomOverview.metrics,
                  { id: generateId('metric'), label: 'Metric', value: 'Value', icon: 'age', visible: true },
                ],
              },
            })
          }
          onRemove={(idx) =>
            commit({
              ...config,
              roomOverview: {
                ...config.roomOverview,
                metrics: config.roomOverview.metrics.filter((_, i) => i !== idx),
              },
            })
          }
          renderItem={(metric, idx) => (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <WgTextField
                label="Label"
                value={metric.label}
                onChange={(label) => updateMetric(idx, { label })}
              />
              <WgTextField
                label="Value"
                value={metric.value}
                onChange={(val) => updateMetric(idx, { value: val })}
              />
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Icon</label>
                <select
                  aria-label="Metric icon"
                  value={metric.icon ?? 'age'}
                  onChange={(e) => updateMetric(idx, { icon: e.target.value as WgIconKey })}
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-slate-800"
                >
                  {ICON_OPTIONS.map((key) => (
                    <option key={key} value={key}>
                      {key}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        />

        <WgRepeatableListEditor
          title="Why This Room Matters Pillars"
          items={config.roomOverview.outcomePillars}
          addLabel="Add Outcome Pillar"
          itemLabel={(item) => item.title}
          onAdd={() =>
            commit({
              ...config,
              roomOverview: {
                ...config.roomOverview,
                outcomePillars: [
                  ...config.roomOverview.outcomePillars,
                  {
                    id: generateId('pillar'),
                    title: 'New Developmental Benefit',
                    description: '',
                    icon: 'curriculum',
                    tone: 'sun',
                    visible: true,
                  },
                ],
              },
            })
          }
          onRemove={(idx) =>
            commit({
              ...config,
              roomOverview: {
                ...config.roomOverview,
                outcomePillars: config.roomOverview.outcomePillars.filter((_, i) => i !== idx),
              },
            })
          }
          renderItem={(pillar, idx) => (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <WgTextField
                  label="Pillar Title"
                  required
                  value={pillar.title}
                  onChange={(title) => updatePillar(idx, { title })}
                />
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Tone</label>
                  <select
                    aria-label="Pillar color tone"
                    value={pillar.tone ?? 'sky'}
                    onChange={(e) => updatePillar(idx, { tone: e.target.value as WgTone })}
                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-slate-800"
                  >
                    {WONDERGARTEN_TONES.map((tone) => (
                      <option key={tone} value={tone}>
                        {tone}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Icon</label>
                  <select
                    aria-label="Pillar icon"
                    value={pillar.icon ?? 'curriculum'}
                    onChange={(e) => updatePillar(idx, { icon: e.target.value as WgIconKey })}
                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-slate-800"
                  >
                    {ICON_OPTIONS.map((key) => (
                      <option key={key} value={key}>
                        {key}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <WgTextField
                label="Description"
                multiline
                rows={2}
                value={pillar.description ?? ''}
                onChange={(description) => updatePillar(idx, { description })}
              />
            </div>
          )}
        />
      </WgEditorSection>

      {/* Section 2: WG_EDITOR_CONTRACT_REGISTRY['learning-space'][1] -> gallery-and-plan */}
      <WgEditorSection
        title={galleryPlanSchema.title}
        subtitle={galleryPlanSchema.description}
        badge={`${config.galleryAndPlan.gallery.length} photos · ${config.galleryAndPlan.spatialZones.length} zones`}
        visible={config.galleryAndPlan.visible}
        onVisibleChange={(visible) =>
          commit({ ...config, galleryAndPlan: { ...config.galleryAndPlan, visible } })
        }
        lazyMount
      >
        <HeadingEditorGroup
          heading={config.galleryAndPlan.galleryHeading}
          titleLabel="Gallery Section Title"
          onChange={(galleryHeading) =>
            commit({ ...config, galleryAndPlan: { ...config.galleryAndPlan, galleryHeading } })
          }
        />

        <WgRepeatableListEditor
          title="Room Gallery Images"
          items={config.galleryAndPlan.gallery}
          addLabel="Add Gallery Slide"
          itemLabel={(item, idx) => item.zoneTag || item.caption || `Slide ${idx + 1}`}
          onAdd={() =>
            commit({
              ...config,
              galleryAndPlan: {
                ...config.galleryAndPlan,
                gallery: [
                  ...config.galleryAndPlan.gallery,
                  {
                    id: generateId('gal'),
                    src: '',
                    alt: '',
                    caption: '',
                    zoneTag: '',
                    visible: true,
                  },
                ],
              },
            })
          }
          onRemove={(idx) =>
            commit({
              ...config,
              galleryAndPlan: {
                ...config.galleryAndPlan,
                gallery: config.galleryAndPlan.gallery.filter((_, i) => i !== idx),
              },
            })
          }
          renderItem={(slide, idx) => (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <WgTextField
                  label="Zone Tag"
                  value={slide.zoneTag ?? ''}
                  onChange={(zoneTag) => updateGallery(idx, { zoneTag })}
                />
                <WgTextField
                  label="Caption"
                  value={slide.caption ?? ''}
                  onChange={(caption) => updateGallery(idx, { caption })}
                />
              </div>
              <WgMediaPickerField
                label="Slide Image"
                value={{ src: slide.src, alt: slide.alt }}
                onChange={(m) => updateGallery(idx, { src: m.src, alt: m.alt })}
              />
            </div>
          )}
        />

        <HeadingEditorGroup
          heading={config.galleryAndPlan.planHeading}
          titleLabel="Room Planning Title"
          onChange={(planHeading) =>
            commit({ ...config, galleryAndPlan: { ...config.galleryAndPlan, planHeading } })
          }
        />

        <WgMediaPickerField
          label="Annotated Floor Plan"
          value={config.galleryAndPlan.floorPlan}
          onChange={(floorPlan) =>
            commit({ ...config, galleryAndPlan: { ...config.galleryAndPlan, floorPlan } })
          }
        />

        <WgTextField
          label="Layout Guidance"
          multiline
          rows={3}
          value={config.galleryAndPlan.floorPlanNotes}
          onChange={(floorPlanNotes) =>
            commit({ ...config, galleryAndPlan: { ...config.galleryAndPlan, floorPlanNotes } })
          }
        />

        <WgRepeatableListEditor
          title="Spatial Layout Zones"
          items={config.galleryAndPlan.spatialZones}
          addLabel="Add Spatial Zone"
          itemLabel={(item) => item.title}
          onAdd={() =>
            commit({
              ...config,
              galleryAndPlan: {
                ...config.galleryAndPlan,
                spatialZones: [
                  ...config.galleryAndPlan.spatialZones,
                  {
                    id: generateId('zone'),
                    title: 'New Spatial Zone',
                    description: '',
                    areaShare: '20% Area',
                    icon: 'design',
                    tone: 'mint',
                    visible: true,
                  },
                ],
              },
            })
          }
          onRemove={(idx) =>
            commit({
              ...config,
              galleryAndPlan: {
                ...config.galleryAndPlan,
                spatialZones: config.galleryAndPlan.spatialZones.filter((_, i) => i !== idx),
              },
            })
          }
          renderItem={(zone, idx) => (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <WgTextField
                  label="Zone Title"
                  required
                  value={zone.title}
                  onChange={(title) => updateZone(idx, { title })}
                />
                <WgTextField
                  label="Area Share"
                  value={zone.areaShare ?? ''}
                  onChange={(areaShare) => updateZone(idx, { areaShare })}
                />
                <WgTextField
                  label="Capacity Note"
                  value={zone.capacityNote ?? ''}
                  onChange={(capacityNote) => updateZone(idx, { capacityNote })}
                />
              </div>
              <WgTextField
                label="Zone Purpose"
                multiline
                rows={2}
                value={zone.description}
                onChange={(description) => updateZone(idx, { description })}
              />
            </div>
          )}
        />
      </WgEditorSection>

      {/* Section 3: WG_EDITOR_CONTRACT_REGISTRY['learning-space'][2] -> inventory-and-activities */}
      <WgEditorSection
        title={invActSchema.title}
        subtitle={invActSchema.description}
        badge={`${config.inventoryAndActivities.inventory.length} products · ${config.inventoryAndActivities.activities.length} activities`}
        visible={config.inventoryAndActivities.visible}
        onVisibleChange={(visible) =>
          commit({
            ...config,
            inventoryAndActivities: { ...config.inventoryAndActivities, visible },
          })
        }
        lazyMount
      >
        <HeadingEditorGroup
          heading={config.inventoryAndActivities.productsHeading}
          titleLabel="Products Section Title"
          onChange={(productsHeading) =>
            commit({
              ...config,
              inventoryAndActivities: { ...config.inventoryAndActivities, productsHeading },
            })
          }
        />

        <WgRepeatableListEditor
          title="Recommended Furniture"
          items={config.inventoryAndActivities.inventory}
          addLabel="Add Product"
          itemLabel={(item) => item.title}
          onAdd={() =>
            commit({
              ...config,
              inventoryAndActivities: {
                ...config.inventoryAndActivities,
                inventory: [
                  ...config.inventoryAndActivities.inventory,
                  {
                    id: generateId('inv'),
                    title: 'New Furniture Item',
                    code: 'WG-ITEM',
                    category: 'Tables & Chairs',
                    dimensions: '',
                    ageGroup: '3 – 6 Years',
                    image: '',
                    alt: '',
                    summary: '',
                    href: '/furniture',
                    visible: true,
                  },
                ],
              },
            })
          }
          onRemove={(idx) =>
            commit({
              ...config,
              inventoryAndActivities: {
                ...config.inventoryAndActivities,
                inventory: config.inventoryAndActivities.inventory.filter((_, i) => i !== idx),
              },
            })
          }
          renderItem={(prod, idx) => (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <WgTextField
                  label="Product Name"
                  required
                  value={prod.title}
                  onChange={(title) => updateInventory(idx, { title })}
                />
                <WgTextField
                  label="SKU Code"
                  value={prod.code ?? ''}
                  onChange={(code) => updateInventory(idx, { code })}
                />
                <WgTextField
                  label="Category"
                  value={prod.category ?? ''}
                  onChange={(category) => updateInventory(idx, { category })}
                />
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <WgTextField
                  label="Dimensions"
                  value={prod.dimensions ?? ''}
                  onChange={(dimensions) => updateInventory(idx, { dimensions })}
                />
                <WgTextField
                  label="Age Suitability"
                  value={prod.ageGroup ?? ''}
                  onChange={(ageGroup) => updateInventory(idx, { ageGroup })}
                />
                <WgTextField
                  label="Destination URL"
                  value={prod.href ?? ''}
                  error={getSpaceHrefError(prod.href)}
                  onChange={(href) => updateInventory(idx, { href })}
                />
              </div>
              <WgTextField
                label="Summary"
                multiline
                rows={2}
                value={prod.summary ?? ''}
                onChange={(summary) => updateInventory(idx, { summary })}
              />
              <WgMediaPickerField
                label="Product Photo"
                value={{ src: prod.image, alt: prod.alt ?? '' }}
                onChange={(m) => updateInventory(idx, { image: m.src, alt: m.alt })}
              />
            </div>
          )}
        />

        <HeadingEditorGroup
          heading={config.inventoryAndActivities.activitiesHeading}
          titleLabel="Activities Section Title"
          onChange={(activitiesHeading) =>
            commit({
              ...config,
              inventoryAndActivities: { ...config.inventoryAndActivities, activitiesHeading },
            })
          }
        />

        <WgRepeatableListEditor
          title="Learning Activities"
          items={config.inventoryAndActivities.activities}
          addLabel="Add Activity"
          itemLabel={(item) => item.title}
          onAdd={() =>
            commit({
              ...config,
              inventoryAndActivities: {
                ...config.inventoryAndActivities,
                activities: [
                  ...config.inventoryAndActivities.activities,
                  {
                    id: generateId('act'),
                    title: 'New Classroom Activity',
                    domain: 'Early Inquiry',
                    ageGroup: '3 – 6 Years',
                    format: 'Small Group',
                    description: '',
                    outcomes: [],
                    icon: 'play',
                    tone: 'mint',
                    visible: true,
                  },
                ],
              },
            })
          }
          onRemove={(idx) =>
            commit({
              ...config,
              inventoryAndActivities: {
                ...config.inventoryAndActivities,
                activities: config.inventoryAndActivities.activities.filter((_, i) => i !== idx),
              },
            })
          }
          renderItem={(act, idx) => (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <WgTextField
                  label="Activity Title"
                  required
                  value={act.title}
                  onChange={(title) => updateActivity(idx, { title })}
                />
                <WgTextField
                  label="Learning Domain"
                  required
                  value={act.domain}
                  onChange={(domain) => updateActivity(idx, { domain })}
                />
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <WgTextField
                  label="Age Suitability"
                  value={act.ageGroup ?? ''}
                  onChange={(ageGroup) => updateActivity(idx, { ageGroup })}
                />
                <WgTextField
                  label="Group Format"
                  value={act.format ?? ''}
                  onChange={(format) => updateActivity(idx, { format })}
                />
              </div>
              <WgTextField
                label="Activity Description"
                multiline
                rows={2}
                value={act.description}
                onChange={(description) => updateActivity(idx, { description })}
              />
            </div>
          )}
        />

        <WgTextField
          label="Key Child Experiences (one per line)"
          multiline
          rows={3}
          value={config.inventoryAndActivities.experiences.join('\n')}
          onChange={(rawText) =>
            commit({
              ...config,
              inventoryAndActivities: {
                ...config.inventoryAndActivities,
                experiences: rawText
                  .split('\n')
                  .map((line) => line.replace(/\r/g, ''))
                  .filter((line, i, arr) => line.trim().length > 0 || i === arr.length - 1),
              },
            })
          }
        />

        <WgLinkFieldEditor
          label="Plan This Room Link"
          value={config.inventoryAndActivities.cta}
          error={getSpaceHrefError(config.inventoryAndActivities.cta.href)}
          showVisibilityToggle
          onChange={(cta) =>
            commit({
              ...config,
              inventoryAndActivities: { ...config.inventoryAndActivities, cta },
            })
          }
        />
      </WgEditorSection>

      {/* Bottom Closing Consultation Banner */}
      <WgEditorSection
        title="Closing Consultation Banner"
        subtitle="Bottom consultation CTA shown beneath all five room sections."
        visible={config.closingCta.visible}
        onVisibleChange={(visible) =>
          commit({ ...config, closingCta: { ...config.closingCta, visible } })
        }
        lazyMount
      >
        <HeadingEditorGroup
          heading={config.closingCta.heading}
          titleLabel="Consultation Title"
          onChange={(heading) => commit({ ...config, closingCta: { ...config.closingCta, heading } })}
        />
        <WgLinkFieldEditor
          label="Consultation Link"
          value={config.closingCta.cta}
          error={getSpaceHrefError(config.closingCta.cta.href)}
          showVisibilityToggle
          onChange={(cta) => commit({ ...config, closingCta: { ...config.closingCta, cta } })}
        />
        {config.closingCta.image && (
          <WgMediaPickerField
            label="Consultation Visual"
            value={config.closingCta.image}
            onChange={(image) => commit({ ...config, closingCta: { ...config.closingCta, image } })}
          />
        )}
      </WgEditorSection>
    </div>
  );
}

/**
 * Convenience alias matching Codex editor naming (`WG_EDITOR_CONTRACT_REGISTRY['learning-space']`).
 */
export const LearningSpaceEditor = WondergartenLearningSpacesEditor;
export default WondergartenLearningSpacesEditor;
