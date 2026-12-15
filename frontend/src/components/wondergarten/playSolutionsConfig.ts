import type { CatalogueProduct } from '@/hooks/useWondergartenCatalogue';
import type { WondergartenProject } from '@/hooks/useWondergartenProjects';
import { normalizeWgMedia, type WgHeadingBlock, type WgMediaField } from './contracts';
import { isCleanNavigationPath, isDestinationPublished } from './headerConfig';
import { WONDERGARTEN_TONES, type WgTone } from './tokens';
import { WONDERGARTEN_ICON_MAP, type WgIconKey } from './WondergartenMedia';

export const PLAY_SOLUTIONS_PAGE_KEY = 'wondergarten-page-play-solutions';
export const PLAY_SOLUTIONS_ROUTE_PATH = '/play-solutions';

export const PLAY_SOLUTION_CATEGORY_IDS = [
  'indoor',
  'outdoor',
  'sensory',
  'soft-play',
] as const;

export type PlaySolutionCategoryId = (typeof PLAY_SOLUTION_CATEGORY_IDS)[number];

export interface PlaySolutionCategoryItem {
  id: PlaySolutionCategoryId;
  title: string;
  tagline: string;
  description: string;
  highlights: string[];
  icon: WgIconKey;
  tone: WgTone;
  image: WgMediaField;
  /** Documented age guidance from CMS only. Empty when unapproved/unavailable. */
  ageGuidance: string;
  /** Documented safety specifications/notes from CMS only. Never invent certifications or claims. */
  safetyInfo: string;
  productGroupLabel: string;
  productGroupHref: string;
  projectCategory: string;
  visible: boolean;
}

export interface PlaySolutionsConfig {
  hero: {
    heading: Required<Pick<WgHeadingBlock, 'eyebrow' | 'title' | 'subtitle'>>;
    heroImage: WgMediaField;
  };
  categories: PlaySolutionCategoryItem[];
  productsSection: {
    visible: boolean;
    heading: Required<Pick<WgHeadingBlock, 'eyebrow' | 'title' | 'subtitle'>>;
  };
  projectsSection: {
    visible: boolean;
    heading: Required<Pick<WgHeadingBlock, 'eyebrow' | 'title' | 'subtitle'>>;
  };
  quoteNote: string;
}

const VALID_TONES = new Set<string>(WONDERGARTEN_TONES);

const CATEGORY_MATCH_TERMS: Record<PlaySolutionCategoryId, string[]> = {
  indoor: ['indoor', 'rumpus', 'climb', 'arch', 'balance', 'active play', 'indoor play'],
  outdoor: ['outdoor', 'courtyard', 'yard', 'garden', 'sand', 'water', 'outdoor play'],
  sensory: ['sensory', 'sensorial', 'tactile', 'light', 'calm', 'discovery', 'reading'],
  'soft-play': ['soft play', 'soft-play', 'foam', 'mat', 'cushion', 'toddler', 'wedge'],
};

const DEFAULT_CATEGORY_SPECS: readonly PlaySolutionCategoryItem[] = [
  {
    id: 'indoor',
    title: 'Indoor Play',
    tagline: 'Active Classroom Zones',
    description:
      'Modular climbing arches, balance paths, role-play structures, and reconfigurable floor layouts built for purposeful daily movement inside early-years rooms.',
    highlights: [
      'Balanced mix of energetic movement paths and calm regrouping alcoves',
      'Scaled to preserve clear educator sightlines across the classroom floor',
      'Flexible pieces that transition easily between guided sessions and free exploration',
    ],
    icon: 'play',
    tone: 'sun',
    image: {
      src: '/images/wondergarten/play-solutions/indoor-play.jpg',
      alt: 'Sunlit indoor kindergarten active play studio with birchwood climbing arch and cushioned mats',
    },
    ageGuidance: '',
    safetyInfo: '',
    productGroupLabel: 'Explore Soft Play & Active Group',
    productGroupHref: '/furniture?category=kindergarten-soft-play',
    projectCategory: '',
    visible: true,
  },
  {
    id: 'outdoor',
    title: 'Outdoor Play',
    tagline: 'Courtyard & Natural Playscapes',
    description:
      'Open-air balance trails, timber movement decks, sand-and-water exploration channels, and nature-connected play zones tailored to campus courtyards.',
    highlights: [
      'Gross-motor climbing mounds, stepping logs, and cooperative courtyard stations',
      'Tactile sand, water, and planting corners encouraging outdoor inquiry',
      'Clear perimeter flow linking indoor learning studios to sheltered outdoor bays',
    ],
    icon: 'environment',
    tone: 'mint',
    image: {
      src: '/images/wondergarten/play-solutions/outdoor-play.jpg',
      alt: 'Scandinavian kindergarten outdoor play courtyard with natural timber balance logs and sand-water station',
    },
    ageGuidance: '',
    safetyInfo: '',
    productGroupLabel: 'Browse Campus Furniture & Play Group',
    productGroupHref: '/furniture',
    projectCategory: '',
    visible: true,
  },
  {
    id: 'sensory',
    title: 'Sensory Play',
    tagline: 'Tactile Focus & Regulation',
    description:
      'Dedicated multi-sensory alcoves pairing warm light tables, textured discovery boards, and calm acoustic nooks for focused early exploration.',
    highlights: [
      'Illuminated sorting surfaces, tactile wall panels, and natural texture trays',
      'Low-glare warm lighting and quiet corners supporting emotional regulation',
      'Child-height open display trays encouraging self-directed inquiry',
    ],
    icon: 'discovery',
    tone: 'sky',
    image: {
      src: '/images/wondergarten/home/room-sensorial.jpg',
      alt: 'Calm preschool sensorial play room with tactile discovery boards and soft lightbox station',
    },
    ageGuidance: '',
    safetyInfo: '',
    productGroupLabel: 'Explore Reading & Sensory Nooks',
    productGroupHref: '/furniture?category=kindergarten-reading-nooks',
    projectCategory: '',
    visible: true,
  },
  {
    id: 'soft-play',
    title: 'Soft Play',
    tagline: 'Cushioned Early Movement',
    description:
      'Cushioned modular blocks, gentle climbing wedges, crawling tunnels, and perimeter floor pads shaped around early gross-motor confidence.',
    highlights: [
      'Soft modular mounds, steps, and mats supporting early balance and coordination',
      'Restrained pastel-and-timber palette aligned with calm classroom interiors',
      'Rearrangeable layouts suited to toddler rooms, rumpus spaces, and discovery hubs',
    ],
    icon: 'setup',
    tone: 'lavender',
    image: {
      src: '/images/wondergarten/home/room-rumpus.jpg',
      alt: 'Sunlit soft play studio with pastel modular climbers, arches, and perimeter mats',
    },
    ageGuidance: '',
    safetyInfo: '',
    productGroupLabel: 'Browse Soft Play Catalogue Group',
    productGroupHref: '/furniture?category=kindergarten-soft-play',
    projectCategory: '',
    visible: true,
  },
];

const DEFAULT_HERO = {
  heading: {
    eyebrow: 'Experiential Play Systems',
    title: 'Indoor, Outdoor, Sensory & Soft Play.',
    subtitle:
      'Explore four purpose-planned play categories engineered around early childhood movement, tactile curiosity, and clear campus zoning.',
  },
  heroImage: {
    src: '/images/wondergarten/play-solutions/outdoor-play.jpg',
    alt: 'Scandinavian kindergarten outdoor and campus play courtyard with natural timber trails and sand-water station',
  },
};

const DEFAULT_PRODUCTS_SECTION = {
  visible: true,
  heading: {
    eyebrow: 'Connected Product Groups',
    title: 'Furniture & Equipment for This Play Category.',
    subtitle:
      'Published Schoolmart catalogue items and category groups paired with the selected play environment.',
  },
};

const DEFAULT_PROJECTS_SECTION = {
  visible: true,
  heading: {
    eyebrow: 'Campus References',
    title: 'Published Projects Featuring Play Environments.',
    subtitle:
      'Explore completed campus setups from Schoolmart once published.',
  },
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function readText(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function pickTone(raw: unknown, fallback: WgTone): WgTone {
  return typeof raw === 'string' && VALID_TONES.has(raw) ? (raw as WgTone) : fallback;
}

function pickIcon(raw: unknown, fallback: WgIconKey): WgIconKey {
  return typeof raw === 'string' &&
    Object.prototype.hasOwnProperty.call(WONDERGARTEN_ICON_MAP, raw)
    ? (raw as WgIconKey)
    : fallback;
}

function normalizeHighlights(raw: unknown, fallback: string[]): string[] {
  if (!Array.isArray(raw)) {
    return [...fallback];
  }
  return raw.filter((item): item is string => typeof item === 'string');
}

/**
 * Validates clean navigation paths and safe relative/HTTP(S) links without legacy `/p/` segments.
 */
export function isCleanPlaySolutionsHref(rawHref: unknown): rawHref is string {
  if (typeof rawHref !== 'string') {
    return false;
  }
  const trimmed = rawHref.trim();
  if (!trimmed) {
    return false;
  }
  if (/^\/p(?:[/?#]|$)/i.test(trimmed)) {
    return false;
  }
  return isCleanNavigationPath(trimmed);
}

/**
 * Resolves a product group link only when it is clean and not marked unpublished.
 */
export function resolvePublishedPlayHref(
  rawHref: unknown,
  publishedPaths?: ReadonlySet<string>
): string {
  if (!isCleanPlaySolutionsHref(rawHref)) {
    return '';
  }
  const trimmed = rawHref.trim();
  return isDestinationPublished(trimmed, publishedPaths) ? trimmed : '';
}

/**
 * Normalizes raw CMS payload for `/play-solutions` (`wondergartenPlaySolutions` or page config object).
 */
export function playSolutionsConfig(value: unknown): PlaySolutionsConfig {
  const root = isPlainObject(value) ? value : {};
  const source = isPlainObject(root.wondergartenPlaySolutions)
    ? root.wondergartenPlaySolutions
    : root;

  const rawHero = isPlainObject(source.hero) ? source.hero : {};
  const rawHeading = isPlainObject(rawHero.heading) ? rawHero.heading : {};

  const heading = {
    eyebrow: readText(rawHeading.eyebrow, DEFAULT_HERO.heading.eyebrow),
    title: readText(rawHeading.title, DEFAULT_HERO.heading.title),
    subtitle: readText(rawHeading.subtitle, DEFAULT_HERO.heading.subtitle),
  };

  const heroImage =
    rawHero.heroImage !== undefined
      ? normalizeWgMedia(rawHero.heroImage)
      : normalizeWgMedia(DEFAULT_HERO.heroImage);

  const hasExplicitCategories = Array.isArray(source.categories);
  const rawCategories = hasExplicitCategories
    ? (source.categories as unknown[]).filter(isPlainObject)
    : [];

  const categories: PlaySolutionCategoryItem[] = DEFAULT_CATEGORY_SPECS.map((preset) => {
    const saved = rawCategories.find((entry) => entry.id === preset.id);
    const hasSavedImage = Boolean(saved && saved.image !== undefined);
    return {
      id: preset.id,
      title: readText(saved?.title, preset.title),
      tagline: readText(saved?.tagline, preset.tagline),
      description: readText(saved?.description, preset.description),
      highlights: normalizeHighlights(saved?.highlights, preset.highlights),
      icon: pickIcon(saved?.icon, preset.icon),
      tone: pickTone(saved?.tone, preset.tone),
      image: hasSavedImage
        ? normalizeWgMedia(saved?.image)
        : normalizeWgMedia(preset.image),
      ageGuidance: readText(saved?.ageGuidance, preset.ageGuidance),
      safetyInfo: readText(saved?.safetyInfo, preset.safetyInfo),
      productGroupLabel: readText(saved?.productGroupLabel, preset.productGroupLabel),
      productGroupHref:
        saved && typeof saved.productGroupHref === 'string'
          ? saved.productGroupHref
          : preset.productGroupHref,
      projectCategory: readText(saved?.projectCategory, preset.projectCategory),
      visible: hasExplicitCategories ? Boolean(saved && saved.visible !== false) : preset.visible,
    };
  });

  const rawProductsSection = isPlainObject(source.productsSection) ? source.productsSection : {};
  const rawProductsHeading = isPlainObject(rawProductsSection.heading)
    ? rawProductsSection.heading
    : {};

  const rawProjectsSection = isPlainObject(source.projectsSection) ? source.projectsSection : {};
  const rawProjectsHeading = isPlainObject(rawProjectsSection.heading)
    ? rawProjectsSection.heading
    : {};

  return {
    hero: {
      heading: {
        eyebrow: heading.eyebrow,
        title: heading.title,
        subtitle: heading.subtitle,
      },
      heroImage,
    },
    categories,
    productsSection: {
      visible: rawProductsSection.visible !== false,
      heading: {
        eyebrow: readText(rawProductsHeading.eyebrow, DEFAULT_PRODUCTS_SECTION.heading.eyebrow),
        title: readText(rawProductsHeading.title, DEFAULT_PRODUCTS_SECTION.heading.title),
        subtitle: readText(rawProductsHeading.subtitle, DEFAULT_PRODUCTS_SECTION.heading.subtitle),
      },
    },
    projectsSection: {
      visible: rawProjectsSection.visible !== false,
      heading: {
        eyebrow: readText(rawProjectsHeading.eyebrow, DEFAULT_PROJECTS_SECTION.heading.eyebrow),
        title: readText(rawProjectsHeading.title, DEFAULT_PROJECTS_SECTION.heading.title),
        subtitle: readText(rawProjectsHeading.subtitle, DEFAULT_PROJECTS_SECTION.heading.subtitle),
      },
    },
    quoteNote: readText(source.quoteNote, ''),
  };
}

/**
 * Builds clean quote-handoff URL parameters consumed by Schoolmart's `/request-quote` form
 * while preserving the visitor's selected play solution category.
 */
export function buildPlaySolutionQuoteParams(categoryTitle: string): URLSearchParams {
  return new URLSearchParams({
    ref_sol: categoryTitle.trim(),
    ref_intent: 'Play solution enquiry',
  });
}

function collectMatchTerms(category: PlaySolutionCategoryItem): string[] {
  const customCategoryTag = category.projectCategory.trim().toLowerCase();
  const baseTerms = CATEGORY_MATCH_TERMS[category.id] ?? [category.title.toLowerCase()];
  return Array.from(
    new Set([
      ...(customCategoryTag ? [customCategoryTag] : []),
      ...baseTerms,
      category.title.toLowerCase(),
    ])
  ).filter(Boolean);
}

/**
 * Filters published `CatalogueProduct` items matching the selected play category.
 * Returns `[]` cleanly when no published products match rather than fabricating inventory.
 */
export function filterProductsForPlayCategory(
  products: readonly CatalogueProduct[],
  category: PlaySolutionCategoryItem | undefined,
  limit = 3
): CatalogueProduct[] {
  if (!category || !Array.isArray(products) || products.length === 0) {
    return [];
  }
  const activeProducts = products.filter(
    (product) =>
      product &&
      product.active !== false &&
      typeof product.slug === 'string' &&
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(product.slug)
  );
  if (activeProducts.length === 0) {
    return [];
  }

  const terms = collectMatchTerms(category);
  const matched = activeProducts.filter((product) => {
    const haystack = [
      product.name,
      product.category?.name ?? '',
      product.category?.slug ?? '',
      product.specifications ?? '',
    ]
      .join(' ')
      .toLowerCase();
    return terms.some((term) => haystack.includes(term));
  });

  return matched.slice(0, limit);
}

/**
 * Filters published `WondergartenProject` records matching the selected play category.
 * Falls back to other published projects only when `projectCategory` is unspecified and
 * no direct keyword match exists; never invents synthetic client projects.
 */
export function filterProjectsForPlayCategory(
  projects: readonly WondergartenProject[],
  category: PlaySolutionCategoryItem | undefined,
  limit = 3
): WondergartenProject[] {
  if (!category || !Array.isArray(projects) || projects.length === 0) {
    return [];
  }

  const customTag = category.projectCategory.trim().toLowerCase();
  const terms = collectMatchTerms(category);

  const matched = projects.filter((project) => {
    const projectCat = (project.category || '').toLowerCase();
    if (customTag) {
      return projectCat.includes(customTag) || project.title.toLowerCase().includes(customTag);
    }
    const haystack = `${project.title} ${project.category} ${project.description}`.toLowerCase();
    return terms.some((term) => haystack.includes(term));
  });

  if (matched.length > 0) {
    return matched.slice(0, limit);
  }

  if (customTag) {
    return [];
  }

  return projects.slice(0, limit);
}
