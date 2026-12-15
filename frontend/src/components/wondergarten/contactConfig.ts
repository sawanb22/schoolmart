import { safeHref } from '@/lib/richtext-normalizer';
import {
  normalizeWgMedia,
  type WgLinkField,
  type WgMediaField,
} from './contracts';
import { isCleanNavigationPath, isDestinationPublished } from './headerConfig';

export const CONTACT_ROUTE = '/contact' as const;
export const CONTACT_SLUG = 'wondergarten-page-contact' as const;
export const CONTACT_FIELD = 'wondergartenContact' as const;

export const CONTACT_CHANNEL_TYPES = [
  'phone',
  'email',
  'whatsapp',
  'hours',
  'address',
  'link',
] as const;

export type WgContactChannelType = (typeof CONTACT_CHANNEL_TYPES)[number];

export const CONSULTATION_INTENTS = [
  'consultation',
  'quote',
  'demo',
  'contact',
] as const;

export type WgConsultationIntent = (typeof CONSULTATION_INTENTS)[number];

export interface WgContactHeading {
  eyebrow: string;
  title: string;
  subtitle: string;
  accentWord?: string;
}

export interface WgContactChannelItem {
  id: string;
  type: WgContactChannelType;
  label: string;
  value: string;
  description: string;
  href: string;
  openInNewTab?: boolean;
  visible: boolean;
}

export interface WgConsultationChoiceItem {
  id: string;
  title: string;
  description: string;
  intent: WgConsultationIntent;
  responseNote: string;
  visible: boolean;
}

export interface WgContactFormConfig {
  visible: boolean;
  heading: WgContactHeading;
  consultationFieldLabel: string;
  nameLabel: string;
  institutionLabel: string;
  emailLabel: string;
  phoneLabel: string;
  messageLabel: string;
  messagePlaceholder: string;
  consentLabel: string;
  submitLabel: string;
  submittingLabel: string;
  responseNote: string;
  successTitle: string;
  successMessage: string;
  resetLabel: string;
}

export interface WgContactClosingConfig {
  visible: boolean;
  heading: WgContactHeading;
  primaryCta: WgLinkField;
  secondaryCta: WgLinkField;
  image: WgMediaField;
}

export interface WgContactConfig {
  hero: {
    visible: boolean;
    heading: WgContactHeading;
    heroImage: WgMediaField;
  };
  channels: {
    visible: boolean;
    heading: WgContactHeading;
    emptyMessage: string;
    items: WgContactChannelItem[];
  };
  consultations: {
    visible: boolean;
    heading: WgContactHeading;
    emptyMessage: string;
    items: WgConsultationChoiceItem[];
  };
  form: WgContactFormConfig;
  closing: WgContactClosingConfig;
}

const CONTACT_HREF_RE = /^(mailto:[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}|tel:\+?[0-9() -]{5,24})$/i;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function pickString(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value.trim() : fallback;
}

function pickNonEmptyString(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : fallback;
}

function hasControlChars(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code < 0x20 || code === 0x7f) {
      return true;
    }
  }
  return false;
}

export function isCleanContactHref(rawHref: string): boolean {
  const trimmed = rawHref.trim();
  if (!trimmed || hasControlChars(trimmed)) {
    return false;
  }
  if (/\/p(?:\/|$)/i.test(trimmed)) {
    return false;
  }
  if (CONTACT_HREF_RE.test(trimmed)) {
    return true;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return safeHref(trimmed) !== null;
  }
  return isCleanNavigationPath(trimmed);
}

export function sanitizeContactHref(rawHref: unknown, fallback = ''): string {
  if (typeof rawHref !== 'string') {
    return fallback;
  }
  const trimmed = rawHref.trim();
  if (!trimmed) {
    return '';
  }
  if (/\/p(?:\/|$)/i.test(trimmed)) {
    return '';
  }
  if (CONTACT_HREF_RE.test(trimmed)) {
    return trimmed;
  }
  return isCleanContactHref(trimmed) ? (safeHref(trimmed) ?? '') : '';
}

export function isPublishedContactLink(
  rawHref: string,
  publishedPaths?: ReadonlySet<string>
): boolean {
  const trimmed = rawHref.trim();
  if (!isCleanContactHref(trimmed)) {
    return false;
  }
  if (CONTACT_HREF_RE.test(trimmed)) {
    return true;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return isDestinationPublished(trimmed, publishedPaths);
  }
  return isDestinationPublished(trimmed, publishedPaths);
}

function normalizeHeading(
  raw: unknown,
  fallback: WgContactHeading
): WgContactHeading {
  const source = isPlainObject(raw) ? raw : {};
  const accentWord =
    typeof source.accentWord === 'string'
      ? source.accentWord.trim()
      : fallback.accentWord;

  return {
    eyebrow: pickString(source.eyebrow, fallback.eyebrow),
    title: pickString(source.title, fallback.title),
    subtitle: pickString(source.subtitle, fallback.subtitle),
    ...(accentWord ? { accentWord } : {}),
  };
}

function normalizeLink(raw: unknown, fallback: WgLinkField): WgLinkField {
  const source = isPlainObject(raw) ? raw : {};
  const visible = typeof source.visible === 'boolean' ? source.visible : fallback.visible ?? true;
  const openInNewTab =
    typeof source.openInNewTab === 'boolean' ? source.openInNewTab : fallback.openInNewTab;

  return {
    label: pickString(source.label, fallback.label),
    href:
      source.href !== undefined
        ? sanitizeContactHref(source.href)
        : sanitizeContactHref(fallback.href),
    visible,
    ...(typeof openInNewTab === 'boolean' ? { openInNewTab } : {}),
  };
}

function normalizeChannelType(value: unknown, fallback: WgContactChannelType): WgContactChannelType {
  return typeof value === 'string' &&
    (CONTACT_CHANNEL_TYPES as readonly string[]).includes(value)
    ? (value as WgContactChannelType)
    : fallback;
}

function normalizeConsultationIntent(
  value: unknown,
  fallback: WgConsultationIntent
): WgConsultationIntent {
  return typeof value === 'string' &&
    (CONSULTATION_INTENTS as readonly string[]).includes(value)
    ? (value as WgConsultationIntent)
    : fallback;
}

function normalizeChannels(
  raw: unknown,
  fallback: WgContactChannelItem[]
): WgContactChannelItem[] {
  if (!Array.isArray(raw)) {
    return fallback.map((item) => ({ ...item }));
  }

  return raw
    .map((entry, index): WgContactChannelItem | null => {
      if (!isPlainObject(entry)) {
        return null;
      }
      const id = pickNonEmptyString(entry.id, `channel-${index + 1}`);
      return {
        id,
        type: normalizeChannelType(entry.type, 'link'),
        label: pickString(entry.label, ''),
        value: pickString(entry.value, ''),
        description: pickString(entry.description, ''),
        href: sanitizeContactHref(entry.href),
        openInNewTab: typeof entry.openInNewTab === 'boolean' ? entry.openInNewTab : false,
        visible: typeof entry.visible === 'boolean' ? entry.visible : true,
      };
    })
    .filter((item): item is WgContactChannelItem => item !== null);
}

function normalizeConsultations(
  raw: unknown,
  fallback: WgConsultationChoiceItem[]
): WgConsultationChoiceItem[] {
  if (!Array.isArray(raw)) {
    return fallback.map((item) => ({ ...item }));
  }

  return raw
    .map((entry, index): WgConsultationChoiceItem | null => {
      if (!isPlainObject(entry)) {
        return null;
      }
      const id = pickNonEmptyString(entry.id, `consultation-${index + 1}`);
      return {
        id,
        title: pickString(entry.title, ''),
        description: pickString(entry.description, ''),
        intent: normalizeConsultationIntent(entry.intent, 'consultation'),
        responseNote: pickString(entry.responseNote, ''),
        visible: typeof entry.visible === 'boolean' ? entry.visible : true,
      };
    })
    .filter((item): item is WgConsultationChoiceItem => item !== null);
}

export const DEFAULT_WG_CONTACT_CONFIG: WgContactConfig = {
  hero: {
    visible: true,
    heading: {
      eyebrow: 'Contact & Consultation',
      title: 'Speak With Our Kindergarten Specialists.',
      accentWord: 'Specialists',
      subtitle:
        'Plan a new preschool campus, refresh existing classrooms, or request ergonomic kindergarten furniture guidance directly from the Schoolmart team.',
    },
    heroImage: {
      src: '/images/wondergarten/home/room-wonder.jpg',
      alt: 'Sunlit Wondergarten classroom environment with child-scaled birchwood tables, open shelving, and learning zones',
      width: 1152,
      height: 864,
    },
  },
  channels: {
    visible: true,
    heading: {
      eyebrow: 'Direct Channels',
      title: 'Reach Our Early-Years Desk',
      subtitle:
        'Connect by phone, email, or WhatsApp during consultation hours, or send your brief using the enquiry form.',
    },
    emptyMessage: 'Direct contact channels will be updated soon. Please use the consultation form.',
    items: [
      {
        id: 'channel-phone',
        type: 'phone',
        label: 'Phone & Consultation Desk',
        value: '+91 99661 09191',
        description: 'Alternate coordination desk: +91 98660 91111',
        href: 'tel:+919966109191',
        openInNewTab: false,
        visible: true,
      },
      {
        id: 'channel-email',
        type: 'email',
        label: 'Email Our Planners',
        value: 'info@schoolmart.in',
        description: 'Support inquiries: support@schoolmart.in',
        href: 'mailto:info@schoolmart.in',
        openInNewTab: false,
        visible: true,
      },
      {
        id: 'channel-whatsapp',
        type: 'whatsapp',
        label: 'WhatsApp Assistance',
        value: 'Chat on WhatsApp (+91 99661 09191)',
        description: 'Direct quotation support and catalogue clarifications.',
        href: 'https://wa.me/919966109191?text=Hello%20SchoolMart%20team%2C%20I%20would%20like%20to%20discuss%20Wondergarten%20kindergarten%20solutions.',
        openInNewTab: true,
        visible: true,
      },
      {
        id: 'channel-hours',
        type: 'hours',
        label: 'Working Hours & Office',
        value: 'Mon – Fri: 9:00 AM – 6:00 PM',
        description: 'Saturday: 10:00 AM – 4:00 PM · SchoolMart Head Office, Hyderabad, Telangana, India',
        href: '',
        openInNewTab: false,
        visible: true,
      },
    ],
  },
  consultations: {
    visible: true,
    heading: {
      eyebrow: 'Consultation Choices',
      title: 'What Are You Planning?',
      subtitle: 'Select the option that best matches your early-years requirement.',
    },
    emptyMessage: 'Share your general kindergarten enquiry below.',
    items: [
      {
        id: 'new-setup',
        title: 'New Kindergarten Setup',
        description:
          'Turnkey planning from space assessment and room zoning through furniture and installation.',
        intent: 'consultation',
        responseNote: 'Recommended for new preschool campuses and pre-primary wings.',
        visible: true,
      },
      {
        id: 'design-planning',
        title: 'Design & Classroom Layouts',
        description:
          'Curriculum-aligned floor plans, learning zones, and 3D spatial visualisations.',
        intent: 'consultation',
        responseNote: 'Share room count or floor area in your notes for tailored advice.',
        visible: true,
      },
      {
        id: 'furniture-resources',
        title: 'Furniture & Learning Kits',
        description:
          'Height-graded seating, low open storage, reading nooks, Montessori, and STEM materials.',
        intent: 'quote',
        responseNote: 'Ideal for product specifications and age-wise classroom outfitting.',
        visible: true,
      },
      {
        id: 'tech-play',
        title: 'Interactive Tech & Play Zones',
        description:
          'Interactive learning panels, sensory rooms, and safe indoor or outdoor play setups.',
        intent: 'demo',
        responseNote: 'Includes guidance on age suitability and classroom integration.',
        visible: true,
      },
    ],
  },
  form: {
    visible: true,
    heading: {
      eyebrow: 'Enquiry Form',
      title: 'Send Your Consultation Brief',
      subtitle:
        'All fields marked required help our specialists prepare accurate room, furniture, or setup guidance.',
    },
    consultationFieldLabel: 'Consultation focus',
    nameLabel: 'Your full name',
    institutionLabel: 'School or institution name (optional)',
    emailLabel: 'Email address',
    phoneLabel: 'Phone number',
    messageLabel: 'Project or enquiry details',
    messagePlaceholder:
      'Share age groups (2–6 years), number of classrooms, target location, or questions...',
    consentLabel:
      'I agree to Schoolmart contacting me regarding my Wondergarten consultation request.',
    submitLabel: 'Send Consultation Request',
    submittingLabel: 'Sending Consultation Request…',
    responseNote:
      'Enquiries are submitted with your Wondergarten page context so our planning team can respond directly.',
    successTitle: 'Consultation Request Sent',
    successMessage:
      'Thank you for reaching out to Wondergarten. Our early-years planning team will get back to you during consultation hours.',
    resetLabel: 'Send another enquiry',
  },
  closing: {
    visible: true,
    heading: {
      eyebrow: 'Next Steps',
      title: 'Ready to Map Out Your Classrooms?',
      subtitle:
        'Generate a structured room and capacity brief in the Kindergarten Planner, or use the main Schoolmart institutional contact desk.',
    },
    primaryCta: {
      label: 'Open Kindergarten Planner',
      href: '/kindergarten-planner',
      visible: true,
    },
    secondaryCta: {
      label: 'Schoolmart General Contact',
      href: '/contact-us',
      visible: true,
    },
    image: {
      src: '/images/wondergarten/home/closing-consultation.jpg',
      alt: 'Warm birchwood kindergarten chair in a bright early-years learning room',
      width: 960,
      height: 720,
    },
  },
};

export function extractContactValue(pageData: unknown, override?: unknown): unknown {
  if (override !== undefined) {
    return override;
  }
  if (isPlainObject(pageData) && CONTACT_FIELD in pageData) {
    return pageData[CONTACT_FIELD];
  }
  return undefined;
}

export function contactConfig(raw?: unknown): WgContactConfig {
  const source = isPlainObject(raw) ? raw : {};
  const rawHero = isPlainObject(source.hero) ? source.hero : {};
  const rawChannels = isPlainObject(source.channels) ? source.channels : {};
  const rawConsultations = isPlainObject(source.consultations) ? source.consultations : {};
  const rawForm = isPlainObject(source.form) ? source.form : {};
  const rawClosing = isPlainObject(source.closing) ? source.closing : {};

  return {
    hero: {
      visible:
        typeof rawHero.visible === 'boolean'
          ? rawHero.visible
          : DEFAULT_WG_CONTACT_CONFIG.hero.visible,
      heading: normalizeHeading(rawHero.heading, DEFAULT_WG_CONTACT_CONFIG.hero.heading),
      heroImage:
        rawHero.heroImage !== undefined
          ? normalizeWgMedia(rawHero.heroImage)
          : { ...DEFAULT_WG_CONTACT_CONFIG.hero.heroImage },
    },
    channels: {
      visible:
        typeof rawChannels.visible === 'boolean'
          ? rawChannels.visible
          : DEFAULT_WG_CONTACT_CONFIG.channels.visible,
      heading: normalizeHeading(
        rawChannels.heading,
        DEFAULT_WG_CONTACT_CONFIG.channels.heading
      ),
      emptyMessage: pickString(
        rawChannels.emptyMessage,
        DEFAULT_WG_CONTACT_CONFIG.channels.emptyMessage
      ),
      items: normalizeChannels(
        rawChannels.items,
        DEFAULT_WG_CONTACT_CONFIG.channels.items
      ),
    },
    consultations: {
      visible:
        typeof rawConsultations.visible === 'boolean'
          ? rawConsultations.visible
          : DEFAULT_WG_CONTACT_CONFIG.consultations.visible,
      heading: normalizeHeading(
        rawConsultations.heading,
        DEFAULT_WG_CONTACT_CONFIG.consultations.heading
      ),
      emptyMessage: pickString(
        rawConsultations.emptyMessage,
        DEFAULT_WG_CONTACT_CONFIG.consultations.emptyMessage
      ),
      items: normalizeConsultations(
        rawConsultations.items,
        DEFAULT_WG_CONTACT_CONFIG.consultations.items
      ),
    },
    form: {
      visible:
        typeof rawForm.visible === 'boolean'
          ? rawForm.visible
          : DEFAULT_WG_CONTACT_CONFIG.form.visible,
      heading: normalizeHeading(rawForm.heading, DEFAULT_WG_CONTACT_CONFIG.form.heading),
      consultationFieldLabel: pickNonEmptyString(
        rawForm.consultationFieldLabel,
        DEFAULT_WG_CONTACT_CONFIG.form.consultationFieldLabel
      ),
      nameLabel: pickNonEmptyString(rawForm.nameLabel, DEFAULT_WG_CONTACT_CONFIG.form.nameLabel),
      institutionLabel: pickNonEmptyString(
        rawForm.institutionLabel,
        DEFAULT_WG_CONTACT_CONFIG.form.institutionLabel
      ),
      emailLabel: pickNonEmptyString(
        rawForm.emailLabel,
        DEFAULT_WG_CONTACT_CONFIG.form.emailLabel
      ),
      phoneLabel: pickNonEmptyString(
        rawForm.phoneLabel,
        DEFAULT_WG_CONTACT_CONFIG.form.phoneLabel
      ),
      messageLabel: pickNonEmptyString(
        rawForm.messageLabel,
        DEFAULT_WG_CONTACT_CONFIG.form.messageLabel
      ),
      messagePlaceholder: pickString(
        rawForm.messagePlaceholder,
        DEFAULT_WG_CONTACT_CONFIG.form.messagePlaceholder
      ),
      consentLabel: pickNonEmptyString(
        rawForm.consentLabel,
        DEFAULT_WG_CONTACT_CONFIG.form.consentLabel
      ),
      submitLabel: pickNonEmptyString(
        rawForm.submitLabel,
        DEFAULT_WG_CONTACT_CONFIG.form.submitLabel
      ),
      submittingLabel: pickNonEmptyString(
        rawForm.submittingLabel,
        DEFAULT_WG_CONTACT_CONFIG.form.submittingLabel
      ),
      responseNote: pickString(
        rawForm.responseNote,
        DEFAULT_WG_CONTACT_CONFIG.form.responseNote
      ),
      successTitle: pickNonEmptyString(
        rawForm.successTitle,
        DEFAULT_WG_CONTACT_CONFIG.form.successTitle
      ),
      successMessage: pickNonEmptyString(
        rawForm.successMessage,
        DEFAULT_WG_CONTACT_CONFIG.form.successMessage
      ),
      resetLabel: pickNonEmptyString(
        rawForm.resetLabel,
        DEFAULT_WG_CONTACT_CONFIG.form.resetLabel
      ),
    },
    closing: {
      visible:
        typeof rawClosing.visible === 'boolean'
          ? rawClosing.visible
          : DEFAULT_WG_CONTACT_CONFIG.closing.visible,
      heading: normalizeHeading(
        rawClosing.heading,
        DEFAULT_WG_CONTACT_CONFIG.closing.heading
      ),
      primaryCta: normalizeLink(
        rawClosing.primaryCta,
        DEFAULT_WG_CONTACT_CONFIG.closing.primaryCta
      ),
      secondaryCta: normalizeLink(
        rawClosing.secondaryCta,
        DEFAULT_WG_CONTACT_CONFIG.closing.secondaryCta
      ),
      image:
        rawClosing.image !== undefined
          ? normalizeWgMedia(rawClosing.image)
          : { ...DEFAULT_WG_CONTACT_CONFIG.closing.image },
    },
  };
}
