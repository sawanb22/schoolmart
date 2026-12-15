import { useId, useMemo, useState } from 'react';
import { Plus, RotateCcw, X } from 'lucide-react';
import {
  DEFAULT_WG_FURNITURE_CATALOGUE_CONFIG,
  CATALOGUE_FACET_KEYS,
  FACET_LABELS,
  isCleanCatalogueHref,
  type CatalogueFacetKey,
  type WgFurnitureCatalogueContract,
  type WgFurnitureCategoryOption,
} from '@/components/wondergarten/furnitureCatalogueConfig';
import {
  WG_EDITOR_CONTRACT_REGISTRY,
  type WgHeadingBlock,
  type WgLinkField,
  type WgMediaField,
  type WgShowcaseItem,
} from '@/components/wondergarten/contracts';
import { validBrochureSlug } from '@/lib/brochure-handoff';
import {
  WgDocumentUploadField,
  WgEditorSection,
  WgLinkFieldEditor,
  WgMediaPickerField,
  WgRepeatableListEditor,
  WgTextField,
} from './WgEditorFields';

export interface WondergartenFurnitureCatalogueEditorProps {
  value?: Partial<WgFurnitureCatalogueContract> | null;
  pageData?: Record<string, unknown> | null;
  onChange: (next: WgFurnitureCatalogueContract) => void;
}

const schemaById = Object.fromEntries(
  WG_EDITOR_CONTRACT_REGISTRY['furniture-catalogue'].map((section) => [section.id, section])
);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function cloneDefaultCatalogueConfig(): WgFurnitureCatalogueContract {
  if (typeof structuredClone === 'function') {
    return structuredClone(DEFAULT_WG_FURNITURE_CATALOGUE_CONFIG);
  }
  return JSON.parse(
    JSON.stringify(DEFAULT_WG_FURNITURE_CATALOGUE_CONFIG)
  ) as WgFurnitureCatalogueContract;
}

function getCatalogueHrefError(rawHref?: string): string | undefined {
  if (!rawHref || !rawHref.trim()) {
    return undefined;
  }
  const trimmed = rawHref.trim();
  if (!isCleanCatalogueHref(trimmed)) {
    if (/^\/p(?:[/?#]|$)/i.test(trimmed)) {
      return 'Legacy /p/ paths are not allowed. Use a clean route like /furniture or /request-quote.';
    }
    return 'Enter a clean internal path (e.g. /furniture, /request-quote), #section, or https:// URL.';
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

function draftCategoryOptions(
  rawList: unknown,
  fallback: WgFurnitureCategoryOption[]
): WgFurnitureCategoryOption[] {
  if (!Array.isArray(rawList)) {
    return fallback.map((item) => ({ ...item }));
  }
  return rawList.filter(isPlainObject).map((raw, idx) => ({
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id : `cat-${idx + 1}`,
    slug: typeof raw.slug === 'string' ? raw.slug : '',
    label: typeof raw.label === 'string' ? raw.label : '',
    visible: typeof raw.visible === 'boolean' ? raw.visible : true,
  }));
}

function draftCollections(rawList: unknown, fallback: WgShowcaseItem[]): WgShowcaseItem[] {
  if (!Array.isArray(rawList)) {
    return fallback.map((item) => ({ ...item }));
  }
  return rawList.filter(isPlainObject).map((raw, idx) => ({
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id : `col-${idx + 1}`,
    title: typeof raw.title === 'string' ? raw.title : '',
    subtitle: typeof raw.subtitle === 'string' ? raw.subtitle : '',
    badge: typeof raw.badge === 'string' ? raw.badge : '',
    image: typeof raw.image === 'string' ? raw.image : '',
    alt: typeof raw.alt === 'string' ? raw.alt : '',
    href: typeof raw.href === 'string' ? raw.href : '',
    visible: typeof raw.visible === 'boolean' ? raw.visible : true,
  }));
}

function draftStringArray(raw: unknown, fallback: readonly string[]): string[] {
  if (!Array.isArray(raw)) {
    return [...fallback];
  }
  return raw.filter((item): item is string => typeof item === 'string');
}

function toObj(raw: unknown): Record<string, unknown> {
  return isPlainObject(raw) ? raw : {};
}

function hydrateCatalogueDraft(
  value?: Partial<WgFurnitureCatalogueContract> | null,
  pageData?: Record<string, unknown> | null
): WgFurnitureCatalogueContract {
  const defaults = cloneDefaultCatalogueConfig();
  const rootSource: Record<string, unknown> =
    value && isPlainObject(value)
      ? value
      : isPlainObject(pageData?.wondergartenFurnitureCatalogue)
        ? pageData.wondergartenFurnitureCatalogue
        : isPlainObject(pageData?.furnitureCatalogue)
          ? pageData.furnitureCatalogue
          : {};

  const rawHero = toObj(rootSource.hero);
  const rawFilterSection = toObj(rootSource.filterFacets);
  const rawFacets = toObj(rawFilterSection.filters);
  const rawCollections = toObj(rootSource.featuredCollections);

  return {
    hero: {
      visible: typeof rawHero.visible === 'boolean' ? rawHero.visible : true,
      heading: draftHeading(rawHero.heading, defaults.hero.heading),
      heroImage: draftMedia(rawHero.heroImage, defaults.hero.heroImage!),
      cataloguePdf: typeof rawHero.cataloguePdf === 'string' ? rawHero.cataloguePdf : '',
      brochureSlug: typeof rawHero.brochureSlug === 'string' ? rawHero.brochureSlug : '',
      primaryCta: draftLink(rawHero.primaryCta, defaults.hero.primaryCta!),
    },
    filterFacets: {
      visible: typeof rawFilterSection.visible === 'boolean' ? rawFilterSection.visible : true,
      showCategorySelector:
        typeof rawFilterSection.showCategorySelector === 'boolean'
          ? rawFilterSection.showCategorySelector
          : true,
      filters: {
        ageGroups: draftStringArray(rawFacets.ageGroups, defaults.filterFacets.filters.ageGroups),
        productTypes: draftStringArray(
          rawFacets.productTypes,
          defaults.filterFacets.filters.productTypes
        ),
        materials: draftStringArray(rawFacets.materials, defaults.filterFacets.filters.materials),
        rooms: draftStringArray(rawFacets.rooms, defaults.filterFacets.filters.rooms),
        learningPurposes: draftStringArray(
          rawFacets.learningPurposes,
          defaults.filterFacets.filters.learningPurposes
        ),
      },
      categoryOptions: draftCategoryOptions(
        rawFilterSection.categoryOptions,
        defaults.filterFacets.categoryOptions
      ),
      emptyMessage:
        typeof rawFilterSection.emptyMessage === 'string'
          ? rawFilterSection.emptyMessage
          : defaults.filterFacets.emptyMessage,
      overloadMessage:
        typeof rawFilterSection.overloadMessage === 'string'
          ? rawFilterSection.overloadMessage
          : defaults.filterFacets.overloadMessage,
    },
    featuredCollections: {
      visible: typeof rawCollections.visible === 'boolean' ? rawCollections.visible : true,
      heading: draftHeading(rawCollections.heading, defaults.featuredCollections.heading),
      collections: draftCollections(
        rawCollections.collections,
        defaults.featuredCollections.collections
      ),
      cta: draftLink(rawCollections.cta, defaults.featuredCollections.cta!),
    },
  };
}

interface FacetOptionsListFieldProps {
  facetKey: CatalogueFacetKey;
  label: string;
  options: string[];
  onChange: (next: string[]) => void;
}

function FacetOptionsListField({
  facetKey,
  label,
  options,
  onChange,
}: FacetOptionsListFieldProps) {
  const [draftOption, setDraftOption] = useState('');
  const inputId = useId();

  const handleAdd = () => {
    const trimmed = draftOption.trim();
    if (!trimmed) return;
    const exists = options.some((item) => item.toLowerCase() === trimmed.toLowerCase());
    if (!exists) {
      onChange([...options, trimmed]);
    }
    setDraftOption('');
  };

  return (
    <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={inputId} className="text-xs font-extrabold text-slate-800">
          {label} Options
        </label>
        <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-slate-600">
          {options.length}
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {options.map((opt, idx) => (
          <span
            key={`${facetKey}-${opt}-${idx}`}
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700"
          >
            <span>{opt}</span>
            <button
              type="button"
              aria-label={`Remove ${opt} from ${label}`}
              onClick={() => onChange(options.filter((_, itemIdx) => itemIdx !== idx))}
              className="rounded-full p-0.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          </span>
        ))}
      </div>

      <div className="flex gap-2 pt-1">
        <input
          id={inputId}
          type="text"
          value={draftOption}
          onChange={(event) => setDraftOption(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              handleAdd();
            }
          }}
          placeholder={`Add ${label.toLowerCase()} option...`}
          className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs text-slate-800 shadow-2xs focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
        />
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-blue-700"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add</span>
        </button>
      </div>
    </div>
  );
}

/**
 * Dedicated CMS editor for Wondergarten's Filterable Furniture Catalogue page,
 * aligned with `WG_EDITOR_CONTRACT_REGISTRY['furniture-catalogue']`.
 */
export function WondergartenFurnitureCatalogueEditor({
  value,
  pageData,
  onChange,
}: WondergartenFurnitureCatalogueEditorProps) {
  const config = useMemo(() => hydrateCatalogueDraft(value, pageData), [value, pageData]);

  const commit = (next: WgFurnitureCatalogueContract) => {
    onChange(next);
  };

  const brochureSlugError =
    config.hero.brochureSlug && config.hero.brochureSlug.trim() && !validBrochureSlug(config.hero.brochureSlug)
      ? 'Enter a lowercase slug like kindergarten-furniture-catalogue (letters, numbers, hyphens only).'
      : undefined;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 px-5 py-3.5">
        <div>
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">
            Wondergarten Furniture Catalogue Builder
          </h4>
          <p className="text-xs text-slate-500">
            Configure catalogue intro copy, PDF brochure handoff, category narrowing tabs, facet options, empty states, and curated collections.
          </p>
        </div>

        <button
          type="button"
          onClick={() => commit(cloneDefaultCatalogueConfig())}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-2xs transition hover:bg-slate-100"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset Catalogue to Defaults</span>
        </button>
      </div>

      {/* 1. Catalogue Header & Brochure */}
      <WgEditorSection
        defaultOpen
        title={schemaById.hero.title}
        subtitle={schemaById.hero.description}
        visible={config.hero.visible ?? true}
        onVisibleChange={(visible) =>
          commit({ ...config, hero: { ...config.hero, visible } })
        }
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <WgTextField
            label="Catalogue Eyebrow"
            value={config.hero.heading.eyebrow ?? ''}
            onChange={(eyebrow) =>
              commit({
                ...config,
                hero: { ...config.hero, heading: { ...config.hero.heading, eyebrow } },
              })
            }
          />
          <WgTextField
            label="Catalogue Title"
            required
            value={config.hero.heading.title}
            onChange={(title) =>
              commit({
                ...config,
                hero: { ...config.hero, heading: { ...config.hero.heading, title } },
              })
            }
          />
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <WgTextField
            label="Highlighted Accent Word"
            value={config.hero.heading.accentWord ?? ''}
            onChange={(accentWord) =>
              commit({
                ...config,
                hero: { ...config.hero, heading: { ...config.hero.heading, accentWord } },
              })
            }
          />
          <WgTextField
            label="Catalogue Card Slug (Protected Brochure Handoff)"
            value={config.hero.brochureSlug ?? ''}
            error={brochureSlugError}
            placeholder="e.g. kindergarten-furniture-catalogue"
            helperText="Links visitors to the main /catalogues?brochure=<slug> handoff without exposing raw PDF URLs."
            onChange={(brochureSlug) =>
              commit({ ...config, hero: { ...config.hero, brochureSlug } })
            }
          />
        </div>

        <WgTextField
          label="Catalogue Intro"
          multiline
          rows={3}
          value={config.hero.heading.subtitle ?? ''}
          onChange={(subtitle) =>
            commit({
              ...config,
              hero: { ...config.hero, heading: { ...config.hero.heading, subtitle } },
            })
          }
        />

        {config.hero.primaryCta && (
          <WgLinkFieldEditor
            label="Primary Consultation CTA"
            value={config.hero.primaryCta}
            error={getCatalogueHrefError(config.hero.primaryCta.href)}
            showVisibilityToggle
            onChange={(primaryCta) =>
              commit({ ...config, hero: { ...config.hero, primaryCta } })
            }
          />
        )}

        <WgMediaPickerField
          label="Banner Image"
          value={config.hero.heroImage ?? { src: '', alt: '' }}
          onChange={(heroImage) =>
            commit({ ...config, hero: { ...config.hero, heroImage } })
          }
        />

        <WgDocumentUploadField
          label="Full Catalogue PDF"
          value={config.hero.cataloguePdf ?? ''}
          helperText="Fallback PDF URL used when no Catalogue Card Slug is configured."
          onChange={(cataloguePdf) =>
            commit({ ...config, hero: { ...config.hero, cataloguePdf } })
          }
        />
      </WgEditorSection>

      {/* 2. Filter Facets & Empty State */}
      <WgEditorSection
        lazyMount
        title={schemaById['filter-facets'].title}
        subtitle={schemaById['filter-facets'].description}
        badge={`${config.filterFacets.categoryOptions.length} categories`}
        visible={config.filterFacets.visible ?? true}
        onVisibleChange={(visible) =>
          commit({ ...config, filterFacets: { ...config.filterFacets, visible } })
        }
      >
        <div className="space-y-4">
          <WgRepeatableListEditor
            title="Category Selector & 422 Narrowing Pills"
            items={config.filterFacets.categoryOptions}
            itemLabel={(cat, idx) => cat.label || `Category #${idx + 1}`}
            addLabel="Add Category Pill"
            onAdd={() =>
              commit({
                ...config,
                filterFacets: {
                  ...config.filterFacets,
                  categoryOptions: [
                    ...config.filterFacets.categoryOptions,
                    {
                      id: generateId('cat'),
                      slug: 'new-category',
                      label: 'New Category',
                      visible: true,
                    },
                  ],
                },
              })
            }
            onRemove={(idx) =>
              commit({
                ...config,
                filterFacets: {
                  ...config.filterFacets,
                  categoryOptions: config.filterFacets.categoryOptions.filter((_, i) => i !== idx),
                },
              })
            }
            onMove={(from, to) => {
              const next = [...config.filterFacets.categoryOptions];
              const [moved] = next.splice(from, 1);
              next.splice(to, 0, moved);
              commit({
                ...config,
                filterFacets: { ...config.filterFacets, categoryOptions: next },
              });
            }}
            onToggleVisible={(idx, visible) =>
              commit({
                ...config,
                filterFacets: {
                  ...config.filterFacets,
                  categoryOptions: config.filterFacets.categoryOptions.map((c, i) =>
                    i === idx ? { ...c, visible } : c
                  ),
                },
              })
            }
            renderItem={(cat, idx) => (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <WgTextField
                  label="Category Label"
                  required
                  value={cat.label}
                  onChange={(label) =>
                    commit({
                      ...config,
                      filterFacets: {
                        ...config.filterFacets,
                        categoryOptions: config.filterFacets.categoryOptions.map((c, i) =>
                          i === idx ? { ...c, label } : c
                        ),
                      },
                    })
                  }
                />
                <WgTextField
                  label="Category Slug (blank for All)"
                  value={cat.slug}
                  placeholder="e.g. kindergarten-tables-chairs"
                  onChange={(slug) =>
                    commit({
                      ...config,
                      filterFacets: {
                        ...config.filterFacets,
                        categoryOptions: config.filterFacets.categoryOptions.map((c, i) =>
                          i === idx ? { ...c, slug } : c
                        ),
                      },
                    })
                  }
                />
              </div>
            )}
          />

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {CATALOGUE_FACET_KEYS.map((facetKey) => (
              <FacetOptionsListField
                key={facetKey}
                facetKey={facetKey}
                label={FACET_LABELS[facetKey]}
                options={config.filterFacets.filters[facetKey]}
                onChange={(nextList) =>
                  commit({
                    ...config,
                    filterFacets: {
                      ...config.filterFacets,
                      filters: {
                        ...config.filterFacets.filters,
                        [facetKey]: nextList,
                      },
                    },
                  })
                }
              />
            ))}
          </div>

          <WgTextField
            label="No Results Message"
            value={config.filterFacets.emptyMessage}
            onChange={(emptyMessage) =>
              commit({
                ...config,
                filterFacets: { ...config.filterFacets, emptyMessage },
              })
            }
          />

          <WgTextField
            label="422 Category Narrowing Guidance"
            multiline
            rows={2}
            value={config.filterFacets.overloadMessage}
            onChange={(overloadMessage) =>
              commit({
                ...config,
                filterFacets: { ...config.filterFacets, overloadMessage },
              })
            }
          />
        </div>
      </WgEditorSection>

      {/* 3. Featured Collections & Consultation CTA */}
      <WgEditorSection
        lazyMount
        title={schemaById['featured-collections'].title}
        subtitle={schemaById['featured-collections'].description}
        badge={`${config.featuredCollections.collections.length} collections`}
        visible={config.featuredCollections.visible ?? true}
        onVisibleChange={(visible) =>
          commit({
            ...config,
            featuredCollections: { ...config.featuredCollections, visible },
          })
        }
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <WgTextField
            label="Collections Heading"
            required
            value={config.featuredCollections.heading.title}
            onChange={(title) =>
              commit({
                ...config,
                featuredCollections: {
                  ...config.featuredCollections,
                  heading: { ...config.featuredCollections.heading, title },
                },
              })
            }
          />
          <WgTextField
            label="Collections Eyebrow"
            value={config.featuredCollections.heading.eyebrow ?? ''}
            onChange={(eyebrow) =>
              commit({
                ...config,
                featuredCollections: {
                  ...config.featuredCollections,
                  heading: { ...config.featuredCollections.heading, eyebrow },
                },
              })
            }
          />
        </div>

        <WgTextField
          label="Collections Subtitle"
          multiline
          rows={2}
          value={config.featuredCollections.heading.subtitle ?? ''}
          onChange={(subtitle) =>
            commit({
              ...config,
              featuredCollections: {
                ...config.featuredCollections,
                heading: { ...config.featuredCollections.heading, subtitle },
              },
            })
          }
        />

        <WgRepeatableListEditor
          title="Featured Collection Cards"
          items={config.featuredCollections.collections}
          itemLabel={(col, idx) => col.title || `Collection #${idx + 1}`}
          addLabel="Add Collection Card"
          onAdd={() =>
            commit({
              ...config,
              featuredCollections: {
                ...config.featuredCollections,
                collections: [
                  ...config.featuredCollections.collections,
                  {
                    id: generateId('col'),
                    title: 'New Furniture Collection',
                    subtitle: '',
                    badge: '',
                    image: '/images/wondergarten/home/room-wonder.jpg',
                    alt: '',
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
              featuredCollections: {
                ...config.featuredCollections,
                collections: config.featuredCollections.collections.filter((_, i) => i !== idx),
              },
            })
          }
          onToggleVisible={(idx, visible) =>
            commit({
              ...config,
              featuredCollections: {
                ...config.featuredCollections,
                collections: config.featuredCollections.collections.map((c, i) =>
                  i === idx ? { ...c, visible } : c
                ),
              },
            })
          }
          renderItem={(col, idx) => (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <WgTextField
                  label="Collection Title"
                  required
                  value={col.title}
                  onChange={(title) =>
                    commit({
                      ...config,
                      featuredCollections: {
                        ...config.featuredCollections,
                        collections: config.featuredCollections.collections.map((c, i) =>
                          i === idx ? { ...c, title } : c
                        ),
                      },
                    })
                  }
                />
                <WgTextField
                  label="Badge"
                  value={col.badge ?? ''}
                  onChange={(badge) =>
                    commit({
                      ...config,
                      featuredCollections: {
                        ...config.featuredCollections,
                        collections: config.featuredCollections.collections.map((c, i) =>
                          i === idx ? { ...c, badge } : c
                        ),
                      },
                    })
                  }
                />
                <WgTextField
                  label="Subtitle"
                  value={col.subtitle ?? ''}
                  onChange={(subtitle) =>
                    commit({
                      ...config,
                      featuredCollections: {
                        ...config.featuredCollections,
                        collections: config.featuredCollections.collections.map((c, i) =>
                          i === idx ? { ...c, subtitle } : c
                        ),
                      },
                    })
                  }
                />
                <WgTextField
                  label="Destination URL"
                  value={col.href ?? ''}
                  error={getCatalogueHrefError(col.href)}
                  onChange={(href) =>
                    commit({
                      ...config,
                      featuredCollections: {
                        ...config.featuredCollections,
                        collections: config.featuredCollections.collections.map((c, i) =>
                          i === idx ? { ...c, href } : c
                        ),
                      },
                    })
                  }
                />
              </div>

              <WgMediaPickerField
                label="Collection Image"
                value={{ src: col.image, alt: col.alt ?? '' }}
                onChange={(media) =>
                  commit({
                    ...config,
                    featuredCollections: {
                      ...config.featuredCollections,
                      collections: config.featuredCollections.collections.map((c, i) =>
                        i === idx ? { ...c, image: media.src, alt: media.alt } : c
                      ),
                    },
                  })
                }
              />
            </div>
          )}
        />

        {config.featuredCollections.cta && (
          <WgLinkFieldEditor
            label="Request Bulk Quote Link"
            value={config.featuredCollections.cta}
            error={getCatalogueHrefError(config.featuredCollections.cta.href)}
            showVisibilityToggle
            onChange={(cta) =>
              commit({
                ...config,
                featuredCollections: { ...config.featuredCollections, cta },
              })
            }
          />
        )}
      </WgEditorSection>
    </div>
  );
}

export default WondergartenFurnitureCatalogueEditor;
