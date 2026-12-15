import { Plus, Trash2 } from 'lucide-react';
import {
  cleanProjectSlug,
  isCleanProjectsHref,
  normalizeCaseStudyRecord,
  projectsConfig,
  type ProjectsPageConfig,
  type WgProjectCaseStudyGalleryItem,
  type WgProjectCaseStudyRecord,
} from '@/components/wondergarten/projectsConfig';
import {
  WgEditorSection,
  WgLinkFieldEditor,
  WgMediaPickerField,
  WgTextField,
} from './WgEditorFields';

export interface ProjectsEditorProps {
  value: unknown;
  onChange: (data: ProjectsPageConfig) => void;
}

export interface ProjectCaseStudyEditorProps {
  value: unknown;
  onChange: (data: WgProjectCaseStudyRecord) => void;
}

function getCleanPathError(rawHref: string): string | undefined {
  const trimmed = rawHref.trim();
  if (!trimmed) {
    return undefined;
  }
  if (/^\/p(?:[/?#]|$)/i.test(trimmed)) {
    return 'Legacy /p/ URLs are not permitted. Use a clean internal path such as /request-quote or /projects.';
  }
  if (!isCleanProjectsHref(trimmed)) {
    return 'Enter a clean internal path (e.g. /request-quote) or valid https:// URL.';
  }
  return undefined;
}

function createEmptyCaseStudy(index: number): WgProjectCaseStudyRecord {
  const num = index + 1;
  return {
    id: `case-study-${num}`,
    slug: '',
    category: '',
    title: '',
    schoolName: '',
    location: '',
    brief: '',
    concept: '',
    scopeOfWork: [],
    heroImage: { src: '', alt: '' },
    gallery: [],
    cta: {
      label: 'Plan a Similar Campus',
      href: '/request-quote',
      visible: true,
    },
    published: false,
    visible: false,
  };
}

function CaseStudyFields({
  record,
  onRecordChange,
}: {
  record: WgProjectCaseStudyRecord;
  onRecordChange: (next: WgProjectCaseStudyRecord) => void;
}) {
  const ctaError = record.cta ? getCleanPathError(record.cta.href) : undefined;

  const updateGalleryItem = (
    idx: number,
    patch: Partial<WgProjectCaseStudyGalleryItem>
  ) => {
    onRecordChange({
      ...record,
      gallery: record.gallery.map((item, i) =>
        i === idx ? { ...item, ...patch } : item
      ),
    });
  };

  const addGalleryPhoto = () => {
    const nextIdx = record.gallery.length + 1;
    onRecordChange({
      ...record,
      gallery: [
        ...record.gallery,
        {
          id: `gallery-${nextIdx}`,
          src: '',
          alt: '',
          caption: '',
          zoneTag: '',
          visible: true,
        },
      ],
    });
  };

  const removeGalleryPhoto = (idx: number) => {
    onRecordChange({
      ...record,
      gallery: record.gallery.filter((_, i) => i !== idx),
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-800">
          <input
            type="checkbox"
            checked={record.published !== false}
            onChange={(event) =>
              onRecordChange({
                ...record,
                published: event.target.checked,
                visible: event.target.checked,
              })
            }
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-500/30"
          />
          <span>Published publicly</span>
        </label>
        <span className="font-mono text-[11px] text-slate-500">
          URL: /projects/{cleanProjectSlug(record.slug, record.title) || 'slug'}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <WgTextField
          label="Project title"
          required
          value={record.title}
          onChange={(title) =>
            onRecordChange({
              ...record,
              title,
              slug: record.slug ? record.slug : cleanProjectSlug(title),
            })
          }
        />
        <WgTextField
          label="Project URL slug"
          helperText="Matches published Schoolmart project slug (e.g. rainbow-preschool)."
          value={record.slug}
          placeholder={cleanProjectSlug(record.title) || 'campus-case-study'}
          onChange={(rawSlug) =>
            onRecordChange({
              ...record,
              slug: rawSlug.toLowerCase().replace(/[^a-z0-9-]+/g, '-'),
            })
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <WgTextField
          label="Category"
          value={record.category}
          onChange={(category) => onRecordChange({ ...record, category })}
        />
        <WgTextField
          label="School name (optional)"
          helperText="Approved public display only — leave blank if confidential."
          value={record.schoolName ?? ''}
          onChange={(schoolName) => onRecordChange({ ...record, schoolName })}
        />
        <WgTextField
          label="Approved location"
          helperText="City or region permitted for public display."
          value={record.location}
          onChange={(location) => onRecordChange({ ...record, location })}
        />
      </div>

      <WgMediaPickerField
        label="Hero photo"
        value={record.heroImage}
        onChange={(heroImage) => onRecordChange({ ...record, heroImage })}
      />

      <WgTextField
        label="Client brief"
        multiline
        rows={3}
        value={record.brief}
        onChange={(brief) => onRecordChange({ ...record, brief })}
      />

      <WgTextField
        label="Design concept"
        multiline
        rows={3}
        value={record.concept}
        onChange={(concept) => onRecordChange({ ...record, concept })}
      />

      <WgTextField
        label="Scope of work deliverables (one per line)"
        multiline
        rows={4}
        value={record.scopeOfWork.join('\n')}
        onChange={(raw) =>
          onRecordChange({
            ...record,
            scopeOfWork: raw.split('\n'),
          })
        }
      />

      <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-slate-800">
            Gallery Photos ({record.gallery.length})
          </span>
          <button
            type="button"
            onClick={addGalleryPhoto}
            className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-blue-700"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add gallery photo
          </button>
        </div>

        {record.gallery.map((photo, photoIdx) => (
          <div
            key={photo.id}
            className="space-y-3 rounded-xl border border-slate-200 bg-white p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-700">
                Photo #{photoIdx + 1}
              </span>
              <button
                type="button"
                aria-label={`Remove gallery photo ${photoIdx + 1}`}
                onClick={() => removeGalleryPhoto(photoIdx)}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Remove
              </button>
            </div>
            <WgMediaPickerField
              label={`Gallery photo ${photoIdx + 1}`}
              value={{ src: photo.src, alt: photo.alt }}
              onChange={(media) =>
                updateGalleryItem(photoIdx, { src: media.src, alt: media.alt })
              }
            />
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <WgTextField
                label="Zone label"
                value={photo.zoneTag ?? ''}
                onChange={(zoneTag) => updateGalleryItem(photoIdx, { zoneTag })}
              />
              <WgTextField
                label="Caption"
                value={photo.caption ?? ''}
                onChange={(caption) => updateGalleryItem(photoIdx, { caption })}
              />
            </div>
          </div>
        ))}
      </div>

      {record.cta ? (
        <WgLinkFieldEditor
          label="Consultation CTA link"
          value={record.cta}
          showVisibilityToggle
          error={ctaError}
          urlPlaceholder="/request-quote"
          onChange={(cta) => onRecordChange({ ...record, cta })}
        />
      ) : null}
    </div>
  );
}

/**
 * Standalone editor matching `WG_EDITOR_CONTRACT_REGISTRY['project-case-study']`.
 */
export function ProjectCaseStudyEditor({
  value,
  onChange,
}: ProjectCaseStudyEditorProps) {
  const record = normalizeCaseStudyRecord(value) ?? createEmptyCaseStudy(0);

  return (
    <div className="space-y-4">
      <WgEditorSection
        title={record.title || 'Project Case Study'}
        badge={record.location || undefined}
        defaultOpen
      >
        <CaseStudyFields record={record} onRecordChange={onChange} />
      </WgEditorSection>
    </div>
  );
}

/**
 * Full Projects Gallery + Case Studies CMS editor for `/projects`.
 */
export function ProjectsEditor({ value, onChange }: ProjectsEditorProps) {
  const config = projectsConfig(value);
  const { hero, gallerySection, consultationSection, caseStudies } = config;
  const heroCtaError = getCleanPathError(hero.primaryCta.href);

  const updateCaseStudy = (index: number, next: WgProjectCaseStudyRecord) => {
    onChange({
      ...config,
      caseStudies: caseStudies.map((item, i) => (i === index ? next : item)),
    });
  };

  const addCaseStudy = () => {
    onChange({
      ...config,
      caseStudies: [...caseStudies, createEmptyCaseStudy(caseStudies.length)],
    });
  };

  const removeCaseStudy = (index: number) => {
    onChange({
      ...config,
      caseStudies: caseStudies.filter((_, i) => i !== index),
    });
  };

  return (
    <div className="space-y-4">
      <WgEditorSection title="Projects Hero & Consultation CTA" defaultOpen>
        <WgTextField
          label="Eyebrow"
          value={hero.eyebrow}
          onChange={(eyebrow) =>
            onChange({ ...config, hero: { ...hero, eyebrow } })
          }
        />
        <WgTextField
          label="Page heading"
          required
          value={hero.title}
          onChange={(title) =>
            onChange({ ...config, hero: { ...hero, title } })
          }
        />
        <WgTextField
          label="Introduction"
          multiline
          value={hero.subtitle}
          onChange={(subtitle) =>
            onChange({ ...config, hero: { ...hero, subtitle } })
          }
        />
        <WgMediaPickerField
          label="Hero image"
          value={hero.heroImage}
          onChange={(heroImage) =>
            onChange({ ...config, hero: { ...hero, heroImage } })
          }
        />
        <WgLinkFieldEditor
          label="Hero consultation CTA"
          value={hero.primaryCta}
          showVisibilityToggle
          error={heroCtaError}
          urlPlaceholder="/request-quote"
          onChange={(primaryCta) =>
            onChange({ ...config, hero: { ...hero, primaryCta } })
          }
        />
      </WgEditorSection>

      <WgEditorSection
        title="Project Gallery Grid"
        visible={gallerySection.visible}
        onVisibleChange={(visible) =>
          onChange({
            ...config,
            gallerySection: { ...gallerySection, visible },
          })
        }
      >
        <WgTextField
          label="Gallery section title"
          value={gallerySection.heading.title}
          onChange={(title) =>
            onChange({
              ...config,
              gallerySection: {
                ...gallerySection,
                heading: { ...gallerySection.heading, title },
              },
            })
          }
        />
        <WgTextField
          label="Gallery section subtitle"
          multiline
          value={gallerySection.heading.subtitle}
          onChange={(subtitle) =>
            onChange({
              ...config,
              gallerySection: {
                ...gallerySection,
                heading: { ...gallerySection.heading, subtitle },
              },
            })
          }
        />
        <WgTextField
          label="Empty filter message"
          value={gallerySection.emptyMessage}
          onChange={(emptyMessage) =>
            onChange({
              ...config,
              gallerySection: { ...gallerySection, emptyMessage },
            })
          }
        />
      </WgEditorSection>

      <WgEditorSection
        title="Case Studies"
        subtitle="Add approved brief, concept, scope, permitted school name, location and gallery details per project slug."
        badge={`${caseStudies.length}`}
        defaultOpen={caseStudies.length > 0}
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-600">
              New case studies start unpublished. Match the slug of an approved Schoolmart project to enrich it, then select Published publicly only after approval.
            </p>
            <button
              type="button"
              onClick={addCaseStudy}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Case Study
            </button>
          </div>

          {caseStudies.map((study, idx) => (
            <WgEditorSection
              key={study.id}
              title={study.title || `Case Study ${idx + 1}`}
              badge={study.published === false ? 'Unpublished' : study.location || study.category || undefined}
              visible={study.published}
              onVisibleChange={(published) =>
                updateCaseStudy(idx, { ...study, published, visible: published })
              }
            >
              <div className="mb-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => removeCaseStudy(idx)}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Remove Case Study
                </button>
              </div>
              <CaseStudyFields
                record={study}
                onRecordChange={(next) => updateCaseStudy(idx, next)}
              />
            </WgEditorSection>
          ))}
        </div>
      </WgEditorSection>

      <WgEditorSection
        title="Consultation Banner"
        visible={consultationSection.visible}
        onVisibleChange={(visible) =>
          onChange({
            ...config,
            consultationSection: { ...consultationSection, visible },
          })
        }
      >
        <WgTextField
          label="Banner heading"
          value={consultationSection.heading.title}
          onChange={(title) =>
            onChange({
              ...config,
              consultationSection: {
                ...consultationSection,
                heading: { ...consultationSection.heading, title },
              },
            })
          }
        />
        <WgTextField
          label="Banner subtitle"
          multiline
          value={consultationSection.heading.subtitle}
          onChange={(subtitle) =>
            onChange({
              ...config,
              consultationSection: {
                ...consultationSection,
                heading: { ...consultationSection.heading, subtitle },
              },
            })
          }
        />
        <WgTextField
          label="Consultation CTA label"
          value={consultationSection.ctaLabel}
          onChange={(ctaLabel) =>
            onChange({
              ...config,
              consultationSection: { ...consultationSection, ctaLabel },
            })
          }
        />
        <WgTextField
          label="Optional planning note"
          value={consultationSection.note}
          onChange={(note) =>
            onChange({
              ...config,
              consultationSection: { ...consultationSection, note },
            })
          }
        />
      </WgEditorSection>
    </div>
  );
}
