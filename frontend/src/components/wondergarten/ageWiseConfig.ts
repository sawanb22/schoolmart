import { mainProductUrl, type CatalogueProduct } from '@/hooks/useWondergartenCatalogue';
import {
  normalizeWgHeading,
  normalizeWgLink,
  normalizeWgMedia,
  type WgHeadingBlock,
  type WgLinkField,
  type WgMediaField,
} from './contracts';
import { DEFAULT_WG_FURNITURE_CATALOGUE_CONFIG } from './furnitureCatalogueConfig';
import { isCleanNavigationPath, isDestinationPublished } from './headerConfig';
import { DEFAULT_WG_HOME_CONFIG } from './homeConfig';
import {
  DEFAULT_LEARNING_RESOURCES_CONFIG,
  LEARNING_RESOURCES_ROUTE,
  isValidProductSlug,
} from './learningResourcesConfig';
import type { WgTone } from './tokens';
import type { WgIconKey } from './WondergartenMedia';

export const AGE_WISE_ROUTE = '/age-wise-solutions';
export const AGE_WISE_SLUG = 'wondergarten-page-age-wise-solutions';
export const AGE_WISE_FIELD = 'wondergartenAgeWise';

export const AGE_WISE_STAGE_IDS = ['toddler', 'nursery', 'lkg', 'ukg'] as const;
export type AgeWiseStageId = (typeof AGE_WISE_STAGE_IDS)[number];

export const APPROVED_AGE_RANGES: Record<AgeWiseStageId, string> = {
  toddler: '2–3 Years',
  nursery: '3–4 Years',
  lkg: '4–5 Years',
  ukg: '5–6 Years',
};

const APPROVED_AGE_PATTERNS: readonly RegExp[] = [
  /^2\s*[–-]\s*3\s*years$/i,
  /^3\s*[–-]\s*4\s*years$/i,
  /^4\s*[–-]\s*5\s*years$/i,
  /^5\s*[–-]\s*6\s*years$/i,
];

export interface AgeWiseCatalogRoomEntry {
  key: string;
  title: string;
  subtitle: string;
  image: string;
  alt: string;
  href: string;
}

export interface AgeWiseCatalogFurnitureEntry {
  slug: string;
  label: string;
  subtitle: string;
  image: string;
  alt: string;
  href: string;
}

export interface AgeWiseCatalogResourceEntry {
  key: string;
  eyebrow: string;
  title: string;
  summary: string;
  image: string;
  alt: string;
  href: string;
  tone: WgTone;
}

const ROOM_BASE_PATH = '/learning-spaces/';

export const AGE_WISE_ROOM_CATALOG: readonly AgeWiseCatalogRoomEntry[] =
  DEFAULT_WG_HOME_CONFIG.featuredRooms.items.map((room) => {
    const rawHref = room.href ?? '';
    const key = rawHref.startsWith(ROOM_BASE_PATH)
      ? rawHref.slice(ROOM_BASE_PATH.length)
      : room.id.replace(/^room-/, '');
    return {
      key,
      title: room.title,
      subtitle: room.subtitle ?? '',
      image: room.image,
      alt: room.alt ?? room.title,
      href: rawHref || `${ROOM_BASE_PATH}${key}`,
    };
  });

const FURNITURE_CATEGORY_VISUALS: Record<
  string,
  { subtitle: string; image: string; alt: string }
> = {
  'kindergarten-tables-chairs': {
    subtitle: 'Rounded birchwood group tables paired with posture-supportive seating.',
    image: '/images/wondergarten/home/transform-after.jpg',
    alt: 'Birchwood kindergarten group tables and chairs in a sunlit classroom',
  },
  chairs: {
    subtitle: 'Lightweight child-scaled chairs crafted for independent daily seating.',
    image: '/images/wondergarten/home/closing-consultation.jpg',
    alt: 'Ergonomic birchwood kindergarten chair beside soft classroom textiles',
  },
  'kindergarten-storage': {
    subtitle: 'Child-height open shelving keeping learning trays visible and accessible.',
    image: '/images/wondergarten/home/room-wonder.jpg',
    alt: 'Low Montessori birch storage cubbies organized at child eye level',
  },
  'kindergarten-reading-nooks': {
    subtitle: 'Acoustic book dens and front-facing picture ledges encouraging reading.',
    image: '/images/wondergarten/home/room-story.jpg',
    alt: 'Quiet timber house reading nook with front-facing story shelves',
  },
  'kindergarten-soft-play': {
    subtitle: 'Wipe-clean high-density foam climbers, mats, and motor-skill blocks.',
    image: '/images/wondergarten/home/room-rumpus.jpg',
    alt: 'Sunlit soft-play movement corner with cushioned mats and climbers',
  },
};

export const AGE_WISE_FURNITURE_CATEGORY_CATALOG: readonly AgeWiseCatalogFurnitureEntry[] =
  DEFAULT_WG_FURNITURE_CATALOGUE_CONFIG.filterFacets.categoryOptions
    .filter((option) => option.slug && option.visible !== false)
    .map((option) => {
      const visual = FURNITURE_CATEGORY_VISUALS[option.slug];
      return {
        slug: option.slug,
        label: option.label,
        subtitle: visual?.subtitle ?? 'Explore age-appropriate classroom furniture options.',
        image: visual?.image ?? '/images/wondergarten/home/room-wonder.jpg',
        alt: visual?.alt ?? option.label,
        href: `/furniture?category=${encodeURIComponent(option.slug)}`,
      };
    });

export const AGE_WISE_RESOURCE_CATALOG: readonly AgeWiseCatalogResourceEntry[] =
  DEFAULT_LEARNING_RESOURCES_CONFIG.groups.map((group) => ({
    key: String(group.key),
    eyebrow: group.eyebrow,
    title: group.title,
    summary: group.summary,
    image: group.media.src,
    alt: group.media.alt,
    href: `${LEARNING_RESOURCES_ROUTE}#${group.id}`,
    tone: group.tone,
  }));

export interface AgeWiseRoomRef {
  id: string;
  roomKey: string;
  note: string;
  visible: boolean;
}

export interface AgeWiseFurnitureRef {
  id: string;
  categorySlug: string;
  productSlug: string;
  fallbackLabel: string;
  note: string;
  visible: boolean;
}

export interface AgeWiseResourceRef {
  id: string;
  groupKey: string;
  productSlug: string;
  fallbackLabel: string;
  note: string;
  visible: boolean;
}

export interface AgeWiseStageItem {
  id: AgeWiseStageId;
  title: string;
  ageRange: string;
  summary: string;
  highlights: string[];
  icon: WgIconKey;
  tone: WgTone;
  media: WgMediaField;
  ctaLabel: string;
  rooms: AgeWiseRoomRef[];
  furniture: AgeWiseFurnitureRef[];
  resources: AgeWiseResourceRef[];
  visible: boolean;
}

export interface AgeWiseConfig {
  hero: {
    visible: boolean;
    heading: Required<Pick<WgHeadingBlock, 'eyebrow' | 'title' | 'subtitle'>>;
    heroImage: WgMediaField;
    primaryCta: WgLinkField;
    secondaryCta: WgLinkField;
  };
  stagesHeading: Required<Pick<WgHeadingBlock, 'eyebrow' | 'title' | 'subtitle'>>;
  roomsHeading: Required<Pick<WgHeadingBlock, 'eyebrow' | 'title' | 'subtitle'>>;
  furnitureHeading: Required<Pick<WgHeadingBlock, 'eyebrow' | 'title' | 'subtitle'>>;
  resourcesHeading: Required<Pick<WgHeadingBlock, 'eyebrow' | 'title' | 'subtitle'>>;
  missingItemTitle: string;
  missingItemMessage: string;
  stages: AgeWiseStageItem[];
  closingCta: {
    visible: boolean;
    heading: Required<Pick<WgHeadingBlock, 'eyebrow' | 'title' | 'subtitle'>>;
    primaryCta: WgLinkField;
    image: WgMediaField;
  };
}

export interface ResolvedAgeWiseRoomRef {
  id: string;
  roomKey: string;
  status: 'available' | 'missing';
  title: string;
  subtitle: string;
  note: string;
  image: string;
  alt: string;
  href: string | null;
}

export interface ResolvedAgeWiseFurnitureRef {
  id: string;
  kind: 'product' | 'category';
  status: 'available' | 'missing';
  title: string;
  subtitle: string;
  note: string;
  badge?: string;
  price?: number | null;
  image: string;
  alt: string;
  href: string | null;
}

export interface ResolvedAgeWiseResourceRef {
  id: string;
  groupKey: string;
  status: 'available' | 'missing';
  eyebrow: string;
  title: string;
  summary: string;
  note: string;
  image: string;
  alt: string;
  href: string | null;
  tone: WgTone;
  productName?: string;
  productHref?: string | null;
  productMissing?: boolean;
}

const VALID_TONES = new Set<WgTone>(['sun', 'sky', 'mint', 'lavender', 'navy', 'surface']);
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

const DEFAULT_STAGE_SPECS: readonly AgeWiseStageItem[] = [
  {
    id: 'toddler',
    title: 'Toddler / Playgroup',
    ageRange: APPROVED_AGE_RANGES.toddler,
    summary:
      DEFAULT_WG_HOME_CONFIG.ageGroupsProjects.ageGroups[0]?.description ??
      'Soft cushioned floor paths, sensory textures, low cruising bars, and calming discovery baskets.',
    highlights: [
      'Low eye-level shelving and floor mats suited to emerging walkers and sensory exploration',
      'Calm acoustic nooks paired with uncluttered active movement bays',
    ],
    icon: 'play',
    tone: 'sun',
    media: {
      src: '/images/wondergarten/home/room-sensorial.jpg',
      alt: 'Calm toddler sensorial space with low wooden trays and soft padded floor zones',
      width: 1152,
      height: 864,
    },
    ctaLabel: 'Plan Toddler / Playgroup Room',
    rooms: [
      {
        id: 'toddler-room-sensorial',
        roomKey: 'sensorial-room',
        note: 'Tactile exploration & calm transitions',
        visible: true,
      },
      {
        id: 'toddler-room-rumpus',
        roomKey: 'rumpus-room',
        note: 'Padded balance mounds & active movement',
        visible: true,
      },
    ],
    furniture: [
      {
        id: 'toddler-furn-soft-play',
        categorySlug: 'kindergarten-soft-play',
        productSlug: '',
        fallbackLabel: 'Soft Play',
        note: 'Wipe-clean padded climbers and floor mats',
        visible: true,
      },
      {
        id: 'toddler-furn-storage',
        categorySlug: 'kindergarten-storage',
        productSlug: '',
        fallbackLabel: 'Storage Solutions',
        note: 'Low perimeter cubbies for discovery baskets',
        visible: true,
      },
    ],
    resources: [
      {
        id: 'toddler-res-sensory',
        groupKey: 'sensory',
        productSlug: '',
        fallbackLabel: 'Sensory & Tactile Tools',
        note: 'Texture boards, gentle light trays, and sound cylinders',
        visible: true,
      },
      {
        id: 'toddler-res-activity',
        groupKey: 'activity',
        productSlug: '',
        fallbackLabel: 'Activity & Expressive Sets',
        note: 'Early fine-motor grasp and expressive play kits',
        visible: true,
      },
    ],
    visible: true,
  },
  {
    id: 'nursery',
    title: 'Nursery',
    ageRange: APPROVED_AGE_RANGES.nursery,
    summary:
      DEFAULT_WG_HOME_CONFIG.ageGroupsProjects.ageGroups[1]?.description ??
      'Pretend-play kitchens, front-facing story shelves, wipe-clean craft nooks, and gentle balance structures.',
    highlights: [
      'Storytelling alcoves with front-facing book display and social role-play corners',
      'Easy-clean art studio stations nurturing early independence and expression',
    ],
    icon: 'reading',
    tone: 'sky',
    media: {
      src: '/images/wondergarten/home/room-story.jpg',
      alt: 'Nursery classroom with arched storytelling nook and front-facing picture book ledges',
      width: 1152,
      height: 864,
    },
    ctaLabel: 'Plan Nursery Room',
    rooms: [
      {
        id: 'nursery-room-story',
        roomKey: 'story-room',
        note: 'Acoustic book nook for shared circle story time',
        visible: true,
      },
      {
        id: 'nursery-room-art',
        roomKey: 'art-creativity-studio',
        note: 'Child-height easels and wipeable craft zones',
        visible: true,
      },
    ],
    furniture: [
      {
        id: 'nursery-furn-reading',
        categorySlug: 'kindergarten-reading-nooks',
        productSlug: '',
        fallbackLabel: 'Reading Nooks',
        note: 'Cozy reading dens and front-facing picture shelves',
        visible: true,
      },
      {
        id: 'nursery-furn-chairs',
        categorySlug: 'chairs',
        productSlug: '',
        fallbackLabel: 'Chairs',
        note: 'Lightweight birch seating tailored to Nursery learners',
        visible: true,
      },
    ],
    resources: [
      {
        id: 'nursery-res-activity',
        groupKey: 'activity',
        productSlug: '',
        fallbackLabel: 'Activity & Expressive Sets',
        note: 'Lacing trays, puppets, and creative table stations',
        visible: true,
      },
      {
        id: 'nursery-res-sensory',
        groupKey: 'sensory',
        productSlug: '',
        fallbackLabel: 'Sensory & Tactile Tools',
        note: 'Color matching and calm tactile sorting baskets',
        visible: true,
      },
    ],
    visible: true,
  },
  {
    id: 'lkg',
    title: 'LKG',
    ageRange: APPROVED_AGE_RANGES.lkg,
    summary:
      DEFAULT_WG_HOME_CONFIG.ageGroupsProjects.ageGroups[2]?.description ??
      'Modular 4-seater group tables, tactile numeracy stations, and collaborative construction shelves.',
    highlights: [
      'Small-group table pods paired with open self-service Montessori material shelves',
      'Loose-parts building corners encouraging early spatial thinking and cooperation',
    ],
    icon: 'creative',
    tone: 'mint',
    media: {
      src: '/images/wondergarten/home/room-maker-space.jpg',
      alt: 'LKG learning room with modular wooden group tables and maker shelves',
      width: 1152,
      height: 864,
    },
    ctaLabel: 'Plan LKG Room',
    rooms: [
      {
        id: 'lkg-room-wonder',
        roomKey: 'wonder-room',
        note: 'Multi-zone layout balancing circle rug and table inquiry',
        visible: true,
      },
      {
        id: 'lkg-room-maker',
        roomKey: 'maker-space',
        note: 'Early construction benches and sorted pattern materials',
        visible: true,
      },
    ],
    furniture: [
      {
        id: 'lkg-furn-tables',
        categorySlug: 'kindergarten-tables-chairs',
        productSlug: '',
        fallbackLabel: 'Tables & Chairs',
        note: 'Modular collaborative pods for educator-guided groups',
        visible: true,
      },
      {
        id: 'lkg-furn-storage',
        categorySlug: 'kindergarten-storage',
        productSlug: '',
        fallbackLabel: 'Storage Solutions',
        note: 'Structured tray compartments for independent work cycles',
        visible: true,
      },
    ],
    resources: [
      {
        id: 'lkg-res-montessori',
        groupKey: 'montessori',
        productSlug: '',
        fallbackLabel: 'Montessori Materials',
        note: 'Tactile letter boards, bead chains, and sorting trays',
        visible: true,
      },
      {
        id: 'lkg-res-activity',
        groupKey: 'activity',
        productSlug: '',
        fallbackLabel: 'Activity & Expressive Sets',
        note: 'Expressive studio kits and fine-motor tabletop sets',
        visible: true,
      },
    ],
    visible: true,
  },
  {
    id: 'ukg',
    title: 'UKG',
    ageRange: APPROVED_AGE_RANGES.ukg,
    summary:
      DEFAULT_WG_HOME_CONFIG.ageGroupsProjects.ageGroups[3]?.description ??
      'Early STEM discovery corners, guided reading alcoves, and focused school-readiness workstations.',
    highlights: [
      'Observation benches and inquiry stations supporting early numeracy and science readiness',
      'Quiet reading booths alongside collaborative project worktables',
    ],
    icon: 'curriculum',
    tone: 'lavender',
    media: {
      src: '/images/wondergarten/home/room-discovery.jpg',
      alt: 'UKG discovery studio with wooden observation benches, magnifying tools, and open shelves',
      width: 1152,
      height: 864,
    },
    ctaLabel: 'Plan UKG Room',
    rooms: [
      {
        id: 'ukg-room-discovery',
        roomKey: 'discovery-room',
        note: 'Foundational STEM observation benches and specimen display',
        visible: true,
      },
      {
        id: 'ukg-room-wonder',
        roomKey: 'wonder-room',
        note: 'Flexible group tables and independent literacy nooks',
        visible: true,
      },
    ],
    furniture: [
      {
        id: 'ukg-furn-tables',
        categorySlug: 'kindergarten-tables-chairs',
        productSlug: '',
        fallbackLabel: 'Tables & Chairs',
        note: 'Focused project worktables scaled for UKG learners',
        visible: true,
      },
      {
        id: 'ukg-furn-reading',
        categorySlug: 'kindergarten-reading-nooks',
        productSlug: '',
        fallbackLabel: 'Reading Nooks',
        note: 'Quiet guided-reading booth supporting primary transition',
        visible: true,
      },
    ],
    resources: [
      {
        id: 'ukg-res-stem',
        groupKey: 'stem',
        productSlug: '',
        fallbackLabel: 'STEM & Discovery Kits',
        note: 'Balance scales, magnifiers, and construction inquiry sets',
        visible: true,
      },
      {
        id: 'ukg-res-montessori',
        groupKey: 'montessori',
        productSlug: '',
        fallbackLabel: 'Montessori Materials',
        note: 'Concrete numeracy chains and self-correcting literacy trays',
        visible: true,
      },
    ],
    visible: true,
  },
];

export const DEFAULT_AGE_WISE_CONFIG: AgeWiseConfig = {
  hero: {
    visible: true,
    heading: {
      eyebrow: 'Developmental Fit',
      title: 'Age-Wise Learning Solutions.',
      subtitle:
        'Explore tailored environments for Toddler / Playgroup (2–3 Years), Nursery (3–4 Years), LKG (4–5 Years), and UKG (5–6 Years) connecting spatial rooms, furniture groups, and hands-on learning resources.',
    },
    heroImage: {
      src: '/images/wondergarten/home/room-wonder.jpg',
      alt: 'Bright early-years studio with child-height wooden shelves, circle rug, and collaborative tables',
      width: 1152,
      height: 864,
    },
    primaryCta: {
      label: 'Explore Age Stages',
      href: '#age-wise-explorer',
      visible: true,
    },
    secondaryCta: {
      label: 'Plan by Age Group',
      href: '/kindergarten-planner',
      visible: true,
    },
  },
  stagesHeading: {
    eyebrow: 'Four Approved Early-Years Stages',
    title: 'Choose an Age Stage to Explore.',
    subtitle:
      'Switch between Toddler / Playgroup, Nursery, LKG, and UKG to view recommended rooms, classroom furniture groups, and learning resource collections.',
  },
  roomsHeading: {
    eyebrow: 'Spatial Pairings',
    title: 'Recommended Learning Rooms.',
    subtitle: 'Signature Wondergarten environments mapped cleanly from our architectural room templates.',
  },
  furnitureHeading: {
    eyebrow: 'Classroom Hardware',
    title: 'Furniture & Storage References.',
    subtitle: 'Published Schoolmart furniture categories and curated catalogue items selected for this stage.',
  },
  resourcesHeading: {
    eyebrow: 'Pedagogy & Play',
    title: 'Curriculum & Learning Resources.',
    subtitle: 'Hands-on Montessori, STEM, sensory, and expressive material disciplines for this age group.',
  },
  missingItemTitle: 'Referenced item unavailable',
  missingItemMessage:
    'This linked room, furniture record, or resource reference could not be matched or is currently unpublished. Browse related options instead.',
  stages: [...DEFAULT_STAGE_SPECS],
  closingCta: {
    visible: true,
    heading: {
      eyebrow: 'Tailored Campus Planning',
      title: 'Designing Classrooms Across Multiple Age Groups?',
      subtitle:
        'Share your wing count and student stages to receive a coordinated floor plan, furniture schedule, and resource recommendation from Schoolmart.',
    },
    primaryCta: {
      label: 'Request Age-Wise Consultation',
      href: '/request-quote',
      visible: true,
    },
    image: {
      src: '/images/wondergarten/home/closing-consultation.jpg',
      alt: 'Ergonomic birchwood kindergarten chair in a bright early-years consultation showcase',
      width: 1152,
      height: 864,
    },
  },
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function readText(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function readNonEmptyId(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

function pickTone(raw: unknown, fallback: WgTone): WgTone {
  return typeof raw === 'string' && VALID_TONES.has(raw as WgTone) ? (raw as WgTone) : fallback;
}

function pickIcon(raw: unknown, fallback: WgIconKey): WgIconKey {
  return typeof raw === 'string' && VALID_ICONS.has(raw as WgIconKey)
    ? (raw as WgIconKey)
    : fallback;
}

function normalizeHighlights(raw: unknown, fallback: readonly string[]): string[] {
  if (!Array.isArray(raw)) {
    return [...fallback];
  }
  return raw.filter((item): item is string => typeof item === 'string');
}

export function isApprovedAgeLabel(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  return APPROVED_AGE_PATTERNS.some((pattern) => pattern.test(trimmed));
}

export function isCleanAgeWiseHref(rawHref: unknown): rawHref is string {
  if (typeof rawHref !== 'string') return false;
  const trimmed = rawHref.trim();
  if (!trimmed || /^\/p(?:[/?#]|$)/i.test(trimmed)) {
    return false;
  }
  if (/^#[a-z0-9_-]+$/i.test(trimmed)) {
    return true;
  }
  return isCleanNavigationPath(trimmed);
}

export function resolvePublishedAgeWiseHref(
  rawHref: unknown,
  publishedPaths?: ReadonlySet<string>
): string {
  if (!isCleanAgeWiseHref(rawHref)) {
    return '';
  }
  const trimmed = rawHref.trim();
  if (trimmed.startsWith('#')) {
    return trimmed;
  }
  return isDestinationPublished(trimmed, publishedPaths) ? trimmed : '';
}

function sanitizeCta(raw: unknown, fallback: WgLinkField): WgLinkField {
  const link = normalizeWgLink(raw, fallback);
  if (link.href && !isCleanAgeWiseHref(link.href)) {
    return { ...link, href: '' };
  }
  return link;
}

function normalizeRoomRefs(
  raw: unknown,
  fallback: readonly AgeWiseRoomRef[],
  stageId: AgeWiseStageId
): AgeWiseRoomRef[] {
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
      id: readNonEmptyId(obj.id, def?.id ?? `${stageId}-room-${index + 1}`),
      roomKey: readText(obj.roomKey, def?.roomKey ?? '').trim().toLowerCase(),
      note: readText(obj.note, def?.note ?? ''),
      visible: obj.visible !== false,
    };
  });
}

function normalizeFurnitureRefs(
  raw: unknown,
  fallback: readonly AgeWiseFurnitureRef[],
  stageId: AgeWiseStageId
): AgeWiseFurnitureRef[] {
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
      id: readNonEmptyId(obj.id, def?.id ?? `${stageId}-furn-${index + 1}`),
      categorySlug: readText(obj.categorySlug, def?.categorySlug ?? '').trim().toLowerCase(),
      productSlug: readText(obj.productSlug, def?.productSlug ?? '').trim().toLowerCase(),
      fallbackLabel: readText(obj.fallbackLabel, def?.fallbackLabel ?? ''),
      note: readText(obj.note, def?.note ?? ''),
      visible: obj.visible !== false,
    };
  });
}

function normalizeResourceRefs(
  raw: unknown,
  fallback: readonly AgeWiseResourceRef[],
  stageId: AgeWiseStageId
): AgeWiseResourceRef[] {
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
      id: readNonEmptyId(obj.id, def?.id ?? `${stageId}-res-${index + 1}`),
      groupKey: readText(obj.groupKey, def?.groupKey ?? '').trim().toLowerCase(),
      productSlug: readText(obj.productSlug, def?.productSlug ?? '').trim().toLowerCase(),
      fallbackLabel: readText(obj.fallbackLabel, def?.fallbackLabel ?? ''),
      note: readText(obj.note, def?.note ?? ''),
      visible: obj.visible !== false,
    };
  });
}

/** Supports passing either direct `wondergartenAgeWise` value or outer `pageData`. */
export function extractAgeWiseValue(input: unknown): unknown {
  if (!isPlainObject(input)) {
    return input;
  }
  if (isPlainObject(input[AGE_WISE_FIELD])) {
    return input[AGE_WISE_FIELD];
  }
  if (isPlainObject(input.pageData)) {
    const pd = input.pageData;
    return isPlainObject(pd[AGE_WISE_FIELD]) ? pd[AGE_WISE_FIELD] : pd;
  }
  return input;
}

export function ageWiseConfig(value: unknown): AgeWiseConfig {
  const extracted = extractAgeWiseValue(value);
  const data = isPlainObject(extracted) ? extracted : {};

  const rawHero = isPlainObject(data.hero) ? data.hero : {};
  const heroHeading = normalizeWgHeading(rawHero.heading, DEFAULT_AGE_WISE_CONFIG.hero.heading);
  const stagesHeading = normalizeWgHeading(data.stagesHeading, DEFAULT_AGE_WISE_CONFIG.stagesHeading);
  const roomsHeading = normalizeWgHeading(data.roomsHeading, DEFAULT_AGE_WISE_CONFIG.roomsHeading);
  const furnitureHeading = normalizeWgHeading(
    data.furnitureHeading,
    DEFAULT_AGE_WISE_CONFIG.furnitureHeading
  );
  const resourcesHeading = normalizeWgHeading(
    data.resourcesHeading,
    DEFAULT_AGE_WISE_CONFIG.resourcesHeading
  );

  const hasExplicitStages = Array.isArray(data.stages);
  const rawStages = hasExplicitStages ? (data.stages as unknown[]).filter(isPlainObject) : [];

  const stages: AgeWiseStageItem[] = DEFAULT_STAGE_SPECS.map((preset) => {
    const saved = rawStages.find((entry) => entry.id === preset.id);
    const hasSavedMedia = Boolean(saved && saved.media !== undefined);
    const rawAgeRange = readText(saved?.ageRange, preset.ageRange);
    return {
      id: preset.id,
      title: readText(saved?.title, preset.title),
      ageRange: rawAgeRange.trim() || preset.ageRange,
      summary: readText(saved?.summary, preset.summary),
      highlights: normalizeHighlights(saved?.highlights, preset.highlights),
      icon: pickIcon(saved?.icon, preset.icon),
      tone: pickTone(saved?.tone, preset.tone),
      media: hasSavedMedia
        ? normalizeWgMedia(saved?.media)
        : normalizeWgMedia(preset.media),
      ctaLabel: readText(saved?.ctaLabel, preset.ctaLabel),
      rooms: normalizeRoomRefs(saved?.rooms, preset.rooms, preset.id),
      furniture: normalizeFurnitureRefs(saved?.furniture, preset.furniture, preset.id),
      resources: normalizeResourceRefs(saved?.resources, preset.resources, preset.id),
      visible: hasExplicitStages ? Boolean(saved && saved.visible !== false) : true,
    };
  });

  const rawClosing = isPlainObject(data.closingCta) ? data.closingCta : {};
  const closingHeading = normalizeWgHeading(
    rawClosing.heading,
    DEFAULT_AGE_WISE_CONFIG.closingCta.heading
  );

  return {
    hero: {
      visible: rawHero.visible !== false,
      heading: {
        eyebrow: heroHeading.eyebrow ?? DEFAULT_AGE_WISE_CONFIG.hero.heading.eyebrow,
        title: heroHeading.title,
        subtitle: heroHeading.subtitle ?? '',
      },
      heroImage:
        rawHero.heroImage !== undefined
          ? normalizeWgMedia(rawHero.heroImage)
          : normalizeWgMedia(DEFAULT_AGE_WISE_CONFIG.hero.heroImage),
      primaryCta: sanitizeCta(rawHero.primaryCta, DEFAULT_AGE_WISE_CONFIG.hero.primaryCta),
      secondaryCta: sanitizeCta(rawHero.secondaryCta, DEFAULT_AGE_WISE_CONFIG.hero.secondaryCta),
    },
    stagesHeading: {
      eyebrow: stagesHeading.eyebrow ?? '',
      title: stagesHeading.title,
      subtitle: stagesHeading.subtitle ?? '',
    },
    roomsHeading: {
      eyebrow: roomsHeading.eyebrow ?? '',
      title: roomsHeading.title,
      subtitle: roomsHeading.subtitle ?? '',
    },
    furnitureHeading: {
      eyebrow: furnitureHeading.eyebrow ?? '',
      title: furnitureHeading.title,
      subtitle: furnitureHeading.subtitle ?? '',
    },
    resourcesHeading: {
      eyebrow: resourcesHeading.eyebrow ?? '',
      title: resourcesHeading.title,
      subtitle: resourcesHeading.subtitle ?? '',
    },
    missingItemTitle: readText(data.missingItemTitle, DEFAULT_AGE_WISE_CONFIG.missingItemTitle),
    missingItemMessage: readText(data.missingItemMessage, DEFAULT_AGE_WISE_CONFIG.missingItemMessage),
    stages,
    closingCta: {
      visible: rawClosing.visible !== false,
      heading: {
        eyebrow: closingHeading.eyebrow ?? '',
        title: closingHeading.title,
        subtitle: closingHeading.subtitle ?? '',
      },
      primaryCta: sanitizeCta(
        rawClosing.primaryCta,
        DEFAULT_AGE_WISE_CONFIG.closingCta.primaryCta
      ),
      image:
        rawClosing.image !== undefined
          ? normalizeWgMedia(rawClosing.image)
          : normalizeWgMedia(DEFAULT_AGE_WISE_CONFIG.closingCta.image),
    },
  };
}

export function resolveSafeProductUrl(slug: string): string | null {
  const trimmed = slug.trim().toLowerCase();
  if (!isValidProductSlug(trimmed)) {
    return null;
  }
  const url = mainProductUrl(trimmed);
  if (!url || /^\/p(?:[/?#]|$)/i.test(url)) {
    return null;
  }
  return url;
}

export function resolveStageRooms(
  refs: readonly AgeWiseRoomRef[],
  publishedPaths?: ReadonlySet<string>
): ResolvedAgeWiseRoomRef[] {
  return refs
    .filter((ref) => ref.visible !== false)
    .map((ref) => {
      const normalizedKey = ref.roomKey.trim().toLowerCase();
      const match = AGE_WISE_ROOM_CATALOG.find((room) => room.key === normalizedKey);
      if (!match) {
        return {
          id: ref.id,
          roomKey: normalizedKey,
          status: 'missing' as const,
          title: normalizedKey || 'Room reference',
          subtitle: '',
          note: ref.note,
          image: '',
          alt: '',
          href: null,
        };
      }
      const publishedHref = resolvePublishedAgeWiseHref(match.href, publishedPaths);
      return {
        id: ref.id,
        roomKey: match.key,
        status: 'available' as const,
        title: match.title,
        subtitle: match.subtitle,
        note: ref.note,
        image: match.image,
        alt: match.alt,
        href: publishedHref || null,
      };
    });
}

export function resolveStageFurniture(
  refs: readonly AgeWiseFurnitureRef[],
  products: readonly CatalogueProduct[],
  publishedPaths?: ReadonlySet<string>
): ResolvedAgeWiseFurnitureRef[] {
  return refs
    .filter((ref) => ref.visible !== false)
    .map((ref) => {
      const productSlug = ref.productSlug.trim().toLowerCase();
      const categorySlug = ref.categorySlug.trim().toLowerCase();

      if (productSlug) {
        const product = products.find(
          (item) => item.slug.trim().toLowerCase() === productSlug && item.active !== false
        );
        const safeUrl = product ? resolveSafeProductUrl(product.slug) : null;
        if (!product || !safeUrl) {
          return {
            id: ref.id,
            kind: 'product' as const,
            status: 'missing' as const,
            title: ref.fallbackLabel.trim() || productSlug,
            subtitle: '',
            note: ref.note,
            image: '',
            alt: '',
            href: null,
          };
        }
        return {
          id: ref.id,
          kind: 'product' as const,
          status: 'available' as const,
          title: product.name,
          subtitle: product.category?.name ?? 'Catalogue Item',
          note: ref.note,
          badge: product.category?.name,
          price: product.price,
          image: product.imageUrl ?? '',
          alt: product.name,
          href: safeUrl,
        };
      }

      const categoryMatch = AGE_WISE_FURNITURE_CATEGORY_CATALOG.find(
        (item) => item.slug === categorySlug
      );
      if (!categoryMatch) {
        return {
          id: ref.id,
          kind: 'category' as const,
          status: 'missing' as const,
          title: ref.fallbackLabel.trim() || categorySlug || 'Furniture reference',
          subtitle: '',
          note: ref.note,
          image: '',
          alt: '',
          href: null,
        };
      }

      const publishedHref = resolvePublishedAgeWiseHref(categoryMatch.href, publishedPaths);
      return {
        id: ref.id,
        kind: 'category' as const,
        status: 'available' as const,
        title: categoryMatch.label,
        subtitle: categoryMatch.subtitle,
        note: ref.note,
        image: categoryMatch.image,
        alt: categoryMatch.alt,
        href: publishedHref || null,
      };
    });
}

export function resolveStageResources(
  refs: readonly AgeWiseResourceRef[],
  products: readonly CatalogueProduct[],
  publishedPaths?: ReadonlySet<string>
): ResolvedAgeWiseResourceRef[] {
  return refs
    .filter((ref) => ref.visible !== false)
    .map((ref) => {
      const normalizedKey = ref.groupKey.trim().toLowerCase();
      const groupMatch = AGE_WISE_RESOURCE_CATALOG.find((item) => item.key === normalizedKey);
      const productSlug = ref.productSlug.trim().toLowerCase();

      let productName: string | undefined;
      let productHref: string | null = null;
      let productMissing = false;

      if (productSlug) {
        const product = products.find(
          (item) => item.slug.trim().toLowerCase() === productSlug && item.active !== false
        );
        const safeUrl = product ? resolveSafeProductUrl(product.slug) : null;
        if (product && safeUrl) {
          productName = product.name;
          productHref = safeUrl;
        } else {
          productMissing = true;
        }
      }

      if (!groupMatch || (productMissing && !groupMatch)) {
        return {
          id: ref.id,
          groupKey: normalizedKey,
          status: 'missing' as const,
          eyebrow: 'Learning Resources',
          title: ref.fallbackLabel.trim() || normalizedKey || 'Resource reference',
          summary: '',
          note: ref.note,
          image: '',
          alt: '',
          href: null,
          tone: 'sky' as const,
          productMissing,
        };
      }

      const publishedHref = resolvePublishedAgeWiseHref(groupMatch.href, publishedPaths);
      return {
        id: ref.id,
        groupKey: groupMatch.key,
        status: 'available' as const,
        eyebrow: groupMatch.eyebrow,
        title: groupMatch.title,
        summary: groupMatch.summary,
        note: ref.note,
        image: groupMatch.image,
        alt: groupMatch.alt,
        href: publishedHref || null,
        tone: groupMatch.tone,
        ...(productName ? { productName, productHref } : {}),
        ...(productMissing ? { productMissing: true } : {}),
      };
    });
}

export function buildAgeWiseQuoteParams(stage: Pick<AgeWiseStageItem, 'title' | 'ageRange'>): URLSearchParams {
  const params = new URLSearchParams({
    ref_sol: `${stage.title} (${stage.ageRange})`,
    ref_intent: 'Plan age-wise solution',
  });
  return params;
}

export function resolveStageIdFromHash(
  rawHash: string,
  visibleStages: readonly AgeWiseStageItem[]
): AgeWiseStageId | null {
  const clean = rawHash.replace(/^#/, '').trim().toLowerCase();
  if (!clean) return null;
  const matched = visibleStages.find((stage) => stage.id === clean);
  return matched ? matched.id : null;
}
