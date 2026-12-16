import { RotateCcw } from 'lucide-react';
import {
  cleanPlannerPackageSlug,
  DEFAULT_PLANNER_CONFIG,
  extractPlannerValue,
  isCleanPlannerHref,
  kindergartenPlannerConfig,
  type WgPlannerConfig,
  type WgPlannerPackageAlias,
} from '@/components/wondergarten/plannerConfig';
import {
  WgEditorSection,
  WgLinkFieldEditor,
  WgMediaPickerField,
  WgRepeatableListEditor,
  WgTextField,
} from './WgEditorFields';

export interface KindergartenPlannerEditorProps {
  value?: unknown;
  pageData?: Record<string, unknown> | null;
  onChange: (next: WgPlannerConfig) => void;
}

function getCleanPathError(rawHref: string): string | undefined {
  const trimmed = rawHref.trim();
  if (!trimmed) {
    return undefined;
  }
  if (/^\/p(?:[/?#]|$)/i.test(trimmed)) {
    return 'Legacy /p/ URLs are not permitted. Use a clean route like /contact or /request-quote.';
  }
  if (!isCleanPlannerHref(trimmed)) {
    return 'Enter a clean internal path (e.g. /contact), mailto:/tel: link, #anchor, or https:// URL.';
  }
  return undefined;
}

function getPackageSlugError(rawSlug: string): string | undefined {
  const trimmed = rawSlug.trim();
  if (!trimmed) {
    return undefined;
  }
  if (/^\/p(?:[/?#]|$)/i.test(trimmed)) {
    return 'Legacy /p/ paths are not allowed as package slugs.';
  }
  if (!cleanPlannerPackageSlug(trimmed)) {
    return 'Use lowercase letters, numbers, and single hyphens (e.g. signature-wing-setup).';
  }
  return undefined;
}

function cloneDefaultPlannerConfig(): WgPlannerConfig {
  return {
    intro: {
      visible: DEFAULT_PLANNER_CONFIG.intro.visible,
      heading: { ...DEFAULT_PLANNER_CONFIG.intro.heading },
      previewImage: { ...DEFAULT_PLANNER_CONFIG.intro.previewImage },
      highlights: [...DEFAULT_PLANNER_CONFIG.intro.highlights],
    },
    plannerInputs: {
      visible: DEFAULT_PLANNER_CONFIG.plannerInputs.visible,
      sectionHeading: { ...DEFAULT_PLANNER_CONFIG.plannerInputs.sectionHeading },
      projectTypeOptions: [...DEFAULT_PLANNER_CONFIG.plannerInputs.projectTypeOptions],
      capacityOptions: [...DEFAULT_PLANNER_CONFIG.plannerInputs.capacityOptions],
      floorAreaOptions: [...DEFAULT_PLANNER_CONFIG.plannerInputs.floorAreaOptions],
      classroomCountOptions: [...DEFAULT_PLANNER_CONFIG.plannerInputs.classroomCountOptions],
      requiredRoomOptions: [...DEFAULT_PLANNER_CONFIG.plannerInputs.requiredRoomOptions],
      budgetRangeOptions: [...DEFAULT_PLANNER_CONFIG.plannerInputs.budgetRangeOptions],
      submitLabel: DEFAULT_PLANNER_CONFIG.plannerInputs.submitLabel,
      packageLabels: DEFAULT_PLANNER_CONFIG.plannerInputs.packageLabels.map((item) => ({
        ...item,
      })),
    },
    submission: {
      visible: DEFAULT_PLANNER_CONFIG.submission.visible,
      submitLabel: DEFAULT_PLANNER_CONFIG.submission.submitLabel,
      allowEditableBrief: DEFAULT_PLANNER_CONFIG.submission.allowEditableBrief,
      successTitle: DEFAULT_PLANNER_CONFIG.submission.successTitle,
      successMessage: DEFAULT_PLANNER_CONFIG.submission.successMessage,
      fallbackCta: { ...DEFAULT_PLANNER_CONFIG.submission.fallbackCta },
      contactHeading: { ...DEFAULT_PLANNER_CONFIG.submission.contactHeading },
      copy: { ...DEFAULT_PLANNER_CONFIG.submission.copy },
    },
  };
}

export function KindergartenPlannerEditor({
  value,
  pageData,
  onChange,
}: KindergartenPlannerEditorProps) {
  const rawInput = value !== undefined ? value : extractPlannerValue(pageData);
  const config = kindergartenPlannerConfig(rawInput);
  const { intro, plannerInputs, submission } = config;

  const fallbackError = getCleanPathError(submission.fallbackCta.href);

  const updateIntroHeading = (
    key: 'eyebrow' | 'title' | 'accentWord' | 'subtitle',
    nextValue: string
  ) => {
    onChange({
      ...config,
      intro: {
        ...intro,
        heading: {
          ...intro.heading,
          [key]: nextValue,
        },
      },
    });
  };

  const updateInputOptions = (
    key:
      | 'projectTypeOptions'
      | 'capacityOptions'
      | 'floorAreaOptions'
      | 'classroomCountOptions'
      | 'requiredRoomOptions'
      | 'budgetRangeOptions',
    nextOptions: string[]
  ) => {
    onChange({
      ...config,
      plannerInputs: {
        ...plannerInputs,
        [key]: nextOptions,
      },
    });
  };

  const updatePackageAlias = (index: number, patch: Partial<WgPlannerPackageAlias>) => {
    onChange({
      ...config,
      plannerInputs: {
        ...plannerInputs,
        packageLabels: plannerInputs.packageLabels.map((item, idx) =>
          idx === index ? { ...item, ...patch } : item
        ),
      },
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
        <p className="text-xs text-slate-600">
          Edit the planner hero, six planning inputs, package labels, editable brief behavior, and
          submission copy. Privacy rules always keep user data out of URLs.
        </p>
        <button
          type="button"
          onClick={() => onChange(cloneDefaultPlannerConfig())}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset defaults</span>
        </button>
      </div>

      {fallbackError ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700"
        >
          {fallbackError}
        </div>
      ) : null}

      <WgEditorSection
        title="Planner Header & Guidance"
        subtitle="Introductory heading, highlighted word, quick badges, and studio preview visual."
        visible={intro.visible}
        onVisibleChange={(visible) =>
          onChange({ ...config, intro: { ...intro, visible } })
        }
        defaultOpen
      >
        <WgTextField
          label="Eyebrow"
          value={intro.heading.eyebrow}
          maxLength={60}
          onChange={(nextValue) => updateIntroHeading('eyebrow', nextValue)}
        />
        <WgTextField
          label="Planner Headline"
          required
          value={intro.heading.title}
          maxLength={120}
          onChange={(nextValue) => updateIntroHeading('title', nextValue)}
        />
        <WgTextField
          label="Highlighted Word"
          value={intro.heading.accentWord}
          maxLength={40}
          helperText="Trailing phrase highlighted in Wondergarten yellow."
          onChange={(nextValue) => updateIntroHeading('accentWord', nextValue)}
        />
        <WgTextField
          label="Guidance Copy"
          multiline
          rows={3}
          value={intro.heading.subtitle}
          maxLength={280}
          onChange={(nextValue) => updateIntroHeading('subtitle', nextValue)}
        />
        <WgTextField
          label="Hero Highlights (one per line)"
          multiline
          rows={3}
          value={intro.highlights.join('\n')}
          onChange={(raw) =>
            onChange({
              ...config,
              intro: {
                ...intro,
                highlights: raw.split('\n'),
              },
            })
          }
        />
        <WgMediaPickerField
          label="Studio Preview Visual"
          value={intro.previewImage}
          onChange={(previewImage) =>
            onChange({
              ...config,
              intro: {
                ...intro,
                previewImage,
              },
            })
          }
        />
      </WgEditorSection>

      <WgEditorSection
        title="Planner Input Options"
        subtitle="Configurable choices for project type, student capacity, floor area, classrooms, rooms, and budget."
        visible={plannerInputs.visible}
        onVisibleChange={(visible) =>
          onChange({
            ...config,
            plannerInputs: { ...plannerInputs, visible },
          })
        }
        lazyMount
      >
        <WgTextField
          label="Section Eyebrow"
          value={plannerInputs.sectionHeading.eyebrow}
          onChange={(eyebrow) =>
            onChange({
              ...config,
              plannerInputs: {
                ...plannerInputs,
                sectionHeading: { ...plannerInputs.sectionHeading, eyebrow },
              },
            })
          }
        />
        <WgTextField
          label="Section Heading"
          required
          value={plannerInputs.sectionHeading.title}
          onChange={(title) =>
            onChange({
              ...config,
              plannerInputs: {
                ...plannerInputs,
                sectionHeading: { ...plannerInputs.sectionHeading, title },
              },
            })
          }
        />
        <WgTextField
          label="Section Introduction"
          multiline
          rows={2}
          value={plannerInputs.sectionHeading.subtitle}
          onChange={(subtitle) =>
            onChange({
              ...config,
              plannerInputs: {
                ...plannerInputs,
                sectionHeading: { ...plannerInputs.sectionHeading, subtitle },
              },
            })
          }
        />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <WgTextField
            label="Project Type Options (one per line)"
            required
            multiline
            rows={4}
            value={plannerInputs.projectTypeOptions.join('\n')}
            onChange={(raw) => updateInputOptions('projectTypeOptions', raw.split('\n'))}
          />
          <WgTextField
            label="Student Capacity Options (one per line)"
            required
            multiline
            rows={4}
            value={plannerInputs.capacityOptions.join('\n')}
            onChange={(raw) => updateInputOptions('capacityOptions', raw.split('\n'))}
          />
          <WgTextField
            label="Floor Area Options (one per line)"
            required
            multiline
            rows={4}
            value={plannerInputs.floorAreaOptions.join('\n')}
            onChange={(raw) => updateInputOptions('floorAreaOptions', raw.split('\n'))}
          />
          <WgTextField
            label="Classroom Count Options (one per line)"
            required
            multiline
            rows={4}
            value={plannerInputs.classroomCountOptions.join('\n')}
            onChange={(raw) => updateInputOptions('classroomCountOptions', raw.split('\n'))}
          />
          <WgTextField
            label="Required Room Options (one per line)"
            required
            multiline
            rows={5}
            value={plannerInputs.requiredRoomOptions.join('\n')}
            onChange={(raw) => updateInputOptions('requiredRoomOptions', raw.split('\n'))}
          />
          <WgTextField
            label="Budget Range Options (one per line)"
            required
            multiline
            rows={5}
            value={plannerInputs.budgetRangeOptions.join('\n')}
            onChange={(raw) => updateInputOptions('budgetRangeOptions', raw.split('\n'))}
          />
        </div>

        <WgRepeatableListEditor<WgPlannerPackageAlias>
          title="Complete Setup Package Aliases"
          items={plannerInputs.packageLabels}
          addLabel="Add package alias"
          emptyMessage="Published Complete Setup package titles are used unless you add an alias."
          onAdd={() =>
            onChange({
              ...config,
              plannerInputs: {
                ...plannerInputs,
                packageLabels: [
                  ...plannerInputs.packageLabels,
                  {
                    id: `pkg-alias-${Date.now()}-${plannerInputs.packageLabels.length + 1}`,
                    slug: 'custom-setup-package',
                    label: 'Custom Setup Package',
                  },
                ],
              },
            })
          }
          onRemove={(removeIndex) =>
            onChange({
              ...config,
              plannerInputs: {
                ...plannerInputs,
                packageLabels: plannerInputs.packageLabels.filter(
                  (_item, idx) => idx !== removeIndex
                ),
              },
            })
          }
          itemLabel={(item, index) => item.label || item.slug || `Package Alias ${index + 1}`}
          renderItem={(item, index) => (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <WgTextField
                label="Package slug (?package=)"
                value={item.slug}
                error={getPackageSlugError(item.slug)}
                placeholder="signature-wing-setup"
                onChange={(slug) => updatePackageAlias(index, { slug })}
              />
              <WgTextField
                label="Display label"
                value={item.label}
                placeholder="Signature Kindergarten Wing"
                onChange={(label) => updatePackageAlias(index, { label })}
              />
            </div>
          )}
        />
      </WgEditorSection>

      <WgEditorSection
        title="Editable Brief & Submission Feedback"
        subtitle="Submit button label, editable brief toggle, confirmation feedback, privacy note, and direct contact fallback."
        visible={submission.visible}
        onVisibleChange={(visible) =>
          onChange({
            ...config,
            submission: { ...submission, visible },
          })
        }
        lazyMount
      >
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
          <label className="flex cursor-pointer items-center gap-2.5 text-xs font-bold text-slate-800">
            <input
              type="checkbox"
              checked={submission.allowEditableBrief}
              onChange={(e) =>
                onChange({
                  ...config,
                  submission: {
                    ...submission,
                    allowEditableBrief: e.target.checked,
                  },
                })
              }
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-500/30"
            />
            <span>Allow Editable Summary Brief</span>
          </label>
          <p className="mt-1 pl-6 text-[11px] text-slate-500">
            When enabled, visitors can review and append custom site notes directly to the
            generated brief before submitting.
          </p>
        </div>

        <WgTextField
          label="Submit Button Label"
          required
          value={submission.submitLabel}
          onChange={(submitLabel) =>
            onChange({
              ...config,
              plannerInputs: {
                ...plannerInputs,
                submitLabel,
              },
              submission: {
                ...submission,
                submitLabel,
              },
            })
          }
        />
        <WgTextField
          label="Confirmation Title"
          required
          value={submission.successTitle}
          onChange={(successTitle) =>
            onChange({
              ...config,
              submission: { ...submission, successTitle },
            })
          }
        />
        <WgTextField
          label="Confirmation Copy"
          multiline
          rows={3}
          value={submission.successMessage}
          onChange={(successMessage) =>
            onChange({
              ...config,
              submission: { ...submission, successMessage },
            })
          }
        />
        <WgLinkFieldEditor
          label="Direct Contact Link"
          value={submission.fallbackCta}
          showVisibilityToggle
          showNewTabToggle
          urlPlaceholder="/contact"
          error={fallbackError}
          onChange={(fallbackCta) =>
            onChange({
              ...config,
              submission: { ...submission, fallbackCta },
            })
          }
        />
        <WgTextField
          label="Submission Heading"
          value={submission.contactHeading.title}
          onChange={(title) =>
            onChange({
              ...config,
              submission: {
                ...submission,
                contactHeading: { ...submission.contactHeading, title },
              },
            })
          }
        />
        <WgTextField
          label="Consent Checkbox Label"
          multiline
          rows={2}
          value={submission.copy.consentLabel}
          onChange={(consentLabel) =>
            onChange({
              ...config,
              submission: {
                ...submission,
                copy: { ...submission.copy, consentLabel },
              },
            })
          }
        />
        <WgTextField
          label="Privacy Note"
          multiline
          rows={2}
          value={submission.copy.privacyNote}
          onChange={(privacyNote) =>
            onChange({
              ...config,
              submission: {
                ...submission,
                copy: { ...submission.copy, privacyNote },
              },
            })
          }
        />
      </WgEditorSection>
    </div>
  );
}

export default KindergartenPlannerEditor;
