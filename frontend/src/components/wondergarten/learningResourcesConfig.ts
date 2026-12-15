import { mainProductUrl, type CatalogueProduct } from '@/hooks/useWondergartenCatalogue';
import {
  normalizeWgHeading,
  normalizeWgLink,
  normalizeWgMedia,
  type WgHeadingBlock,
  type WgLinkField,
  type WgMediaField,
} from './contracts';
import { isCleanNavigationPath, isDestinationPublished } from './headerConfig';
import type { BrochureItem } from './WondergartenCards';
import type { WgTone } from './tokens';
import type { WgIconKey } from './WondergartenMedia';

export const LEARNING_RESOURCES_ROUTE = '/learning-resources';
export const LEARNING_RESOURCES_SLUG = 'wondergarten-page-learning-resources';
export const LEARNING_RESOURCES_FIELD = 'wondergartenLearningResources';

export const LEARNING_RESOURCE_GROUP_KEYS = [
  'montessori',
  'stem',
  'sensory',
  'activity',
] as const;

export type WgLearningResourceGroupKey = (typeof LEARNING_RESOURCE_GROUP_KEYS)[number];

export interface WgLearningOutcomeItem {
  id: string;
  title: string;
  description: string;
  visible?: boolean;
}

export interface WgLearningResourceProductRef {
  id: string;
  slug: string;
  fallbackLabel?: string;
  note?: string;
  visible?: boolean;
}

export interface WgLearningResourceGroup {
  id: string;
  key: WgLearningResourceGroupKey | string;
  eyebrow: string;
  title: string;
  summary: string;
  ageRange: string;
  icon: WgIconKey;
  tone: WgTone;
  media: WgMediaField;
  outcomes: WgLearningOutcomeItem[];
  productRefs: WgLearningResourceProductRef[];
  visible: boolean;
}

export interface WgDownloadableResourceItem extends BrochureItem {
  categoryTag?: string;
  description?: string;
}

export interface LearningResourcesConfig {
  hero: {
    visible: boolean;
    heading: WgHeadingBlock;
    heroImage: WgMediaField;
    primaryCta: WgLinkField;
    secondaryCta: WgLinkField;
  };
  groupsHeading: WgHeadingBlock;
  groups: WgLearningResourceGroup[];
  missingProductLabel: string;
  missingProductMessage: string;
  emptyInventoryMessage: string;
  emptyGroupsMessage: string;
  downloadableSection: {
    visible: boolean;
    heading: WgHeadingBlock;
    note: string;
    emptyMessage: string;
    items: WgDownloadableResourceItem[];
  };
  closingCta: {
    visible: boolean;
    heading: WgHeadingBlock;
    primaryCta: WgLinkField;
    secondaryCta: WgLinkField;
    image: WgMediaField;
  };
}

export interface ResolvedProductReference {
  ref: WgLearningResourceProductRef;
  status: 'available' | 'missing';
  product?: CatalogueProduct;
  href: string | null;
  displayName: string;
  specs: {
    code?: string;
    ageGroup?: string;
    material?: string;
  };
}

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const VALID_ICONS = new Set<WgIconKey>([
  'architecture',
  'environment',
  'furniture',
  'resources',
  'tech',
  'play',
  'safety',
  'setup',
  'creative',
  'reading',
  'discovery',
  'plan',
  'design',
  'install',
  'curriculum',
  'age',
  'award',
  'check',
]);
const VALID_TONES = new Set<WgTone>(['sun', 'sky', 'mint', 'lavender', 'navy', 'surface']);

export const DEFAULT_LEARNING_RESOURCES_CONFIG: LearningResourcesConfig = {
  hero: {
    visible: true,
    heading: {
      eyebrow: 'Curriculum-Aligned Materials',
      title: 'Hands-On Learning Resources for Early Curiosity.',
      accentWord: 'Early Curiosity',
      subtitle:
        'Montessori manipulatives, STEM discovery kits, sensory tools, and open-ended activity sets grouped cleanly around classroom learning outcomes.',
    },
    heroImage: {
      src: '/images/wondergarten/home/room-discovery.jpg',
      alt: 'Bright kindergarten discovery space with child-height wooden shelves and tactile learning materials',
      width: 1152,
      height: 864,
    },
    primaryCta: {
      label: 'Explore Material Groups',
      href: '#learning-resources-content',
      visible: true,
    },
    secondaryCta: {
      label: 'Download Resource Guides',
      href: '#downloadable-resources',
      visible: true,
    },
  },
  groupsHeading: {
    eyebrow: 'Grouped by Pedagogy & Play',
    title: 'Four Core Learning Material Disciplines.',
    accentWord: 'Disciplines',
    subtitle:
      'Switch between material groups to review intended developmental outcomes alongside linked Schoolmart inventory items.',
  },
  groups: [
    {
      id: 'group-montessori',
      key: 'montessori',
      eyebrow: 'Practical Life & Numeracy',
      title: 'Montessori Materials',
      summary:
        'Precision wooden manipulatives, self-correcting trays, sandpaper letter boards, and bead chains that invite independent concentration and order.',
      ageRange: '2.5–6 Years',
      icon: 'resources',
      tone: 'lavender',
      media: {
        src: '/images/wondergarten/home/room-wonder.jpg',
        alt: 'Montessori classroom display with low beech shelves and wooden sorting trays',
        width: 1152,
        height: 864,
      },
      outcomes: [
        {
          id: 'out-mont-focus',
          title: 'Self-Directed Concentration',
          description:
            'Control-of-error materials support sustained attention spans and independent work cycles.',
          visible: true,
        },
        {
          id: 'out-mont-motor',
          title: 'Fine Motor & Pre-Writing',
          description:
            'Pincer-grip knobbed cylinders and tactile letter traces strengthen pencil readiness.',
          visible: true,
        },
        {
          id: 'out-mont-math',
          title: 'Concrete Numeracy',
          description:
            'Unit rods, sorting bowls, and golden bead sequences ground early arithmetic in touch.',
          visible: true,
        },
      ],
      productRefs: [],
      visible: true,
    },
    {
      id: 'group-stem',
      key: 'stem',
      eyebrow: 'Early Science & Inquiry',
      title: 'STEM & Discovery Kits',
      summary:
        'Open-ended construction planks, observation magnifiers, balance scales, and ramp systems built for collaborative investigation and cause-and-effect testing.',
      ageRange: '3–6 Years',
      icon: 'discovery',
      tone: 'sky',
      media: {
        src: '/images/wondergarten/home/room-maker-space.jpg',
        alt: 'Kindergarten maker bench arranged with timber building kits and observation tools',
        width: 1152,
        height: 864,
      },
      outcomes: [
        {
          id: 'out-stem-inquiry',
          title: 'Scientific Observation',
          description:
            'Children compare weight, symmetry, buoyancy, and motion using structured inquiry prompts.',
          visible: true,
        },
        {
          id: 'out-stem-spatial',
          title: 'Spatial & Structural Thinking',
          description:
            'Modular geometric blocks encourage pattern recognition, planning, and bridge engineering.',
          visible: true,
        },
        {
          id: 'out-stem-collab',
          title: 'Peer Problem Solving',
          description:
            'Shared tabletop challenges foster questioning, prediction, and cooperative testing.',
          visible: true,
        },
      ],
      productRefs: [],
      visible: true,
    },
    {
      id: 'group-sensory',
      key: 'sensory',
      eyebrow: 'Tactile & Calm Regulation',
      title: 'Sensory & Tactile Tools',
      summary:
        'Natural wood texture paths, light-filtering loose parts, quiet regulation corners, and acoustic sound cylinders tailored for neuro-inclusive early learning.',
      ageRange: '2–5 Years',
      icon: 'play',
      tone: 'mint',
      media: {
        src: '/images/wondergarten/home/room-sensorial.jpg',
        alt: 'Calm sensorial classroom corner with warm soft seating and tactile sorting baskets',
        width: 1152,
        height: 864,
      },
      outcomes: [
        {
          id: 'out-sens-focus',
          title: 'Sensory Regulation & Calm',
          description:
            'Warm timber surfaces and muted tonal sorting help learners transition smoothly between activities.',
          visible: true,
        },
        {
          id: 'out-sens-balance',
          title: 'Body & Balance Awareness',
          description:
            'Stepping boards and textured mats develop proprioception and confident spatial movement.',
          visible: true,
        },
        {
          id: 'out-sens-vocab',
          title: 'Comparative Perception',
          description:
            'Contrasting weights, sounds, and grains expand descriptive early language skills.',
          visible: true,
        },
      ],
      productRefs: [],
      visible: true,
    },
    {
      id: 'group-activity',
      key: 'activity',
      eyebrow: 'Expressive Arts & Fine Motor',
      title: 'Activity & Expressive Sets',
      summary:
        'Low-mess easel stations, storytelling puppet stages, pegboard lacing trays, and dramatic play props that turn daily themes into shared creativity.',
      ageRange: '2.5–6 Years',
      icon: 'creative',
      tone: 'sun',
      media: {
        src: '/images/wondergarten/home/room-art-studio.jpg',
        alt: 'Kindergarten art and activity studio with wooden supply cubbies and low craft tables',
        width: 1152,
        height: 864,
      },
      outcomes: [
        {
          id: 'out-act-expression',
          title: 'Creative Narrative Play',
          description:
            'Open-ended studio trays invite storytelling, role-play, and visual self-expression.',
          visible: true,
        },
        {
          id: 'out-act-dexterity',
          title: 'Bilateral Coordination',
          description:
            'Threading beads, sculpting boards, and brush holders strengthen everyday hand control.',
          visible: true,
        },
        {
          id: 'out-act-social',
          title: 'Social Empathy & Rituals',
          description:
            'Small-group activity tables encourage sharing materials and caring for the classroom.',
          visible: true,
        },
      ],
      productRefs: [],
      visible: true,
    },
  ],
  missingProductLabel: 'Product currently unavailable',
  missingProductMessage:
    'This linked inventory item is unpublished or no longer active in the current catalogue.',
  emptyInventoryMessage: 'No linked inventory items are configured for this material group yet.',
  emptyGroupsMessage:
    'No learning resource groups are currently published. Enable a group in the CMS editor or browse the furniture catalogue.',
  downloadableSection: {
    visible: true,
    heading: {
      eyebrow: 'Separate Downloadable Guides',
      title: 'Curriculum & Specification Downloads.',
      accentWord: 'Downloads',
      subtitle:
        'PDF planning checklists, age-stage resource sheets, and safety care guides kept separate from classroom material inventory.',
    },
    note: 'Resource PDFs require a signed-in Schoolmart account before downloading.',
    emptyMessage: 'No downloadable learning resource guides are published yet.',
    items: [],
  },
  closingCta: {
    visible: true,
    heading: {
      eyebrow: 'Tailored Kit Selection',
      title: 'Need a Custom Learning Resource List for Your Preschool?',
      accentWord: 'Learning Resource List',
      subtitle:
        'Share your classroom count and age groups to receive a room-by-room kit recommendation paired with matching furniture.',
    },
    primaryCta: {
      label: 'Request Resource Quote',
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

function pickIcon(raw: unknown, fallback: WgIconKey): WgIconKey {
  return typeof raw === 'string' && VALID_ICONS.has(raw as WgIconKey) ? (raw as WgIconKey) : fallback;
}

function pickTone(raw: unknown, fallback: WgTone): WgTone {
  return typeof raw === 'string' && VALID_TONES.has(raw as WgTone) ? (raw as WgTone) : fallback;
}

function normalizeOutcomeList(
  raw: unknown,
  fallback: WgLearningOutcomeItem[]
): WgLearningOutcomeItem[] {
  if (raw === undefined) {
    return fallback.map((item) => ({ ...item }));
  }
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.map((entry, index) => {
    const obj = isPlainObject(entry) ? entry : {};
    const def = fallback[index];
    return {
      id: pickNonEmpty(obj.id, def?.id ?? `outcome-${index + 1}`),
      title: pickString(obj.title, def?.title ?? ''),
      description: pickString(obj.description, def?.description ?? ''),
      visible: obj.visible !== false,
    };
  });
}

function normalizeProductRefs(raw: unknown): WgLearningResourceProductRef[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.map((entry, index) => {
    const obj = isPlainObject(entry) ? entry : {};
    return {
      id: pickNonEmpty(obj.id, `prod-ref-${index + 1}`),
      slug: pickString(obj.slug, '').trim().toLowerCase(),
      fallbackLabel: pickString(obj.fallbackLabel, ''),
      note: pickString(obj.note, ''),
      visible: obj.visible !== false,
    };
  });
}

function normalizeGroup(
  raw: Record<string, unknown>,
  fallback: WgLearningResourceGroup | undefined,
  index: number
): WgLearningResourceGroup {
  const defaultMedia = fallback?.media ?? DEFAULT_LEARNING_RESOURCES_CONFIG.hero.heroImage;
  return {
    id: pickNonEmpty(raw.id, fallback?.id ?? `group-${index + 1}`),
    key: pickNonEmpty(raw.key, fallback?.key ?? `group-${index + 1}`),
    eyebrow: pickString(raw.eyebrow, fallback?.eyebrow ?? ''),
    title: pickString(raw.title, fallback?.title ?? ''),
    summary: pickString(raw.summary, fallback?.summary ?? ''),
    ageRange: pickString(raw.ageRange, fallback?.ageRange ?? ''),
    icon: pickIcon(raw.icon, fallback?.icon ?? 'resources'),
    tone: pickTone(raw.tone, fallback?.tone ?? 'sky'),
    media: normalizeWgMedia(raw.media, defaultMedia),
    outcomes: normalizeOutcomeList(raw.outcomes, fallback?.outcomes ?? []),
    productRefs: normalizeProductRefs(raw.productRefs),
    visible: raw.visible !== false,
  };
}

function isCleanFragmentOrNavigationHref(rawHref: unknown): boolean {
  if (typeof rawHref !== 'string') return false;
  const trimmed = rawHref.trim();
  if (/^#[a-z0-9_-]+$/i.test(trimmed)) {
    return true;
  }
  return isCleanNavigationPath(rawHref);
}

function normalizeDownloadables(raw: unknown): WgDownloadableResourceItem[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.map((entry, index) => {
    const obj = isPlainObject(entry) ? entry : {};
    const rawUrl = pickString(obj.fileUrl, '').trim();
    const safeFileUrl = isCleanNavigationPath(rawUrl) ? rawUrl : '';
    return {
      id: pickNonEmpty(obj.id, `download-${index + 1}`),
      title: pickString(obj.title, ''),
      fileUrl: safeFileUrl,
      categoryTag: pickString(obj.categoryTag, ''),
      description: pickString(obj.description, ''),
      visible: obj.visible !== false,
    };
  });
}

function sanitizeCta(raw: unknown, fallback: WgLinkField): WgLinkField {
  const normalized = normalizeWgLink(raw, fallback);
  if (normalized.href && !isCleanFragmentOrNavigationHref(normalized.href)) {
    return { ...normalized, href: '' };
  }
  return normalized;
}

/** Supports passing either raw `wondergartenLearningResources` value or outer `pageData`. */
export function extractLearningResourcesValue(input: unknown): unknown {
  if (!isPlainObject(input)) {
    return input;
  }
  if (isPlainObject(input[LEARNING_RESOURCES_FIELD])) {
    return input[LEARNING_RESOURCES_FIELD];
  }
  if (isPlainObject(input.pageData)) {
    const pd = input.pageData;
    return isPlainObject(pd[LEARNING_RESOURCES_FIELD]) ? pd[LEARNING_RESOURCES_FIELD] : pd;
  }
  return input;
}

export function learningResourcesConfig(value: unknown): LearningResourcesConfig {
  const data = isPlainObject(extractLearningResourcesValue(value))
    ? (extractLearningResourcesValue(value) as Record<string, unknown>)
    : {};

  const rawHero = isPlainObject(data.hero) ? data.hero : {};
  const rawGroupsHeading = isPlainObject(data.groupsHeading) ? data.groupsHeading : {};
  const rawDownloads = isPlainObject(data.downloadableSection) ? data.downloadableSection : {};
  const rawClosing = isPlainObject(data.closingCta) ? data.closingCta : {};

  let groups: WgLearningResourceGroup[];
  if (data.groups === undefined) {
    groups = DEFAULT_LEARNING_RESOURCES_CONFIG.groups.map((group) => ({
      ...group,
      media: { ...group.media },
      outcomes: group.outcomes.map((o) => ({ ...o })),
      productRefs: [],
    }));
  } else if (Array.isArray(data.groups)) {
    groups = data.groups.map((entry, idx) => {
      const rawGroup = isPlainObject(entry) ? entry : {};
      const matchedFallback =
        DEFAULT_LEARNING_RESOURCES_CONFIG.groups.find(
          (candidate) => candidate.id === rawGroup.id || candidate.key === rawGroup.key
        ) ?? DEFAULT_LEARNING_RESOURCES_CONFIG.groups[idx];
      return normalizeGroup(rawGroup, matchedFallback, idx);
    });
  } else {
    groups = [];
  }

  return {
    hero: {
      visible: rawHero.visible !== false,
      heading: normalizeWgHeading(rawHero.heading, DEFAULT_LEARNING_RESOURCES_CONFIG.hero.heading),
      heroImage: normalizeWgMedia(
        rawHero.heroImage,
        DEFAULT_LEARNING_RESOURCES_CONFIG.hero.heroImage
      ),
      primaryCta: sanitizeCta(
        rawHero.primaryCta,
        DEFAULT_LEARNING_RESOURCES_CONFIG.hero.primaryCta
      ),
      secondaryCta: sanitizeCta(
        rawHero.secondaryCta,
        DEFAULT_LEARNING_RESOURCES_CONFIG.hero.secondaryCta
      ),
    },
    groupsHeading: normalizeWgHeading(
      rawGroupsHeading,
      DEFAULT_LEARNING_RESOURCES_CONFIG.groupsHeading
    ),
    groups,
    missingProductLabel: pickNonEmpty(
      data.missingProductLabel,
      DEFAULT_LEARNING_RESOURCES_CONFIG.missingProductLabel
    ),
    missingProductMessage: pickNonEmpty(
      data.missingProductMessage,
      DEFAULT_LEARNING_RESOURCES_CONFIG.missingProductMessage
    ),
    emptyInventoryMessage: pickNonEmpty(
      data.emptyInventoryMessage,
      DEFAULT_LEARNING_RESOURCES_CONFIG.emptyInventoryMessage
    ),
    emptyGroupsMessage: pickNonEmpty(
      data.emptyGroupsMessage,
      DEFAULT_LEARNING_RESOURCES_CONFIG.emptyGroupsMessage
    ),
    downloadableSection: {
      visible: rawDownloads.visible !== false,
      heading: normalizeWgHeading(
        rawDownloads.heading,
        DEFAULT_LEARNING_RESOURCES_CONFIG.downloadableSection.heading
      ),
      note: pickString(
        rawDownloads.note,
        DEFAULT_LEARNING_RESOURCES_CONFIG.downloadableSection.note
      ),
      emptyMessage: pickNonEmpty(
        rawDownloads.emptyMessage,
        DEFAULT_LEARNING_RESOURCES_CONFIG.downloadableSection.emptyMessage
      ),
      items: normalizeDownloadables(rawDownloads.items),
    },
    closingCta: {
      visible: rawClosing.visible !== false,
      heading: normalizeWgHeading(
        rawClosing.heading,
        DEFAULT_LEARNING_RESOURCES_CONFIG.closingCta.heading
      ),
      primaryCta: sanitizeCta(
        rawClosing.primaryCta,
        DEFAULT_LEARNING_RESOURCES_CONFIG.closingCta.primaryCta
      ),
      secondaryCta: sanitizeCta(
        rawClosing.secondaryCta,
        DEFAULT_LEARNING_RESOURCES_CONFIG.closingCta.secondaryCta
      ),
      image: normalizeWgMedia(
        rawClosing.image,
        DEFAULT_LEARNING_RESOURCES_CONFIG.closingCta.image
      ),
    },
  };
}

export function isValidProductSlug(slug: string): boolean {
  return SLUG_PATTERN.test(slug.trim());
}

export function resolveProductRefUrl(slug: string): string | null {
  const trimmed = slug.trim();
  if (!isValidProductSlug(trimmed)) {
    return null;
  }
  try {
    const resolved = mainProductUrl(trimmed);
    return /^\/p(?:[/?#]|$)/i.test(resolved) || resolved.includes('/p/') ? null : resolved;
  } catch {
    return null;
  }
}

export function parseResourceSpecs(raw?: string | null): {
  code?: string;
  ageGroup?: string;
  material?: string;
} {
  if (typeof raw !== 'string' || !raw.trim()) {
    return {};
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!isPlainObject(parsed)) {
      return {};
    }
    const readText = (...keys: string[]): string | undefined => {
      for (const key of keys) {
        const value = parsed[key];
        if (typeof value === 'string' && value.trim()) {
          return value.trim();
        }
      }
      return undefined;
    };
    return {
      code: readText('code', 'sku', 'productCode'),
      ageGroup: readText('ageGroup', 'age_group', 'ageRange', 'age'),
      material: readText('material', 'primaryMaterial'),
    };
  } catch {
    return {};
  }
}

export function resolveInventoryReferences(
  refs: readonly WgLearningResourceProductRef[],
  products: readonly CatalogueProduct[]
): ResolvedProductReference[] {
  const activeBySlug = new Map<string, CatalogueProduct>();
  for (const product of products) {
    if (product && product.active !== false && typeof product.slug === 'string') {
      activeBySlug.set(product.slug.trim().toLowerCase(), product);
    }
  }

  return refs
    .filter((ref) => ref.visible !== false && ref.slug.trim().length > 0)
    .map((ref) => {
      const cleanSlug = ref.slug.trim().toLowerCase();
      const validSlug = isValidProductSlug(cleanSlug);
      const matched = validSlug ? activeBySlug.get(cleanSlug) : undefined;
      const href = matched ? resolveProductRefUrl(matched.slug) : null;

      if (matched && href) {
        return {
          ref,
          status: 'available' as const,
          product: matched,
          href,
          displayName: matched.name,
          specs: parseResourceSpecs(matched.specifications),
        };
      }

      return {
        ref,
        status: 'missing' as const,
        href: null,
        displayName: ref.fallbackLabel?.trim() || cleanSlug || 'Unavailable product',
        specs: {},
      };
    });
}

export function isCleanPublishedLink(
  link: WgLinkField,
  publishedPaths?: ReadonlySet<string>
): boolean {
  if (link.visible === false || !link.label.trim() || !link.href.trim()) {
    return false;
  }
  if (link.href.trim().startsWith('#')) {
    return true;
  }
  return isDestinationPublished(link.href, publishedPaths);
}
