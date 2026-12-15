import { validBrochureSlug } from '@/lib/brochure-handoff';
import {
  normalizeWgHeading,
  normalizeWgLink,
  normalizeWgMedia,
  type WgHeadingBlock,
  type WgLinkField,
  type WgMediaField,
} from './contracts';
import { isCleanNavigationPath } from './headerConfig';

export const RESOURCES_ROUTE = '/resources';
export const RESOURCES_SLUG = 'wondergarten-page-resources';
export const RESOURCES_FIELD = 'wondergartenResources';

export interface WgResourceGuideItem {
  id: string;
  title: string;
  summary: string;
  audience: string;
  href: string;
  brochureSlug: string;
  visible: boolean;
}

export interface WgResourceFaqItem {
  id: string;
  question: string;
  answer: string;
  visible: boolean;
}

export interface WgResourceDownloadItem {
  id: string;
  title: string;
  description: string;
  categoryTag: string;
  brochureSlug: string;
  visible: boolean;
}

export interface ResourcesConfig {
  hero: {
    visible: boolean;
    heading: WgHeadingBlock;
    heroImage: WgMediaField;
    primaryCta: WgLinkField;
    secondaryCta: WgLinkField;
  };
  guides: {
    visible: boolean;
    heading: WgHeadingBlock;
    emptyMessage: string;
    unavailableLabel: string;
    items: WgResourceGuideItem[];
  };
  faqs: {
    visible: boolean;
    heading: WgHeadingBlock;
    emptyMessage: string;
    items: WgResourceFaqItem[];
  };
  downloads: {
    visible: boolean;
    heading: WgHeadingBlock;
    note: string;
    signedOutNote: string;
    emptyMessage: string;
    unavailableLabel: string;
    items: WgResourceDownloadItem[];
  };
  closingCta: {
    visible: boolean;
    heading: WgHeadingBlock;
    primaryCta: WgLinkField;
    secondaryCta: WgLinkField;
    image: WgMediaField;
  };
}

export type WgResourceAction =
  | { kind: 'handoff'; slug: string }
  | { kind: 'link'; href: string }
  | { kind: 'unavailable' };

export const DEFAULT_RESOURCES_CONFIG: ResourcesConfig = {
  hero: {
    visible: true,
    heading: {
      eyebrow: 'Planning Library',
      title: 'Resources & Guides for Early-Years Spaces.',
      accentWord: 'Early-Years Spaces',
      subtitle:
        'Practical planning guides, clear answers and downloadable brochures for kindergarten teams. Every guide opens from the main Schoolmart catalogue after sign-in.',
    },
    heroImage: {
      src: '/images/wondergarten/home/room-discovery.jpg',
      alt: 'Bright kindergarten discovery space with child-height wooden shelves and tactile learning materials',
      width: 1152,
      height: 864,
    },
    primaryCta: {
      label: 'Browse Guides',
      href: '#resource-guides',
      visible: true,
    },
    secondaryCta: {
      label: 'Go to Downloads',
      href: '#resource-downloads',
      visible: true,
    },
  },
  guides: {
    visible: true,
    heading: {
      eyebrow: 'Grouped Planning Guidance',
      title: 'Guides for Classroom, Furniture and Care Teams.',
      accentWord: 'Classroom, Furniture and Care',
      subtitle:
        'Each guide groups practical checklists and specification notes for one planning responsibility.',
    },
    emptyMessage: 'Planning guides are being updated. Check back soon.',
    unavailableLabel: 'Currently unavailable',
    items: [
      {
        id: 'guide-classroom-planning',
        title: 'Classroom Planning Checklist',
        summary:
          'A room-by-room checklist covering circulation, storage, rest zones and supervised activity areas.',
        audience: 'Directors & Owners',
        href: '',
        brochureSlug: 'wondergarten-classroom-planning-checklist',
        visible: true,
      },
      {
        id: 'guide-furniture',
        title: 'Early-Years Furniture Guide',
        summary:
          'How child-scaled tables, open shelving and soft seating support independent access and tidy transitions.',
        audience: 'Furniture Teams',
        href: '',
        brochureSlug: 'wondergarten-furniture-guide',
        visible: true,
      },
      {
        id: 'guide-sensory',
        title: 'Sensory Play Essentials',
        summary:
          'An overview of tactile, auditory and movement materials for calm, focused classroom routines.',
        audience: 'Teachers',
        href: '',
        brochureSlug: 'wondergarten-sensory-play-essentials',
        visible: true,
      },
      {
        id: 'guide-safety',
        title: 'Safety & Care Sheet',
        summary:
          'Routine checks for fixed furniture, edge protection, shared play equipment and daily storage.',
        audience: 'Operations',
        href: '',
        brochureSlug: 'wondergarten-safety-care-sheet',
        visible: true,
      },
    ],
  },
  faqs: {
    visible: true,
    heading: {
      eyebrow: 'Practical Questions',
      title: 'Frequently Asked Questions.',
      accentWord: 'Questions',
      subtitle:
        'Short answers about access, downloads and how Wondergarten guides are maintained.',
    },
    emptyMessage: 'Answers are being updated. Please check back soon.',
    items: [
      {
        id: 'faq-account',
        question: 'Do I need an account to download a guide?',
        answer:
          'Yes. Guides are hosted in the main Schoolmart catalogue. Choose a guide, sign in or create a free account, and Schoolmart returns you to the selected brochure.',
        visible: true,
      },
      {
        id: 'faq-where',
        question: 'Where do the download buttons take me?',
        answer:
          'Each download button opens the matching brochure in the Schoolmart catalogue on the main site. This page never serves files directly.',
        visible: true,
      },
      {
        id: 'faq-share',
        question: 'Can I share a guide with a colleague?',
        answer:
          'Yes. Share this page or the selected catalogue link. Access to each brochure still follows the Schoolmart account rules.',
        visible: true,
      },
      {
        id: 'faq-current',
        question: 'How current is the guidance?',
        answer:
          'Guides are reviewed alongside each catalogue release, and the published date appears on the brochure itself.',
        visible: true,
      },
    ],
  },
  downloads: {
    visible: true,
    heading: {
      eyebrow: 'Downloadable Brochures',
      title: 'Take the Guides With You.',
      accentWord: 'Guides',
      subtitle:
        'Brochures open from the main Schoolmart catalogue, where access and download history are handled by your existing account.',
    },
    note: 'Downloads open in the main Schoolmart catalogue. Follow the prompt to resume the selected brochure.',
    signedOutNote:
      'You are signed out. Schoolmart will ask you to log in, then bring you back to the brochure you chose.',
    emptyMessage: 'No downloadable brochures are available yet.',
    unavailableLabel: 'Currently unavailable',
    items: [
      {
        id: 'download-planning',
        title: 'Wondergarten Classroom Planning Checklist',
        description: 'Room-by-room checks for directors and campus planners.',
        categoryTag: 'Planning',
        brochureSlug: 'wondergarten-classroom-planning-checklist',
        visible: true,
      },
      {
        id: 'download-furniture',
        title: 'Early-Years Furniture Guide',
        description: 'Material, scale and storage notes for furniture teams.',
        categoryTag: 'Furniture',
        brochureSlug: 'wondergarten-furniture-guide',
        visible: true,
      },
      {
        id: 'download-safety',
        title: 'Safety & Care Sheet',
        description: 'Routine inspection reminders for operations teams.',
        categoryTag: 'Operations',
        brochureSlug: 'wondergarten-safety-care-sheet',
        visible: true,
      },
    ],
  },
  closingCta: {
    visible: true,
    heading: {
      eyebrow: 'Campus Support',
      title: 'Need a Resource Pack for Your Preschool?',
      accentWord: 'Resource Pack',
      subtitle:
        'Tell us your classroom count and age groups, and we will point your team to the right guides and matching furniture.',
    },
    primaryCta: {
      label: 'Request Resource Advice',
      href: '/request-quote',
      visible: true,
    },
    secondaryCta: {
      label: 'Browse Furniture Catalogue',
      href: '/furniture',
      visible: true,
    },
    image: {
      src: '/images/wondergarten/home/closing-consultation.jpg',
      alt: 'Handcrafted wooden early-learning table and chair set ready for school planning',
      width: 1152,
      height: 864,
    },
  },
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function pickString(raw: unknown, fallback = ''): string {
  return typeof raw === 'string' ? raw : fallback;
}

function pickNonEmpty(raw: unknown, fallback: string): string {
  return typeof raw === 'string' && raw.trim().length > 0 ? raw.trim() : fallback;
}

/**
 * Guides may link to a clean public path or an in-page anchor. Direct file
 * URLs, protected uploads, legacy `/p/` paths and external origins are rejected.
 */
export function isCleanGuideHref(raw: unknown): boolean {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith('//')) return false;
  if (/^#[a-z0-9_-]+$/i.test(trimmed)) return true;
  if (!trimmed.startsWith('/')) return false;
  if (/^\/p(?:[/?#]|$)/i.test(trimmed)) return false;
  if (/\.(?:pdf|docx?|xlsx?|pptx?|zip|rar|7z|csv)(?:[?#]|$)/i.test(trimmed)) return false;
  if (/\/(?:uploads|private)(?:\/|$)/i.test(trimmed)) return false;
  return isCleanNavigationPath(trimmed);
}

function isCleanFragmentOrNavigationHref(rawHref: unknown): boolean {
  if (typeof rawHref !== 'string') return false;
  const trimmed = rawHref.trim();
  if (/^#[a-z0-9_-]+$/i.test(trimmed)) return true;
  return isCleanNavigationPath(rawHref);
}

function sanitizeCta(raw: unknown, fallback: WgLinkField): WgLinkField {
  const normalized = normalizeWgLink(raw, fallback);
  if (normalized.href && !isCleanFragmentOrNavigationHref(normalized.href)) {
    return { ...normalized, href: '' };
  }
  return normalized;
}

function normalizeGuideItems(raw: unknown): WgResourceGuideItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((entry, index) => {
    const obj = isPlainObject(entry) ? entry : {};
    return {
      id: pickNonEmpty(obj.id, `guide-${index + 1}`),
      title: pickString(obj.title, ''),
      summary: pickString(obj.summary, ''),
      audience: pickString(obj.audience, ''),
      href: isCleanGuideHref(obj.href) ? (obj.href as string).trim() : '',
      brochureSlug: validBrochureSlug(obj.brochureSlug) ?? '',
      visible: obj.visible !== false,
    };
  });
}

function normalizeFaqItems(raw: unknown): WgResourceFaqItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((entry, index) => {
    const obj = isPlainObject(entry) ? entry : {};
    return {
      id: pickNonEmpty(obj.id, `faq-${index + 1}`),
      question: pickString(obj.question, ''),
      answer: pickString(obj.answer, ''),
      visible: obj.visible !== false,
    };
  });
}

function normalizeDownloadItems(raw: unknown): WgResourceDownloadItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((entry, index) => {
    const obj = isPlainObject(entry) ? entry : {};
    return {
      id: pickNonEmpty(obj.id, `download-${index + 1}`),
      title: pickString(obj.title, ''),
      description: pickString(obj.description, ''),
      categoryTag: pickString(obj.categoryTag, ''),
      brochureSlug: validBrochureSlug(obj.brochureSlug) ?? '',
      visible: obj.visible !== false,
    };
  });
}

function listOrDefault<T>(raw: unknown, fallback: T[], normalize: (value: unknown) => T[]): T[] {
  if (raw === undefined) return fallback.map((item) => ({ ...item }));
  return normalize(raw);
}

/** Supports passing either the raw `wondergartenResources` value or the outer `pageData`. */
export function extractResourcesValue(input: unknown): unknown {
  if (!isPlainObject(input)) {
    return input;
  }
  if (isPlainObject(input[RESOURCES_FIELD])) {
    return input[RESOURCES_FIELD];
  }
  if (isPlainObject(input.pageData)) {
    const pageData = input.pageData;
    return isPlainObject(pageData[RESOURCES_FIELD]) ? pageData[RESOURCES_FIELD] : pageData;
  }
  return input;
}

export function resourcesConfig(value: unknown): ResourcesConfig {
  const data = isPlainObject(extractResourcesValue(value))
    ? (extractResourcesValue(value) as Record<string, unknown>)
    : {};

  const rawHero = isPlainObject(data.hero) ? data.hero : {};
  const rawGuides = isPlainObject(data.guides) ? data.guides : {};
  const rawFaqs = isPlainObject(data.faqs) ? data.faqs : {};
  const rawDownloads = isPlainObject(data.downloads) ? data.downloads : {};
  const rawClosing = isPlainObject(data.closingCta) ? data.closingCta : {};

  return {
    hero: {
      visible: rawHero.visible !== false,
      heading: normalizeWgHeading(rawHero.heading, DEFAULT_RESOURCES_CONFIG.hero.heading),
      heroImage: normalizeWgMedia(
        rawHero.heroImage,
        DEFAULT_RESOURCES_CONFIG.hero.heroImage
      ),
      primaryCta: sanitizeCta(
        rawHero.primaryCta,
        DEFAULT_RESOURCES_CONFIG.hero.primaryCta
      ),
      secondaryCta: sanitizeCta(
        rawHero.secondaryCta,
        DEFAULT_RESOURCES_CONFIG.hero.secondaryCta
      ),
    },
    guides: {
      visible: rawGuides.visible !== false,
      heading: normalizeWgHeading(rawGuides.heading, DEFAULT_RESOURCES_CONFIG.guides.heading),
      emptyMessage: pickNonEmpty(
        rawGuides.emptyMessage,
        DEFAULT_RESOURCES_CONFIG.guides.emptyMessage
      ),
      unavailableLabel: pickNonEmpty(
        rawGuides.unavailableLabel,
        DEFAULT_RESOURCES_CONFIG.guides.unavailableLabel
      ),
      items: listOrDefault(
        rawGuides.items,
        DEFAULT_RESOURCES_CONFIG.guides.items,
        normalizeGuideItems
      ),
    },
    faqs: {
      visible: rawFaqs.visible !== false,
      heading: normalizeWgHeading(rawFaqs.heading, DEFAULT_RESOURCES_CONFIG.faqs.heading),
      emptyMessage: pickNonEmpty(
        rawFaqs.emptyMessage,
        DEFAULT_RESOURCES_CONFIG.faqs.emptyMessage
      ),
      items: listOrDefault(rawFaqs.items, DEFAULT_RESOURCES_CONFIG.faqs.items, normalizeFaqItems),
    },
    downloads: {
      visible: rawDownloads.visible !== false,
      heading: normalizeWgHeading(
        rawDownloads.heading,
        DEFAULT_RESOURCES_CONFIG.downloads.heading
      ),
      note: pickString(rawDownloads.note, DEFAULT_RESOURCES_CONFIG.downloads.note),
      signedOutNote: pickString(
        rawDownloads.signedOutNote,
        DEFAULT_RESOURCES_CONFIG.downloads.signedOutNote
      ),
      emptyMessage: pickNonEmpty(
        rawDownloads.emptyMessage,
        DEFAULT_RESOURCES_CONFIG.downloads.emptyMessage
      ),
      unavailableLabel: pickNonEmpty(
        rawDownloads.unavailableLabel,
        DEFAULT_RESOURCES_CONFIG.downloads.unavailableLabel
      ),
      items: listOrDefault(
        rawDownloads.items,
        DEFAULT_RESOURCES_CONFIG.downloads.items,
        normalizeDownloadItems
      ),
    },
    closingCta: {
      visible: rawClosing.visible !== false,
      heading: normalizeWgHeading(
        rawClosing.heading,
        DEFAULT_RESOURCES_CONFIG.closingCta.heading
      ),
      primaryCta: sanitizeCta(
        rawClosing.primaryCta,
        DEFAULT_RESOURCES_CONFIG.closingCta.primaryCta
      ),
      secondaryCta: sanitizeCta(
        rawClosing.secondaryCta,
        DEFAULT_RESOURCES_CONFIG.closingCta.secondaryCta
      ),
      image: normalizeWgMedia(
        rawClosing.image,
        DEFAULT_RESOURCES_CONFIG.closingCta.image
      ),
    },
  };
}

export function resolveGuideAction(item: WgResourceGuideItem): WgResourceAction {
  const slug = validBrochureSlug(item.brochureSlug);
  if (slug) {
    return { kind: 'handoff', slug };
  }
  if (item.href && isCleanGuideHref(item.href)) {
    return { kind: 'link', href: item.href.trim() };
  }
  return { kind: 'unavailable' };
}

export function resolveDownloadAction(item: WgResourceDownloadItem): WgResourceAction {
  const slug = validBrochureSlug(item.brochureSlug);
  return slug ? { kind: 'handoff', slug } : { kind: 'unavailable' };
}
