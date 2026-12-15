import { safeHref } from '@/lib/richtext-normalizer';
import { resolveSite, type SiteContext } from '@/lib/site-routing';
import {
  filterVisibleWgItems,
  normalizeWgHeading,
  normalizeWgLink,
  normalizeWgMedia,
  type WgFeatureItem,
  type WgHeadingBlock,
  type WgLinkField,
  type WgMediaField,
  type WgShowcaseItem,
} from '../contracts';
import { isCleanNavigationPath, isDestinationPublished, resolveWgDestination, type ResolveWgDestinationOptions, type ResolvedWgDestination } from '../headerConfig';
import { WONDERGARTEN_TONES, type WgTone } from '../tokens';
import { WONDERGARTEN_ICON_MAP, type WgIconKey } from '../WondergartenMedia';

export const LEARNING_SPACES_BASE_PATH = '/learning-spaces';
export const WONDER_ROOM_KEY = 'wonder-room';

export const SEVEN_HOMEPAGE_LEARNING_SPACE_KEYS = [
  'wonder-room',
  'art-creativity-studio',
  'rumpus-room',
  'maker-space',
  'story-room',
  'sensorial-room',
  'discovery-room',
] as const;

export type WgHomepageLearningSpaceKey = (typeof SEVEN_HOMEPAGE_LEARNING_SPACE_KEYS)[number];
export type WgLearningSpaceKey = WgHomepageLearningSpaceKey | (string & {});

export interface WgRoomGalleryItem {
  id: string;
  src: string;
  alt: string;
  caption?: string;
  zoneTag?: string;
  visible?: boolean;
}

export interface WgRoomMetric {
  id: string;
  label: string;
  value: string;
  icon?: WgIconKey;
  visible?: boolean;
}

export interface WgRoomZoneSpec {
  id: string;
  title: string;
  description: string;
  areaShare?: string;
  capacityNote?: string;
  icon?: WgIconKey;
  tone?: WgTone;
  visible?: boolean;
}

export interface WgRoomProductItem {
  id: string;
  title: string;
  code?: string;
  category?: string;
  dimensions?: string;
  ageGroup?: string;
  price?: number | null;
  image: string;
  alt?: string;
  summary?: string;
  href?: string;
  visible?: boolean;
}

export interface WgRoomActivityItem {
  id: string;
  title: string;
  domain: string;
  ageGroup?: string;
  format?: string;
  description: string;
  outcomes?: string[];
  icon?: WgIconKey;
  tone?: WgTone;
  visible?: boolean;
}

export interface WgRoomOverviewContract {
  visible?: boolean;
  heading: WgHeadingBlock;
  purpose: string;
  heroImage: WgMediaField;
  primaryCta: WgLinkField;
  secondaryCta?: WgLinkField;
  metrics: WgRoomMetric[];
  outcomePillars: WgFeatureItem[];
}

export interface WgRoomGalleryAndPlanContract {
  visible?: boolean;
  galleryHeading: WgHeadingBlock;
  gallery: WgRoomGalleryItem[];
  planHeading: WgHeadingBlock;
  floorPlan: WgMediaField;
  floorPlanNotes: string;
  spatialZones: WgRoomZoneSpec[];
}

export interface WgRoomInventoryAndActivitiesContract {
  visible?: boolean;
  productsHeading: WgHeadingBlock;
  inventory: WgRoomProductItem[];
  activitiesHeading: WgHeadingBlock;
  activities: WgRoomActivityItem[];
  experiences: string[];
  cta: WgLinkField;
}

export interface WgRoomClosingContract {
  visible?: boolean;
  heading: WgHeadingBlock;
  cta: WgLinkField;
  image?: WgMediaField;
}

/**
 * Full CMS contract for an individual Wondergarten learning space template
 * aligned with Wireframe E.2 and `WG_EDITOR_CONTRACT_REGISTRY['learning-space']`.
 */
export interface WgLearningSpaceRoomContract {
  key: string;
  slug: string;
  published: boolean;
  categoryTag: string;
  ageRange?: string;
  footprint?: string;
  capacity?: string;
  roomOverview: WgRoomOverviewContract;
  galleryAndPlan: WgRoomGalleryAndPlanContract;
  inventoryAndActivities: WgRoomInventoryAndActivitiesContract;
  closingCta: WgRoomClosingContract;
}

export interface WgLearningSpacesIndexCard extends WgShowcaseItem {
  key: string;
  categoryTag: string;
  ageRange?: string;
  footprint?: string;
  published?: boolean;
}

export interface WgLearningSpacesIndexContract {
  hero: {
    visible?: boolean;
    heading: WgHeadingBlock;
    primaryCta: WgLinkField;
    secondaryCta?: WgLinkField;
    heroMedia: WgMediaField;
    highlights?: string[];
  };
  spacesSection: {
    visible?: boolean;
    heading: WgHeadingBlock;
    emptyMessage?: string;
    spaces: WgLearningSpacesIndexCard[];
  };
  planningIntegration: {
    visible?: boolean;
    heading: WgHeadingBlock;
    pillars: WgFeatureItem[];
    cta?: WgLinkField;
  };
  closingCta: {
    visible?: boolean;
    heading: WgHeadingBlock;
    cta: WgLinkField;
    image?: WgMediaField;
  };
}

export interface ResolveLearningSpaceRoomOptions {
  roomKey?: string;
  publishedPaths?: ReadonlySet<string>;
  isPreview?: boolean;
  pagePublished?: boolean;
}

export interface ResolveLearningSpacesIndexOptions {
  publishedPaths?: ReadonlySet<string>;
  isPreview?: boolean;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasControlCharsOrBackslash(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code < 0x20 || code === 0x7f || code === 0x5c) {
      return true;
    }
  }
  return false;
}

function pickTone(raw: unknown, fallback?: WgTone): WgTone | undefined {
  if (typeof raw === 'string' && (WONDERGARTEN_TONES as readonly string[]).includes(raw)) {
    return raw as WgTone;
  }
  return fallback;
}

function pickIcon(raw: unknown, fallback?: WgIconKey): WgIconKey | undefined {
  if (typeof raw === 'string' && Object.prototype.hasOwnProperty.call(WONDERGARTEN_ICON_MAP, raw)) {
    return raw as WgIconKey;
  }
  return fallback;
}

/**
 * Normalizes a learning-space route key to lowercase alphanumeric and single hyphens.
 */
export function normalizeLearningSpaceKey(rawKey?: string | null): string {
  if (typeof rawKey !== 'string') {
    return '';
  }
  return rawKey
    .trim()
    .toLowerCase()
    .replace(/^\/+|\/+$/g, '')
    .replace(/^learning-spaces\//, '')
    .replace(/^wondergarten-room-/, '')
    .replace(/^wondergarten-/, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Produces the canonical clean public URL path for a learning space room.
 * Never generates legacy `/p/` paths.
 */
export function roomKeyToPath(key: string): string {
  const normalized = normalizeLearningSpaceKey(key);
  return normalized ? `${LEARNING_SPACES_BASE_PATH}/${normalized}` : LEARNING_SPACES_BASE_PATH;
}

/**
 * Maps a room key to its canonical CMS page slug (`wondergarten-wonder-room` or `wondergarten-room-<key>`).
 */
export function roomKeyToSlug(key: string): string {
  const normalized = normalizeLearningSpaceKey(key) || WONDER_ROOM_KEY;
  if (normalized === WONDER_ROOM_KEY) {
    return 'wondergarten-wonder-room';
  }
  return `wondergarten-room-${normalized}`;
}

/**
 * Extracts a normalized room key from either a public URL path (`/learning-spaces/<key>`)
 * or a CMS page slug (`wondergarten-wonder-room` / `wondergarten-room-<key>`).
 */
export function extractRoomKeyFromSlugOrPath(slugOrPath?: string | null): string {
  if (typeof slugOrPath !== 'string' || !slugOrPath.trim()) {
    return WONDER_ROOM_KEY;
  }
  const normalized = normalizeLearningSpaceKey(slugOrPath);
  return normalized || WONDER_ROOM_KEY;
}

/**
 * Validates links used within learning spaces pages and editors, rejecting `/p/` and unsafe protocols.
 */
export function isCleanLearningSpaceHref(rawHref: unknown): rawHref is string {
  if (typeof rawHref !== 'string') {
    return false;
  }
  const trimmed = rawHref.trim();
  if (!trimmed) {
    return false;
  }
  if (trimmed.startsWith('#')) {
    const safe = safeHref(trimmed);
    return Boolean(safe && safe.startsWith('#') && !hasControlCharsOrBackslash(trimmed));
  }
  return isCleanNavigationPath(trimmed);
}

/**
 * Checks whether a destination link is published and safe to expose in live storefront views.
 */
export function isLearningSpaceDestinationPublished(
  rawHref: unknown,
  publishedPaths?: ReadonlySet<string>
): boolean {
  if (!isCleanLearningSpaceHref(rawHref)) {
    return false;
  }
  const trimmed = rawHref.trim();
  if (trimmed.startsWith('#')) {
    return true;
  }
  return isDestinationPublished(trimmed, publishedPaths);
}

/**
 * Resolves a learning-space link across Wondergarten pages, shared Schoolmart paths,
 * in-page anchors, and external destinations.
 */
export function resolveLearningSpaceDestination(
  rawHref: unknown,
  siteContext: SiteContext,
  options?: ResolveWgDestinationOptions
): ResolvedWgDestination | null {
  if (!isCleanLearningSpaceHref(rawHref)) {
    return null;
  }
  const trimmed = rawHref.trim();
  if (trimmed.startsWith('#')) {
    return {
      kind: 'anchor',
      href: trimmed,
      isShared: false,
      pathname: LEARNING_SPACES_BASE_PATH,
    };
  }
  return resolveWgDestination(trimmed, siteContext, options);
}

/**
 * Determines whether a learning space record is publicly accessible.
 */
export function isLearningSpacePublished(
  room: { key: string; published?: boolean },
  publishedPaths?: ReadonlySet<string>,
  isPreview = false
): boolean {
  if (isPreview) {
    return true;
  }
  if (room.published === false) {
    return false;
  }
  if (publishedPaths && publishedPaths.size > 0) {
    return publishedPaths.has(roomKeyToPath(room.key));
  }
  return true;
}

// ---------------------------------------------------------------------------
// Curated Presets for All 7 Homepage Learning Spaces
// ---------------------------------------------------------------------------

export const DEFAULT_LEARNING_SPACES_CATALOG: WgLearningSpaceRoomContract[] = [
  {
    key: 'wonder-room',
    slug: 'wondergarten-wonder-room',
    published: true,
    categoryTag: 'Flagship & Multi-Zone',
    ageRange: '2.5 – 6 Years',
    footprint: '45 – 60 sq m',
    capacity: '18 – 24 Learners',
    roomOverview: {
      visible: true,
      heading: {
        eyebrow: 'Flagship Holistic Studio',
        title: 'Wonder Room — A World of Imagination and Discovery.',
        accentWord: 'Discovery',
        subtitle:
          'Our signature multi-zone early-years classroom uniting circle gathering, quiet literacy nooks, and Montessori inquiry pods under calm acoustic light.',
      },
      purpose:
        'The Wonder Room acts as the heart of a modern kindergarten campus. Designed around child-scaled birchwood cabinetry and clear teacher sightlines, it lets children flow naturally between whole-class morning circle, focused manipulative work, imaginative role play, and reflective reading without sensory overload.',
      heroImage: {
        src: '/images/wondergarten/home/room-wonder.jpg',
        alt: 'Wonder Room flagship studio with circular rug, low timber shelves, and house reading den',
      },
      primaryCta: {
        label: 'Plan This Room',
        href: '/request-quote',
        visible: true,
      },
      secondaryCta: {
        label: 'Explore All Spaces',
        href: '/learning-spaces',
        visible: true,
      },
      metrics: [
        { id: 'wr-m-age', label: 'Age Group', value: '2.5 – 6 Years', icon: 'age', visible: true },
        { id: 'wr-m-area', label: 'Ideal Area', value: '45 – 60 sq m', icon: 'architecture', visible: true },
        { id: 'wr-m-cap', label: 'Cohort Size', value: '18 – 24 Children', icon: 'curriculum', visible: true },
        { id: 'wr-m-zones', label: 'Built-In Zones', value: '5 Integrated Zones', icon: 'environment', visible: true },
      ],
      outcomePillars: [
        {
          id: 'wr-p-autonomy',
          title: 'Self-Directed Independence',
          description:
            'Eye-level open birch shelves allow every child to select, carry, use, and return learning materials without waiting for adult help.',
          icon: 'curriculum',
          tone: 'sun',
          visible: true,
        },
        {
          id: 'wr-p-sightlines',
          title: '360° Calm Educator Sightlines',
          description:
            'Low-profile dividers define cozy corners while preserving unobstructed visual supervision across the entire classroom.',
          icon: 'safety',
          tone: 'mint',
          visible: true,
        },
        {
          id: 'wr-p-transitions',
          title: 'Seamless Activity Transitions',
          description:
            'Clear 1.2m perimeter pathways guide children smoothly from active circle movement to focused table work and quiet story reflection.',
          icon: 'environment',
          tone: 'sky',
          visible: true,
        },
        {
          id: 'wr-p-acoustics',
          title: 'Acoustic & Daylight Balance',
          description:
            'Soft wool-blend rugs, felt pinboards, and timber acoustic baffles dampen chatter to keep collaborative learning peaceful.',
          icon: 'design',
          tone: 'lavender',
          visible: true,
        },
      ],
    },
    galleryAndPlan: {
      visible: true,
      galleryHeading: {
        eyebrow: 'Explore the Room',
        title: 'Inside the Wonder Room.',
        accentWord: 'Wonder Room',
        subtitle:
          'Every angle balances warm birch joinery, rounded edges, and inviting natural textures.',
      },
      gallery: [
        {
          id: 'wr-g-1',
          src: '/images/wondergarten/home/room-wonder.jpg',
          alt: 'Wonder Room central gathering carpet beside open timber shelving and house reading alcove',
          caption: 'Morning circle rug anchoring free-choice discovery corners.',
          zoneTag: 'Circle & Assembly',
          visible: true,
        },
        {
          id: 'wr-g-2',
          src: '/images/wondergarten/home/transform-after.jpg',
          alt: 'Turnkey Wonder Room collaborative tables with pastel ergonomic seating under natural light',
          caption: 'Collaborative group tables scaled for multi-age teamwork.',
          zoneTag: 'Inquiry Tables',
          visible: true,
        },
        {
          id: 'wr-g-3',
          src: '/images/wondergarten/home/room-story.jpg',
          alt: 'Warm arched timber reading alcove integrated alongside low display shelves',
          caption: 'Quiet house-frame reading den for independent picture-book immersion.',
          zoneTag: 'Reading Nook',
          visible: true,
        },
      ],
      planHeading: {
        eyebrow: 'Room Planning',
        title: 'Spatial Layout & Floor Zoning.',
        accentWord: 'Floor Zoning',
        subtitle:
          'Engineered with clear 1.2m circulation paths, wet/dry separation, and zoned acoustic buffering.',
      },
      floorPlan: {
        src: '/images/wondergarten/learning-spaces/wonder-room-floor-plan.svg',
        alt: 'Annotated 2D architectural floor plan of Wonder Room showing circle area, reading den, cubbies, tables, and dramatic play corner',
      },
      floorPlanNotes:
        'Position quiet reading dens and Montessori display units along the acoustic corner away from the entry vestibule. Align collaborative tables near north-facing windows for flicker-free natural daylight while keeping the center carpet open for morning circle rituals.',
      spatialZones: [
        {
          id: 'wr-z-1',
          title: 'Morning Circle & Assembly Rug',
          description: 'Soft circular wool-blend mat for group greetings, music, and daily calendar rhythms.',
          areaShare: '30% Area',
          capacityNote: 'Up to 24 seated learners',
          icon: 'play',
          tone: 'sky',
          visible: true,
        },
        {
          id: 'wr-z-2',
          title: 'House-Frame Quiet Reading Den',
          description: 'Acoustic cushioned timber nook with front-facing book ledges for restful independent reading.',
          areaShare: '15% Area',
          capacityNote: '4–5 learners',
          icon: 'reading',
          tone: 'sun',
          visible: true,
        },
        {
          id: 'wr-z-3',
          title: 'Small-Group Collaborative Pods',
          description: 'Curved birch tables paired with stackable ergonomic chairs for numeracy and manipulative work.',
          areaShare: '35% Area',
          capacityNote: '2 pods × 6 seats',
          icon: 'furniture',
          tone: 'mint',
          visible: true,
        },
        {
          id: 'wr-z-4',
          title: 'Dramatic Play & Loose-Parts Corner',
          description: 'Child-height play frames, shatterproof acrylic mirrors, and rotating thematic prop bins.',
          areaShare: '20% Area',
          capacityNote: '5–6 learners',
          icon: 'creative',
          tone: 'lavender',
          visible: true,
        },
      ],
    },
    inventoryAndActivities: {
      visible: true,
      productsHeading: {
        eyebrow: 'Products in This Room',
        title: 'Curated Furniture & Equipment.',
        accentWord: 'Equipment',
        subtitle:
          'Certified birch plywood, non-toxic waterborne coatings, and radiused safety joinery.',
      },
      inventory: [
        {
          id: 'wr-prod-table',
          title: 'Wonder Curve Group Table',
          code: 'WG-TB-104',
          category: 'Tables & Chairs',
          dimensions: '1400 × 750 × 520 mm',
          ageGroup: '3 – 6 Years',
          image: '/images/wondergarten/home/transform-after.jpg',
          alt: 'Curved birchwood group learning table with rounded safety corners',
          summary: 'Modular horseshoe birchwood table designed for educator-led small-group guidance.',
          href: '/furniture?category=kindergarten-tables-chairs',
          visible: true,
        },
        {
          id: 'wr-prod-cubby',
          title: '8-Compartment Montessori Open Shelf',
          code: 'WG-ST-208',
          category: 'Storage Solutions',
          dimensions: '1200 × 380 × 720 mm',
          ageGroup: '2.5 – 6 Years',
          image: '/images/wondergarten/home/room-wonder.jpg',
          alt: 'Open natural birch storage shelf at child reaching height',
          summary: 'Anti-tip perimeter shelf keeping trays and blocks organized at child eye level.',
          href: '/furniture?category=kindergarten-storage',
          visible: true,
        },
        {
          id: 'wr-prod-nook',
          title: 'Timber House Reading Den',
          code: 'WG-RN-312',
          category: 'Reading Nooks',
          dimensions: '1350 × 850 × 1500 mm',
          ageGroup: '2.5 – 6 Years',
          image: '/images/wondergarten/home/room-story.jpg',
          alt: 'Timber house-shaped cozy reading booth with padded base cushion',
          summary: 'Sound-softened timber den with wipe-clean bench cushions and recessed side book trays.',
          href: '/furniture?category=kindergarten-reading-nooks',
          visible: true,
        },
        {
          id: 'wr-prod-chair',
          title: 'Ergonomic Pastel Timber Chair',
          code: 'WG-CH-019',
          category: 'Tables & Chairs',
          dimensions: '340 × 350 × 300 mm SH',
          ageGroup: '3 – 5 Years',
          image: '/images/wondergarten/home/closing-consultation.jpg',
          alt: 'Lightweight curved birch kindergarten chair with lumbar support cutout',
          summary: 'Posture-supportive stackable chair with silent felt glides and zero exposed fasteners.',
          href: '/furniture?category=kindergarten-tables-chairs',
          visible: true,
        },
      ],
      activitiesHeading: {
        eyebrow: 'Activities & Experiences',
        title: 'Daily Learning Rhythms Supported.',
        accentWord: 'Supported',
        subtitle:
          'Balanced play, language, sensory focus, and collaborative problem-solving across every hour.',
      },
      activities: [
        {
          id: 'wr-act-circle',
          title: 'Morning Community & Rhythm Circle',
          domain: 'Social-Emotional & Language',
          ageGroup: '2.5 – 6 Years',
          format: 'Whole Class (15 mins)',
          description: 'Warm welcome songs, weather charting, and peer sharing around the central acoustic carpet.',
          outcomes: ['Expressive confidence', 'Active listening', 'Turn-taking rituals'],
          icon: 'age',
          tone: 'sky',
          visible: true,
        },
        {
          id: 'wr-act-montessori',
          title: 'Self-Selected Tray Inquiry',
          domain: 'Numeracy & Executive Focus',
          ageGroup: '3 – 6 Years',
          format: 'Individual / Pairs (30 mins)',
          description: 'Children pull graded counting, sorting, and practical-life trays directly from eye-level cubbies.',
          outcomes: ['Fine-motor pincer control', 'Independent cycle completion', 'Spatial patterning'],
          icon: 'curriculum',
          tone: 'sun',
          visible: true,
        },
        {
          id: 'wr-act-roleplay',
          title: 'Imaginative Market & Home Corner',
          domain: 'Pretend Play & Communication',
          ageGroup: '2.5 – 5 Years',
          format: 'Small Group (25 mins)',
          description: 'Rotating prop baskets invite narrative dialogue, empathy, and everyday vocabulary building.',
          outcomes: ['Cooperative storytelling', 'Role negotiation', 'Vocabulary expansion'],
          icon: 'creative',
          tone: 'mint',
          visible: true,
        },
        {
          id: 'wr-act-story',
          title: 'Quiet Picture-Book Retreat',
          domain: 'Early Literacy & Self-Regulation',
          ageGroup: '2.5 – 6 Years',
          format: '1 – 4 Learners',
          description: 'Soft house alcove lets children decompress with tactile board books and audio read-alongs.',
          outcomes: ['Print awareness', 'Emotional calm', 'Sustained attention'],
          icon: 'reading',
          tone: 'lavender',
          visible: true,
        },
      ],
      experiences: [
        'Self-directed Montessori cycle flow from shelf selection to clean-up',
        'Smooth transitions between active group songs and focused table pods',
        'Multi-sensory reading nook fostering independent book curiosity',
        'Safe open sightlines giving educators effortless room visibility',
      ],
      cta: {
        label: 'Customize Wonder Room for Your Campus',
        href: '/request-quote',
        visible: true,
      },
    },
    closingCta: {
      visible: true,
      heading: {
        eyebrow: 'Ready to Plan?',
        title: 'Adapt the Wonder Room to Your Floor Plate.',
        accentWord: 'Floor Plate',
        subtitle:
          'Share your room dimensions and student capacity — our architects prepare 2D layouts, 3D renders, and a complete furniture BOQ.',
      },
      cta: {
        label: 'Get a Custom Room Plan',
        href: '/request-quote',
        visible: true,
      },
      image: {
        src: '/images/wondergarten/home/closing-consultation.jpg',
        alt: 'Preschool furniture consultation corner displaying timber craftsmanship',
      },
    },
  },
  {
    key: 'art-creativity-studio',
    slug: 'wondergarten-room-art-creativity-studio',
    published: true,
    categoryTag: 'Creative & Expressive',
    ageRange: '3 – 6 Years',
    footprint: '36 – 48 sq m',
    capacity: '14 – 18 Learners',
    roomOverview: {
      visible: true,
      heading: {
        eyebrow: 'Atelier & Expressive Studio',
        title: 'Art & Creativity Studio — Where Young Hands Shape Ideas.',
        accentWord: 'Shape Ideas',
        subtitle:
          'Reggio-inspired atelier equipped with dual-sided birch easels, child-height wash sinks, clay stations, and curated open collage bars.',
      },
      purpose:
        'Inspired by the Reggio Emilia philosophy of the hundred languages of children, the Art & Creativity Studio makes visual expression effortless to set up and joyful to clean. Impervious non-porous surfaces, transparent brush caddies, and natural north daylight liberate children to paint, sculpt, and print freely.',
      heroImage: {
        src: '/images/wondergarten/home/room-art-studio.jpg',
        alt: 'Art & Creativity Studio with twin birch easels, craft tables, and sorted brush jars',
      },
      primaryCta: {
        label: 'Design an Art Studio',
        href: '/request-quote',
        visible: true,
      },
      secondaryCta: {
        label: 'Browse Learning Spaces',
        href: '/learning-spaces',
        visible: true,
      },
      metrics: [
        { id: 'ac-m-age', label: 'Age Group', value: '3 – 6 Years', icon: 'age', visible: true },
        { id: 'ac-m-area', label: 'Ideal Area', value: '36 – 48 sq m', icon: 'architecture', visible: true },
        { id: 'ac-m-cap', label: 'Batch Capacity', value: '14 – 18 Artists', icon: 'creative', visible: true },
        { id: 'ac-m-wet', label: 'Utility Need', value: 'Wet + Dry Zones', icon: 'design', visible: true },
      ],
      outcomePillars: [
        {
          id: 'ac-p-mess',
          title: 'Stress-Free Mess Management',
          description:
            'High-pressure wipeable laminates, splashback wall panels, and child-height twin basins keep paints contained and clean-ups playful.',
          icon: 'safety',
          tone: 'mint',
          visible: true,
        },
        {
          id: 'ac-p-visibility',
          title: 'Inviting Material Curation',
          description:
            'Clear acrylic trays sort tempera bottles, natural twigs, ribbons, and paper off-cuts to spark self-chosen collage compositions.',
          icon: 'creative',
          tone: 'sun',
          visible: true,
        },
        {
          id: 'ac-p-display',
          title: 'Dignified Gallery Display',
          description:
            'Full-height cork & linen pinboards celebrate process drawings at eye height rather than only finished crafts.',
          icon: 'award',
          tone: 'lavender',
          visible: true,
        },
      ],
    },
    galleryAndPlan: {
      visible: true,
      galleryHeading: {
        eyebrow: 'Explore the Studio',
        title: 'Inside the Atelier.',
        accentWord: 'Atelier',
        subtitle:
          'Planned around natural daylight windows, accessible wash basins, and multi-tier drying racks.',
      },
      gallery: [
        {
          id: 'ac-g-1',
          src: '/images/wondergarten/home/room-art-studio.jpg',
          alt: 'Sunlit preschool art atelier featuring dual standing easels and organized brush shelves',
          caption: 'Dual-sided standing easels positioned beside perimeter daylight.',
          zoneTag: 'Easel Bay',
          visible: true,
        },
        {
          id: 'ac-g-2',
          src: '/images/wondergarten/home/room-maker-space.jpg',
          alt: 'Tactile craft workbench with sorted loose natural materials and sculpting boards',
          caption: 'Mixed-media collage & loose-parts workbench for sculptural play.',
          zoneTag: 'Collage Bench',
          visible: true,
        },
      ],
      planHeading: {
        eyebrow: 'Room Planning',
        title: 'Wet-Dry Zoning & Storage Plan.',
        accentWord: 'Storage Plan',
        subtitle:
          'Separates wet easel & sink cleanup zones from dry paper archival shelves and horizontal drying racks.',
      },
      floorPlan: {
        src: '/images/wondergarten/learning-spaces/art-creativity-studio-floor-plan.svg',
        alt: 'Annotated architectural floor plan of Art & Creativity Studio showing easel bay, wet sink, collage bench, and drying rack',
      },
      floorPlanNotes:
        'Anchor standing easels and clay sinks over slip-resistant vinyl flooring with direct plumbing access. Keep the central group workbench unobstructed for collaborative mural days, with roll-out drying racks positioned right along the exit pinboard.',
      spatialZones: [
        {
          id: 'ac-z-1',
          title: 'North-Light Easel Studio',
          description: 'Four twin-sided vertical painting bays with integrated spill-proof cup rails.',
          areaShare: '28% Area',
          capacityNote: '6–8 standing painters',
          icon: 'creative',
          tone: 'sun',
          visible: true,
        },
        {
          id: 'ac-z-2',
          title: 'Child-Height Wet Wash & Clay Bar',
          description: '55 cm high ceramic twin basin with sediment traps and apron hooks.',
          areaShare: '20% Area',
          capacityNote: '4 simultaneous washers',
          icon: 'design',
          tone: 'sky',
          visible: true,
        },
        {
          id: 'ac-z-3',
          title: 'Central Collaborative Atelier Table',
          description: 'Standing-or-seated island for clay sculpting, printmaking, and textile weaving.',
          areaShare: '34% Area',
          capacityNote: '8–10 artists',
          icon: 'furniture',
          tone: 'mint',
          visible: true,
        },
        {
          id: 'ac-z-4',
          title: '16-Tier Drying & Process Pinboard',
          description: 'Mobile spring-loaded drying racks beside curated gallery wall frames.',
          areaShare: '18% Area',
          capacityNote: '32 wet sheets',
          icon: 'resources',
          tone: 'lavender',
          visible: true,
        },
      ],
    },
    inventoryAndActivities: {
      visible: true,
      productsHeading: {
        eyebrow: 'Products in This Room',
        title: 'Studio Easels, Tables & Drying Systems.',
        accentWord: 'Drying Systems',
        subtitle: 'Built for daily tempera, terracotta clay, and heavy classroom use.',
      },
      inventory: [
        {
          id: 'ac-prod-easel',
          title: 'Twin Birch Studio Easel',
          code: 'WG-AR-401',
          category: 'Art & Craft',
          dimensions: '680 × 560 × 1180 mm',
          ageGroup: '3 – 6 Years',
          image: '/images/wondergarten/home/room-art-studio.jpg',
          alt: 'Solid birch wood double-sided preschool painting easel with cup holders',
          summary: 'Height-adjustable acrylic & timber painting station with wash-tray ledges.',
          href: '/furniture?category=kindergarten-tables-chairs',
          visible: true,
        },
        {
          id: 'ac-prod-atelier',
          title: 'High-Pressure Atelier Work Island',
          code: 'WG-TB-405',
          category: 'Tables & Chairs',
          dimensions: '1600 × 900 × 540 mm',
          ageGroup: '3 – 6 Years',
          image: '/images/wondergarten/home/room-maker-space.jpg',
          alt: 'Washable preschool group craft table with edge-banded corners',
          summary: 'Stain-proof compact laminate surface engineered for clay rolling and printing.',
          href: '/furniture?category=kindergarten-tables-chairs',
          visible: true,
        },
        {
          id: 'ac-prod-caddy',
          title: 'Mobile Supply & Drying Station',
          code: 'WG-ST-412',
          category: 'Storage Solutions',
          dimensions: '950 × 450 × 920 mm',
          ageGroup: '3 – 6 Years',
          image: '/images/wondergarten/home/transform-after.jpg',
          alt: 'Rolling timber storage cabinet with segmented paper trays and drying racks',
          summary: 'Lockable caster storage housing A3 sketchbooks, brushes, and spring-hinge drying grids.',
          href: '/furniture?category=kindergarten-storage',
          visible: true,
        },
      ],
      activitiesHeading: {
        eyebrow: 'Activities & Experiences',
        title: 'Studio Invitations & Expressive Media.',
        accentWord: 'Expressive Media',
        subtitle: 'Develops fine-motor dexterity, color theory intuition, and joyful creative risk-taking.',
      },
      activities: [
        {
          id: 'ac-act-easel',
          title: 'Color Mixing at the Vertical Easel',
          domain: 'Visual Art & Shoulder Control',
          ageGroup: '3 – 6 Years',
          format: '2 – 8 Learners',
          description: 'Standing brushwork builds shoulder and wrist stability essential before pencil handwriting.',
          outcomes: ['Gross-to-fine shoulder strength', 'Primary-to-secondary discovery', 'Visual focus'],
          icon: 'creative',
          tone: 'sun',
          visible: true,
        },
        {
          id: 'ac-act-clay',
          title: 'Terracotta Pinch & Texture Sculpting',
          domain: 'Fine Motor & 3D Form',
          ageGroup: '3.5 – 6 Years',
          format: 'Small Group (25 mins)',
          description: 'Natural damp clay with pinecones, stamps, and wooden rollers builds hand strength.',
          outcomes: ['Finger dexterity', 'Three-dimensional spatial sense', 'Sensory grounding'],
          icon: 'play',
          tone: 'mint',
          visible: true,
        },
        {
          id: 'ac-act-collage',
          title: 'Loose-Parts Nature Collage',
          domain: 'Design Thinking & Patterning',
          ageGroup: '3 – 6 Years',
          format: 'Atelier Station (20 mins)',
          description: 'Arranging leaves, yarn, cardboard geometric tiles, and textured fabrics on backing boards.',
          outcomes: ['Visual composition', 'Material classification', 'Creative storytelling'],
          icon: 'discovery',
          tone: 'sky',
          visible: true,
        },
      ],
      experiences: [
        'Independent apron-on, paint, wash, and dry routines led by the child',
        'Process documentation walls celebrating multiple drafts and perspectives',
        'Cross-curricular murals bridging storybooks, seasons, and botanical study',
      ],
      cta: {
        label: 'Request Art Studio Package',
        href: '/request-quote',
        visible: true,
      },
    },
    closingCta: {
      visible: true,
      heading: {
        eyebrow: 'Ready to Equip?',
        title: 'Bring a Reggio-Inspired Atelier to Your Campus.',
        accentWord: 'Atelier',
        subtitle: 'Tell us your classroom count and plumbing layout for a custom studio proposal.',
      },
      cta: {
        label: 'Book Consultation',
        href: '/request-quote',
        visible: true,
      },
      image: {
        src: '/images/wondergarten/home/room-art-studio.jpg',
        alt: 'Sunlit preschool atelier with child-height art furniture',
      },
    },
  },
  {
    key: 'rumpus-room',
    slug: 'wondergarten-room-rumpus-room',
    published: true,
    categoryTag: 'Movement & Sensory',
    ageRange: '1.8 – 6 Years',
    footprint: '45 – 65 sq m',
    capacity: '16 – 22 Learners',
    roomOverview: {
      visible: true,
      heading: {
        eyebrow: 'Gross-Motor & Active Play',
        title: 'Rumpus Room — Built for Confident Movement.',
        accentWord: 'Movement',
        subtitle:
          'All-weather indoor movement hall combining high-density soft play hills, timber Pikler arches, and impact-cushioned perimeter safety pads.',
      },
      purpose:
        'Young learners need vigorous daily climbing, crawling, balancing, and rhythmic coordination—even during extreme summer heat or monsoon weeks. The Rumpus Room channels high physical energy through graded soft-play obstacles that safely stretch vestibular balance and cooperative turn-taking.',
      heroImage: {
        src: '/images/wondergarten/home/room-rumpus.jpg',
        alt: 'Rumpus Room lined with pastel soft play mounds, timber arches, and safety floor mats',
      },
      primaryCta: {
        label: 'Plan a Rumpus Room',
        href: '/request-quote',
        visible: true,
      },
      secondaryCta: {
        label: 'All Learning Spaces',
        href: '/learning-spaces',
        visible: true,
      },
      metrics: [
        { id: 'rr-m-age', label: 'Age Group', value: '1.8 – 6 Years', icon: 'age', visible: true },
        { id: 'rr-m-area', label: 'Ideal Area', value: '45 – 65 sq m', icon: 'architecture', visible: true },
        { id: 'rr-m-cap', label: 'Active Cohort', value: '16 – 22 Children', icon: 'play', visible: true },
        { id: 'rr-m-pad', label: 'Impact Rating', value: '50mm Foam Deck', icon: 'safety', visible: true },
      ],
      outcomePillars: [
        {
          id: 'rr-p-vestibular',
          title: 'Vestibular & Balance Confidence',
          description: 'Progressive arches, wedges, and stepping stones teach spatial awareness and safe risk assessment.',
          icon: 'play',
          tone: 'sky',
          visible: true,
        },
        {
          id: 'rr-p-safety',
          title: 'Zero Hard Wall Corners',
          description: 'Phthalate-free antibacterial PU leather pads line perimeter walls and columns for worry-free indoor tumbling.',
          icon: 'safety',
          tone: 'mint',
          visible: true,
        },
      ],
    },
    galleryAndPlan: {
      visible: true,
      galleryHeading: { eyebrow: 'Explore the Room', title: 'Inside the Rumpus Room.', accentWord: 'Rumpus Room' },
      gallery: [
        {
          id: 'rr-g-1',
          src: '/images/wondergarten/home/room-rumpus.jpg',
          alt: 'Pastel soft-play climbing course and timber balance arcs inside sunlit movement room',
          caption: 'Interlocking soft-play terrain and curved wooden climbers.',
          zoneTag: 'Climbing Course',
          visible: true,
        },
      ],
      planHeading: {
        eyebrow: 'Room Planning',
        title: 'Impact Cushioning & Movement Flow.',
        accentWord: 'Movement Flow',
      },
      floorPlan: {
        src: '/images/wondergarten/learning-spaces/rumpus-room-floor-plan.svg',
        alt: 'Rumpus Room 2D floor plan showing soft play zone, movement circuit, and shoe storage perimeter',
      },
      floorPlanNotes:
        'Dedicate at least 55% of floor area to open movement circuits lined with 50mm high-density impact mats, keeping rigid Pikler climbing frames anchored away from glass partitions.',
      spatialZones: [
        {
          id: 'rr-z-1',
          title: 'Soft-Play Climbing Zone',
          description: 'Tunnels, steps, and wedge slides wrapped in wipe-clean antibacterial vegan leather.',
          areaShare: '55% Area',
          icon: 'play',
          tone: 'sky',
          visible: true,
        },
        {
          id: 'rr-z-2',
          title: 'Cool-Down & Shoe Cubbies',
          description: 'Bench-height footwear storage and hydration pause bench near the exit.',
          areaShare: '20% Area',
          icon: 'safety',
          tone: 'mint',
          visible: true,
        },
      ],
    },
    inventoryAndActivities: {
      visible: true,
      productsHeading: { eyebrow: 'Products in This Room', title: 'Soft Play & Movement Modules.', accentWord: 'Modules' },
      inventory: [
        {
          id: 'rr-prod-bridge',
          title: 'Wondergarten Rainbow Soft-Play Set',
          code: 'WG-SP-501',
          category: 'Soft Play',
          dimensions: '2400 × 1200 × 600 mm',
          ageGroup: '1.8 – 5 Years',
          image: '/images/wondergarten/home/room-rumpus.jpg',
          alt: 'Multi-piece pastel foam climbing arches and padded steps',
          summary: '28 kg/m3 high-resilience foam modules with concealed child-safe zippers.',
          href: '/furniture?category=kindergarten-soft-play',
          visible: true,
        },
      ],
      activitiesHeading: { eyebrow: 'Activities & Experiences', title: 'Gross-Motor Circuits & Rhythm.', accentWord: 'Rhythm' },
      activities: [
        {
          id: 'rr-act-circuit',
          title: 'Obstacle & Balance Beam Trail',
          domain: 'Gross Motor & Coordination',
          ageGroup: '2 – 6 Years',
          description: 'Navigate textured foam hills, crawling tunnels, and low balance beams in small waves.',
          outcomes: ['Core stability', 'Cross-lateral coordination', 'Peer cheering'],
          icon: 'play',
          tone: 'sun',
          visible: true,
        },
      ],
      experiences: ['All-weather physical play', 'Safe indoor risk mastery', 'Cooperative relay circuits'],
      cta: { label: 'Plan Your Rumpus Room', href: '/request-quote', visible: true },
    },
    closingCta: {
      visible: true,
      heading: { eyebrow: 'Indoor Active Play', title: 'Convert an Unused Bay into a Safe Movement Hub.', accentWord: 'Movement Hub' },
      cta: { label: 'Get a Quote', href: '/request-quote', visible: true },
    },
  },
  {
    key: 'maker-space',
    slug: 'wondergarten-room-maker-space',
    published: true,
    categoryTag: 'Inquiry & STEM',
    ageRange: '3.5 – 6 Years',
    footprint: '35 – 48 sq m',
    capacity: '12 – 16 Learners',
    roomOverview: {
      visible: true,
      heading: {
        eyebrow: 'Early Engineering & Prototyping',
        title: 'Maker Space — Curiosity Built by Hand.',
        accentWord: 'by Hand',
        subtitle:
          'Child-scaled birchwood workbenches, tactile peg walls, magnetic gears, and sorted loose-parts stations inspiring early STEM design thinking.',
      },
      purpose:
        'Children think deeply when they can assemble, test, knock down, and rebuild. The Maker Space introduces foundational engineering through safe timber tools, sorted loose parts, ramp experiments, and pegboard wall challenges.',
      heroImage: {
        src: '/images/wondergarten/home/room-maker-space.jpg',
        alt: 'Preschool Maker Space with birchwood workbench, wooden pegboards, and sorted loose parts',
      },
      primaryCta: { label: 'Plan a Maker Space', href: '/request-quote', visible: true },
      secondaryCta: { label: 'All Learning Spaces', href: '/learning-spaces', visible: true },
      metrics: [
        { id: 'ms-m-age', label: 'Age Group', value: '3.5 – 6 Years', icon: 'age', visible: true },
        { id: 'ms-m-area', label: 'Ideal Area', value: '35 – 48 sq m', icon: 'architecture', visible: true },
        { id: 'ms-m-cap', label: 'Studio Group', value: '12 – 16 Makers', icon: 'setup', visible: true },
      ],
      outcomePillars: [
        {
          id: 'ms-p-tinker',
          title: 'Tactile Cause & Effect',
          description: 'Interlocking wooden gears, pulleys, and ramp tracks let children test hypotheses immediately.',
          icon: 'discovery',
          tone: 'sun',
          visible: true,
        },
        {
          id: 'ms-p-order',
          title: 'Shadow-Board Tool Organization',
          description: 'Visual silhouette pegboards make cleanup intuitive and teach classification by shape and size.',
          icon: 'setup',
          tone: 'lavender',
          visible: true,
        },
      ],
    },
    galleryAndPlan: {
      visible: true,
      galleryHeading: { eyebrow: 'Explore the Room', title: 'Inside the Maker Space.', accentWord: 'Maker Space' },
      gallery: [
        {
          id: 'ms-g-1',
          src: '/images/wondergarten/home/room-maker-space.jpg',
          alt: 'Child-height wooden workbench and wall-mounted loose parts pegboard',
          caption: 'Low joinery workbench anchored beside sorted loose-parts wall bins.',
          zoneTag: 'Workbench Zone',
          visible: true,
        },
      ],
      planHeading: { eyebrow: 'Room Planning', title: 'Bench & Build Track Layout.', accentWord: 'Layout' },
      floorPlan: {
        src: '/images/wondergarten/learning-spaces/maker-space-floor-plan.svg',
        alt: 'Maker Space 2D floor plan with timber workbenches, pegboard wall, and test track',
      },
      floorPlanNotes:
        'Anchor pegboards cleanly to solid walls beside sturdy timber workbenches and preserve an unobstructed 3m floor track for ramp, bridge, and rolling chassis trials.',
      spatialZones: [
        {
          id: 'ms-z-1',
          title: 'Timber Joinery Workbenches',
          description: 'Rounded hardwood benches with wooden clamps, mallets, and nut-and-bolt blocks.',
          areaShare: '40% Area',
          icon: 'setup',
          tone: 'sun',
          visible: true,
        },
        {
          id: 'ms-z-2',
          title: 'Floor Build & Ramp Test Zone',
          description: 'Cushioned low-pile mat for bridge building and gravity car ramps.',
          areaShare: '35% Area',
          icon: 'discovery',
          tone: 'mint',
          visible: true,
        },
      ],
    },
    inventoryAndActivities: {
      visible: true,
      productsHeading: { eyebrow: 'Products in This Room', title: 'Workbenches & Loose-Parts Walls.', accentWord: 'Walls' },
      inventory: [
        {
          id: 'ms-prod-bench',
          title: 'Early Engineers Timber Workbench',
          code: 'WG-MK-601',
          category: 'STEM & Maker',
          dimensions: '1100 × 600 × 580 mm',
          ageGroup: '3.5 – 6 Years',
          image: '/images/wondergarten/home/room-maker-space.jpg',
          alt: 'Solid beech and birch preschool maker bench with lower storage shelf',
          summary: 'Weighted anti-tip timber workbench built for wooden pegs, clamps, and block engineering.',
          href: '/furniture?category=kindergarten-tables-chairs',
          visible: true,
        },
      ],
      activitiesHeading: { eyebrow: 'Activities & Experiences', title: 'Build, Test & Iterate.', accentWord: 'Iterate' },
      activities: [
        {
          id: 'ms-act-bridges',
          title: 'Bridge Span Challenge',
          domain: 'Structural Reasoning & Collaboration',
          ageGroup: '4 – 6 Years',
          description: 'Pairs design unit-block spans able to carry wooden vehicles from tray to tray.',
          outcomes: ['Balance & load awareness', 'Peer iteration', 'Spatial vocabulary'],
          icon: 'discovery',
          tone: 'sky',
          visible: true,
        },
      ],
      experiences: ['Hands-on mechanical curiosity', 'Iterative design mindset', 'Collaborative building'],
      cta: { label: 'Equip Your Maker Space', href: '/request-quote', visible: true },
    },
    closingCta: {
      visible: true,
      heading: { eyebrow: 'Early STEM', title: 'Bring Tactile Prototyping Into Every Week.', accentWord: 'Every Week' },
      cta: { label: 'Book Consultation', href: '/request-quote', visible: true },
    },
  },
  {
    key: 'story-room',
    slug: 'wondergarten-room-story-room',
    published: true,
    categoryTag: 'Creative & Expressive',
    ageRange: '2 – 6 Years',
    footprint: '30 – 42 sq m',
    capacity: '18 – 24 Learners',
    roomOverview: {
      visible: true,
      heading: {
        eyebrow: 'Acoustic Literacy Amphitheater',
        title: 'Story Room — Where Language Comes Alive.',
        accentWord: 'Comes Alive',
        subtitle:
          'Curved two-tier storytelling risers, arched reading alcoves, puppet stages, and front-facing picture-book ledges in an acoustic sanctuary.',
      },
      purpose:
        'A love of reading begins with physical comfort and emotional magic. Our Story Room replaces stiff rows with curved cushioned amphitheater steps and warm book alcoves where every child can see illustrations clearly and fall in love with books.',
      heroImage: {
        src: '/images/wondergarten/home/room-story.jpg',
        alt: 'Story Room featuring arched reading alcove, cushioned steps, and front-facing bookshelves',
      },
      primaryCta: { label: 'Plan a Story Room', href: '/request-quote', visible: true },
      secondaryCta: { label: 'All Learning Spaces', href: '/learning-spaces', visible: true },
      metrics: [
        { id: 'sr-m-age', label: 'Age Group', value: '2 – 6 Years', icon: 'age', visible: true },
        { id: 'sr-m-area', label: 'Ideal Area', value: '30 – 42 sq m', icon: 'architecture', visible: true },
        { id: 'sr-m-cap', label: 'Story Circle', value: '18 – 24 Children', icon: 'reading', visible: true },
      ],
      outcomePillars: [
        {
          id: 'sr-p-covers',
          title: 'Face-Out Book Curation',
          description: 'Front-facing timber bookrails highlight illustrated covers so pre-readers choose stories independently.',
          icon: 'reading',
          tone: 'sun',
          visible: true,
        },
        {
          id: 'sr-p-acoustic',
          title: 'Acoustic Felt Intimacy',
          description: 'Upholstered step risers and fabric canopies soften echoes for expressive puppetry and drama.',
          icon: 'creative',
          tone: 'sky',
          visible: true,
        },
      ],
    },
    galleryAndPlan: {
      visible: true,
      galleryHeading: { eyebrow: 'Explore the Room', title: 'Inside the Story Room.', accentWord: 'Story Room' },
      gallery: [
        {
          id: 'sr-g-1',
          src: '/images/wondergarten/home/room-story.jpg',
          alt: 'Cozy reading archway flanked by forward-facing timber book shelves',
          caption: 'Arched reading sanctuary framed by low cover-display shelves.',
          zoneTag: 'Reading Alcove',
          visible: true,
        },
      ],
      planHeading: { eyebrow: 'Room Planning', title: 'Amphitheater & Reading Nook Plan.', accentWord: 'Nook Plan' },
      floorPlan: {
        src: '/images/wondergarten/learning-spaces/story-room-floor-plan.svg',
        alt: 'Story Room 2D architectural plan displaying two-tier storytelling amphitheater and book ledges',
      },
      floorPlanNotes:
        'Orient the curved riser seating away from window glare so children can focus effortlessly on picture books, flannel boards, and educator facial expressions.',
      spatialZones: [
        {
          id: 'sr-z-1',
          title: 'Two-Tier Storytelling Risers',
          description: 'Cushioned curved timber platforms providing clear front-to-back sightlines.',
          areaShare: '50% Area',
          icon: 'reading',
          tone: 'sky',
          visible: true,
        },
        {
          id: 'sr-z-2',
          title: 'Listening & Audio Nook',
          description: 'Padded corner alcoves equipped for bilingual audiobooks and quiet browsing.',
          areaShare: '30% Area',
          icon: 'creative',
          tone: 'sun',
          visible: true,
        },
      ],
    },
    inventoryAndActivities: {
      visible: true,
      productsHeading: { eyebrow: 'Products in This Room', title: 'Risers, Alcoves & Book Displays.', accentWord: 'Book Displays' },
      inventory: [
        {
          id: 'sr-prod-alcove',
          title: 'Arched Sanctuary Reading Nook',
          code: 'WG-RN-701',
          category: 'Reading Nooks',
          dimensions: '1800 × 650 × 1750 mm',
          ageGroup: '2 – 6 Years',
          image: '/images/wondergarten/home/room-story.jpg',
          alt: 'Curved timber reading alcove with upholstered cushioned bench',
          summary: 'Acoustic-lined reading bench flanked by angled book pockets.',
          href: '/furniture?category=kindergarten-reading-nooks',
          visible: true,
        },
      ],
      activitiesHeading: { eyebrow: 'Activities & Experiences', title: 'Storytelling, Drama & Phonics.', accentWord: 'Phonics' },
      activities: [
        {
          id: 'sr-act-puppet',
          title: 'Interactive Puppet Read-Aloud',
          domain: 'Listening & Oral Fluency',
          ageGroup: '2.5 – 6 Years',
          description: 'Educators lead call-and-response rhymes from the central storyteller chair.',
          outcomes: ['Phonemic rhythm', 'Listening empathy', 'Narrative recall'],
          icon: 'reading',
          tone: 'lavender',
          visible: true,
        },
      ],
      experiences: ['Warm bilingual story sessions', 'Independent picture-book browsing', 'Dramatic puppet retelling'],
      cta: { label: 'Plan a Story Room', href: '/request-quote', visible: true },
    },
    closingCta: {
      visible: true,
      heading: { eyebrow: 'Literacy Design', title: 'Create a Story Sanctuary Children Ask to Visit.', accentWord: 'Sanctuary' },
      cta: { label: 'Get a Quote', href: '/request-quote', visible: true },
    },
  },
  {
    key: 'sensorial-room',
    slug: 'wondergarten-room-sensorial-room',
    published: true,
    categoryTag: 'Movement & Sensory',
    ageRange: '2 – 6 Years',
    footprint: '28 – 38 sq m',
    capacity: '8 – 12 Learners',
    roomOverview: {
      visible: true,
      heading: {
        eyebrow: 'Tactile & Calm Regulation',
        title: 'Sensorial Room — Gentle Focus & Wonder.',
        accentWord: 'Wonder',
        subtitle:
          'Illuminated lightbox tables, Montessori sensory boards, acoustic wall cocoons, and dimmable circadian fixtures crafted for mindful discrimination.',
      },
      purpose:
        'Young children make sense of their environment through touch, sound, weight, and light before abstract words take hold. The Sensorial Room gives learners a calm retreat to refine tactile discrimination and regulate emotions.',
      heroImage: {
        src: '/images/wondergarten/home/room-sensorial.jpg',
        alt: 'Calm Sensorial Room featuring wooden Montessori tactile boards and soft lightbox station',
      },
      primaryCta: { label: 'Plan a Sensorial Room', href: '/request-quote', visible: true },
      secondaryCta: { label: 'All Learning Spaces', href: '/learning-spaces', visible: true },
      metrics: [
        { id: 'sn-m-age', label: 'Age Group', value: '2 – 6 Years', icon: 'age', visible: true },
        { id: 'sn-m-area', label: 'Ideal Area', value: '28 – 38 sq m', icon: 'architecture', visible: true },
        { id: 'sn-m-cap', label: 'Calm Pod', value: '8 – 12 Children', icon: 'environment', visible: true },
      ],
      outcomePillars: [
        {
          id: 'sn-p-calm',
          title: 'Low-Glare Circadian Lighting',
          description: 'Dimmable warm ceiling coves replace harsh overhead glare to support calm sensory focus.',
          icon: 'safety',
          tone: 'lavender',
          visible: true,
        },
        {
          id: 'sn-p-tactile',
          title: 'Refined Sensory Grading',
          description: 'Natural timber textures, acoustic bells, and backlit color panels hone fine observation.',
          icon: 'discovery',
          tone: 'mint',
          visible: true,
        },
      ],
    },
    galleryAndPlan: {
      visible: true,
      galleryHeading: { eyebrow: 'Explore the Room', title: 'Inside the Sensorial Room.', accentWord: 'Sensorial Room' },
      gallery: [
        {
          id: 'sn-g-1',
          src: '/images/wondergarten/home/room-sensorial.jpg',
          alt: 'Peaceful sensorial room with wood tactile walls and glowing light table',
          caption: 'Illuminated translucent sorting table beside textured timber wall panels.',
          zoneTag: 'Lightbox & Tactile',
          visible: true,
        },
      ],
      planHeading: { eyebrow: 'Room Planning', title: 'Sensory Zoning & Dimming Layout.', accentWord: 'Layout' },
      floorPlan: {
        src: '/images/wondergarten/learning-spaces/sensorial-room-floor-plan.svg',
        alt: 'Sensorial Room 2D plan displaying tactile wall, lightbox lab, and calm self-regulation cocoons',
      },
      floorPlanNotes:
        'Isolate the Sensorial Room from corridor noise using acoustic door seals and soft wool drapes; provide separate dimmer controls for ambient ceiling wash vs. lightbox focus tables.',
      spatialZones: [
        {
          id: 'sn-z-1',
          title: 'Lightbox Exploration Station',
          description: 'Low-voltage LED translucent table for color tiles, x-rays, and sand tracing.',
          areaShare: '35% Area',
          icon: 'discovery',
          tone: 'sky',
          visible: true,
        },
        {
          id: 'sn-z-2',
          title: 'Acoustic Self-Regulation Cocoons',
          description: 'Soft upholstered pods offering quiet sensory downtime inside inclusive campuses.',
          areaShare: '35% Area',
          icon: 'environment',
          tone: 'lavender',
          visible: true,
        },
      ],
    },
    inventoryAndActivities: {
      visible: true,
      productsHeading: { eyebrow: 'Products in This Room', title: 'Lightboxes & Tactile Furniture.', accentWord: 'Furniture' },
      inventory: [
        {
          id: 'sn-prod-lightbox',
          title: 'LED Translucent Sensory Table',
          code: 'WG-SN-801',
          category: 'Sensory Play',
          dimensions: '900 × 650 × 500 mm',
          ageGroup: '2 – 6 Years',
          image: '/images/wondergarten/home/room-sensorial.jpg',
          alt: 'Child-height glowing lightbox table with solid birchwood frame',
          summary: 'Cool-touch diffused LED light table with dimming dial and recessed border lip.',
          href: '/furniture?category=kindergarten-soft-play',
          visible: true,
        },
      ],
      activitiesHeading: { eyebrow: 'Activities & Experiences', title: 'Light, Sound & Texture Labs.', accentWord: 'Texture Labs' },
      activities: [
        {
          id: 'sn-act-light',
          title: 'Translucent Color Layering',
          domain: 'Visual Perception & Calm Inquiry',
          ageGroup: '2.5 – 6 Years',
          description: 'Children overlap acrylic discs and natural leaves across the backlit discovery tray.',
          outcomes: ['Visual discrimination', 'Calm concentration', 'Hue naming'],
          icon: 'discovery',
          tone: 'mint',
          visible: true,
        },
      ],
      experiences: ['Calm sensory grounding', 'Montessori grading exercises', 'Inclusive quiet focus'],
      cta: { label: 'Plan a Sensorial Room', href: '/request-quote', visible: true },
    },
    closingCta: {
      visible: true,
      heading: { eyebrow: 'Inclusive Wellness', title: 'Add a Calm Sensory Sanctuary to Your School.', accentWord: 'Sanctuary' },
      cta: { label: 'Book Consultation', href: '/request-quote', visible: true },
    },
  },
  {
    key: 'discovery-room',
    slug: 'wondergarten-room-discovery-room',
    published: true,
    categoryTag: 'Inquiry & STEM',
    ageRange: '3 – 6 Years',
    footprint: '36 – 50 sq m',
    capacity: '14 – 20 Learners',
    roomOverview: {
      visible: true,
      heading: {
        eyebrow: 'Nature Inquiry & Foundational STEM',
        title: 'Discovery Room — Wonder Meets Observation.',
        accentWord: 'Observation',
        subtitle:
          'Sunlit botanical window benches, magnifying science islands, specimen cabinets, and water-play measurement stations.',
      },
      purpose:
        'Children are natural scientists long before formal lab textbooks arrive. The Discovery Room surrounds young learners with living plants, stones, magnifiers, balance scales, and clean measurement troughs so every question triggers hands-on investigation.',
      heroImage: {
        src: '/images/wondergarten/home/room-discovery.jpg',
        alt: 'Discovery Room with sunlit plant observation bench, magnifying tools, and low STEM tables',
      },
      primaryCta: { label: 'Plan a Discovery Room', href: '/request-quote', visible: true },
      secondaryCta: { label: 'All Learning Spaces', href: '/learning-spaces', visible: true },
      metrics: [
        { id: 'dr-m-age', label: 'Age Group', value: '3 – 6 Years', icon: 'age', visible: true },
        { id: 'dr-m-area', label: 'Ideal Area', value: '36 – 50 sq m', icon: 'architecture', visible: true },
        { id: 'dr-m-cap', label: 'Lab Group', value: '14 – 20 Explorers', icon: 'discovery', visible: true },
      ],
      outcomePillars: [
        {
          id: 'dr-p-nature',
          title: 'Biophilic Daily Stewardship',
          description: 'Window-side planter benches let learners water herbs, chart leaf growth, and observe life cycles.',
          icon: 'environment',
          tone: 'mint',
          visible: true,
        },
        {
          id: 'dr-p-measure',
          title: 'Playful Early Measurement',
          description: 'Timber balance scales, funnels, and water troughs introduce volume, weight, and sinking vs. floating.',
          icon: 'discovery',
          tone: 'sky',
          visible: true,
        },
      ],
    },
    galleryAndPlan: {
      visible: true,
      galleryHeading: { eyebrow: 'Explore the Room', title: 'Inside the Discovery Room.', accentWord: 'Discovery Room' },
      gallery: [
        {
          id: 'dr-g-1',
          src: '/images/wondergarten/home/room-discovery.jpg',
          alt: 'Sunlit preschool science and nature lab with low specimen tables and indoor greenery',
          caption: 'Window-lit botanical inquiry bench beside magnifying exploration tables.',
          zoneTag: 'Nature Bench',
          visible: true,
        },
      ],
      planHeading: { eyebrow: 'Room Planning', title: 'Daylight & Specimen Flow.', accentWord: 'Specimen Flow' },
      floorPlan: {
        src: '/images/wondergarten/learning-spaces/discovery-room-floor-plan.svg',
        alt: 'Discovery Room 2D plan detailing botanical window bench, magnifying islands, and water trough',
      },
      floorPlanNotes:
        'Position indoor greenery trays beside maximum daylight exposure and place splash-resistant tiled bays beneath mobile sand/water measurement troughs.',
      spatialZones: [
        {
          id: 'dr-z-1',
          title: 'Botanical Window Bench',
          description: 'Low-level waterproof sill planters for class herbs, germination jars, and daily misting.',
          areaShare: '30% Area',
          icon: 'environment',
          tone: 'mint',
          visible: true,
        },
        {
          id: 'dr-z-2',
          title: 'Magnifying Specimen Islands',
          description: 'Hexagonal investigation tables equipped with tray recesses for pinecones, shells, and lenses.',
          areaShare: '40% Area',
          icon: 'discovery',
          tone: 'sky',
          visible: true,
        },
      ],
    },
    inventoryAndActivities: {
      visible: true,
      productsHeading: { eyebrow: 'Products in This Room', title: 'Inquiry Tables & Specimen Racks.', accentWord: 'Specimen Racks' },
      inventory: [
        {
          id: 'dr-prod-island',
          title: 'Recessed STEM Discovery Table',
          code: 'WG-DS-901',
          category: 'Discovery & STEM',
          dimensions: '1300 × 900 × 520 mm',
          ageGroup: '3 – 6 Years',
          image: '/images/wondergarten/home/room-discovery.jpg',
          alt: 'Birchwood science inquiry table with shallow removable observation tray',
          summary: 'Flush birch rim prevents specimens and water drops from rolling onto the floor.',
          href: '/furniture?category=kindergarten-tables-chairs',
          visible: true,
        },
      ],
      activitiesHeading: { eyebrow: 'Activities & Experiences', title: 'Observe, Hypothesize & Record.', accentWord: 'Record' },
      activities: [
        {
          id: 'dr-act-germination',
          title: 'Seed Sprout & Sunlight Journal',
          domain: 'Life Science & Observation',
          ageGroup: '3 – 6 Years',
          description: 'Children track moisture, root growth, and leaf emergence with hand lenses and drawing cards.',
          outcomes: ['Scientific observation', 'Living-care habits', 'Early charting'],
          icon: 'environment',
          tone: 'mint',
          visible: true,
        },
      ],
      experiences: ['Real-world nature wonder', 'Hands-on sink-or-float testing', 'Micro-observation journaling'],
      cta: { label: 'Plan Your Discovery Room', href: '/request-quote', visible: true },
    },
    closingCta: {
      visible: true,
      heading: { eyebrow: 'Early Science', title: 'Bring Hands-On Nature Inquiry Indoors.', accentWord: 'Indoors' },
      cta: { label: 'Request Space Plan', href: '/request-quote', visible: true },
    },
  },
];

/**
 * Two distinct mocked CMS room records exported for automated tests, editor presets,
 * and integration verification without backend dependency.
 */
export const MOCK_WONDER_ROOM_RECORD: WgLearningSpaceRoomContract =
  DEFAULT_LEARNING_SPACES_CATALOG[0];

export const MOCK_ART_STUDIO_ROOM_RECORD: WgLearningSpaceRoomContract =
  DEFAULT_LEARNING_SPACES_CATALOG[1];

export const MOCK_LEARNING_SPACE_RECORDS: readonly [
  WgLearningSpaceRoomContract,
  WgLearningSpaceRoomContract,
] = [MOCK_WONDER_ROOM_RECORD, MOCK_ART_STUDIO_ROOM_RECORD];

export const DEFAULT_LEARNING_SPACES_INDEX_CONFIG: WgLearningSpacesIndexContract = {
  hero: {
    visible: true,
    heading: {
      eyebrow: 'Wondergarten Learning Spaces',
      title: 'Signature Rooms Designed to Inspire Little Wonders.',
      accentWord: 'Little Wonders',
      subtitle:
        'Explore seven purpose-built early-years environments—each complete with architectural floor zoning, child-scaled birch furniture, and curriculum-mapped activities.',
    },
    primaryCta: {
      label: 'Explore Wonder Room',
      href: '/learning-spaces/wonder-room',
      visible: true,
    },
    secondaryCta: {
      label: 'Design Your Kindergarten',
      href: '/design-planning',
      visible: true,
    },
    heroMedia: {
      src: '/images/wondergarten/home/room-wonder.jpg',
      alt: 'Wondergarten signature Wonder Room with circular gathering carpet, birch storage, and cozy reading nook',
    },
    highlights: [
      '7 Signature Early-Years Rooms',
      '2D & 3D Architectural Zoning Included',
      'Matched to Birchwood Furniture & Safety Specs',
    ],
  },
  spacesSection: {
    visible: true,
    heading: {
      eyebrow: 'Room Directory',
      title: 'Seven Purpose-Built Learning Environments.',
      accentWord: 'Environments',
      subtitle:
        'Filter by focus area or open any space to inspect floor plans, furniture recommendations, and classroom activities.',
    },
    emptyMessage: 'No learning spaces match your current filter. Reset filters to view all available spaces.',
    spaces: DEFAULT_LEARNING_SPACES_CATALOG.map((room) => ({
      id: `ls-card-${room.key}`,
      key: room.key,
      title: room.roomOverview.heading.title.split('—')[0].trim(),
      subtitle: room.roomOverview.heading.subtitle,
      badge: room.roomOverview.heading.eyebrow,
      categoryTag: room.categoryTag,
      ageRange: room.ageRange,
      footprint: room.footprint,
      image: room.roomOverview.heroImage.src,
      alt: room.roomOverview.heroImage.alt,
      href: roomKeyToPath(room.key),
      highlights: room.inventoryAndActivities.experiences.slice(0, 3),
      published: room.published,
      visible: true,
    })),
  },
  planningIntegration: {
    visible: true,
    heading: {
      eyebrow: 'Architectural Alignment',
      title: 'Every Room Built Into One Cohesive Campus.',
      accentWord: 'Campus',
      subtitle:
        'Mix our seven room templates to match your real estate footprint, age cohorts, and pedagogical vision.',
    },
    pillars: [
      {
        id: 'ls-int-1',
        title: 'Curriculum-to-Floorplan Mapping',
        description: 'Each room maps Montessori, Reggio Emilia, or play-based outcomes directly into spatial square footage.',
        icon: 'architecture',
        tone: 'sky',
        visible: true,
      },
      {
        id: 'ls-int-2',
        title: 'Modular Furniture Coordination',
        description: 'Every piece inside a learning space shares rounded timber safety standards and finish palettes.',
        icon: 'furniture',
        tone: 'sun',
        visible: true,
      },
      {
        id: 'ls-int-3',
        title: 'Turnkey Room Rollout',
        description: 'Receive ready-for-tender 2D layouts, BOQ bills of materials, and scheduled site installation.',
        icon: 'install',
        tone: 'mint',
        visible: true,
      },
    ],
    cta: {
      label: 'Explore Full Furniture Catalogue',
      href: '/furniture',
      visible: true,
    },
  },
  closingCta: {
    visible: true,
    heading: {
      eyebrow: 'Need Custom Room Sizing?',
      title: 'Let Our Architects Map Your Learning Spaces.',
      accentWord: 'Learning Spaces',
      subtitle: 'Share your total floor area and classroom count for a tailored multi-room plan.',
    },
    cta: {
      label: 'Request a Design Consultation',
      href: '/request-quote',
      visible: true,
    },
    image: {
      src: '/images/wondergarten/home/closing-consultation.jpg',
      alt: 'Wondergarten early-years furniture and campus planning sample kit',
    },
  },
};

export function findRoomPresetByKey(roomKey?: string | null): WgLearningSpaceRoomContract {
  const normalized = normalizeLearningSpaceKey(roomKey);
  if (normalized) {
    const exact = DEFAULT_LEARNING_SPACES_CATALOG.find((room) => room.key === normalized);
    if (exact) {
      return exact;
    }
    const aliases: Record<string, string> = {
      'active-play': 'rumpus-room',
      'creative-zone': 'art-creativity-studio',
      'reading-corner': 'story-room',
      'discovery-lab': 'discovery-room',
      'sensory-room': 'sensorial-room',
    };
    const mapped = aliases[normalized];
    if (mapped) {
      const aliased = DEFAULT_LEARNING_SPACES_CATALOG.find((room) => room.key === mapped);
      if (aliased) return aliased;
    }
  }
  return DEFAULT_LEARNING_SPACES_CATALOG[0];
}

function sanitizeSpaceLink(
  raw: unknown,
  fallback: WgLinkField,
  publishedPaths?: ReadonlySet<string>,
  isPreview = false
): WgLinkField {
  const normalized = normalizeWgLink(raw, fallback);
  if (normalized.visible === false || !normalized.label.trim()) {
    return { ...normalized, visible: false };
  }
  if (!isCleanLearningSpaceHref(normalized.href)) {
    return { ...normalized, href: '', visible: false };
  }
  if (!isPreview && !isLearningSpaceDestinationPublished(normalized.href, publishedPaths)) {
    return { ...normalized, visible: false };
  }
  return normalized;
}

function sanitizeOptionalSpaceLink(
  raw: unknown,
  fallback: WgLinkField | undefined,
  publishedPaths?: ReadonlySet<string>,
  isPreview = false
): WgLinkField | undefined {
  if (!fallback && !isPlainObject(raw)) {
    return undefined;
  }
  return sanitizeSpaceLink(raw, fallback ?? { label: '', href: '' }, publishedPaths, isPreview);
}

function normalizeMetrics(raw: unknown, fallback: WgRoomMetric[]): WgRoomMetric[] {
  if (Array.isArray(raw)) {
    return filterVisibleWgItems(
      raw.filter(isPlainObject).map((item, idx) => ({
        id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `metric-${idx + 1}`,
        label: typeof item.label === 'string' ? item.label.trim() : '',
        value: typeof item.value === 'string' ? item.value.trim() : '',
        icon: pickIcon(item.icon, fallback[idx]?.icon),
        visible: item.visible !== false,
      }))
    ).filter((m) => m.label && m.value);
  }
  return filterVisibleWgItems(fallback);
}

function normalizeOutcomePillars(raw: unknown, fallback: WgFeatureItem[]): WgFeatureItem[] {
  if (Array.isArray(raw)) {
    return filterVisibleWgItems(
      raw.filter(isPlainObject).map((item, idx) => ({
        id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `pillar-${idx + 1}`,
        title: typeof item.title === 'string' ? item.title.trim() : '',
        description: typeof item.description === 'string' ? item.description.trim() : undefined,
        icon: pickIcon(item.icon, fallback[idx]?.icon ?? 'check'),
        tone: pickTone(item.tone, fallback[idx]?.tone ?? 'sky'),
        visible: item.visible !== false,
      }))
    ).filter((item) => item.title.length > 0);
  }
  return filterVisibleWgItems(fallback);
}

function normalizeGallery(raw: unknown, fallback: WgRoomGalleryItem[]): WgRoomGalleryItem[] {
  if (Array.isArray(raw)) {
    return filterVisibleWgItems(
      raw.filter(isPlainObject).map((item, idx) => {
        const media = normalizeWgMedia(
          { src: item.src, alt: item.alt },
          { src: '', alt: typeof item.caption === 'string' ? item.caption : '' }
        );
        return {
          id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `gallery-${idx + 1}`,
          src: media.src,
          alt: media.alt,
          caption: typeof item.caption === 'string' && item.caption.trim() ? item.caption.trim() : undefined,
          zoneTag: typeof item.zoneTag === 'string' && item.zoneTag.trim() ? item.zoneTag.trim() : undefined,
          visible: item.visible !== false,
        };
      })
    ).filter((item) => Boolean(item.src || item.alt || item.caption));
  }
  return filterVisibleWgItems(fallback);
}

function normalizeSpatialZones(raw: unknown, fallback: WgRoomZoneSpec[]): WgRoomZoneSpec[] {
  if (Array.isArray(raw)) {
    return filterVisibleWgItems(
      raw.filter(isPlainObject).map((item, idx) => ({
        id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `zone-${idx + 1}`,
        title: typeof item.title === 'string' ? item.title.trim() : '',
        description: typeof item.description === 'string' ? item.description.trim() : '',
        areaShare:
          typeof item.areaShare === 'string' && item.areaShare.trim() ? item.areaShare.trim() : undefined,
        capacityNote:
          typeof item.capacityNote === 'string' && item.capacityNote.trim()
            ? item.capacityNote.trim()
            : undefined,
        icon: pickIcon(item.icon, fallback[idx]?.icon ?? 'design'),
        tone: pickTone(item.tone, fallback[idx]?.tone ?? 'sky'),
        visible: item.visible !== false,
      }))
    ).filter((item) => item.title.length > 0);
  }
  return filterVisibleWgItems(fallback);
}

function normalizeProductInventory(
  raw: unknown,
  fallback: WgRoomProductItem[],
  publishedPaths?: ReadonlySet<string>,
  isPreview = false
): WgRoomProductItem[] {
  if (Array.isArray(raw)) {
    return filterVisibleWgItems(
      raw.filter(isPlainObject).map((item, idx) => {
        const title = typeof item.title === 'string' ? item.title.trim() : '';
        const media = normalizeWgMedia(
          { src: item.image, alt: item.alt },
          { src: '', alt: title }
        );
        const rawHref = typeof item.href === 'string' ? item.href.trim() : '';
        const href =
          rawHref &&
          isCleanLearningSpaceHref(rawHref) &&
          (isPreview || isLearningSpaceDestinationPublished(rawHref, publishedPaths))
            ? rawHref
            : undefined;
        return {
          id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `inv-${idx + 1}`,
          title,
          code: typeof item.code === 'string' && item.code.trim() ? item.code.trim() : undefined,
          category:
            typeof item.category === 'string' && item.category.trim()
              ? item.category.trim()
              : undefined,
          dimensions:
            typeof item.dimensions === 'string' && item.dimensions.trim()
              ? item.dimensions.trim()
              : undefined,
          ageGroup:
            typeof item.ageGroup === 'string' && item.ageGroup.trim()
              ? item.ageGroup.trim()
              : undefined,
          price: typeof item.price === 'number' && Number.isFinite(item.price) ? item.price : undefined,
          image: media.src,
          alt: media.alt || title,
          summary:
            typeof item.summary === 'string' && item.summary.trim() ? item.summary.trim() : undefined,
          ...(href ? { href } : {}),
          visible: item.visible !== false,
        };
      })
    ).filter((item) => item.title.length > 0);
  }
  return filterVisibleWgItems(fallback).map((item) => {
    const safeItemHref =
      item.href &&
      isCleanLearningSpaceHref(item.href) &&
      (isPreview || isLearningSpaceDestinationPublished(item.href, publishedPaths))
        ? item.href
        : undefined;
    return { ...item, href: safeItemHref };
  });
}

function normalizeActivities(raw: unknown, fallback: WgRoomActivityItem[]): WgRoomActivityItem[] {
  if (Array.isArray(raw)) {
    return filterVisibleWgItems(
      raw.filter(isPlainObject).map((item, idx) => ({
        id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `act-${idx + 1}`,
        title: typeof item.title === 'string' ? item.title.trim() : '',
        domain: typeof item.domain === 'string' && item.domain.trim() ? item.domain.trim() : 'Learning Domain',
        ageGroup:
          typeof item.ageGroup === 'string' && item.ageGroup.trim() ? item.ageGroup.trim() : undefined,
        format: typeof item.format === 'string' && item.format.trim() ? item.format.trim() : undefined,
        description: typeof item.description === 'string' ? item.description.trim() : '',
        outcomes: Array.isArray(item.outcomes)
          ? item.outcomes
              .filter((entry): entry is string => typeof entry === 'string' && entry.trim().length > 0)
              .map((entry) => entry.trim())
          : undefined,
        icon: pickIcon(item.icon, fallback[idx]?.icon ?? 'play'),
        tone: pickTone(item.tone, fallback[idx]?.tone ?? 'mint'),
        visible: item.visible !== false,
      }))
    ).filter((item) => item.title.length > 0);
  }
  return filterVisibleWgItems(fallback);
}

/**
 * Resolves a learning-space room CMS payload into a validated contract aligned with
 * `WG_EDITOR_CONTRACT_REGISTRY['learning-space']` while preserving intentional empty states
 * and missing media values when explicitly configured.
 */
/**
 * Resolves the active SiteContext for Wondergarten learning spaces,
 * allowing explicit test/SSR overrides while defaulting to the window location.
 */
export function resolveLearningSpaceSiteContext(override?: SiteContext): SiteContext {
  if (override) {
    return override;
  }
  if (typeof window !== 'undefined' && window.location) {
    const resolved = resolveSite(
      window.location.hostname || 'localhost',
      window.location.protocol || 'http:',
      window.location.port || '',
      window.location.pathname || '/'
    );
    return resolved.site === 'wondergarten' ? resolved : { ...resolved, site: 'wondergarten' };
  }
  return {
    site: 'wondergarten',
    mainOrigin: 'https://schoolmart.in',
    basename: '',
  };
}

/**
 * Validates and resolves an optional admin edit URL from props or page metadata.
 */
export function resolveSafeAdminEditUrl(adminEditUrl?: string, pageId?: number): string | null {
  return safeHref(adminEditUrl || (pageId ? `/admin/pages/${pageId}/edit` : undefined));
}

export function resolveLearningSpaceRoomConfig(
  pageData?: Record<string, unknown> | Partial<WgLearningSpaceRoomContract> | null,
  options: ResolveLearningSpaceRoomOptions = {}
): WgLearningSpaceRoomContract {
  const { publishedPaths, isPreview = false, pagePublished } = options;

  let rawCandidate: Record<string, unknown> = {};
  if (isPlainObject(pageData)) {
    const rawPage = pageData as Record<string, unknown>;
    if (isPlainObject(rawPage.wondergartenLearningSpace)) {
      rawCandidate = rawPage.wondergartenLearningSpace;
    } else if (isPlainObject(rawPage.learningSpaceLayout)) {
      rawCandidate = rawPage.learningSpaceLayout;
    } else if (
      isPlainObject(rawPage.roomOverview) ||
      isPlainObject(rawPage.galleryAndPlan) ||
      isPlainObject(rawPage.inventoryAndActivities) ||
      typeof rawPage.key === 'string' ||
      typeof rawPage.published === 'boolean'
    ) {
      rawCandidate = rawPage;
    }
  }

  const candidateKey =
    (typeof rawCandidate.key === 'string' && normalizeLearningSpaceKey(rawCandidate.key)) ||
    normalizeLearningSpaceKey(options.roomKey);
  const preset = findRoomPresetByKey(candidateKey);
  const resolvedKey = candidateKey || preset.key;

  const rawOverview = isPlainObject(rawCandidate.roomOverview) ? rawCandidate.roomOverview : {};
  const rawGalleryPlan = isPlainObject(rawCandidate.galleryAndPlan)
    ? rawCandidate.galleryAndPlan
    : {};
  const rawInvAct = isPlainObject(rawCandidate.inventoryAndActivities)
    ? rawCandidate.inventoryAndActivities
    : {};
  const rawClosing = isPlainObject(rawCandidate.closingCta) ? rawCandidate.closingCta : {};

  // Respect explicitly cleared media objects ({ src: '' }) so missing-media states can be rendered/tested
  const heroImage = isPlainObject(rawOverview.heroImage)
    ? normalizeWgMedia(rawOverview.heroImage, { src: '', alt: preset.roomOverview.heroImage.alt })
    : normalizeWgMedia(undefined, preset.roomOverview.heroImage);

  const floorPlan = isPlainObject(rawGalleryPlan.floorPlan)
    ? normalizeWgMedia(rawGalleryPlan.floorPlan, {
        src: '',
        alt: preset.galleryAndPlan.floorPlan.alt,
      })
    : normalizeWgMedia(undefined, preset.galleryAndPlan.floorPlan);

  const closingImage = isPlainObject(rawClosing.image)
    ? normalizeWgMedia(rawClosing.image, { src: '', alt: preset.closingCta.image?.alt ?? '' })
    : preset.closingCta.image
      ? normalizeWgMedia(undefined, preset.closingCta.image)
      : undefined;

  const roomPublished =
    pagePublished === false
      ? false
      : typeof rawCandidate.published === 'boolean'
        ? rawCandidate.published
        : preset.published;

  return {
    key: resolvedKey,
    slug:
      typeof rawCandidate.slug === 'string' && rawCandidate.slug.trim()
        ? rawCandidate.slug.trim()
        : candidateKey === preset.key
          ? preset.slug
          : roomKeyToSlug(resolvedKey),
    published: roomPublished,
    categoryTag:
      typeof rawCandidate.categoryTag === 'string' && rawCandidate.categoryTag.trim()
        ? rawCandidate.categoryTag.trim()
        : preset.categoryTag,
    ageRange:
      typeof rawCandidate.ageRange === 'string' ? rawCandidate.ageRange.trim() : preset.ageRange,
    footprint:
      typeof rawCandidate.footprint === 'string' ? rawCandidate.footprint.trim() : preset.footprint,
    capacity:
      typeof rawCandidate.capacity === 'string' ? rawCandidate.capacity.trim() : preset.capacity,
    roomOverview: {
      visible: rawOverview.visible !== false,
      heading: normalizeWgHeading(rawOverview.heading, preset.roomOverview.heading),
      purpose:
        typeof rawOverview.purpose === 'string'
          ? rawOverview.purpose.trim()
          : preset.roomOverview.purpose,
      heroImage,
      primaryCta: sanitizeSpaceLink(
        rawOverview.primaryCta,
        preset.roomOverview.primaryCta,
        publishedPaths,
        isPreview
      ),
      secondaryCta: sanitizeOptionalSpaceLink(
        rawOverview.secondaryCta,
        preset.roomOverview.secondaryCta,
        publishedPaths,
        isPreview
      ),
      metrics: normalizeMetrics(rawOverview.metrics, preset.roomOverview.metrics),
      outcomePillars: normalizeOutcomePillars(
        rawOverview.outcomePillars,
        preset.roomOverview.outcomePillars
      ),
    },
    galleryAndPlan: {
      visible: rawGalleryPlan.visible !== false,
      galleryHeading: normalizeWgHeading(
        rawGalleryPlan.galleryHeading,
        preset.galleryAndPlan.galleryHeading
      ),
      gallery: normalizeGallery(rawGalleryPlan.gallery, preset.galleryAndPlan.gallery),
      planHeading: normalizeWgHeading(rawGalleryPlan.planHeading, preset.galleryAndPlan.planHeading),
      floorPlan,
      floorPlanNotes:
        typeof rawGalleryPlan.floorPlanNotes === 'string'
          ? rawGalleryPlan.floorPlanNotes.trim()
          : preset.galleryAndPlan.floorPlanNotes,
      spatialZones: normalizeSpatialZones(
        rawGalleryPlan.spatialZones,
        preset.galleryAndPlan.spatialZones
      ),
    },
    inventoryAndActivities: {
      visible: rawInvAct.visible !== false,
      productsHeading: normalizeWgHeading(
        rawInvAct.productsHeading,
        preset.inventoryAndActivities.productsHeading
      ),
      inventory: normalizeProductInventory(
        rawInvAct.inventory,
        preset.inventoryAndActivities.inventory,
        publishedPaths,
        isPreview
      ),
      activitiesHeading: normalizeWgHeading(
        rawInvAct.activitiesHeading,
        preset.inventoryAndActivities.activitiesHeading
      ),
      activities: normalizeActivities(rawInvAct.activities, preset.inventoryAndActivities.activities),
      experiences: Array.isArray(rawInvAct.experiences)
        ? rawInvAct.experiences
            .filter((entry): entry is string => typeof entry === 'string' && entry.trim().length > 0)
            .map((entry) => entry.trim())
        : [...preset.inventoryAndActivities.experiences],
      cta: sanitizeSpaceLink(
        rawInvAct.cta,
        preset.inventoryAndActivities.cta,
        publishedPaths,
        isPreview
      ),
    },
    closingCta: {
      visible: rawClosing.visible !== false,
      heading: normalizeWgHeading(rawClosing.heading, preset.closingCta.heading),
      cta: sanitizeSpaceLink(rawClosing.cta, preset.closingCta.cta, publishedPaths, isPreview),
      ...(closingImage ? { image: closingImage } : {}),
    },
  };
}

/**
 * Resolves the Learning Spaces Index CMS payload with unpublished-room filtering and safe URLs.
 */
export function resolveLearningSpacesIndexConfig(
  pageData?: Record<string, unknown> | Partial<WgLearningSpacesIndexContract> | null,
  options: ResolveLearningSpacesIndexOptions = {}
): WgLearningSpacesIndexContract {
  const { publishedPaths, isPreview = false } = options;

  let rawCandidate: Record<string, unknown> = {};
  if (isPlainObject(pageData)) {
    const rawPage = pageData as Record<string, unknown>;
    if (isPlainObject(rawPage.wondergartenLearningSpacesIndex)) {
      rawCandidate = rawPage.wondergartenLearningSpacesIndex;
    } else if (isPlainObject(rawPage.learningSpacesIndex)) {
      rawCandidate = rawPage.learningSpacesIndex;
    } else if (
      isPlainObject(rawPage.hero) ||
      isPlainObject(rawPage.spacesSection) ||
      isPlainObject(rawPage.planningIntegration)
    ) {
      rawCandidate = rawPage;
    }
  }

  const rawHero = isPlainObject(rawCandidate.hero) ? rawCandidate.hero : {};
  const heroMedia = isPlainObject(rawHero.heroMedia)
    ? normalizeWgMedia(rawHero.heroMedia, {
        src: '',
        alt: DEFAULT_LEARNING_SPACES_INDEX_CONFIG.hero.heroMedia.alt,
      })
    : normalizeWgMedia(undefined, DEFAULT_LEARNING_SPACES_INDEX_CONFIG.hero.heroMedia);

  const rawSpacesSection = isPlainObject(rawCandidate.spacesSection)
    ? rawCandidate.spacesSection
    : {};
  const rawSpacesList = Array.isArray(rawSpacesSection.spaces)
    ? rawSpacesSection.spaces
    : DEFAULT_LEARNING_SPACES_INDEX_CONFIG.spacesSection.spaces;

  const spaces: WgLearningSpacesIndexCard[] = filterVisibleWgItems(
    rawSpacesList.filter(isPlainObject).map((rawCard, idx) => {
      const fallback = DEFAULT_LEARNING_SPACES_INDEX_CONFIG.spacesSection.spaces[idx];
      const normalizedKey =
        normalizeLearningSpaceKey(typeof rawCard.key === 'string' ? rawCard.key : fallback?.key) ||
        `space-${idx + 1}`;
      const roomHref = roomKeyToPath(normalizedKey);
      const rawHref =
        typeof rawCard.href === 'string' && isCleanLearningSpaceHref(rawCard.href)
          ? rawCard.href.trim()
          : roomHref;
      const media = isPlainObject(rawCard) && 'image' in rawCard
        ? normalizeWgMedia(
            { src: rawCard.image, alt: rawCard.alt },
            { src: '', alt: typeof rawCard.title === 'string' ? rawCard.title : fallback?.alt ?? '' }
          )
        : normalizeWgMedia(
            { src: fallback?.image, alt: fallback?.alt ?? '' },
            { src: fallback?.image ?? '', alt: fallback?.alt ?? '' }
          );
      return {
        id:
          typeof rawCard.id === 'string' && rawCard.id.trim()
            ? rawCard.id.trim()
            : (fallback?.id ?? `ls-card-${normalizedKey}`),
        key: normalizedKey,
        title:
          typeof rawCard.title === 'string' && rawCard.title.trim()
            ? rawCard.title.trim()
            : (fallback?.title ?? 'Learning Space'),
        subtitle:
          typeof rawCard.subtitle === 'string'
            ? rawCard.subtitle.trim()
            : fallback?.subtitle,
        badge:
          typeof rawCard.badge === 'string' && rawCard.badge.trim()
            ? rawCard.badge.trim()
            : fallback?.badge,
        categoryTag:
          typeof rawCard.categoryTag === 'string' && rawCard.categoryTag.trim()
            ? rawCard.categoryTag.trim()
            : (fallback?.categoryTag ?? 'Signature Room'),
        ageRange:
          typeof rawCard.ageRange === 'string' && rawCard.ageRange.trim()
            ? rawCard.ageRange.trim()
            : fallback?.ageRange,
        footprint:
          typeof rawCard.footprint === 'string' && rawCard.footprint.trim()
            ? rawCard.footprint.trim()
            : fallback?.footprint,
        image: media.src,
        alt: media.alt,
        href: rawHref,
        highlights: Array.isArray(rawCard.highlights)
          ? rawCard.highlights
              .filter((entry): entry is string => typeof entry === 'string' && entry.trim().length > 0)
              .map((entry) => entry.trim())
          : fallback?.highlights,
        published:
          typeof rawCard.published === 'boolean' ? rawCard.published : (fallback?.published ?? true),
        visible: rawCard.visible !== false,
      };
    })
  ).filter((card) => isLearningSpacePublished(card, publishedPaths, isPreview));

  const rawIntegration = isPlainObject(rawCandidate.planningIntegration)
    ? rawCandidate.planningIntegration
    : {};
  const rawClosing = isPlainObject(rawCandidate.closingCta) ? rawCandidate.closingCta : {};
  const closingImage = isPlainObject(rawClosing.image)
    ? normalizeWgMedia(rawClosing.image, {
        src: '',
        alt: DEFAULT_LEARNING_SPACES_INDEX_CONFIG.closingCta.image?.alt ?? '',
      })
    : DEFAULT_LEARNING_SPACES_INDEX_CONFIG.closingCta.image
      ? normalizeWgMedia(undefined, DEFAULT_LEARNING_SPACES_INDEX_CONFIG.closingCta.image)
      : undefined;

  return {
    hero: {
      visible: rawHero.visible !== false,
      heading: normalizeWgHeading(rawHero.heading, DEFAULT_LEARNING_SPACES_INDEX_CONFIG.hero.heading),
      primaryCta: sanitizeSpaceLink(
        rawHero.primaryCta,
        DEFAULT_LEARNING_SPACES_INDEX_CONFIG.hero.primaryCta,
        publishedPaths,
        isPreview
      ),
      secondaryCta: sanitizeOptionalSpaceLink(
        rawHero.secondaryCta,
        DEFAULT_LEARNING_SPACES_INDEX_CONFIG.hero.secondaryCta,
        publishedPaths,
        isPreview
      ),
      heroMedia,
      highlights: Array.isArray(rawHero.highlights)
        ? rawHero.highlights
            .filter((entry): entry is string => typeof entry === 'string' && entry.trim().length > 0)
            .map((entry) => entry.trim())
        : [...(DEFAULT_LEARNING_SPACES_INDEX_CONFIG.hero.highlights ?? [])],
    },
    spacesSection: {
      visible: rawSpacesSection.visible !== false,
      heading: normalizeWgHeading(
        rawSpacesSection.heading,
        DEFAULT_LEARNING_SPACES_INDEX_CONFIG.spacesSection.heading
      ),
      emptyMessage:
        typeof rawSpacesSection.emptyMessage === 'string' && rawSpacesSection.emptyMessage.trim()
          ? rawSpacesSection.emptyMessage.trim()
          : DEFAULT_LEARNING_SPACES_INDEX_CONFIG.spacesSection.emptyMessage,
      spaces,
    },
    planningIntegration: {
      visible: rawIntegration.visible !== false,
      heading: normalizeWgHeading(
        rawIntegration.heading,
        DEFAULT_LEARNING_SPACES_INDEX_CONFIG.planningIntegration.heading
      ),
      pillars: normalizeOutcomePillars(
        rawIntegration.pillars,
        DEFAULT_LEARNING_SPACES_INDEX_CONFIG.planningIntegration.pillars
      ),
      cta: sanitizeOptionalSpaceLink(
        rawIntegration.cta,
        DEFAULT_LEARNING_SPACES_INDEX_CONFIG.planningIntegration.cta,
        publishedPaths,
        isPreview
      ),
    },
    closingCta: {
      visible: rawClosing.visible !== false,
      heading: normalizeWgHeading(
        rawClosing.heading,
        DEFAULT_LEARNING_SPACES_INDEX_CONFIG.closingCta.heading
      ),
      cta: sanitizeSpaceLink(
        rawClosing.cta,
        DEFAULT_LEARNING_SPACES_INDEX_CONFIG.closingCta.cta,
        publishedPaths,
        isPreview
      ),
      ...(closingImage ? { image: closingImage } : {}),
    },
  };
}
