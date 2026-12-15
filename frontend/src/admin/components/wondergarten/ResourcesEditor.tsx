import { RotateCcw } from 'lucide-react';
import { validBrochureSlug } from '@/lib/brochure-handoff';
import {
  DEFAULT_RESOURCES_CONFIG,
  extractResourcesValue,
  isCleanGuideHref,
  resourcesConfig,
  type ResourcesConfig,
  type WgResourceDownloadItem,
  type WgResourceFaqItem,
  type WgResourceGuideItem,
} from '@/components/wondergarten/resourcesConfig';
import {
  WgEditorSection,
  WgLinkFieldEditor,
  WgMediaPickerField,
  WgRepeatableListEditor,
  WgTextField,
} from './WgEditorFields';

export interface ResourcesEditorProps {
  /** Direct specialist field value (matches #13/#14 editor convention). */
  value?: unknown;
  /** Optional full pageData object if mounted via spread props. */
  pageData?: Record<string, unknown> | null;
  onChange: (data: ResourcesConfig) => void;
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

function brochureSlugError(slug: string): string | undefined {
  if (!slug.trim()) return undefined;
  return validBrochureSlug(slug.trim())
    ? undefined
    : 'Enter a lowercase catalogue slug (a-z, 0-9, hyphens only).';
}

function guideHrefError(href: string): string | undefined {
  if (!href.trim()) return undefined;
  return isCleanGuideHref(href)
    ? undefined
    : 'Use a clean internal path or #section. Do not paste PDF, /uploads or /p/ URLs.';
}

export function ResourcesEditor({ value, pageData, onChange }: ResourcesEditorProps) {
  const rawInput = value !== undefined ? value : extractResourcesValue(pageData);
  const config = resourcesConfig(rawInput, true);

  const updateGuide = (index: number, patch: Partial<WgResourceGuideItem>) => {
    onChange({
      ...config,
      guides: {
        ...config.guides,
        items: config.guides.items.map((item, idx) =>
          idx === index ? { ...item, ...patch } : item
        ),
      },
    });
  };

  const updateFaq = (index: number, patch: Partial<WgResourceFaqItem>) => {
    onChange({
      ...config,
      faqs: {
        ...config.faqs,
        items: config.faqs.items.map((item, idx) =>
          idx === index ? { ...item, ...patch } : item
        ),
      },
    });
  };

  const updateDownload = (index: number, patch: Partial<WgResourceDownloadItem>) => {
    onChange({
      ...config,
      downloads: {
        ...config.downloads,
        items: config.downloads.items.map((item, idx) =>
          idx === index ? { ...item, ...patch } : item
        ),
      },
    });
  };

  const resetDefaults = () => {
    onChange(resourcesConfig(DEFAULT_RESOURCES_CONFIG));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
        <div>
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
            Resources Sections
          </h4>
          <p className="text-xs text-slate-500">
            Configure planning guides, accessible FAQs and catalogue brochure downloads for
            `/resources`.
          </p>
        </div>
        <button
          type="button"
          onClick={resetDefaults}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset Resources</span>
        </button>
      </div>

      <WgEditorSection
        title="Hero & Intro"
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
        title="Planning Guides"
        visible={config.guides.visible}
        onVisibleChange={(visible) =>
          onChange({ ...config, guides: { ...config.guides, visible } })
        }
      >
        <WgTextField
          label="Guides Eyebrow"
          value={config.guides.heading.eyebrow || ''}
          onChange={(eyebrow) =>
            onChange({ ...config, guides: { ...config.guides, heading: { ...config.guides.heading, eyebrow } } })
          }
        />
        <WgTextField
          label="Guides Heading"
          value={config.guides.heading.title}
          onChange={(title) =>
            onChange({ ...config, guides: { ...config.guides, heading: { ...config.guides.heading, title } } })
          }
        />
        <WgTextField
          label="Guides Intro"
          multiline
          value={config.guides.heading.subtitle || ''}
          onChange={(subtitle) =>
            onChange({ ...config, guides: { ...config.guides, heading: { ...config.guides.heading, subtitle } } })
          }
        />
        <WgTextField
          label="Empty Guides Message"
          value={config.guides.emptyMessage}
          onChange={(emptyMessage) =>
            onChange({ ...config, guides: { ...config.guides, emptyMessage } })
          }
        />
        <WgTextField
          label="Unavailable Guide Label"
          value={config.guides.unavailableLabel}
          onChange={(unavailableLabel) =>
            onChange({ ...config, guides: { ...config.guides, unavailableLabel } })
          }
        />

        <WgRepeatableListEditor
          title="Planning Guide Cards"
          items={config.guides.items}
          itemLabel={(item, idx) => item.title || `Guide ${idx + 1}`}
          addLabel="Add Guide"
          emptyMessage="No planning guides configured yet."
          onAdd={() =>
            onChange({
              ...config,
              guides: {
                ...config.guides,
                items: [
                  ...config.guides.items,
                  {
                    id: `guide-${Date.now()}`,
                    title: '',
                    summary: '',
                    audience: '',
                    href: '',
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
              guides: {
                ...config.guides,
                items: config.guides.items.filter((_, i) => i !== idx),
              },
            })
          }
          onMove={(from, to) =>
            onChange({
              ...config,
              guides: { ...config.guides, items: moveItem(config.guides.items, from, to) },
            })
          }
          onToggleVisible={(idx, visible) => updateGuide(idx, { visible })}
          renderItem={(item, idx) => (
            <div className="space-y-3">
              <div className="grid gap-4 md:grid-cols-2">
                <WgTextField
                  label="Guide title"
                  value={item.title}
                  onChange={(title) => updateGuide(idx, { title })}
                />
                <WgTextField
                  label="Audience"
                  value={item.audience}
                  placeholder="e.g. Directors & Owners"
                  onChange={(audience) => updateGuide(idx, { audience })}
                />
              </div>
              <WgTextField
                label="Guide summary"
                multiline
                value={item.summary}
                onChange={(summary) => updateGuide(idx, { summary })}
              />
              <WgTextField
                label="Guide page path (optional)"
                value={item.href}
                placeholder="/resources/classroom-planning"
                helperText="Clean internal path or #section. Leave blank when using a catalogue brochure slug."
                error={guideHrefError(item.href)}
                onChange={(href) => updateGuide(idx, { href })}
              />
              <WgTextField
                label="Guide brochure slug"
                value={item.brochureSlug}
                placeholder="wondergarten-classroom-planning-checklist"
                helperText="Published catalogue card slug. Opens on the main Schoolmart catalogue after sign-in."
                error={brochureSlugError(item.brochureSlug)}
                onChange={(brochureSlug) => updateGuide(idx, { brochureSlug })}
              />
            </div>
          )}
        />
      </WgEditorSection>

      <WgEditorSection
        title="FAQs"
        visible={config.faqs.visible}
        onVisibleChange={(visible) =>
          onChange({ ...config, faqs: { ...config.faqs, visible } })
        }
      >
        <WgTextField
          label="FAQ Eyebrow"
          value={config.faqs.heading.eyebrow || ''}
          onChange={(eyebrow) =>
            onChange({ ...config, faqs: { ...config.faqs, heading: { ...config.faqs.heading, eyebrow } } })
          }
        />
        <WgTextField
          label="FAQ Heading"
          value={config.faqs.heading.title}
          onChange={(title) =>
            onChange({ ...config, faqs: { ...config.faqs, heading: { ...config.faqs.heading, title } } })
          }
        />
        <WgTextField
          label="FAQ Intro"
          multiline
          value={config.faqs.heading.subtitle || ''}
          onChange={(subtitle) =>
            onChange({ ...config, faqs: { ...config.faqs, heading: { ...config.faqs.heading, subtitle } } })
          }
        />
        <WgTextField
          label="Empty FAQs Message"
          value={config.faqs.emptyMessage}
          onChange={(emptyMessage) =>
            onChange({ ...config, faqs: { ...config.faqs, emptyMessage } })
          }
        />

        <WgRepeatableListEditor
          title="FAQ Items"
          items={config.faqs.items}
          itemLabel={(item, idx) => item.question || `FAQ ${idx + 1}`}
          addLabel="Add FAQ"
          emptyMessage="No FAQs configured yet."
          onAdd={() =>
            onChange({
              ...config,
              faqs: {
                ...config.faqs,
                items: [
                  ...config.faqs.items,
                  { id: `faq-${Date.now()}`, question: '', answer: '', visible: true },
                ],
              },
            })
          }
          onRemove={(idx) =>
            onChange({
              ...config,
              faqs: { ...config.faqs, items: config.faqs.items.filter((_, i) => i !== idx) },
            })
          }
          onMove={(from, to) =>
            onChange({
              ...config,
              faqs: { ...config.faqs, items: moveItem(config.faqs.items, from, to) },
            })
          }
          onToggleVisible={(idx, visible) => updateFaq(idx, { visible })}
          renderItem={(item, idx) => (
            <div className="space-y-3">
              <WgTextField
                label="Question"
                value={item.question}
                onChange={(question) => updateFaq(idx, { question })}
              />
              <WgTextField
                label="Answer"
                multiline
                value={item.answer}
                onChange={(answer) => updateFaq(idx, { answer })}
              />
            </div>
          )}
        />
      </WgEditorSection>

      <WgEditorSection
        title="Downloadable Brochures"
        visible={config.downloads.visible}
        onVisibleChange={(visible) =>
          onChange({ ...config, downloads: { ...config.downloads, visible } })
        }
      >
        <WgTextField
          label="Downloads Eyebrow"
          value={config.downloads.heading.eyebrow || ''}
          onChange={(eyebrow) =>
            onChange({ ...config, downloads: { ...config.downloads, heading: { ...config.downloads.heading, eyebrow } } })
          }
        />
        <WgTextField
          label="Downloads Heading"
          value={config.downloads.heading.title}
          onChange={(title) =>
            onChange({ ...config, downloads: { ...config.downloads, heading: { ...config.downloads.heading, title } } })
          }
        />
        <WgTextField
          label="Downloads Intro"
          multiline
          value={config.downloads.heading.subtitle || ''}
          onChange={(subtitle) =>
            onChange({ ...config, downloads: { ...config.downloads, heading: { ...config.downloads.heading, subtitle } } })
          }
        />
        <WgTextField
          label="Access Note"
          value={config.downloads.note}
          onChange={(note) => onChange({ ...config, downloads: { ...config.downloads, note } })}
        />
        <WgTextField
          label="Signed-Out Note"
          multiline
          value={config.downloads.signedOutNote}
          helperText="Shown only when the visitor is signed out. Schoolmart handles login and brochure resume."
          onChange={(signedOutNote) =>
            onChange({ ...config, downloads: { ...config.downloads, signedOutNote } })
          }
        />
        <WgTextField
          label="Empty Downloads Message"
          value={config.downloads.emptyMessage}
          onChange={(emptyMessage) =>
            onChange({ ...config, downloads: { ...config.downloads, emptyMessage } })
          }
        />
        <WgTextField
          label="Unavailable Download Label"
          value={config.downloads.unavailableLabel}
          onChange={(unavailableLabel) =>
            onChange({ ...config, downloads: { ...config.downloads, unavailableLabel } })
          }
        />

        <WgRepeatableListEditor
          title="Downloadable Brochures"
          items={config.downloads.items}
          itemLabel={(item, idx) => item.title || `Download ${idx + 1}`}
          addLabel="Add Download"
          emptyMessage="No downloadable brochures configured yet."
          onAdd={() =>
            onChange({
              ...config,
              downloads: {
                ...config.downloads,
                items: [
                  ...config.downloads.items,
                  {
                    id: `download-${Date.now()}`,
                    title: '',
                    description: '',
                    categoryTag: '',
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
              downloads: {
                ...config.downloads,
                items: config.downloads.items.filter((_, i) => i !== idx),
              },
            })
          }
          onMove={(from, to) =>
            onChange({
              ...config,
              downloads: {
                ...config.downloads,
                items: moveItem(config.downloads.items, from, to),
              },
            })
          }
          onToggleVisible={(idx, visible) => updateDownload(idx, { visible })}
          renderItem={(item, idx) => (
            <div className="space-y-3">
              <div className="grid gap-4 md:grid-cols-2">
                <WgTextField
                  label="Download title"
                  value={item.title}
                  onChange={(title) => updateDownload(idx, { title })}
                />
                <WgTextField
                  label="Category tag"
                  value={item.categoryTag}
                  placeholder="e.g. Planning"
                  onChange={(categoryTag) => updateDownload(idx, { categoryTag })}
                />
              </div>
              <WgTextField
                label="Download description"
                multiline
                value={item.description}
                onChange={(description) => updateDownload(idx, { description })}
              />
              <WgTextField
                label="Download brochure slug"
                value={item.brochureSlug}
                placeholder="wondergarten-classroom-planning-checklist"
                helperText="Published catalogue card slug. No PDF or /uploads URLs are stored here."
                error={brochureSlugError(item.brochureSlug)}
                onChange={(brochureSlug) => updateDownload(idx, { brochureSlug })}
              />
            </div>
          )}
        />
      </WgEditorSection>

      <WgEditorSection
        title="Closing CTA"
        visible={config.closingCta.visible}
        onVisibleChange={(visible) =>
          onChange({ ...config, closingCta: { ...config.closingCta, visible } })
        }
      >
        <WgTextField
          label="CTA Headline"
          value={config.closingCta.heading.title}
          onChange={(title) =>
            onChange({ ...config, closingCta: { ...config.closingCta, heading: { ...config.closingCta.heading, title } } })
          }
        />
        <WgTextField
          label="CTA Description"
          multiline
          value={config.closingCta.heading.subtitle || ''}
          onChange={(subtitle) =>
            onChange({ ...config, closingCta: { ...config.closingCta, heading: { ...config.closingCta.heading, subtitle } } })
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

export default ResourcesEditor;
