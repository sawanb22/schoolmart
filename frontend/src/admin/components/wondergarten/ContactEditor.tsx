import { RotateCcw } from 'lucide-react';
import {
  CONTACT_CHANNEL_TYPES,
  CONSULTATION_INTENTS,
  DEFAULT_WG_CONTACT_CONFIG,
  contactConfig,
  type WgContactChannelItem,
  type WgContactChannelType,
  type WgContactConfig,
  type WgContactHeading,
  type WgConsultationChoiceItem,
  type WgConsultationIntent,
} from '@/components/wondergarten/contactConfig';
import {
  WgEditorSection,
  WgLinkFieldEditor,
  WgMediaPickerField,
  WgRepeatableListEditor,
  WgTextField,
} from './WgEditorFields';

function nextId(prefix: string, existing: { id: string }[]): string {
  let index = existing.length + 1;
  while (existing.some((item) => item.id === `${prefix}-${index}`)) {
    index += 1;
  }
  return `${prefix}-${index}`;
}

function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (to < 0 || to >= items.length || from === to) {
    return items;
  }
  const next = [...items];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}

function hasLegacyPrefix(href: string): boolean {
  return /\/p(?:\/|$)/i.test(href.trim());
}

function cloneDefaults(): WgContactConfig {
  return {
    hero: {
      visible: DEFAULT_WG_CONTACT_CONFIG.hero.visible,
      heading: { ...DEFAULT_WG_CONTACT_CONFIG.hero.heading },
      heroImage: { ...DEFAULT_WG_CONTACT_CONFIG.hero.heroImage },
    },
    channels: {
      visible: DEFAULT_WG_CONTACT_CONFIG.channels.visible,
      heading: { ...DEFAULT_WG_CONTACT_CONFIG.channels.heading },
      emptyMessage: DEFAULT_WG_CONTACT_CONFIG.channels.emptyMessage,
      items: DEFAULT_WG_CONTACT_CONFIG.channels.items.map((item) => ({ ...item })),
    },
    consultations: {
      visible: DEFAULT_WG_CONTACT_CONFIG.consultations.visible,
      heading: { ...DEFAULT_WG_CONTACT_CONFIG.consultations.heading },
      emptyMessage: DEFAULT_WG_CONTACT_CONFIG.consultations.emptyMessage,
      items: DEFAULT_WG_CONTACT_CONFIG.consultations.items.map((item) => ({ ...item })),
    },
    form: {
      ...DEFAULT_WG_CONTACT_CONFIG.form,
      heading: { ...DEFAULT_WG_CONTACT_CONFIG.form.heading },
    },
    closing: {
      visible: DEFAULT_WG_CONTACT_CONFIG.closing.visible,
      heading: { ...DEFAULT_WG_CONTACT_CONFIG.closing.heading },
      primaryCta: { ...DEFAULT_WG_CONTACT_CONFIG.closing.primaryCta },
      secondaryCta: { ...DEFAULT_WG_CONTACT_CONFIG.closing.secondaryCta },
      image: { ...DEFAULT_WG_CONTACT_CONFIG.closing.image },
    },
  };
}

function HeadingFields({
  labelPrefix,
  heading,
  includeAccentWord = false,
  onChange,
}: {
  labelPrefix: string;
  heading: WgContactHeading;
  includeAccentWord?: boolean;
  onChange: (heading: WgContactHeading) => void;
}) {
  return (
    <>
      <WgTextField
        label={`${labelPrefix} eyebrow`}
        value={heading.eyebrow}
        onChange={(eyebrow) => onChange({ ...heading, eyebrow })}
      />
      <WgTextField
        label={`${labelPrefix} heading`}
        value={heading.title}
        onChange={(title) => onChange({ ...heading, title })}
      />
      {includeAccentWord ? (
        <WgTextField
          label={`${labelPrefix} accent word`}
          value={heading.accentWord ?? ''}
          helperText="Optional trailing word highlighted in Wondergarten yellow."
          onChange={(accentWord) => onChange({ ...heading, accentWord })}
        />
      ) : null}
      <WgTextField
        label={`${labelPrefix} introduction`}
        value={heading.subtitle}
        multiline
        rows={3}
        onChange={(subtitle) => onChange({ ...heading, subtitle })}
      />
    </>
  );
}

const CHANNEL_TYPE_LABELS: Record<WgContactChannelType, string> = {
  phone: 'Phone desk',
  email: 'Email',
  whatsapp: 'WhatsApp',
  hours: 'Working hours',
  address: 'Office address',
  link: 'Other link',
};

const INTENT_LABELS: Record<WgConsultationIntent, string> = {
  consultation: 'Consultation',
  quote: 'Quote / Product',
  demo: 'Demo / Technology',
  contact: 'General Contact',
};

// Keep in-progress text exactly as typed while the public renderer validates it.
function preserveEditorText(normalized: unknown, raw: unknown): unknown {
  if (typeof normalized === 'string') return typeof raw === 'string' ? raw : normalized;
  if (Array.isArray(normalized)) return normalized.map((item, index) =>
    preserveEditorText(item, Array.isArray(raw) ? raw[index] : undefined));
  if (!normalized || typeof normalized !== 'object') return normalized;
  const draft = raw && typeof raw === 'object' && !Array.isArray(raw)
    ? raw as Record<string, unknown> : {};
  return Object.fromEntries(Object.entries(normalized).map(([key, item]) =>
    [key, preserveEditorText(item, draft[key])]));
}

export function ContactEditor({
  value,
  onChange,
}: {
  value: unknown;
  onChange: (data: WgContactConfig) => void;
}) {
  const config = preserveEditorText(contactConfig(value), value) as WgContactConfig;
  const { hero, channels, consultations, form, closing } = config;

  const updateChannel = (index: number, patch: Partial<WgContactChannelItem>) =>
    onChange({
      ...config,
      channels: {
        ...channels,
        items: channels.items.map((item, i) =>
          i === index ? { ...item, ...patch } : item
        ),
      },
    });

  const updateConsultation = (
    index: number,
    patch: Partial<WgConsultationChoiceItem>
  ) =>
    onChange({
      ...config,
      consultations: {
        ...consultations,
        items: consultations.items.map((item, i) =>
          i === index ? { ...item, ...patch } : item
        ),
      },
    });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
        <p className="text-xs font-medium text-slate-600">
          Edits save to <code className="font-mono">wondergartenContact</code> for{' '}
          <code className="font-mono">/contact</code>. Live enquiry sending is disabled in
          preview.
        </p>
        <button
          type="button"
          onClick={() => onChange(cloneDefaults())}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset Contact &amp; Consultation
        </button>
      </div>

      <WgEditorSection
        title="Hero"
        visible={hero.visible}
        onVisibleChange={(visible) =>
          onChange({ ...config, hero: { ...hero, visible } })
        }
        defaultOpen
      >
        <HeadingFields
          labelPrefix="Hero"
          heading={hero.heading}
          includeAccentWord
          onChange={(heading) =>
            onChange({ ...config, hero: { ...hero, heading } })
          }
        />
        <WgMediaPickerField
          label="Hero image"
          value={hero.heroImage}
          onChange={(heroImage) =>
            onChange({ ...config, hero: { ...hero, heroImage } })
          }
        />
      </WgEditorSection>

      <WgEditorSection
        title="Contact channels"
        badge={`${channels.items.length}`}
        visible={channels.visible}
        onVisibleChange={(visible) =>
          onChange({ ...config, channels: { ...channels, visible } })
        }
        lazyMount
      >
        <HeadingFields
          labelPrefix="Channels"
          heading={channels.heading}
          onChange={(heading) =>
            onChange({ ...config, channels: { ...channels, heading } })
          }
        />
        <WgTextField
          label="Channels empty state message"
          value={channels.emptyMessage}
          onChange={(emptyMessage) =>
            onChange({ ...config, channels: { ...channels, emptyMessage } })
          }
        />
        <WgRepeatableListEditor<WgContactChannelItem>
          title="Direct channels"
          items={channels.items}
          itemLabel={(item, index) =>
            item.label || item.value || `Channel ${index + 1}`
          }
          addLabel="Add contact channel"
          emptyMessage="No contact channels configured yet."
          onAdd={() =>
            onChange({
              ...config,
              channels: {
                ...channels,
                items: [
                  ...channels.items,
                  {
                    id: nextId('channel', channels.items),
                    type: 'link',
                    label: '',
                    value: '',
                    description: '',
                    href: '',
                    openInNewTab: false,
                    visible: true,
                  },
                ],
              },
            })
          }
          onRemove={(index) =>
            onChange({
              ...config,
              channels: {
                ...channels,
                items: channels.items.filter((_, i) => i !== index),
              },
            })
          }
          onMove={(from, to) =>
            onChange({
              ...config,
              channels: {
                ...channels,
                items: moveItem(channels.items, from, to),
              },
            })
          }
          onToggleVisible={(index, visible) =>
            updateChannel(index, { visible })
          }
          renderItem={(item, index) => {
            const typeSelectId = `wg-channel-type-${item.id}`;
            const hrefInputId = `wg-channel-href-${item.id}`;
            const legacyHref = hasLegacyPrefix(item.href);
            return (
              <>
                <div className="space-y-1.5">
                  <label
                    htmlFor={typeSelectId}
                    className="block text-xs font-bold text-slate-700"
                  >
                    Channel type
                  </label>
                  <select
                    id={typeSelectId}
                    value={item.type}
                    onChange={(e) =>
                      updateChannel(index, {
                        type: e.target.value as WgContactChannelType,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  >
                    {CONTACT_CHANNEL_TYPES.map((typeOption) => (
                      <option key={typeOption} value={typeOption}>
                        {CHANNEL_TYPE_LABELS[typeOption]}
                      </option>
                    ))}
                  </select>
                </div>

                <WgTextField
                  label="Channel label"
                  value={item.label}
                  onChange={(label) => updateChannel(index, { label })}
                />
                <WgTextField
                  label="Channel display value"
                  value={item.value}
                  onChange={(val) => updateChannel(index, { value: val })}
                />
                <WgTextField
                  label="Channel description"
                  value={item.description}
                  multiline
                  rows={2}
                  onChange={(description) =>
                    updateChannel(index, { description })
                  }
                />
                <div className="space-y-1.5">
                  <label
                    htmlFor={hrefInputId}
                    className="block text-xs font-bold text-slate-700"
                  >
                    Action link (optional)
                  </label>
                  <input
                    id={hrefInputId}
                    type="text"
                    value={item.href}
                    placeholder="tel:+919966109191, mailto:info@schoolmart.in, or /request-quote"
                    onChange={(e) =>
                      updateChannel(index, { href: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                  <p className="text-[11px] text-slate-500">
                    Supports tel:, mailto:, https://, or clean internal paths. Leave blank for
                    static hours or address details.
                  </p>
                  {legacyHref ? (
                    <p className="text-xs font-semibold text-red-700">
                      Legacy /p/ URLs are not permitted. Use a clean route or contact URI.
                    </p>
                  ) : null}
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={Boolean(item.openInNewTab)}
                    onChange={(e) =>
                      updateChannel(index, { openInNewTab: e.target.checked })
                    }
                    className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
                  />
                  <span>Open channel link in new tab</span>
                </label>
              </>
            );
          }}
        />
      </WgEditorSection>

      <WgEditorSection
        title="Consultation choices"
        badge={`${consultations.items.length}`}
        visible={consultations.visible}
        onVisibleChange={(visible) =>
          onChange({
            ...config,
            consultations: { ...consultations, visible },
          })
        }
        lazyMount
      >
        <HeadingFields
          labelPrefix="Consultations"
          heading={consultations.heading}
          onChange={(heading) =>
            onChange({
              ...config,
              consultations: { ...consultations, heading },
            })
          }
        />
        <WgTextField
          label="Choice legend label"
          value={form.consultationFieldLabel}
          onChange={(consultationFieldLabel) =>
            onChange({
              ...config,
              form: { ...form, consultationFieldLabel },
            })
          }
        />
        <WgTextField
          label="No choices fallback copy"
          value={consultations.emptyMessage}
          onChange={(emptyMessage) =>
            onChange({
              ...config,
              consultations: { ...consultations, emptyMessage },
            })
          }
        />
        <WgRepeatableListEditor<WgConsultationChoiceItem>
          title="Selectable consultation topics"
          items={consultations.items}
          itemLabel={(item, index) =>
            item.title || `Consultation choice ${index + 1}`
          }
          addLabel="Add consultation choice"
          emptyMessage="No consultation choices configured yet."
          onAdd={() =>
            onChange({
              ...config,
              consultations: {
                ...consultations,
                items: [
                  ...consultations.items,
                  {
                    id: nextId('topic', consultations.items),
                    title: '',
                    description: '',
                    intent: 'consultation',
                    responseNote: '',
                    visible: true,
                  },
                ],
              },
            })
          }
          onRemove={(index) =>
            onChange({
              ...config,
              consultations: {
                ...consultations,
                items: consultations.items.filter((_, i) => i !== index),
              },
            })
          }
          onMove={(from, to) =>
            onChange({
              ...config,
              consultations: {
                ...consultations,
                items: moveItem(consultations.items, from, to),
              },
            })
          }
          onToggleVisible={(index, visible) =>
            updateConsultation(index, { visible })
          }
          renderItem={(item, index) => {
            const intentId = `wg-consultation-intent-${item.id}`;
            return (
              <>
                <WgTextField
                  label="Choice title"
                  value={item.title}
                  onChange={(title) => updateConsultation(index, { title })}
                />
                <WgTextField
                  label="Choice description"
                  value={item.description}
                  multiline
                  rows={2}
                  onChange={(description) =>
                    updateConsultation(index, { description })
                  }
                />
                <div className="space-y-1.5">
                  <label
                    htmlFor={intentId}
                    className="block text-xs font-bold text-slate-700"
                  >
                    Attribution intent
                  </label>
                  <select
                    id={intentId}
                    value={item.intent}
                    onChange={(e) =>
                      updateConsultation(index, {
                        intent: e.target.value as WgConsultationIntent,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  >
                    {CONSULTATION_INTENTS.map((intentOption) => (
                      <option key={intentOption} value={intentOption}>
                        {INTENT_LABELS[intentOption]}
                      </option>
                    ))}
                  </select>
                </div>
                <WgTextField
                  label="Guidance note"
                  value={item.responseNote}
                  onChange={(responseNote) =>
                    updateConsultation(index, { responseNote })
                  }
                />
              </>
            );
          }}
        />
      </WgEditorSection>

      <WgEditorSection
        title="Enquiry form settings"
        visible={form.visible}
        onVisibleChange={(visible) =>
          onChange({ ...config, form: { ...form, visible } })
        }
        lazyMount
      >
        <HeadingFields
          labelPrefix="Form"
          heading={form.heading}
          onChange={(heading) =>
            onChange({ ...config, form: { ...form, heading } })
          }
        />
        <WgTextField
          label="Full name label"
          value={form.nameLabel}
          onChange={(nameLabel) => onChange({ ...config, form: { ...form, nameLabel } })}
        />
        <WgTextField
          label="Institution field label"
          value={form.institutionLabel}
          onChange={(institutionLabel) =>
            onChange({ ...config, form: { ...form, institutionLabel } })
          }
        />
        <WgTextField
          label="Email label"
          value={form.emailLabel}
          onChange={(emailLabel) => onChange({ ...config, form: { ...form, emailLabel } })}
        />
        <WgTextField
          label="Phone label"
          value={form.phoneLabel}
          onChange={(phoneLabel) => onChange({ ...config, form: { ...form, phoneLabel } })}
        />
        <WgTextField
          label="Message label"
          value={form.messageLabel}
          onChange={(messageLabel) =>
            onChange({ ...config, form: { ...form, messageLabel } })
          }
        />
        <WgTextField
          label="Message guidance hint"
          value={form.messagePlaceholder}
          onChange={(messagePlaceholder) =>
            onChange({ ...config, form: { ...form, messagePlaceholder } })
          }
        />
        <WgTextField
          label="Consent checkbox label"
          value={form.consentLabel}
          multiline
          rows={2}
          onChange={(consentLabel) =>
            onChange({ ...config, form: { ...form, consentLabel } })
          }
        />
        <WgTextField
          label="Submit button label"
          value={form.submitLabel}
          onChange={(submitLabel) =>
            onChange({ ...config, form: { ...form, submitLabel } })
          }
        />
        <WgTextField
          label="Submitting button label"
          value={form.submittingLabel}
          onChange={(submittingLabel) =>
            onChange({ ...config, form: { ...form, submittingLabel } })
          }
        />
        <WgTextField
          label="Form footer note"
          value={form.responseNote}
          onChange={(responseNote) =>
            onChange({ ...config, form: { ...form, responseNote } })
          }
        />
        <WgTextField
          label="Success heading"
          value={form.successTitle}
          onChange={(successTitle) =>
            onChange({ ...config, form: { ...form, successTitle } })
          }
        />
        <WgTextField
          label="Success message"
          value={form.successMessage}
          multiline
          rows={3}
          onChange={(successMessage) =>
            onChange({ ...config, form: { ...form, successMessage } })
          }
        />
        <WgTextField
          label="Reset button label"
          value={form.resetLabel}
          onChange={(resetLabel) =>
            onChange({ ...config, form: { ...form, resetLabel } })
          }
        />
      </WgEditorSection>

      <WgEditorSection
        title="Closing CTA banner"
        visible={closing.visible}
        onVisibleChange={(visible) =>
          onChange({ ...config, closing: { ...closing, visible } })
        }
        lazyMount
      >
        <HeadingFields
          labelPrefix="Closing"
          heading={closing.heading}
          onChange={(heading) =>
            onChange({ ...config, closing: { ...closing, heading } })
          }
        />
        <WgLinkFieldEditor
          label="Primary CTA link"
          value={closing.primaryCta}
          showVisibilityToggle
          showNewTabToggle
          urlPlaceholder="/kindergarten-planner"
          onChange={(primaryCta) =>
            onChange({ ...config, closing: { ...closing, primaryCta } })
          }
        />
        <WgLinkFieldEditor
          label="Secondary CTA link"
          value={closing.secondaryCta}
          showVisibilityToggle
          showNewTabToggle
          urlPlaceholder="/contact-us"
          onChange={(secondaryCta) =>
            onChange({ ...config, closing: { ...closing, secondaryCta } })
          }
        />
        <WgMediaPickerField
          label="Closing image"
          value={closing.image}
          onChange={(image) =>
            onChange({ ...config, closing: { ...closing, image } })
          }
        />
      </WgEditorSection>
    </div>
  );
}

export default ContactEditor;
