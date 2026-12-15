import { useMemo } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  DEFAULT_WG_HOME_CONFIG,
  WG_EDITOR_CONTRACT_REGISTRY,
  WONDERGARTEN_ICON_MAP,
  WONDERGARTEN_TONES,
  isCleanHomepageHref,
  type WgBeforeAfterItem,
  type WgFeatureItem,
  type WgHeadingBlock,
  type WgHomeContract,
  type WgIconKey,
  type WgLinkField,
  type WgMediaField,
  type WgProcessStepItem,
  type WgShowcaseItem,
  type WgTone,
} from '@/components/wondergarten';
import {
  WgEditorSection,
  WgLinkFieldEditor,
  WgMediaPickerField,
  WgRepeatableListEditor,
  WgTextField,
} from './WgEditorFields';

export interface WondergartenHomeEditorProps {
  value?: Partial<WgHomeContract> | null;
  pageData?: Record<string, unknown> | null;
  onChange: (next: WgHomeContract) => void;
}

const schemaById = Object.fromEntries(
  WG_EDITOR_CONTRACT_REGISTRY['wondergarten-home'].map((section) => [section.id, section])
);

const ICON_OPTIONS = Object.keys(WONDERGARTEN_ICON_MAP) as WgIconKey[];

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function cloneDefaultHomeConfig(): WgHomeContract {
  if (typeof structuredClone === 'function') {
    return structuredClone(DEFAULT_WG_HOME_CONFIG);
  }
  return JSON.parse(JSON.stringify(DEFAULT_WG_HOME_CONFIG)) as WgHomeContract;
}

function getHomepageHrefError(rawHref?: string): string | undefined {
  if (!rawHref || !rawHref.trim()) {
    return undefined;
  }
  const trimmed = rawHref.trim();
  if (!isCleanHomepageHref(trimmed)) {
    if (/^\/p(?:[/?#]|$)/i.test(trimmed)) {
      return 'Legacy /p/ paths are not allowed. Use a clean route like /design-planning.';
    }
    return 'Enter a clean internal path (e.g. /design-planning), #section, or valid https:// URL.';
  }
  return undefined;
}

function draftHeading(raw: unknown, fallback: WgHeadingBlock): WgHeadingBlock {
  const source = isPlainObject(raw) ? raw : {};
  return {
    eyebrow: typeof source.eyebrow === 'string' ? source.eyebrow : (fallback.eyebrow ?? ''),
    title: typeof source.title === 'string' ? source.title : fallback.title,
    accentWord:
      typeof source.accentWord === 'string' ? source.accentWord : (fallback.accentWord ?? ''),
    subtitle: typeof source.subtitle === 'string' ? source.subtitle : (fallback.subtitle ?? ''),
  };
}

function draftLink(raw: unknown, fallback: WgLinkField): WgLinkField {
  const source = isPlainObject(raw) ? raw : {};
  return {
    label: typeof source.label === 'string' ? source.label : fallback.label,
    href: typeof source.href === 'string' ? source.href : fallback.href,
    ...(typeof source.openInNewTab === 'boolean'
      ? { openInNewTab: source.openInNewTab }
      : typeof fallback.openInNewTab === 'boolean'
        ? { openInNewTab: fallback.openInNewTab }
        : {}),
    visible: typeof source.visible === 'boolean' ? source.visible : (fallback.visible ?? true),
  };
}

function draftMedia(raw: unknown, fallback: WgMediaField): WgMediaField {
  const source = isPlainObject(raw) ? raw : {};
  return {
    src: typeof source.src === 'string' ? source.src : fallback.src,
    alt: typeof source.alt === 'string' ? source.alt : fallback.alt,
    ...(typeof source.width === 'number'
      ? { width: source.width }
      : typeof fallback.width === 'number'
        ? { width: fallback.width }
        : {}),
    ...(typeof source.height === 'number'
      ? { height: source.height }
      : typeof fallback.height === 'number'
        ? { height: fallback.height }
        : {}),
  };
}

function draftFeatureItems(rawList: unknown, fallbackList: WgFeatureItem[]): WgFeatureItem[] {
  if (!Array.isArray(rawList)) {
    return fallbackList.map((item) => ({ ...item }));
  }
  return rawList.filter(isPlainObject).map((raw, idx) => ({
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id : `feat-${idx + 1}`,
    title: typeof raw.title === 'string' ? raw.title : '',
    description: typeof raw.description === 'string' ? raw.description : '',
    icon: typeof raw.icon === 'string' ? (raw.icon as WgIconKey) : 'sparkles' as WgIconKey,
    tone: typeof raw.tone === 'string' ? (raw.tone as WgTone) : 'sky',
    href: typeof raw.href === 'string' ? raw.href : '',
    visible: typeof raw.visible === 'boolean' ? raw.visible : true,
  }));
}

function draftShowcaseItems(rawList: unknown, fallbackList: WgShowcaseItem[]): WgShowcaseItem[] {
  if (!Array.isArray(rawList)) {
    return fallbackList.map((item) => ({
      ...item,
      highlights: item.highlights ? [...item.highlights] : undefined,
    }));
  }
  return rawList.filter(isPlainObject).map((raw, idx) => ({
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id : `showcase-${idx + 1}`,
    title: typeof raw.title === 'string' ? raw.title : '',
    subtitle: typeof raw.subtitle === 'string' ? raw.subtitle : '',
    badge: typeof raw.badge === 'string' ? raw.badge : '',
    location: typeof raw.location === 'string' ? raw.location : '',
    image: typeof raw.image === 'string' ? raw.image : '',
    alt: typeof raw.alt === 'string' ? raw.alt : '',
    href: typeof raw.href === 'string' ? raw.href : '',
    highlights: Array.isArray(raw.highlights)
      ? raw.highlights.filter((entry): entry is string => typeof entry === 'string')
      : undefined,
    visible: typeof raw.visible === 'boolean' ? raw.visible : true,
  }));
}

function draftProcessSteps(
  rawList: unknown,
  fallbackList: WgProcessStepItem[]
): WgProcessStepItem[] {
  if (!Array.isArray(rawList)) {
    return fallbackList.map((item) => ({ ...item }));
  }
  return rawList.filter(isPlainObject).map((raw, idx) => ({
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id : `step-${idx + 1}`,
    label: typeof raw.label === 'string' ? raw.label : '',
    description: typeof raw.description === 'string' ? raw.description : '',
    tone: typeof raw.tone === 'string' ? (raw.tone as WgTone) : 'sky',
    stepNumber: typeof raw.stepNumber === 'number' ? raw.stepNumber : idx + 1,
    visible: typeof raw.visible === 'boolean' ? raw.visible : true,
  }));
}

function draftBeforeAfterItems(
  rawList: unknown,
  fallbackList: WgBeforeAfterItem[]
): Array<WgBeforeAfterItem & { id: string }> {
  if (!Array.isArray(rawList)) {
    return fallbackList.map((item, idx) => ({ ...item, id: item.id || `ba-${idx + 1}` }));
  }
  return rawList.filter(isPlainObject).map((raw, idx) => ({
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id : `ba-${idx + 1}`,
    label: typeof raw.label === 'string' ? raw.label : '',
    beforeImage: typeof raw.beforeImage === 'string' ? raw.beforeImage : '',
    beforeAlt: typeof raw.beforeAlt === 'string' ? raw.beforeAlt : '',
    afterImage: typeof raw.afterImage === 'string' ? raw.afterImage : '',
    afterAlt: typeof raw.afterAlt === 'string' ? raw.afterAlt : '',
    caption: typeof raw.caption === 'string' ? raw.caption : '',
    visible: typeof raw.visible === 'boolean' ? raw.visible : true,
  }));
}

function toEditableHomeConfig(
  value?: Partial<WgHomeContract> | null,
  pageData?: Record<string, unknown> | null
): WgHomeContract {
  const defaults = cloneDefaultHomeConfig();
  const rawRoot = isPlainObject(value)
    ? value
    : isPlainObject(pageData?.wondergartenHome)
      ? pageData.wondergartenHome
      : null;

  if (!rawRoot) {
    if (typeof pageData?.heroTitle === "string") defaults.hero.heading.title = pageData.heroTitle;
    if (typeof pageData?.heroSubtitle === "string") defaults.hero.heading.subtitle = pageData.heroSubtitle;
    if (typeof pageData?.heroImage === "string") defaults.hero.heroMedia.src = pageData.heroImage;
    return defaults;
  }

  const rawHero = isPlainObject(rawRoot.hero) ? rawRoot.hero : {};
  const rawSolutions = isPlainObject(rawRoot.solutionCategories) ? rawRoot.solutionCategories : {};
  const rawRooms = isPlainObject(rawRoot.featuredRooms) ? rawRoot.featuredRooms : {};
  const rawPedagogy = isPlainObject(rawRoot.teachingApproaches) ? rawRoot.teachingApproaches : {};
  const rawEco = isPlainObject(rawRoot.furnitureTechActivity)
    ? rawRoot.furnitureTechActivity
    : {};
  const rawBeforeAfter = isPlainObject(rawRoot.beforeAfter) ? rawRoot.beforeAfter : {};
  const rawProcess = isPlainObject(rawRoot.setupProcess) ? rawRoot.setupProcess : {};
  const rawAgeProjects = isPlainObject(rawRoot.ageGroupsProjects)
    ? rawRoot.ageGroupsProjects
    : {};
  const rawClosing = isPlainObject(rawRoot.differentiatorsCta) ? rawRoot.differentiatorsCta : {};

  return {
    hero: {
      visible: typeof rawHero.visible === 'boolean' ? rawHero.visible : true,
      heading: draftHeading(rawHero.heading, defaults.hero.heading),
      primaryCta: draftLink(rawHero.primaryCta, defaults.hero.primaryCta),
      secondaryCta: draftLink(rawHero.secondaryCta, defaults.hero.secondaryCta!),
      heroMedia: draftMedia(rawHero.heroMedia, defaults.hero.heroMedia),
      heroSlides: Array.isArray(rawHero.heroSlides)
        ? rawHero.heroSlides.map(slide => draftMedia(typeof slide === 'string' ? { src: slide } : slide, { src: '', alt: '' }))
        : [],
      highlights: Array.isArray(rawHero.highlights)
        ? rawHero.highlights.filter((entry): entry is string => typeof entry === 'string')
        : defaults.hero.highlights,
    },
    solutionCategories: {
      visible: typeof rawSolutions.visible === 'boolean' ? rawSolutions.visible : true,
      heading: draftHeading(rawSolutions.heading, defaults.solutionCategories.heading),
      items: draftFeatureItems(rawSolutions.items, defaults.solutionCategories.items),
    },
    featuredRooms: {
      visible: typeof rawRooms.visible === 'boolean' ? rawRooms.visible : true,
      heading: draftHeading(rawRooms.heading, defaults.featuredRooms.heading),
      cta: draftLink(rawRooms.cta, defaults.featuredRooms.cta!),
      items: draftShowcaseItems(rawRooms.items, defaults.featuredRooms.items),
    },
    teachingApproaches: {
      visible: typeof rawPedagogy.visible === 'boolean' ? rawPedagogy.visible : true,
      heading: draftHeading(rawPedagogy.heading, defaults.teachingApproaches.heading),
      items: draftFeatureItems(rawPedagogy.items, defaults.teachingApproaches.items),
      sequenceTitle:
        typeof rawPedagogy.sequenceTitle === 'string'
          ? rawPedagogy.sequenceTitle
          : defaults.teachingApproaches.sequenceTitle,
      sequenceSteps: draftProcessSteps(
        rawPedagogy.sequenceSteps,
        defaults.teachingApproaches.sequenceSteps
      ),
    },
    furnitureTechActivity: {
      visible: typeof rawEco.visible === 'boolean' ? rawEco.visible : true,
      heading: draftHeading(rawEco.heading, defaults.furnitureTechActivity.heading),
      furnitureCta: draftLink(rawEco.furnitureCta, defaults.furnitureTechActivity.furnitureCta!),
      furnitureItems: draftFeatureItems(
        rawEco.furnitureItems,
        defaults.furnitureTechActivity.furnitureItems
      ),
      techHeading: draftHeading(rawEco.techHeading, defaults.furnitureTechActivity.techHeading!),
      techMedia: draftMedia(rawEco.techMedia, defaults.furnitureTechActivity.techMedia!),
      techCta: draftLink(rawEco.techCta, defaults.furnitureTechActivity.techCta!),
      techItems: draftFeatureItems(rawEco.techItems, defaults.furnitureTechActivity.techItems),
      activityHeading: draftHeading(
        rawEco.activityHeading,
        defaults.furnitureTechActivity.activityHeading!
      ),
      activityCta: draftLink(rawEco.activityCta, defaults.furnitureTechActivity.activityCta!),
      activityItems: draftFeatureItems(
        rawEco.activityItems,
        defaults.furnitureTechActivity.activityItems
      ),
    },
    beforeAfter: {
      visible: typeof rawBeforeAfter.visible === 'boolean' ? rawBeforeAfter.visible : true,
      heading: draftHeading(rawBeforeAfter.heading, defaults.beforeAfter.heading),
      items: draftBeforeAfterItems(rawBeforeAfter.items, defaults.beforeAfter.items),
    },
    setupProcess: {
      visible: typeof rawProcess.visible === 'boolean' ? rawProcess.visible : true,
      heading: draftHeading(rawProcess.heading, defaults.setupProcess.heading),
      steps: draftProcessSteps(rawProcess.steps, defaults.setupProcess.steps),
      cta: draftLink(rawProcess.cta, defaults.setupProcess.cta!),
    },
    ageGroupsProjects: {
      visible: typeof rawAgeProjects.visible === 'boolean' ? rawAgeProjects.visible : true,
      heading: draftHeading(rawAgeProjects.heading, defaults.ageGroupsProjects.heading),
      ageGroups: draftFeatureItems(
        rawAgeProjects.ageGroups,
        defaults.ageGroupsProjects.ageGroups
      ),
      projectsHeading: draftHeading(
        rawAgeProjects.projectsHeading,
        defaults.ageGroupsProjects.projectsHeading!
      ),
      projects: draftShowcaseItems(rawAgeProjects.projects, defaults.ageGroupsProjects.projects),
      cta: draftLink(rawAgeProjects.cta, defaults.ageGroupsProjects.cta!),
    },
    differentiatorsCta: {
      visible: typeof rawClosing.visible === 'boolean' ? rawClosing.visible : true,
      heading: draftHeading(rawClosing.heading, defaults.differentiatorsCta.heading),
      differentiators: draftFeatureItems(
        rawClosing.differentiators,
        defaults.differentiatorsCta.differentiators
      ),
      closingHeading: draftHeading(
        rawClosing.closingHeading,
        defaults.differentiatorsCta.closingHeading
      ),
      closingCta: draftLink(rawClosing.closingCta, defaults.differentiatorsCta.closingCta),
      closingImage: draftMedia(rawClosing.closingImage, defaults.differentiatorsCta.closingImage!),
    },
  };
}

function arrayMove<T>(list: T[], fromIndex: number, toIndex: number): T[] {
  if (toIndex < 0 || toIndex >= list.length || fromIndex === toIndex) {
    return list;
  }
  const next = [...list];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

function HeadingFieldsBlock({
  heading,
  onChange,
  titleLabel = 'Section Title',
}: {
  heading: WgHeadingBlock;
  onChange: (next: WgHeadingBlock) => void;
  titleLabel?: string;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <WgTextField
        label="Eyebrow"
        value={heading.eyebrow ?? ''}
        onChange={(eyebrow) => onChange({ ...heading, eyebrow })}
      />
      <WgTextField
        label="Highlighted Word"
        value={heading.accentWord ?? ''}
        onChange={(accentWord) => onChange({ ...heading, accentWord })}
      />
      <WgTextField
        label={titleLabel}
        required
        value={heading.title}
        onChange={(title) => onChange({ ...heading, title })}
        className="md:col-span-2"
      />
      <WgTextField
        label="Subtitle"
        multiline
        rows={2}
        value={heading.subtitle ?? ''}
        onChange={(subtitle) => onChange({ ...heading, subtitle })}
        className="md:col-span-2"
      />
    </div>
  );
}

function FeatureListFields({
  title,
  addLabel,
  items,
  onChange,
  showHref = true,
  showDescription = true,
}: {
  title: string;
  addLabel: string;
  items: WgFeatureItem[];
  onChange: (next: WgFeatureItem[]) => void;
  showHref?: boolean;
  showDescription?: boolean;
}) {
  return (
    <WgRepeatableListEditor
      title={title}
      items={items}
      itemLabel={(item, idx) => item.title || `Item #${idx + 1}`}
      addLabel={addLabel}
      onAdd={() =>
        onChange([
          ...items,
          {
            id: generateId('item'),
            title: 'New Item',
            description: '',
            icon: 'sparkles' as WgIconKey,
            tone: 'sky',
            href: '',
            visible: true,
          },
        ])
      }
      onRemove={(idx) => onChange(items.filter((_, i) => i !== idx))}
      onMove={(from, to) => onChange(arrayMove(items, from, to))}
      onToggleVisible={(idx, visible) =>
        onChange(items.map((item, i) => (i === idx ? { ...item, visible } : item)))
      }
      renderItem={(item, idx) => (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <WgTextField
              label="Title"
              required
              value={item.title}
              onChange={(nextTitle) =>
                onChange(items.map((entry, i) => (i === idx ? { ...entry, title: nextTitle } : entry)))
              }
            />
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">Icon</label>
              <select
                value={item.icon ?? 'curriculum'}
                onChange={(e) =>
                  onChange(
                    items.map((entry, i) =>
                      i === idx ? { ...entry, icon: e.target.value as WgIconKey } : entry
                    )
                  )
                }
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-slate-800"
              >
                {ICON_OPTIONS.map((iconKey) => (
                  <option key={iconKey} value={iconKey}>
                    {iconKey}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">Tone</label>
              <select
                value={item.tone ?? 'sky'}
                onChange={(e) =>
                  onChange(
                    items.map((entry, i) =>
                      i === idx ? { ...entry, tone: e.target.value as WgTone } : entry
                    )
                  )
                }
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-slate-800"
              >
                {WONDERGARTEN_TONES.map((toneKey) => (
                  <option key={toneKey} value={toneKey}>
                    {toneKey}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {showDescription && (
            <WgTextField
              label="Description"
              multiline
              rows={2}
              value={item.description ?? ''}
              onChange={(description) =>
                onChange(items.map((entry, i) => (i === idx ? { ...entry, description } : entry)))
              }
            />
          )}

          {showHref && (
            <WgTextField
              label="Destination URL"
              value={item.href ?? ''}
              error={getHomepageHrefError(item.href)}
              placeholder="/design-planning or leave blank"
              onChange={(href) =>
                onChange(items.map((entry, i) => (i === idx ? { ...entry, href } : entry)))
              }
            />
          )}
        </div>
      )}
    />
  );
}

function StepListFields({
  title,
  addLabel,
  steps,
  onChange,
}: {
  title: string;
  addLabel: string;
  steps: WgProcessStepItem[];
  onChange: (next: WgProcessStepItem[]) => void;
}) {
  return (
    <WgRepeatableListEditor
      title={title}
      items={steps}
      itemLabel={(step, idx) => `${String(step.stepNumber ?? idx + 1).padStart(2, '0')} · ${step.label}`}
      addLabel={addLabel}
      onAdd={() =>
        onChange([
          ...steps,
          {
            id: generateId('step'),
            label: 'New Step',
            description: '',
            tone: 'sky',
            stepNumber: steps.length + 1,
            visible: true,
          },
        ])
      }
      onRemove={(idx) => onChange(steps.filter((_, i) => i !== idx))}
      onMove={(from, to) => onChange(arrayMove(steps, from, to))}
      onToggleVisible={(idx, visible) =>
        onChange(steps.map((step, i) => (i === idx ? { ...step, visible } : step)))
      }
      renderItem={(step, idx) => (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <WgTextField
            label="Step Label"
            required
            value={step.label}
            onChange={(label) =>
              onChange(steps.map((entry, i) => (i === idx ? { ...entry, label } : entry)))
            }
          />
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">Tone</label>
            <select
              value={step.tone ?? 'sky'}
              onChange={(e) =>
                onChange(
                  steps.map((entry, i) =>
                    i === idx ? { ...entry, tone: e.target.value as WgTone } : entry
                  )
                )
              }
              className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-slate-800"
            >
              {WONDERGARTEN_TONES.map((toneKey) => (
                <option key={toneKey} value={toneKey}>
                  {toneKey}
                </option>
              ))}
            </select>
          </div>
          <WgTextField
            label="Description (optional)"
            value={step.description ?? ''}
            onChange={(description) =>
              onChange(steps.map((entry, i) => (i === idx ? { ...entry, description } : entry)))
            }
            className="md:col-span-2"
          />
        </div>
      )}
    />
  );
}

export function WondergartenHomeEditor({
  value,
  pageData,
  onChange,
}: WondergartenHomeEditorProps) {
  const config = useMemo(() => toEditableHomeConfig(value, pageData), [value, pageData]);

  const commit = (next: WgHomeContract) => {
    onChange(next);
  };

  const slides = config.hero.heroSlides ?? [];
  const updateSlides = (heroSlides: WgMediaField[]) => commit({ ...config, hero: { ...config.hero, heroSlides } });
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-5 py-4">
        <div>
          <h4 className="text-sm font-black text-slate-900">Wondergarten Homepage Editor</h4>
          <p className="mt-0.5 text-xs text-slate-600">
            Configure all Wireframe Section D blocks with clean internal paths or approved URLs (no /p/ links).
          </p>
        </div>
        <button
          type="button"
          onClick={() => commit(cloneDefaultHomeConfig())}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset Homepage to Defaults</span>
        </button>
      </div>

      {/* 1. Hero & Primary Actions */}
      <WgEditorSection
        title={schemaById.hero.title}
        subtitle={schemaById.hero.description}
        visible={config.hero.visible ?? true}
        onVisibleChange={(visible) => commit({ ...config, hero: { ...config.hero, visible } })}
        defaultOpen
      >
        <HeadingFieldsBlock
          heading={config.hero.heading}
          titleLabel="Hero Headline"
          onChange={(heading) => commit({ ...config, hero: { ...config.hero, heading } })}
        />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <WgLinkFieldEditor
            label="Primary Solutions Link"
            value={config.hero.primaryCta}
            error={getHomepageHrefError(config.hero.primaryCta.href)}
            showVisibilityToggle
            onChange={(primaryCta) => commit({ ...config, hero: { ...config.hero, primaryCta } })}
          />
          {config.hero.secondaryCta && (
            <WgLinkFieldEditor
              label="Planning Action Link"
              value={config.hero.secondaryCta}
              error={getHomepageHrefError(config.hero.secondaryCta.href)}
              showVisibilityToggle
              onChange={(secondaryCta) =>
                commit({ ...config, hero: { ...config.hero, secondaryCta } })
              }
            />
          )}
        </div>
        <WgMediaPickerField
          label="Hero Visual"
          value={config.hero.heroMedia}
          onChange={(heroMedia) => commit({ ...config, hero: { ...config.hero, heroMedia } })}
        />
        <WgRepeatableListEditor
          title="Hero slides (replace the single visual when present)"
          items={slides.map((slide, index) => ({ ...slide, id: String(index) }))}
          itemLabel={(slide, index) => slide.alt || 'Slide ' + (index + 1)}
          addLabel="Add slide"
          onAdd={() => updateSlides([...slides, { src: '', alt: '' }])}
          onRemove={index => updateSlides(slides.filter((_, i) => i !== index))}
          onMove={(from, to) => updateSlides(arrayMove(slides, from, to))}
          renderItem={(_, index) => <WgMediaPickerField label={'Slide ' + (index + 1)} value={slides[index]}
            onChange={next => updateSlides(slides.map((slide, i) => i === index ? next : slide))} />}
        />
      </WgEditorSection>

      {/* 2. Eight Solution Categories */}
      <WgEditorSection
        lazyMount
        title={schemaById['solution-categories'].title}
        subtitle={schemaById['solution-categories'].description}
        badge={`${config.solutionCategories.items.length} cards`}
        visible={config.solutionCategories.visible ?? true}
        onVisibleChange={(visible) =>
          commit({
            ...config,
            solutionCategories: { ...config.solutionCategories, visible },
          })
        }
      >
        <HeadingFieldsBlock
          heading={config.solutionCategories.heading}
          onChange={(heading) =>
            commit({
              ...config,
              solutionCategories: { ...config.solutionCategories, heading },
            })
          }
        />
        <FeatureListFields
          title="Solution Category Cards"
          addLabel="Add Solution"
          items={config.solutionCategories.items}
          onChange={(items) =>
            commit({
              ...config,
              solutionCategories: { ...config.solutionCategories, items },
            })
          }
        />
      </WgEditorSection>

      {/* 3. Seven Featured Learning Rooms */}
      <WgEditorSection
        lazyMount
        title={schemaById['featured-rooms'].title}
        subtitle={schemaById['featured-rooms'].description}
        badge={`${config.featuredRooms.items.length} rooms`}
        visible={config.featuredRooms.visible ?? true}
        onVisibleChange={(visible) =>
          commit({ ...config, featuredRooms: { ...config.featuredRooms, visible } })
        }
      >
        <HeadingFieldsBlock
          heading={config.featuredRooms.heading}
          onChange={(heading) =>
            commit({ ...config, featuredRooms: { ...config.featuredRooms, heading } })
          }
        />
        {config.featuredRooms.cta && (
          <WgLinkFieldEditor
            label="Explore Rooms CTA"
            value={config.featuredRooms.cta}
            error={getHomepageHrefError(config.featuredRooms.cta.href)}
            showVisibilityToggle
            onChange={(cta) => commit({ ...config, featuredRooms: { ...config.featuredRooms, cta } })}
          />
        )}
        <WgRepeatableListEditor
          title="Featured Room Cards"
          items={config.featuredRooms.items}
          itemLabel={(room, idx) => room.title || `Room #${idx + 1}`}
          addLabel="Add Room"
          onAdd={() =>
            commit({
              ...config,
              featuredRooms: {
                ...config.featuredRooms,
                items: [
                  ...config.featuredRooms.items,
                  {
                    id: generateId('room'),
                    title: 'New Learning Room',
                    subtitle: '',
                    image: '/images/wondergarten/home/room-wonder.jpg',
                    alt: '',
                    href: '',
                    visible: true,
                  },
                ],
              },
            })
          }
          onRemove={(idx) =>
            commit({
              ...config,
              featuredRooms: {
                ...config.featuredRooms,
                items: config.featuredRooms.items.filter((_, i) => i !== idx),
              },
            })
          }
          onMove={(from, to) =>
            commit({
              ...config,
              featuredRooms: {
                ...config.featuredRooms,
                items: arrayMove(config.featuredRooms.items, from, to),
              },
            })
          }
          onToggleVisible={(idx, visible) =>
            commit({
              ...config,
              featuredRooms: {
                ...config.featuredRooms,
                items: config.featuredRooms.items.map((room, i) =>
                  i === idx ? { ...room, visible } : room
                ),
              },
            })
          }
          renderItem={(room, idx) => (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <WgTextField
                  label="Room Title"
                  required
                  value={room.title}
                  onChange={(title) =>
                    commit({
                      ...config,
                      featuredRooms: {
                        ...config.featuredRooms,
                        items: config.featuredRooms.items.map((entry, i) =>
                          i === idx ? { ...entry, title } : entry
                        ),
                      },
                    })
                  }
                />
                <WgTextField
                  label="Subtitle"
                  value={room.subtitle ?? ''}
                  onChange={(subtitle) =>
                    commit({
                      ...config,
                      featuredRooms: {
                        ...config.featuredRooms,
                        items: config.featuredRooms.items.map((entry, i) =>
                          i === idx ? { ...entry, subtitle } : entry
                        ),
                      },
                    })
                  }
                />
                <WgTextField
                  label="Destination URL"
                  value={room.href ?? ''}
                  error={getHomepageHrefError(room.href)}
                  placeholder="/learning-spaces/wonder-room"
                  onChange={(href) =>
                    commit({
                      ...config,
                      featuredRooms: {
                        ...config.featuredRooms,
                        items: config.featuredRooms.items.map((entry, i) =>
                          i === idx ? { ...entry, href } : entry
                        ),
                      },
                    })
                  }
                />
                <WgTextField
                  label="Status Badge (shown when published)"
                  value={room.badge ?? ''}
                  onChange={(badge) =>
                    commit({
                      ...config,
                      featuredRooms: {
                        ...config.featuredRooms,
                        items: config.featuredRooms.items.map((entry, i) =>
                          i === idx ? { ...entry, badge } : entry
                        ),
                      },
                    })
                  }
                />
              </div>
              <WgMediaPickerField
                label="Room Image"
                value={{ src: room.image, alt: room.alt ?? '' }}
                onChange={(media) =>
                  commit({
                    ...config,
                    featuredRooms: {
                      ...config.featuredRooms,
                      items: config.featuredRooms.items.map((entry, i) =>
                        i === idx ? { ...entry, image: media.src, alt: media.alt } : entry
                      ),
                    },
                  })
                }
              />
            </div>
          )}
        />
      </WgEditorSection>

      {/* 4. Teaching Approaches & Learning Sequence */}
      <WgEditorSection
        lazyMount
        title={schemaById['teaching-approaches'].title}
        subtitle={schemaById['teaching-approaches'].description}
        visible={config.teachingApproaches.visible ?? true}
        onVisibleChange={(visible) =>
          commit({ ...config, teachingApproaches: { ...config.teachingApproaches, visible } })
        }
      >
        <HeadingFieldsBlock
          heading={config.teachingApproaches.heading}
          onChange={(heading) =>
            commit({ ...config, teachingApproaches: { ...config.teachingApproaches, heading } })
          }
        />
        <FeatureListFields
          title="Teaching Approach Items"
          addLabel="Add Approach"
          items={config.teachingApproaches.items}
          showHref={false}
          onChange={(items) =>
            commit({ ...config, teachingApproaches: { ...config.teachingApproaches, items } })
          }
        />
        <WgTextField
          label="Learning Sequence Caption"
          value={config.teachingApproaches.sequenceTitle ?? ''}
          onChange={(sequenceTitle) =>
            commit({
              ...config,
              teachingApproaches: { ...config.teachingApproaches, sequenceTitle },
            })
          }
        />
        <StepListFields
          title="Learning Sequence Steps"
          addLabel="Add Sequence Step"
          steps={config.teachingApproaches.sequenceSteps}
          onChange={(sequenceSteps) =>
            commit({
              ...config,
              teachingApproaches: { ...config.teachingApproaches, sequenceSteps },
            })
          }
        />
      </WgEditorSection>

      {/* 5. Furniture, Technology & Activity Groups */}
      <WgEditorSection
        lazyMount
        title={schemaById['furniture-tech-activity'].title}
        subtitle={schemaById['furniture-tech-activity'].description}
        visible={config.furnitureTechActivity.visible ?? true}
        onVisibleChange={(visible) =>
          commit({
            ...config,
            furnitureTechActivity: { ...config.furnitureTechActivity, visible },
          })
        }
      >
        <HeadingFieldsBlock
          heading={config.furnitureTechActivity.heading}
          titleLabel="Furniture Section Title"
          onChange={(heading) =>
            commit({
              ...config,
              furnitureTechActivity: { ...config.furnitureTechActivity, heading },
            })
          }
        />
        {config.furnitureTechActivity.furnitureCta && (
          <WgLinkFieldEditor
            label="Furniture Catalogue Link"
            value={config.furnitureTechActivity.furnitureCta}
            error={getHomepageHrefError(config.furnitureTechActivity.furnitureCta.href)}
            showVisibilityToggle
            onChange={(furnitureCta) =>
              commit({
                ...config,
                furnitureTechActivity: { ...config.furnitureTechActivity, furnitureCta },
              })
            }
          />
        )}
        <FeatureListFields
          title="Furniture Type Cards"
          addLabel="Add Furniture Type"
          items={config.furnitureTechActivity.furnitureItems}
          showDescription={false}
          onChange={(furnitureItems) =>
            commit({
              ...config,
              furnitureTechActivity: { ...config.furnitureTechActivity, furnitureItems },
            })
          }
        />

        {config.furnitureTechActivity.techHeading && (
          <HeadingFieldsBlock
            heading={config.furnitureTechActivity.techHeading}
            titleLabel="Technology Heading"
            onChange={(techHeading) =>
              commit({
                ...config,
                furnitureTechActivity: { ...config.furnitureTechActivity, techHeading },
              })
            }
          />
        )}
        {config.furnitureTechActivity.techMedia && (
          <WgMediaPickerField
            label="Smart Classroom Technology Image"
            value={config.furnitureTechActivity.techMedia}
            onChange={(techMedia) =>
              commit({
                ...config,
                furnitureTechActivity: { ...config.furnitureTechActivity, techMedia },
              })
            }
          />
        )}
        <FeatureListFields
          title="Technology Integration Items"
          addLabel="Add Tech Feature"
          items={config.furnitureTechActivity.techItems}
          showDescription={false}
          showHref={false}
          onChange={(techItems) =>
            commit({
              ...config,
              furnitureTechActivity: { ...config.furnitureTechActivity, techItems },
            })
          }
        />

        {config.furnitureTechActivity.activityHeading && (
          <HeadingFieldsBlock
            heading={config.furnitureTechActivity.activityHeading}
            titleLabel="Activities Heading"
            onChange={(activityHeading) =>
              commit({
                ...config,
                furnitureTechActivity: { ...config.furnitureTechActivity, activityHeading },
              })
            }
          />
        )}
        <FeatureListFields
          title="Activity Group Cards"
          addLabel="Add Activity Group"
          items={config.furnitureTechActivity.activityItems}
          showDescription={false}
          onChange={(activityItems) =>
            commit({
              ...config,
              furnitureTechActivity: { ...config.furnitureTechActivity, activityItems },
            })
          }
        />
      </WgEditorSection>

      {/* 6. Before & After Transformations */}
      <WgEditorSection
        lazyMount
        title={schemaById['before-after'].title}
        subtitle={schemaById['before-after'].description}
        visible={config.beforeAfter.visible ?? true}
        onVisibleChange={(visible) =>
          commit({ ...config, beforeAfter: { ...config.beforeAfter, visible } })
        }
      >
        <HeadingFieldsBlock
          heading={config.beforeAfter.heading}
          onChange={(heading) =>
            commit({ ...config, beforeAfter: { ...config.beforeAfter, heading } })
          }
        />
        <WgRepeatableListEditor
          title="Before/After Comparisons"
          items={config.beforeAfter.items.map((item, idx) => ({
            ...item,
            id: item.id || `ba-${idx + 1}`,
          }))}
          itemLabel={(item, idx) => item.label || `Transformation #${idx + 1}`}
          addLabel="Add Comparison"
          onAdd={() =>
            commit({
              ...config,
              beforeAfter: {
                ...config.beforeAfter,
                items: [
                  ...config.beforeAfter.items,
                  {
                    id: generateId('ba'),
                    label: 'Classroom Transformation',
                    beforeImage: '/images/wondergarten/home/transform-before.svg',
                    beforeAlt: '',
                    afterImage: '/images/wondergarten/home/transform-after.jpg',
                    afterAlt: '',
                    caption: '',
                    visible: true,
                  },
                ],
              },
            })
          }
          onRemove={(idx) =>
            commit({
              ...config,
              beforeAfter: {
                ...config.beforeAfter,
                items: config.beforeAfter.items.filter((_, i) => i !== idx),
              },
            })
          }
          onToggleVisible={(idx, visible) =>
            commit({
              ...config,
              beforeAfter: {
                ...config.beforeAfter,
                items: config.beforeAfter.items.map((item, i) =>
                  i === idx ? { ...item, visible } : item
                ),
              },
            })
          }
          renderItem={(pair, idx) => (
            <div className="space-y-3">
              <WgTextField
                label="Comparison Title"
                value={pair.label ?? ''}
                onChange={(label) =>
                  commit({
                    ...config,
                    beforeAfter: {
                      ...config.beforeAfter,
                      items: config.beforeAfter.items.map((entry, i) =>
                        i === idx ? { ...entry, label } : entry
                      ),
                    },
                  })
                }
              />
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <WgMediaPickerField
                  label="Before Image"
                  value={{ src: pair.beforeImage, alt: pair.beforeAlt ?? '' }}
                  onChange={(media) =>
                    commit({
                      ...config,
                      beforeAfter: {
                        ...config.beforeAfter,
                        items: config.beforeAfter.items.map((entry, i) =>
                          i === idx
                            ? { ...entry, beforeImage: media.src, beforeAlt: media.alt }
                            : entry
                        ),
                      },
                    })
                  }
                />
                <WgMediaPickerField
                  label="After Image"
                  value={{ src: pair.afterImage, alt: pair.afterAlt ?? '' }}
                  onChange={(media) =>
                    commit({
                      ...config,
                      beforeAfter: {
                        ...config.beforeAfter,
                        items: config.beforeAfter.items.map((entry, i) =>
                          i === idx
                            ? { ...entry, afterImage: media.src, afterAlt: media.alt }
                            : entry
                        ),
                      },
                    })
                  }
                />
              </div>
              <WgTextField
                label="Caption"
                value={pair.caption ?? ''}
                onChange={(caption) =>
                  commit({
                    ...config,
                    beforeAfter: {
                      ...config.beforeAfter,
                      items: config.beforeAfter.items.map((entry, i) =>
                        i === idx ? { ...entry, caption } : entry
                      ),
                    },
                  })
                }
              />
            </div>
          )}
        />
      </WgEditorSection>

      {/* 7. Turnkey Setup Process */}
      <WgEditorSection
        lazyMount
        title={schemaById['setup-process'].title}
        subtitle={schemaById['setup-process'].description}
        badge={`${config.setupProcess.steps.length} steps`}
        visible={config.setupProcess.visible ?? true}
        onVisibleChange={(visible) =>
          commit({ ...config, setupProcess: { ...config.setupProcess, visible } })
        }
      >
        <HeadingFieldsBlock
          heading={config.setupProcess.heading}
          onChange={(heading) =>
            commit({ ...config, setupProcess: { ...config.setupProcess, heading } })
          }
        />
        <StepListFields
          title="Process Steps"
          addLabel="Add Process Step"
          steps={config.setupProcess.steps}
          onChange={(steps) =>
            commit({ ...config, setupProcess: { ...config.setupProcess, steps } })
          }
        />
        {config.setupProcess.cta && (
          <WgLinkFieldEditor
            label="Process CTA"
            value={config.setupProcess.cta}
            error={getHomepageHrefError(config.setupProcess.cta.href)}
            showVisibilityToggle
            onChange={(cta) => commit({ ...config, setupProcess: { ...config.setupProcess, cta } })}
          />
        )}
      </WgEditorSection>

      {/* 8. Age Groups & Project Gallery */}
      <WgEditorSection
        lazyMount
        title={schemaById['age-groups-projects'].title}
        subtitle={schemaById['age-groups-projects'].description}
        visible={config.ageGroupsProjects.visible ?? true}
        onVisibleChange={(visible) =>
          commit({ ...config, ageGroupsProjects: { ...config.ageGroupsProjects, visible } })
        }
      >
        <HeadingFieldsBlock
          heading={config.ageGroupsProjects.heading}
          titleLabel="Age Groups Heading"
          onChange={(heading) =>
            commit({ ...config, ageGroupsProjects: { ...config.ageGroupsProjects, heading } })
          }
        />
        <FeatureListFields
          title="Age Group Cards"
          addLabel="Add Age Group"
          items={config.ageGroupsProjects.ageGroups}
          onChange={(ageGroups) =>
            commit({ ...config, ageGroupsProjects: { ...config.ageGroupsProjects, ageGroups } })
          }
        />

        {config.ageGroupsProjects.projectsHeading && (
          <HeadingFieldsBlock
            heading={config.ageGroupsProjects.projectsHeading}
            titleLabel="Projects Section Heading"
            onChange={(projectsHeading) =>
              commit({
                ...config,
                ageGroupsProjects: { ...config.ageGroupsProjects, projectsHeading },
              })
            }
          />
        )}
        <WgRepeatableListEditor
          title="Featured Projects (Fallback when live records are unavailable)"
          items={config.ageGroupsProjects.projects}
          itemLabel={(proj, idx) => proj.title || `Project #${idx + 1}`}
          addLabel="Add Project"
          onAdd={() =>
            commit({
              ...config,
              ageGroupsProjects: {
                ...config.ageGroupsProjects,
                projects: [
                  ...config.ageGroupsProjects.projects,
                  {
                    id: generateId('proj'),
                    title: 'New Kindergarten Campus',
                    location: '',
                    subtitle: '',
                    image: '/images/wondergarten/home/room-wonder.jpg',
                    alt: '',
                    href: '/completed-projects',
                    visible: true,
                  },
                ],
              },
            })
          }
          onRemove={(idx) =>
            commit({
              ...config,
              ageGroupsProjects: {
                ...config.ageGroupsProjects,
                projects: config.ageGroupsProjects.projects.filter((_, i) => i !== idx),
              },
            })
          }
          onToggleVisible={(idx, visible) =>
            commit({
              ...config,
              ageGroupsProjects: {
                ...config.ageGroupsProjects,
                projects: config.ageGroupsProjects.projects.map((p, i) =>
                  i === idx ? { ...p, visible } : p
                ),
              },
            })
          }
          renderItem={(proj, idx) => (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <WgTextField
                  label="Project Title"
                  required
                  value={proj.title}
                  onChange={(title) =>
                    commit({
                      ...config,
                      ageGroupsProjects: {
                        ...config.ageGroupsProjects,
                        projects: config.ageGroupsProjects.projects.map((p, i) =>
                          i === idx ? { ...p, title } : p
                        ),
                      },
                    })
                  }
                />
                <WgTextField
                  label="Location"
                  value={proj.location ?? ''}
                  onChange={(location) =>
                    commit({
                      ...config,
                      ageGroupsProjects: {
                        ...config.ageGroupsProjects,
                        projects: config.ageGroupsProjects.projects.map((p, i) =>
                          i === idx ? { ...p, location } : p
                        ),
                      },
                    })
                  }
                />
                <WgTextField
                  label="Summary"
                  value={proj.subtitle ?? ''}
                  onChange={(subtitle) =>
                    commit({
                      ...config,
                      ageGroupsProjects: {
                        ...config.ageGroupsProjects,
                        projects: config.ageGroupsProjects.projects.map((p, i) =>
                          i === idx ? { ...p, subtitle } : p
                        ),
                      },
                    })
                  }
                />
                <WgTextField
                  label="Destination URL"
                  value={proj.href ?? ''}
                  error={getHomepageHrefError(proj.href)}
                  onChange={(href) =>
                    commit({
                      ...config,
                      ageGroupsProjects: {
                        ...config.ageGroupsProjects,
                        projects: config.ageGroupsProjects.projects.map((p, i) =>
                          i === idx ? { ...p, href } : p
                        ),
                      },
                    })
                  }
                />
              </div>
              <WgMediaPickerField
                label="Project Image"
                value={{ src: proj.image, alt: proj.alt ?? '' }}
                onChange={(media) =>
                  commit({
                    ...config,
                    ageGroupsProjects: {
                      ...config.ageGroupsProjects,
                      projects: config.ageGroupsProjects.projects.map((p, i) =>
                        i === idx ? { ...p, image: media.src, alt: media.alt } : p
                      ),
                    },
                  })
                }
              />
            </div>
          )}
        />
        {config.ageGroupsProjects.cta && (
          <WgLinkFieldEditor
            label="View Projects CTA"
            value={config.ageGroupsProjects.cta}
            error={getHomepageHrefError(config.ageGroupsProjects.cta.href)}
            showVisibilityToggle
            onChange={(cta) =>
              commit({ ...config, ageGroupsProjects: { ...config.ageGroupsProjects, cta } })
            }
          />
        )}
      </WgEditorSection>

      {/* 9. Differentiators & Closing Consultation */}
      <WgEditorSection
        lazyMount
        title={schemaById['differentiators-cta'].title}
        subtitle={schemaById['differentiators-cta'].description}
        visible={config.differentiatorsCta.visible ?? true}
        onVisibleChange={(visible) =>
          commit({ ...config, differentiatorsCta: { ...config.differentiatorsCta, visible } })
        }
      >
        <HeadingFieldsBlock
          heading={config.differentiatorsCta.heading}
          titleLabel="Differentiators Title"
          onChange={(heading) =>
            commit({ ...config, differentiatorsCta: { ...config.differentiatorsCta, heading } })
          }
        />
        <FeatureListFields
          title="Key Differentiators"
          addLabel="Add Differentiator"
          items={config.differentiatorsCta.differentiators}
          showHref={false}
          onChange={(differentiators) =>
            commit({
              ...config,
              differentiatorsCta: { ...config.differentiatorsCta, differentiators },
            })
          }
        />
        <HeadingFieldsBlock
          heading={config.differentiatorsCta.closingHeading}
          titleLabel="Consultation Title"
          onChange={(closingHeading) =>
            commit({
              ...config,
              differentiatorsCta: { ...config.differentiatorsCta, closingHeading },
            })
          }
        />
        <WgLinkFieldEditor
          label="Consultation Link"
          value={config.differentiatorsCta.closingCta}
          error={getHomepageHrefError(config.differentiatorsCta.closingCta.href)}
          showVisibilityToggle
          onChange={(closingCta) =>
            commit({
              ...config,
              differentiatorsCta: { ...config.differentiatorsCta, closingCta },
            })
          }
        />
        {config.differentiatorsCta.closingImage && (
          <WgMediaPickerField
            label="Consultation Visual"
            value={config.differentiatorsCta.closingImage}
            onChange={(closingImage) =>
              commit({
                ...config,
                differentiatorsCta: { ...config.differentiatorsCta, closingImage },
              })
            }
          />
        )}
      </WgEditorSection>
    </div>
  );
}

export default WondergartenHomeEditor;
