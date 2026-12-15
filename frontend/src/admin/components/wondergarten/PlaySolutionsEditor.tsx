import {
  isCleanPlaySolutionsHref,
  playSolutionsConfig,
  type PlaySolutionCategoryItem,
  type PlaySolutionsConfig,
} from '@/components/wondergarten/playSolutionsConfig';
import {
  WgEditorSection,
  WgMediaPickerField,
  WgTextField,
} from './WgEditorFields';

export interface PlaySolutionsEditorProps {
  value: unknown;
  onChange: (data: PlaySolutionsConfig) => void;
}

function getCleanPathError(rawHref: string): string | undefined {
  const trimmed = rawHref.trim();
  if (!trimmed) {
    return undefined;
  }
  if (/^\/p(?:[/?#]|$)/i.test(trimmed)) {
    return 'Legacy /p/ URLs are not permitted. Use a clean route like /furniture?category=kindergarten-soft-play.';
  }
  if (!isCleanPlaySolutionsHref(trimmed)) {
    return 'Enter a clean internal path (e.g. /furniture) or valid https:// URL.';
  }
  return undefined;
}

export function PlaySolutionsEditor({ value, onChange }: PlaySolutionsEditorProps) {
  const config = playSolutionsConfig(value);
  const { hero, categories, productsSection, projectsSection } = config;

  const updateHeroHeading = (key: 'eyebrow' | 'title' | 'subtitle', nextValue: string) => {
    onChange({
      ...config,
      hero: {
        ...hero,
        heading: {
          ...hero.heading,
          [key]: nextValue,
        },
      },
    });
  };

  const updateCategory = (
    index: number,
    patch: Partial<PlaySolutionCategoryItem>
  ) => {
    onChange({
      ...config,
      categories: categories.map((item, idx) =>
        idx === index ? { ...item, ...patch } : item
      ),
    });
  };

  return (
    <div className="space-y-4">
      <WgEditorSection title="Play Solutions Overview" defaultOpen>
        <WgTextField
          label="Eyebrow"
          value={hero.heading.eyebrow}
          onChange={(next) => updateHeroHeading('eyebrow', next)}
        />
        <WgTextField
          label="Page heading"
          value={hero.heading.title}
          onChange={(next) => updateHeroHeading('title', next)}
        />
        <WgTextField
          label="Introduction"
          multiline
          value={hero.heading.subtitle}
          onChange={(next) => updateHeroHeading('subtitle', next)}
        />
        <WgMediaPickerField
          label="Hero image"
          value={hero.heroImage}
          onChange={(heroImage) =>
            onChange({
              ...config,
              hero: {
                ...hero,
                heroImage,
              },
            })
          }
        />
        <WgTextField
          label="Quote handoff note"
          helperText="Optional planning guidance shown above connected catalogue sections."
          value={config.quoteNote}
          onChange={(quoteNote) => onChange({ ...config, quoteNote })}
        />
      </WgEditorSection>

      {categories.map((category, index) => {
        const hrefError = getCleanPathError(category.productGroupHref);
        return (
          <WgEditorSection
            key={category.id}
            title={category.title || `Play Category ${index + 1}`}
            badge={category.tagline}
            visible={category.visible}
            onVisibleChange={(visible) => updateCategory(index, { visible })}
          >
            <WgTextField
              label="Category title"
              value={category.title}
              onChange={(title) => updateCategory(index, { title })}
            />
            <WgTextField
              label="Tagline"
              value={category.tagline}
              onChange={(tagline) => updateCategory(index, { tagline })}
            />
            <WgTextField
              label="Description"
              multiline
              value={category.description}
              onChange={(description) => updateCategory(index, { description })}
            />
            <WgMediaPickerField
              label="Category image"
              value={category.image}
              onChange={(image) => updateCategory(index, { image })}
            />
            <WgTextField
              label="Age guidance"
              helperText="Use approved guidance only. Leave blank if unavailable."
              value={category.ageGuidance}
              onChange={(ageGuidance) => updateCategory(index, { ageGuidance })}
            />
            <WgTextField
              label="Documented safety information"
              multiline
              helperText="Enter documented safety specifications only. Never invent claims or certifications."
              value={category.safetyInfo}
              onChange={(safetyInfo) => updateCategory(index, { safetyInfo })}
            />
            <WgTextField
              label="Planning highlights (one per line)"
              multiline
              rows={4}
              value={category.highlights.join('\n')}
              onChange={(raw) =>
                updateCategory(index, {
                  highlights: raw.split('\n'),
                })
              }
            />
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <WgTextField
                label="Product group button label"
                value={category.productGroupLabel}
                onChange={(productGroupLabel) =>
                  updateCategory(index, { productGroupLabel })
                }
              />
              <WgTextField
                label="Product group URL"
                value={category.productGroupHref}
                error={hrefError}
                placeholder="/furniture?category=kindergarten-soft-play"
                onChange={(productGroupHref) =>
                  updateCategory(index, { productGroupHref })
                }
              />
            </div>
            <WgTextField
              label="Project filter category"
              helperText="Optional category keyword to match published Completed Projects."
              value={category.projectCategory}
              onChange={(projectCategory) =>
                updateCategory(index, { projectCategory })
              }
            />
          </WgEditorSection>
        );
      })}

      <WgEditorSection
        title="Connected Product Groups Section"
        visible={productsSection.visible}
        onVisibleChange={(visible) =>
          onChange({
            ...config,
            productsSection: {
              ...productsSection,
              visible,
            },
          })
        }
      >
        <WgTextField
          label="Products section title"
          value={productsSection.heading.title}
          onChange={(title) =>
            onChange({
              ...config,
              productsSection: {
                ...productsSection,
                heading: { ...productsSection.heading, title },
              },
            })
          }
        />
        <WgTextField
          label="Products section subtitle"
          multiline
          value={productsSection.heading.subtitle}
          onChange={(subtitle) =>
            onChange({
              ...config,
              productsSection: {
                ...productsSection,
                heading: { ...productsSection.heading, subtitle },
              },
            })
          }
        />
      </WgEditorSection>

      <WgEditorSection
        title="Connected Campus Projects Section"
        visible={projectsSection.visible}
        onVisibleChange={(visible) =>
          onChange({
            ...config,
            projectsSection: {
              ...projectsSection,
              visible,
            },
          })
        }
      >
        <WgTextField
          label="Projects section title"
          value={projectsSection.heading.title}
          onChange={(title) =>
            onChange({
              ...config,
              projectsSection: {
                ...projectsSection,
                heading: { ...projectsSection.heading, title },
              },
            })
          }
        />
        <WgTextField
          label="Projects section subtitle"
          multiline
          value={projectsSection.heading.subtitle}
          onChange={(subtitle) =>
            onChange({
              ...config,
              projectsSection: {
                ...projectsSection,
                heading: { ...projectsSection.heading, subtitle },
              },
            })
          }
        />
      </WgEditorSection>
    </div>
  );
}
