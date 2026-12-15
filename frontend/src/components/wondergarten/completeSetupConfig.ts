import { mainSiteLink } from '@/lib/enquiry-attribution';
import { safeHref } from '@/lib/richtext-normalizer';
import {
  normalizeWgHeading,
  normalizeWgLink,
  normalizeWgMedia,
  type WgHeadingBlock,
  type WgLinkField,
  type WgMediaField,
} from './contracts';
import { isCleanNavigationPath, isDestinationPublished } from './headerConfig';
import { DEFAULT_WG_HOME_CONFIG } from './homeConfig';
import { WONDERGARTEN_TONES, type WgTone } from './tokens';
import type { WgStepTone } from './WondergartenCards';
import { WONDERGARTEN_ICON_MAP, type WgIconKey } from './WondergartenMedia';

export const COMPLETE_SETUP_PAGE_KEY = 'wondergarten-page-complete-setup';
export const COMPLETE_SETUP_PAGE_DATA_KEY = 'wondergartenCompleteSetup';
export const COMPLETE_SETUP_ROUTE_PATH = '/complete-setup';
export const COMPLETE_SETUP_PLANNER_PATH = '/kindergarten-planner';
export const COMPLETE_SETUP_CONSULTATION_PATH = '/request-quote';

const VALID_TONES = new Set<string>(WONDERGARTEN_TONES);
const VALID_STEP_TONES = new Set<string>(['plan', 'design', 'install', ...WONDERGARTEN_TONES]);
const VALID_ICONS = new Set<string>(Object.keys(WONDERGARTEN_ICON_MAP));
const CLEAN_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export interface CompleteSetupStageItem {
  id: string;
  label: string;
  phaseSummary: string;
  description: string;
  deliverables: string[];
  tone: WgStepTone;
  icon: WgIconKey;
  visible: boolean;
}

export interface CompleteSetupBeforeAfterItem {
  id: string;
  label: string;
  beforeLabel: string;
  afterLabel: string;
  beforeImage: string;
  beforeAlt: string;
  afterImage: string;
  afterAlt: string;
  caption: string;
  mode: 'split' | 'toggle';
  visible: boolean;
}

export interface CompleteSetupCriterion {
  id: string;
  label: string;
  description: string;
  visible: boolean;
}

export interface CompleteSetupPackageItem {
  id: string;
  slug: string;
  badge: string;
  title: string;
  tagline: string;
  summary: string;
  recommendedFor: string;
  highlights: string[];
  comparisonValues: Record<string, string>;
  tone: WgTone;
  ctaLabel: string;
  visible: boolean;
}

export interface CompleteSetupPackageStatus {
  isComplete: boolean;
  canLaunchPlanner: boolean;
  missingFields: string[];
  missingCriteriaCount: number;
}

export interface CompleteSetupConfig {
  hero: {
    visible: boolean;
    heading: Required<Pick<WgHeadingBlock, 'eyebrow' | 'title' | 'accentWord' | 'subtitle'>>;
    heroImage: WgMediaField;
    highlights: string[];
    primaryCta: WgLinkField;
    secondaryCta: WgLinkField;
  };
  journey: {
    visible: boolean;
    heading: Required<Pick<WgHeadingBlock, 'eyebrow' | 'title' | 'accentWord' | 'subtitle'>>;
    stages: CompleteSetupStageItem[];
  };
  transformations: {
    visible: boolean;
    heading: Required<Pick<WgHeadingBlock, 'eyebrow' | 'title' | 'accentWord' | 'subtitle'>>;
    items: CompleteSetupBeforeAfterItem[];
  };
  packagesSection: {
    visible: boolean;
    heading: Required<Pick<WgHeadingBlock, 'eyebrow' | 'title' | 'accentWord' | 'subtitle'>>;
    comparisonHeading: string;
    plannerButtonLabel: string;
    consultationFallbackLabel: string;
    incompleteBadgeLabel: string;
    criteria: CompleteSetupCriterion[];
    packages: CompleteSetupPackageItem[];
  };
  closingCta: {
    visible: boolean;
    heading: {
      eyebrow: string;
      title: string;
      subtitle: string;
    };
    primaryCta: WgLinkField;
    secondaryCta: WgLinkField;
    image: WgMediaField;
  };
}

const DEFAULT_STAGE_DELIVERABLES: Record<string, { phaseSummary: string; deliverables: string[]; icon: WgIconKey }> = {
  'proc-1': {
    phaseSummary: 'Architectural Audit',
    deliverables: [
      'Site measurement and daylight orientation notes',
      'Doorway, washroom access, and supervision review',
      'Room-by-room structural constraints mapping',
    ],
    icon: 'architecture',
  },
  'proc-2': {
    phaseSummary: 'Pedagogy Mapping',
    deliverables: [
      'Age-group room allocation across campus wings',
      'Pedagogy-aligned activity zone matrix',
      'Teacher workflow and storage requirements',
    ],
    icon: 'curriculum',
  },
  'proc-3': {
    phaseSummary: 'Spatial Zoning',
    deliverables: [
      '2D floor plans with child-safe circulation paths',
      'Calm vs active acoustic adjacency separation',
      'Educator sightline verification across zones',
    ],
    icon: 'design',
  },
  'proc-4': {
    phaseSummary: '3D Visualisation',
    deliverables: [
      'Illustrative room elevation visuals and colour palette',
      'Age-appropriate storage and seating placement preview',
      'Finish schedule sign-off prior to production',
    ],
    icon: 'discovery',
  },
  'proc-5': {
    phaseSummary: 'Product Curation',
    deliverables: [
      'Height-matched birch furniture and soft-play schedule',
      'Tactile learning kits and reading alcove pieces',
      'Interactive classroom technology pairings where required',
    ],
    icon: 'furniture',
  },
  'proc-6': {
    phaseSummary: 'Precision Fabrication',
    deliverables: [
      'Smooth rounded-edge joinery and factory quality checks',
      'Modular storage and activity unit staging',
      'Room-labelled flat-pack and pre-assembled dispatch',
    ],
    icon: 'setup',
  },
  'proc-7': {
    phaseSummary: 'On-Site Fit-Out',
    deliverables: [
      'Coordinated room-by-room furniture and zone placement',
      'Wall-mounted sensory boards and reading nook installation',
      'Active-zone surfacing and perimeter walkthrough checks',
    ],
    icon: 'play',
  },
  'proc-8': {
    phaseSummary: 'Campus Readiness',
    deliverables: [
      'Final room inspection with school leadership',
      'Educator orientation on modular zone reconfiguration',
      'Handover dossier with care guidance and room key',
    ],
    icon: 'award',
  },
};

const DEFAULT_CRITERIA: CompleteSetupCriterion[] = [
  {
    id: 'crit-spatial',
    label: 'Spatial Design & 3D Visuals',
    description: '2D layout zoning and visual room concept alignment',
    visible: true,
  },
  {
    id: 'crit-furniture',
    label: 'Age-Graded Furniture',
    description: 'Height-matched chairs, tables, and child-height storage',
    visible: true,
  },
  {
    id: 'crit-zones',
    label: 'Activity & Reading Zones',
    description: 'Dedicated reading alcoves, art benches, and discovery bays',
    visible: true,
  },
  {
    id: 'crit-tech',
    label: 'Smart Classroom Technology',
    description: 'Interactive panel and early coding readiness',
    visible: true,
  },
  {
    id: 'crit-handover',
    label: 'Installation & Handover',
    description: 'On-site placement, inspection, and team walkthrough',
    visible: true,
  },
];

const DEFAULT_PACKAGES: CompleteSetupPackageItem[] = [
  {
    id: 'pkg-foundation-room',
    slug: 'foundation-room-setup',
    badge: 'Single Room',
    title: 'Foundation Classroom Setup',
    tagline: 'Focused single-room fit-out for launching or upgrading an early-years classroom.',
    summary:
      'Pairs child-height furniture, a front-facing reading alcove, and organised learning corners for one classroom footprint.',
    recommendedFor: 'Single classrooms, playgroup studios, or phased room upgrades',
    highlights: [
      '2D classroom zone layout plan',
      'Height-graded seating, group tables, and open cubbies',
      'Reading nook and tactile storage starter set',
      'Coordinated delivery and room placement',
    ],
    comparisonValues: {
      'crit-spatial': '2D zone layout',
      'crit-furniture': 'Core seating, tables & open shelving',
      'crit-zones': 'Reading alcove & display corner',
      'crit-tech': 'Optional add-on readiness',
      'crit-handover': 'Delivery, assembly & room check',
    },
    tone: 'sky',
    ctaLabel: 'Plan Foundation Setup',
    visible: true,
  },
  {
    id: 'pkg-signature-wing',
    slug: 'signature-wing-setup',
    badge: 'Multi-Room Wing',
    title: 'Signature Kindergarten Wing',
    tagline: 'Integrated design, bespoke room zones, and cohesive furniture across multiple stages.',
    summary:
      'Connects Nursery, LKG, and UKG classrooms with shared discovery corners, calm reading zones, and illustrative 3D concept planning.',
    recommendedFor: 'Preschool wings with multiple age rooms and shared activity bays',
    highlights: [
      'Architectural zoning + illustrative 3D visual concept',
      'Stage-matched furniture across connected classrooms',
      'Shared art, sensory, or reading studio configuration',
      'On-site installation supervision & educator walkthrough',
    ],
    comparisonValues: {
      'crit-spatial': '2D floor plan + 3D concept views',
      'crit-furniture': 'Multi-stage classroom & studio fit-out',
      'crit-zones': 'Multiple themed corners & soft play bays',
      'crit-tech': 'Recessed panel-ready teaching wall',
      'crit-handover': 'End-to-end fit-out & orientation',
    },
    tone: 'sun',
    ctaLabel: 'Plan Signature Wing',
    visible: true,
  },
  {
    id: 'pkg-full-campus',
    slug: 'full-campus-turnkey-setup',
    badge: 'Full Campus',
    title: 'Complete Campus Turnkey',
    tagline: 'Assessment-to-handover orchestration across every learning studio, play zone, and corridor.',
    summary:
      'Single-window partnership bringing spatial architecture, signature Wondergarten rooms, learning resources, indoor-outdoor play, and smart classroom tools together.',
    recommendedFor: 'New kindergarten campuses and comprehensive whole-school transformations',
    highlights: [
      'Full campus assessment, curriculum mapping & 3D renders',
      'Bespoke Wondergarten signature studios and play environments',
      'Coordinated furniture, learning resources & digital teaching tools',
      'Turnkey installation, safety inspection & launch handover dossier',
    ],
    comparisonValues: {
      'crit-spatial': 'Full campus audit, 2D + 3D suite',
      'crit-furniture': 'Complete custom campus furniture schedule',
      'crit-zones': 'Signature studios + indoor/outdoor play',
      'crit-tech': 'Integrated interactive panels & coding kits',
      'crit-handover': 'Full turnkey commissioning & dossier',
    },
    tone: 'mint',
    ctaLabel: 'Plan Complete Campus',
    visible: true,
  },
];

const DEFAULT_BEFORE_AFTER: CompleteSetupBeforeAfterItem[] = DEFAULT_WG_HOME_CONFIG.beforeAfter.items.map(
  (item, idx) => ({
    id: item.id || `setup-ba-${idx + 1}`,
    label: item.label || 'Classroom Transformation Concept',
    beforeLabel: 'Before',
    afterLabel: 'After',
    beforeImage: item.beforeImage,
    beforeAlt: item.beforeAlt || 'Illustration of an empty early-years room prior to fit-out',
    afterImage: item.afterImage,
    afterAlt: item.afterAlt || 'Illustrative learning room concept with rounded timber furniture',
    caption:
      item.caption ||
      'Illustrative transformation showing zoned play, accessible storage, and calm reading corners.',
    mode: 'split',
    visible: item.visible ?? true,
  })
);

const DEFAULT_STAGES: CompleteSetupStageItem[] = DEFAULT_WG_HOME_CONFIG.setupProcess.steps.map((step) => {
  const meta = DEFAULT_STAGE_DELIVERABLES[step.id];
  return {
    id: step.id,
    label: step.label,
    phaseSummary: meta?.phaseSummary ?? 'Delivery Stage',
    description: step.description,
    deliverables: meta ? [...meta.deliverables] : [],
    tone: step.tone ?? 'sky',
    icon: meta?.icon ?? 'setup',
    visible: step.visible ?? true,
  };
});

export const DEFAULT_COMPLETE_SETUP_CONFIG: CompleteSetupConfig = {
  hero: {
    visible: true,
    heading: {
      eyebrow: 'Turnkey Campus Setup',
      title: 'From Empty Shell to Launch-Ready Kindergarten.',
      accentWord: 'Kindergarten',
      subtitle:
        'A coordinated eight-stage delivery journey combining spatial planning, bespoke learning environments, age-graded furniture, and calm handover under one team.',
    },
    heroImage: {
      src: '/images/wondergarten/home/hero-wonder-world.jpg',
      alt: 'Sunlit kindergarten classroom furnished with rounded timber storage, low reading seating, and zoned activity corners',
      width: 1152,
      height: 864,
    },
    highlights: [
      'Site Assessment to Handover',
      'Single-Team Accountability',
      'Editable Turnkey Packages',
    ],
    primaryCta: {
      label: 'Compare Setup Packages',
      href: '#setup-packages',
      visible: true,
    },
    secondaryCta: {
      label: 'Book a Campus Assessment',
      href: COMPLETE_SETUP_CONSULTATION_PATH,
      visible: true,
    },
  },
  journey: {
    visible: true,
    heading: {
      eyebrow: 'Assessment to Handover',
      title: 'Eight Coordinated Delivery Stages.',
      accentWord: 'Delivery Stages',
      subtitle:
        'Step through how Wondergarten moves a campus from architectural audit and curriculum mapping to installation and educator orientation.',
    },
    stages: DEFAULT_STAGES.map((stage) => ({
      ...stage,
      deliverables: [...stage.deliverables],
    })),
  },
  transformations: {
    visible: true,
    heading: {
      eyebrow: 'Spatial Transformation',
      title: 'See Empty Spaces Reimagined.',
      accentWord: 'Reimagined',
      subtitle:
        'Compare bare room shells against illustrative Wondergarten concepts balancing warm daylight, clear sightlines, and child-height storage.',
    },
    items: DEFAULT_BEFORE_AFTER.map((item) => ({ ...item })),
  },
  packagesSection: {
    visible: true,
    heading: {
      eyebrow: 'Tailored Setup Scope',
      title: 'Compare Complete Setup Packages.',
      accentWord: 'Setup Packages',
      subtitle:
        'Select a package scope to inspect deliverables side by side and pass your chosen setup straight into the Kindergarten Planner or consultation brief.',
    },
    comparisonHeading: 'Side-by-Side Scope Comparison',
    plannerButtonLabel: 'Continue in Kindergarten Planner',
    consultationFallbackLabel: 'Request Setup Consultation',
    incompleteBadgeLabel: 'Details incomplete',
    criteria: DEFAULT_CRITERIA.map((item) => ({ ...item })),
    packages: DEFAULT_PACKAGES.map((pkg) => ({
      ...pkg,
      highlights: [...pkg.highlights],
      comparisonValues: { ...pkg.comparisonValues },
    })),
  },
  closingCta: {
    visible: true,
    heading: {
      eyebrow: 'Next Step',
      title: 'Ready to Map Your Kindergarten Setup?',
      subtitle:
        'Carry your selected package into our interactive campus planner when available, or share your floor space with Schoolmart directly.',
    },
    primaryCta: {
      label: 'Open Kindergarten Planner',
      href: COMPLETE_SETUP_PLANNER_PATH,
      visible: true,
    },
    secondaryCta: {
      label: 'Request a Quote',
      href: COMPLETE_SETUP_CONSULTATION_PATH,
      visible: true,
    },
    image: {
      src: '/images/wondergarten/home/closing-consultation.jpg',
      alt: 'Ergonomic birchwood kindergarten chair beside woven basket in bright consultation studio',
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
  return typeof raw === 'string' && VALID_TONES.has(raw) ? (raw as WgTone) : fallback;
}

function pickStepTone(raw: unknown, fallback: WgStepTone): WgStepTone {
  return typeof raw === 'string' && VALID_STEP_TONES.has(raw) ? (raw as WgStepTone) : fallback;
}

function pickIcon(raw: unknown, fallback: WgIconKey): WgIconKey {
  return typeof raw === 'string' && VALID_ICONS.has(raw) ? (raw as WgIconKey) : fallback;
}

function normalizeStringList(raw: unknown, fallback: readonly string[]): string[] {
  if (raw === undefined) {
    return [...fallback];
  }
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.filter((item): item is string => typeof item === 'string');
}

export function cleanSetupSlug(raw: unknown): string {
  if (typeof raw !== 'string') {
    return '';
  }
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function isValidSetupSlug(slug: unknown): slug is string {
  return typeof slug === 'string' && CLEAN_SLUG_RE.test(slug);
}

export function isCleanCompleteSetupHref(rawHref: unknown): rawHref is string {
  if (typeof rawHref !== 'string') {
    return false;
  }
  const trimmed = rawHref.trim();
  if (!trimmed || /^\/p(?:[/?#]|$)/i.test(trimmed)) {
    return false;
  }
  if (/^#[a-z0-9_-]+$/i.test(trimmed)) {
    return true;
  }
  return isCleanNavigationPath(trimmed);
}

export function resolvePublishedSetupHref(
  rawHref: unknown,
  publishedPaths?: ReadonlySet<string>
): string {
  if (!isCleanCompleteSetupHref(rawHref)) {
    return '';
  }
  const trimmed = rawHref.trim();
  if (trimmed.startsWith('#')) {
    return trimmed;
  }
  return isDestinationPublished(trimmed, publishedPaths) ? trimmed : '';
}

export function isPlannerPublished(publishedPaths?: ReadonlySet<string>): boolean {
  return Boolean(publishedPaths && isDestinationPublished(COMPLETE_SETUP_PLANNER_PATH, publishedPaths));
}

export function buildSetupPlannerHref(
  packageSlug: string | null | undefined,
  publishedPaths?: ReadonlySet<string>
): string | null {
  if (!isPlannerPublished(publishedPaths)) {
    return null;
  }
  const slug = cleanSetupSlug(packageSlug);
  if (!isValidSetupSlug(slug)) {
    return null;
  }
  return `${COMPLETE_SETUP_PLANNER_PATH}?package=${encodeURIComponent(slug)}`;
}

export function buildSetupConsultationHref(
  pkg?: Pick<CompleteSetupPackageItem, 'title' | 'slug'> | null
): string {
  const params = new URLSearchParams();
  const title = pkg?.title.trim();
  const slug = cleanSetupSlug(pkg?.slug);
  params.set('ref_sol', title || 'Complete Kindergarten Setup');
  params.set('ref_intent', slug ? `Complete setup package: ${slug}` : 'Complete setup consultation');
  return mainSiteLink(`${COMPLETE_SETUP_CONSULTATION_PATH}?${params.toString()}`);
}

export function assessPackageCompleteness(
  pkg: CompleteSetupPackageItem,
  visibleCriteria: readonly CompleteSetupCriterion[]
): CompleteSetupPackageStatus {
  const missingFields: string[] = [];
  const validSlug = isValidSetupSlug(cleanSetupSlug(pkg.slug));
  if (!pkg.title.trim()) {
    missingFields.push('title');
  }
  if (!validSlug) {
    missingFields.push('slug');
  }
  if (!pkg.summary.trim()) {
    missingFields.push('summary');
  }
  const filledHighlights = pkg.highlights.filter((item) => item.trim().length > 0);
  if (filledHighlights.length === 0) {
    missingFields.push('deliverables');
  }

  let missingCriteriaCount = 0;
  for (const criterion of visibleCriteria) {
    if (criterion.visible === false || !criterion.label.trim()) {
      continue;
    }
    const cellValue = pkg.comparisonValues[criterion.id];
    if (typeof cellValue !== 'string' || !cellValue.trim()) {
      missingCriteriaCount += 1;
    }
  }
  if (missingCriteriaCount > 0) {
    missingFields.push('comparison details');
  }

  return {
    isComplete: missingFields.length === 0,
    canLaunchPlanner: validSlug && pkg.title.trim().length > 0,
    missingFields,
    missingCriteriaCount,
  };
}

export function extractCompleteSetupValue(input: unknown): unknown {
  if (!isPlainObject(input)) {
    return input;
  }
  if (isPlainObject(input[COMPLETE_SETUP_PAGE_DATA_KEY])) {
    return input[COMPLETE_SETUP_PAGE_DATA_KEY];
  }
  if (isPlainObject(input.pageData) && isPlainObject(input.pageData[COMPLETE_SETUP_PAGE_DATA_KEY])) {
    return input.pageData[COMPLETE_SETUP_PAGE_DATA_KEY];
  }
  return input;
}

function normalizeLinkPreservingTypedHref(raw: unknown, fallback: WgLinkField): WgLinkField {
  const source = isPlainObject(raw) ? raw : {};
  const label = typeof source.label === 'string' ? source.label : fallback.label;
  const rawHref = typeof source.href === 'string' ? source.href.trim() : undefined;
  const safeFallback = safeHref(fallback.href) ?? '';
  const href =
    rawHref === undefined
      ? safeFallback
      : rawHref === ''
        ? ''
        : (safeHref(rawHref) ?? (/^\/p(?:[/?#]|$)/i.test(rawHref) ? rawHref : safeFallback));
  return {
    label,
    href,
    visible: typeof source.visible === 'boolean' ? source.visible : (fallback.visible ?? true),
    ...(typeof source.openInNewTab === 'boolean' ? { openInNewTab: source.openInNewTab } : {}),
  };
}

function normalizeStages(raw: unknown): CompleteSetupStageItem[] {
  if (raw === undefined) {
    return DEFAULT_COMPLETE_SETUP_CONFIG.journey.stages.map((item) => ({
      ...item,
      deliverables: [...item.deliverables],
    }));
  }
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.filter(isPlainObject).map((entry, idx) => {
    const fallback = DEFAULT_STAGES[idx % DEFAULT_STAGES.length];
    return {
      id: readNonEmptyId(entry.id, `setup-stage-${idx + 1}`),
      label: readText(entry.label, ''),
      phaseSummary: readText(entry.phaseSummary, ''),
      description: readText(entry.description, ''),
      deliverables: normalizeStringList(entry.deliverables, []),
      tone: pickStepTone(entry.tone, fallback?.tone ?? 'sky'),
      icon: pickIcon(entry.icon, fallback?.icon ?? 'setup'),
      visible: entry.visible !== false,
    };
  });
}

function normalizeTransformations(raw: unknown): CompleteSetupBeforeAfterItem[] {
  if (raw === undefined) {
    return DEFAULT_COMPLETE_SETUP_CONFIG.transformations.items.map((item) => ({ ...item }));
  }
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.filter(isPlainObject).map((entry, idx) => {
    const mode = entry.mode === 'toggle' ? 'toggle' : 'split';
    return {
      id: readNonEmptyId(entry.id, `setup-ba-${idx + 1}`),
      label: readText(entry.label, ''),
      beforeLabel: readText(entry.beforeLabel, 'Before'),
      afterLabel: readText(entry.afterLabel, 'After'),
      beforeImage: normalizeWgMedia(entry.beforeImage).src,
      beforeAlt: readText(entry.beforeAlt, ''),
      afterImage: normalizeWgMedia(entry.afterImage).src,
      afterAlt: readText(entry.afterAlt, ''),
      caption: readText(entry.caption, ''),
      mode,
      visible: entry.visible !== false,
    };
  });
}

function normalizeCriteria(raw: unknown): CompleteSetupCriterion[] {
  if (raw === undefined) {
    return DEFAULT_COMPLETE_SETUP_CONFIG.packagesSection.criteria.map((item) => ({ ...item }));
  }
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.filter(isPlainObject).map((entry, idx) => ({
    id: readNonEmptyId(entry.id, `crit-${idx + 1}`),
    label: readText(entry.label, ''),
    description: readText(entry.description, ''),
    visible: entry.visible !== false,
  }));
}

function normalizeComparisonValues(raw: unknown): Record<string, string> {
  if (!isPlainObject(raw)) {
    return {};
  }
  const next: Record<string, string> = {};
  for (const [key, val] of Object.entries(raw)) {
    if (typeof val === 'string') {
      next[key] = val;
    }
  }
  return next;
}

function normalizePackages(raw: unknown): CompleteSetupPackageItem[] {
  if (raw === undefined) {
    return DEFAULT_COMPLETE_SETUP_CONFIG.packagesSection.packages.map((pkg) => ({
      ...pkg,
      highlights: [...pkg.highlights],
      comparisonValues: { ...pkg.comparisonValues },
    }));
  }
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.filter(isPlainObject).map((entry, idx) => {
    const fallbackTone = DEFAULT_PACKAGES[idx % DEFAULT_PACKAGES.length]?.tone ?? 'sky';
    return {
      id: readNonEmptyId(entry.id, `pkg-${idx + 1}`),
      slug: readText(entry.slug, ''),
      badge: readText(entry.badge, ''),
      title: readText(entry.title, ''),
      tagline: readText(entry.tagline, ''),
      summary: readText(entry.summary, ''),
      recommendedFor: readText(entry.recommendedFor, ''),
      highlights: normalizeStringList(entry.highlights, []),
      comparisonValues: normalizeComparisonValues(entry.comparisonValues),
      tone: pickTone(entry.tone, fallbackTone),
      ctaLabel: readText(entry.ctaLabel, ''),
      visible: entry.visible !== false,
    };
  });
}

export function completeSetupConfig(value: unknown): CompleteSetupConfig {
  const source = extractCompleteSetupValue(value);
  const data = isPlainObject(source) ? source : {};

  const rawHero = isPlainObject(data.hero) ? data.hero : {};
  const heroHeading = normalizeWgHeading(rawHero.heading, DEFAULT_COMPLETE_SETUP_CONFIG.hero.heading);
  const rawHeroMedia = rawHero.heroImage !== undefined ? rawHero.heroImage : DEFAULT_COMPLETE_SETUP_CONFIG.hero.heroImage;

  const rawJourney = isPlainObject(data.journey) ? data.journey : {};
  const journeyHeading = normalizeWgHeading(
    rawJourney.heading,
    DEFAULT_COMPLETE_SETUP_CONFIG.journey.heading
  );

  const rawTransform = isPlainObject(data.transformations) ? data.transformations : {};
  const transformHeading = normalizeWgHeading(
    rawTransform.heading,
    DEFAULT_COMPLETE_SETUP_CONFIG.transformations.heading
  );

  const rawPackagesSection = isPlainObject(data.packagesSection) ? data.packagesSection : {};
  const packagesHeading = normalizeWgHeading(
    rawPackagesSection.heading,
    DEFAULT_COMPLETE_SETUP_CONFIG.packagesSection.heading
  );

  const rawClosing = isPlainObject(data.closingCta) ? data.closingCta : {};
  const closingHeading = normalizeWgHeading(
    rawClosing.heading,
    DEFAULT_COMPLETE_SETUP_CONFIG.closingCta.heading
  );
  const rawClosingImage =
    rawClosing.image !== undefined ? rawClosing.image : DEFAULT_COMPLETE_SETUP_CONFIG.closingCta.image;

  return {
    hero: {
      visible: rawHero.visible !== false,
      heading: {
        eyebrow: heroHeading.eyebrow ?? '',
        title: typeof (isPlainObject(rawHero.heading) ? rawHero.heading.title : undefined) === 'string'
          ? (isPlainObject(rawHero.heading) ? (rawHero.heading.title as string) : '')
          : DEFAULT_COMPLETE_SETUP_CONFIG.hero.heading.title,
        accentWord: heroHeading.accentWord ?? '',
        subtitle: heroHeading.subtitle ?? '',
      },
      heroImage: normalizeWgMedia(rawHeroMedia),
      highlights: normalizeStringList(
        rawHero.highlights,
        DEFAULT_COMPLETE_SETUP_CONFIG.hero.highlights
      ),
      primaryCta: normalizeLinkPreservingTypedHref(
        rawHero.primaryCta,
        DEFAULT_COMPLETE_SETUP_CONFIG.hero.primaryCta
      ),
      secondaryCta: normalizeLinkPreservingTypedHref(
        rawHero.secondaryCta,
        DEFAULT_COMPLETE_SETUP_CONFIG.hero.secondaryCta
      ),
    },
    journey: {
      visible: rawJourney.visible !== false,
      heading: {
        eyebrow: journeyHeading.eyebrow ?? '',
        title: journeyHeading.title,
        accentWord: journeyHeading.accentWord ?? '',
        subtitle: journeyHeading.subtitle ?? '',
      },
      stages: normalizeStages(rawJourney.stages),
    },
    transformations: {
      visible: rawTransform.visible !== false,
      heading: {
        eyebrow: transformHeading.eyebrow ?? '',
        title: transformHeading.title,
        accentWord: transformHeading.accentWord ?? '',
        subtitle: transformHeading.subtitle ?? '',
      },
      items: normalizeTransformations(rawTransform.items),
    },
    packagesSection: {
      visible: rawPackagesSection.visible !== false,
      heading: {
        eyebrow: packagesHeading.eyebrow ?? '',
        title: packagesHeading.title,
        accentWord: packagesHeading.accentWord ?? '',
        subtitle: packagesHeading.subtitle ?? '',
      },
      comparisonHeading: readText(
        rawPackagesSection.comparisonHeading,
        DEFAULT_COMPLETE_SETUP_CONFIG.packagesSection.comparisonHeading
      ),
      plannerButtonLabel: readText(
        rawPackagesSection.plannerButtonLabel,
        DEFAULT_COMPLETE_SETUP_CONFIG.packagesSection.plannerButtonLabel
      ),
      consultationFallbackLabel: readText(
        rawPackagesSection.consultationFallbackLabel,
        DEFAULT_COMPLETE_SETUP_CONFIG.packagesSection.consultationFallbackLabel
      ),
      incompleteBadgeLabel: readText(
        rawPackagesSection.incompleteBadgeLabel,
        DEFAULT_COMPLETE_SETUP_CONFIG.packagesSection.incompleteBadgeLabel
      ),
      criteria: normalizeCriteria(rawPackagesSection.criteria),
      packages: normalizePackages(rawPackagesSection.packages),
    },
    closingCta: {
      visible: rawClosing.visible !== false,
      heading: {
        eyebrow: closingHeading.eyebrow ?? '',
        title: closingHeading.title,
        subtitle: closingHeading.subtitle ?? '',
      },
      primaryCta: normalizeLinkPreservingTypedHref(
        rawClosing.primaryCta,
        DEFAULT_COMPLETE_SETUP_CONFIG.closingCta.primaryCta
      ),
      secondaryCta: normalizeLinkPreservingTypedHref(
        rawClosing.secondaryCta,
        DEFAULT_COMPLETE_SETUP_CONFIG.closingCta.secondaryCta
      ),
      image: normalizeWgMedia(rawClosingImage),
    },
  };
}

export function toCompleteSetupBannerAction(link: WgLinkField): WgLinkField | undefined {
  const normalized = normalizeWgLink(link);
  if (normalized.visible === false || !normalized.label.trim() || !normalized.href.trim()) {
    return undefined;
  }
  if (!isCleanCompleteSetupHref(normalized.href)) {
    return undefined;
  }
  return normalized;
}
