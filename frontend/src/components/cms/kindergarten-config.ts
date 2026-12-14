export interface KindergartenProductCardConfig {
  id: string;
  title: string;
  image: string;
  categorySlug: string;
}

export interface KindergartenBrochureConfig {
  id: string;
  title: string;
  fileUrl: string;
}

export interface KindergartenProjectConfig {
  id: string;
  name: string;
  city: string;
  image: string;
  href?: string;
  summary: string;
}

export type KindergartenZoneIcon = 'play' | 'creative' | 'reading' | 'discovery';

export type KindergartenPlanningVisualKey =
  | 'philosophy'
  | 'curriculum'
  | 'classroom-layouts'
  | 'floor-plans'
  | '3d-visualisation';

export interface KindergartenPlanningPillarConfig {
  id: string;
  anchorId: string;
  title: string;
  tagline: string;
  badge: string;
  visualKey: KindergartenPlanningVisualKey;
  image?: string;
  summary: string;
  highlights: string[];
  metrics: string[];
  ctaLabel: string;
  ctaHref: string;
}

export interface KindergartenDesignPlanningConfig {
  visible: boolean;
  eyebrow: string;
  title: string;
  subtitle: string;
  pillars: KindergartenPlanningPillarConfig[];
}

export interface KindergartenZoneConfig {
  id: string;
  title: string;
  icon: KindergartenZoneIcon;
  image: string;
  href?: string;
  highlights: string[];
}

export type KindergartenProcessTone = 'plan' | 'design' | 'install';

export interface KindergartenProcessStepConfig {
  id: string;
  label: string;
  tone: KindergartenProcessTone;
  description: string;
}

export interface KindergartenTestimonialConfig {
  id: string;
  quote: string;
  author: string;
  role: string;
  avatar?: string;
  initials: string;
}

export interface KindergartenLayoutConfig {
  hero: {
    eyebrow: string;
    headlineLine1: string;
    headlineAccentWord: string;
    subtitle: string;
    ctaLabel: string;
    ctaHref: string;
    image: string;
  };
  planningSection: KindergartenDesignPlanningConfig;
  productsSection: {
    eyebrow: string;
    title: string;
    subtitle: string;
    viewAllLabel: string;
    viewAllHref: string;
    categories: KindergartenProductCardConfig[];
    brochures: KindergartenBrochureConfig[];
  };
  projectsSection: {
    eyebrow: string;
    title: string;
    subtitle: string;
    ctaLabel: string;
    ctaHref: string;
    items: KindergartenProjectConfig[];
  };
  zonesSection: {
    eyebrow: string;
    title: string;
    subtitle: string;
    ctaLabel: string;
    ctaHref: string;
    items: KindergartenZoneConfig[];
  };
  processSection: {
    eyebrow: string;
    title: string;
    subtitle: string;
    ctaLabel: string;
    ctaHref: string;
    image: string;
    steps: KindergartenProcessStepConfig[];
  };
  testimonialsSection: {
    eyebrow: string;
    title: string;
    items: KindergartenTestimonialConfig[];
  };
  bottomCta: {
    title: string;
    subtitle: string;
    buttonLabel: string;
    buttonHref: string;
    image: string;
  };
}

export const DEFAULT_KINDERGARTEN_CONFIG: KindergartenLayoutConfig = {
  hero: {
    eyebrow: 'Kindergarten Solutions',
    headlineLine1: 'Play. Learn.',
    headlineAccentWord: 'Grow',
    subtitle:
      'Beautiful, engaging and thoughtfully designed kindergarten spaces — by Schoolmart.',
    ctaLabel: 'Explore Our Solutions',
    ctaHref: '#products',
    image: '/images/kindergarten/hero-child.jpg',
  },
  planningSection: {
    visible: true,
    eyebrow: 'Design & Planning',
    title: 'Kindergarten Design That Goes Beyond Interiors.',
    subtitle:
      'Explore how we align child psychology, pedagogy, classroom ergonomics, 2D floor planning, and 3D visualisation before a single piece is built.',
    pillars: [
      {
        id: 'philosophy',
        anchorId: 'philosophy',
        title: 'Design Philosophy',
        tagline: 'Child-scale calm & sightlines',
        badge: '01 · Design Philosophy',
        visualKey: 'philosophy',
        image: '/images/kindergarten/process-classroom.jpg',
        summary:
          'We design rooms at a four-year-old’s eye level—combining biophilic daylight, warm natural birch tones, acoustic softening, and uncluttered visual rhythms so young learners feel safe, focused, and invited to explore.',
        highlights: [
          'Uninterrupted diagonal teacher sightlines across every learning corner',
          'Rounded joinery radii and non-toxic waterborne wood finishes throughout',
          'Balanced colour restraint: warm neutral timber accented by purposeful tonal cues',
        ],
        metrics: ['360° Sightlines', 'R10 Safety Edges', 'Zero-VOC Finishes'],
        ctaLabel: 'Request Spatial Audit',
        ctaHref: '/request-quote',
      },
      {
        id: 'curriculum',
        anchorId: 'curriculum',
        title: 'Curriculum Approaches',
        tagline: 'Montessori, Reggio & NEP-aligned',
        badge: '02 · Curriculum Approaches',
        visualKey: 'curriculum',
        image: '/images/kindergarten/zone-reading.jpg',
        summary:
          'Architecture is the third teacher. Each room adapts physically to Montessori self-selection, Reggio Emilia atelier studios, play-based social centers, and NEP foundational stage activity milestones.',
        highlights: [
          'Montessori prepared-environment shelving scaled to Toddler through UKG reach envelopes',
          'Reggio atelier studio corners supporting light tables, clay, and natural documentation',
          'Play-based transition zones uniting literacy, numeracy, and tactile STEM discovery',
        ],
        metrics: ['NEP Ready', 'Montessori & Reggio', 'Ages 2–6 Years'],
        ctaLabel: 'Explore Learning Zones',
        ctaHref: '#zones',
      },
      {
        id: 'classroom-layouts',
        anchorId: 'classroom-layouts',
        title: 'Classroom Layouts',
        tagline: 'Zoned flow for active & calm play',
        badge: '03 · Classroom Layouts',
        visualKey: 'classroom-layouts',
        summary:
          'Smart spatial micro-zoning separates energetic gross-motor activity from quiet storybook reading and focused fine-motor tables—preventing bottleneck congestion during daily transitions.',
        highlights: [
          'Four balanced functional quadrants inside every standard early-years classroom',
          'Low open cubby dividers act as breathable space boundaries without blocking light',
          'Dedicated teacher prep & storage bay integrated cleanly near entry circulation',
        ],
        metrics: ['28–35 sq.ft / Child', 'Wet & Dry Separation', 'Clear Pathways'],
        ctaLabel: 'See Zone Furniture',
        ctaHref: '#products',
      },
      {
        id: 'floor-plans',
        anchorId: 'floor-plans',
        title: 'Floor Plans',
        tagline: 'Scaled 1:50 architectural blueprints',
        badge: '04 · Floor Plans',
        visualKey: 'floor-plans',
        summary:
          'Before fabrication begins, our spatial planners produce scaled 2D architectural drawings specifying exact furniture footprints, aisle clearances, electrical/plumbing points, and safe door swing envelopes.',
        highlights: [
          'Precision 1:50 CAD zoning tailored to your exact structural column grid',
          'Minimum 1,200 mm primary circulation corridors and pinch-free door clearances',
          'Complete acoustic flooring, sink station, and safety buffer schedule',
        ],
        metrics: ['1:50 CAD Plans', 'MEPF Coordination', 'Site Surveyed'],
        ctaLabel: 'Book Site Assessment',
        ctaHref: '/contact-us',
      },
      {
        id: '3d-visualisation',
        anchorId: '3d-visualisation',
        title: '3D Visualisation',
        tagline: 'Photorealistic pre-build walkthroughs',
        badge: '05 · 3D Visualisation',
        visualKey: '3d-visualisation',
        summary:
          'Walk through your future campus before installation starts. We deliver photorealistic 3D interior renders, daylighting previews, and coordinated wood-and-textile finish boards for fast management sign-off.',
        highlights: [
          'True-to-material 3D camera angles matching exact birch grains and soft-play hues',
          'Daylight and warm-ambient lighting checks calibrated for calm early learning',
          'Direct bill-of-quantities mapping from every approved 3D render to installation',
        ],
        metrics: ['Isometric + Camera Views', 'Material Swatch Board', 'BOQ Matched'],
        ctaLabel: 'See Our Turnkey Process',
        ctaHref: '#process',
      },
    ],
  },
  productsSection: {
    eyebrow: 'Our Products',
    title: 'Everything your Kindergarten needs',
    subtitle: 'Premium, durable and child-friendly furniture and learning solutions.',
    viewAllLabel: 'View All Products',
    viewAllHref: '/furniture',
    categories: [
      {
        id: 'tables-chairs',
        title: 'Tables & Chairs',
        image: '/images/kindergarten/product-tables-chairs.jpg',
        categorySlug: 'kindergarten-tables-chairs',
      },
      {
        id: 'storage-solutions',
        title: 'Storage Solutions',
        image: '/images/kindergarten/product-storage.jpg',
        categorySlug: 'kindergarten-storage',
      },
      {
        id: 'reading-nooks',
        title: 'Reading Nooks',
        image: '/images/kindergarten/product-reading-nook.jpg',
        categorySlug: 'kindergarten-reading-nooks',
      },
      {
        id: 'soft-play',
        title: 'Soft Play',
        image: '/images/kindergarten/product-soft-play.svg',
        categorySlug: 'kindergarten-soft-play',
      },
    ],
    brochures: [],
  },
  projectsSection: {
    eyebrow: 'Our Projects',
    title: "Spaces we've brought to life",
    subtitle: 'Inspiring kindergarten interiors across India.',
    ctaLabel: 'View All Projects',
    ctaHref: '/request-quote',
    items: [
      {
        id: 'little-explorers',
        name: 'Little Explorers',
        city: 'Bengaluru',
        image: '/images/kindergarten/project-little-explorers.jpg',
        summary:
          'Turnkey 4,200 sq. ft. early years campus with central reading tree, activity zones, and custom birch furniture.',
      },
      {
        id: 'bright-beginnings',
        name: 'Bright Beginnings',
        city: 'Hyderabad',
        image: '/images/kindergarten/project-bright-beginnings.jpg',
        summary:
          '8-classroom pre-primary fit-out featuring sunlit modular tables, low cubby dividers, and soft acoustic finishes.',
      },
      {
        id: 'happy-trails',
        name: 'Happy Trails',
        city: 'Chennai',
        image: '/images/kindergarten/project-happy-trails.jpg',
        summary:
          'Activity hall & Montessori classroom design with ceiling cloud acoustics, reading corners, and sensory stations.',
      },
      {
        id: 'tiny-oaks',
        name: 'Tiny Oaks Preschool',
        city: 'Pune',
        image: '/images/kindergarten/process-classroom.jpg',
        summary:
          'Complete furniture & learning zone supply for nursery through UKG classrooms across two campus floors.',
      },
    ],
  },
  zonesSection: {
    eyebrow: 'Design by Zones',
    title: 'Create spaces for every stage',
    subtitle: 'Thoughtfully designed learning zones to nurture young minds.',
    ctaLabel: 'Explore Zones',
    ctaHref: '/furniture',
    items: [
      {
        id: 'active-play',
        title: 'Active Play',
        icon: 'play',
        image: '/images/kindergarten/zone-active-play.jpg',
        href: '/furniture',
        highlights: [
          'Gross-motor climbing frames, balance stones, and soft foam sets',
          'Clear perimeter sightlines for effortless teacher supervision',
          'Impact-cushioned flooring and rounded corner protection',
        ],
      },
      {
        id: 'creative-zone',
        title: 'Creative Zone',
        icon: 'creative',
        image: '/images/kindergarten/zone-creative.jpg',
        href: '/furniture',
        highlights: [
          'Wipe-clean laminate and solid birch craft tables',
          'Low open supply caddies within child reach',
          'Washable floor finishes positioned near sink stations',
        ],
      },
      {
        id: 'reading-corner',
        title: 'Reading Corner',
        icon: 'reading',
        image: '/images/kindergarten/zone-reading.jpg',
        href: '/furniture',
        highlights: [
          'Front-facing book displays that invite independent picking',
          'Acoustic soft nooks that quiet ambient classroom chatter',
          'Cozy floor cushions and small-group story seating',
        ],
      },
      {
        id: 'discovery-lab',
        title: 'Discovery Lab',
        icon: 'discovery',
        image: '/images/kindergarten/zone-discovery.webp',
        href: '/furniture',
        highlights: [
          'Sensory exploration tables for water, sand, and nature specimens',
          'Child-safe STEM magnifiers, sorting trays, and specimen shelves',
          'Natural daylight placement for hands-on observation',
        ],
      },
    ],
  },
  processSection: {
    eyebrow: 'Our Process',
    title: 'From ideas to inspiring spaces',
    subtitle: 'A seamless journey, from concept to completion.',
    ctaLabel: 'Know More',
    ctaHref: '/contact-us',
    image: '/images/kindergarten/process-classroom.jpg',
    steps: [
      {
        id: 'plan',
        label: 'Plan',
        tone: 'plan',
        description:
          'We map your floor plan, age groups, class sizes, and daily classroom flow before choosing a single piece.',
      },
      {
        id: 'design',
        label: 'Design',
        tone: 'design',
        description:
          'Our early-years specialists craft 2D/3D zone layouts, color palettes, and custom furniture specifications.',
      },
      {
        id: 'install',
        label: 'Install',
        tone: 'install',
        description:
          'Dedicated delivery, on-site assembly, safety checks, and teacher walkthroughs ready for day one.',
      },
    ],
  },
  testimonialsSection: {
    eyebrow: 'What Our Clients Say',
    title: 'Trusted by 1000+ Schools',
    items: [
      {
        id: 'priya-sharma',
        quote:
          'Schoolmart helped us create a warm, inspiring space for our little learners. The quality and finish are outstanding!',
        author: 'Mrs. Priya Sharma',
        role: 'Founder, Little Explorers Preschool',
        avatar: '/images/kindergarten/testimonial-founder.jpg',
        initials: 'PS',
      },
      {
        id: 'raghavendra-nair',
        quote:
          'From 3D zone planning to classroom installation, every table, cubby, and reading nook arrived right on schedule for admissions.',
        author: 'Mr. Raghavendra Nair',
        role: 'Director, Bright Beginnings Academy',
        initials: 'RN',
      },
      {
        id: 'ananya-krishnan',
        quote:
          'Parents immediately notice how calm and thoughtfully proportioned our kindergarten rooms feel. Teachers love the easy-reach storage.',
        author: 'Ms. Ananya Krishnan',
        role: 'Principal, Happy Trails Early Years',
        initials: 'AK',
      },
    ],
  },
  bottomCta: {
    title: 'Let’s build a happier kindergarten together!',
    subtitle: 'Get a free consultation for your school project.',
    buttonLabel: 'Contact Us',
    buttonHref: '/contact-us',
    image: '/images/kindergarten/cta-chair.jpg',
  },
};

const VALID_PLANNING_VISUAL_KEYS: ReadonlySet<KindergartenPlanningVisualKey> = new Set([
  'philosophy',
  'curriculum',
  'classroom-layouts',
  'floor-plans',
  '3d-visualisation',
]);

const VALID_ZONE_ICONS: ReadonlySet<KindergartenZoneIcon> = new Set([
  'play',
  'creative',
  'reading',
  'discovery',
]);

const VALID_PROCESS_TONES: ReadonlySet<KindergartenProcessTone> = new Set([
  'plan',
  'design',
  'install',
]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function pickNonEmptyString(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : fallback;
}

function pickOptionalString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined;
}

function deriveInitials(name: string): string {
  const parts = name
    .split(/\s+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return 'SM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function hasControlOrBackslash(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code < 0x20 || code === 0x7f || code === 0x5c) {
      return true;
    }
  }
  return false;
}

function sanitizeCleanPillarHref(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  if (/^\/p(?:[/?#]|$)/i.test(trimmed) || trimmed.startsWith('//') || hasControlOrBackslash(trimmed)) {
    return fallback;
  }
  return trimmed;
}

function parsePlanningPillar(
  raw: unknown,
  index: number
): KindergartenPlanningPillarConfig | null {
  if (!isPlainObject(raw)) return null;
  const title = pickOptionalString(raw.title);
  const summary = pickOptionalString(raw.summary);
  if (!title || !summary) return null;

  const fallbackPillar =
    DEFAULT_KINDERGARTEN_CONFIG.planningSection.pillars[index] ??
    DEFAULT_KINDERGARTEN_CONFIG.planningSection.pillars[0];

  const id = pickOptionalString(raw.id) ?? `pillar-${index + 1}`;
  const rawAnchor = pickOptionalString(raw.anchorId) ?? id;
  const anchorId =
    rawAnchor
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '') || `pillar-${index + 1}`;

  const visualKey =
    typeof raw.visualKey === 'string' &&
    VALID_PLANNING_VISUAL_KEYS.has(raw.visualKey as KindergartenPlanningVisualKey)
      ? (raw.visualKey as KindergartenPlanningVisualKey)
      : fallbackPillar.visualKey;

  const highlights = Array.isArray(raw.highlights)
    ? raw.highlights
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .map((item) => item.trim())
    : [];

  const metrics = Array.isArray(raw.metrics)
    ? raw.metrics
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .map((item) => item.trim())
    : [];

  const image = pickOptionalString(raw.image);

  return {
    id,
    anchorId,
    title,
    tagline: pickNonEmptyString(raw.tagline, fallbackPillar.tagline),
    badge: pickNonEmptyString(raw.badge, `0${index + 1} · ${title}`),
    visualKey,
    ...(image ? { image } : {}),
    summary,
    highlights,
    metrics,
    ctaLabel: pickNonEmptyString(raw.ctaLabel, fallbackPillar.ctaLabel),
    ctaHref: sanitizeCleanPillarHref(raw.ctaHref, fallbackPillar.ctaHref),
  };
}

function parseProductCard(raw: unknown): KindergartenProductCardConfig | null {
  if (!isPlainObject(raw)) return null;
  const id = pickOptionalString(raw.id);
  const title = pickOptionalString(raw.title);
  const image = pickOptionalString(raw.image);
  const categorySlug = pickOptionalString(raw.categorySlug);
  if (!id || !title || !image || !categorySlug) return null;
  return { id, title, image, categorySlug };
}

function parseBrochure(raw: unknown): KindergartenBrochureConfig | null {
  if (!isPlainObject(raw)) return null;
  const id = pickOptionalString(raw.id);
  const title = pickOptionalString(raw.title);
  const fileUrl = pickOptionalString(raw.fileUrl);
  if (!id || !title || !fileUrl) return null;
  return { id, title, fileUrl };
}

function parseProject(raw: unknown): KindergartenProjectConfig | null {
  if (!isPlainObject(raw)) return null;
  const id = pickOptionalString(raw.id);
  const name = pickOptionalString(raw.name);
  const city = pickOptionalString(raw.city);
  const image = pickOptionalString(raw.image);
  const summary = pickOptionalString(raw.summary);
  if (!id || !name || !city || !image || !summary) return null;
  const href = pickOptionalString(raw.href);
  return href ? { id, name, city, image, href, summary } : { id, name, city, image, summary };
}

function parseZone(raw: unknown): KindergartenZoneConfig | null {
  if (!isPlainObject(raw)) return null;
  const id = pickOptionalString(raw.id);
  const title = pickOptionalString(raw.title);
  const image = pickOptionalString(raw.image);
  const icon = raw.icon;
  if (!id || !title || !image || typeof icon !== 'string') return null;
  if (!VALID_ZONE_ICONS.has(icon as KindergartenZoneIcon)) return null;

  const highlights = Array.isArray(raw.highlights)
    ? raw.highlights
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .map((item) => item.trim())
    : [];

  const href = pickOptionalString(raw.href);
  const result: KindergartenZoneConfig = {
    id,
    title,
    icon: icon as KindergartenZoneIcon,
    image,
    highlights,
  };
  if (href) {
    result.href = href;
  }
  return result;
}

function parseProcessStep(raw: unknown): KindergartenProcessStepConfig | null {
  if (!isPlainObject(raw)) return null;
  const id = pickOptionalString(raw.id);
  const label = pickOptionalString(raw.label);
  const description = pickOptionalString(raw.description);
  const tone = raw.tone;
  if (!id || !label || !description || typeof tone !== 'string') return null;
  if (!VALID_PROCESS_TONES.has(tone as KindergartenProcessTone)) return null;
  return {
    id,
    label,
    tone: tone as KindergartenProcessTone,
    description,
  };
}

function parseTestimonial(raw: unknown, index: number): KindergartenTestimonialConfig | null {
  if (!isPlainObject(raw)) return null;
  const quote = pickOptionalString(raw.quote);
  const author = pickOptionalString(raw.author);
  if (!quote || !author) return null;

  const id = pickOptionalString(raw.id) ?? `testimonial-${index + 1}`;
  const role = typeof raw.role === 'string' ? raw.role.trim() : '';
  const initials = pickOptionalString(raw.initials) ?? deriveInitials(author);
  const avatar = pickOptionalString(raw.avatar);

  const result: KindergartenTestimonialConfig = {
    id,
    quote,
    author,
    role,
    initials,
  };
  if (avatar) {
    result.avatar = avatar;
  }
  return result;
}

function resolveArray<T>(
  raw: unknown,
  parser: (item: unknown, index: number) => T | null,
  cloneDefaults: () => T[]
): T[] {
  if (!Array.isArray(raw)) {
    return cloneDefaults();
  }
  const parsed: T[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    const item = parser(raw[i], i);
    if (item !== null) {
      parsed.push(item);
    }
  }
  return parsed;
}

/**
 * Resolves the structured `kindergartenLayout` payload from CMS `pageData`,
 * ignoring legacy flat article keys (`heroTitle`, `heroSubtitle`, `body`, etc.)
 * and falling back cleanly to `DEFAULT_KINDERGARTEN_CONFIG` for any missing or
 * malformed section fields.
 */
export function resolveKindergartenConfig(
  pageData?: Record<string, unknown> | null
): KindergartenLayoutConfig {
  const layout = isPlainObject(pageData) && isPlainObject(pageData.kindergartenLayout)
    ? pageData.kindergartenLayout
    : {};

  const rawHero = isPlainObject(layout.hero) ? layout.hero : {};
  const rawPlanning = isPlainObject(layout.planningSection) ? layout.planningSection : {};
  const rawProducts = isPlainObject(layout.productsSection) ? layout.productsSection : {};
  const rawProjects = isPlainObject(layout.projectsSection) ? layout.projectsSection : {};
  const rawZones = isPlainObject(layout.zonesSection) ? layout.zonesSection : {};
  const rawProcess = isPlainObject(layout.processSection) ? layout.processSection : {};
  const rawTestimonials = isPlainObject(layout.testimonialsSection)
    ? layout.testimonialsSection
    : {};
  const rawBottomCta = isPlainObject(layout.bottomCta) ? layout.bottomCta : {};

  const def = DEFAULT_KINDERGARTEN_CONFIG;

  return {
    hero: {
      eyebrow: pickNonEmptyString(rawHero.eyebrow, def.hero.eyebrow),
      headlineLine1: pickNonEmptyString(rawHero.headlineLine1, def.hero.headlineLine1),
      headlineAccentWord: pickNonEmptyString(
        rawHero.headlineAccentWord,
        def.hero.headlineAccentWord
      ),
      subtitle: pickNonEmptyString(rawHero.subtitle, def.hero.subtitle),
      ctaLabel: pickNonEmptyString(rawHero.ctaLabel, def.hero.ctaLabel),
      ctaHref: pickNonEmptyString(rawHero.ctaHref, def.hero.ctaHref),
      image: pickNonEmptyString(rawHero.image, def.hero.image),
    },
    planningSection: {
      visible: typeof rawPlanning.visible === 'boolean' ? rawPlanning.visible : def.planningSection.visible,
      eyebrow: pickNonEmptyString(rawPlanning.eyebrow, def.planningSection.eyebrow),
      title: pickNonEmptyString(rawPlanning.title, def.planningSection.title),
      subtitle: pickNonEmptyString(rawPlanning.subtitle, def.planningSection.subtitle),
      pillars: resolveArray(rawPlanning.pillars, parsePlanningPillar, () =>
        def.planningSection.pillars.map((pillar) => ({
          ...pillar,
          highlights: [...pillar.highlights],
          metrics: [...pillar.metrics],
        }))
      ),
    },
    productsSection: {
      eyebrow: pickNonEmptyString(rawProducts.eyebrow, def.productsSection.eyebrow),
      title: pickNonEmptyString(rawProducts.title, def.productsSection.title),
      subtitle: pickNonEmptyString(rawProducts.subtitle, def.productsSection.subtitle),
      viewAllLabel: pickNonEmptyString(rawProducts.viewAllLabel, def.productsSection.viewAllLabel),
      viewAllHref: pickNonEmptyString(rawProducts.viewAllHref, def.productsSection.viewAllHref),
      categories: resolveArray(rawProducts.categories, parseProductCard, () =>
        def.productsSection.categories.map((c) => ({ ...c }))
      ),
      brochures: resolveArray(rawProducts.brochures, parseBrochure, () =>
        def.productsSection.brochures.map((b) => ({ ...b }))
      ),
    },
    projectsSection: {
      eyebrow: pickNonEmptyString(rawProjects.eyebrow, def.projectsSection.eyebrow),
      title: pickNonEmptyString(rawProjects.title, def.projectsSection.title),
      subtitle: pickNonEmptyString(rawProjects.subtitle, def.projectsSection.subtitle),
      ctaLabel: pickNonEmptyString(rawProjects.ctaLabel, def.projectsSection.ctaLabel),
      ctaHref: pickNonEmptyString(rawProjects.ctaHref, def.projectsSection.ctaHref),
      items: resolveArray(rawProjects.items, parseProject, () =>
        def.projectsSection.items.map((p) => ({ ...p }))
      ),
    },
    zonesSection: {
      eyebrow: pickNonEmptyString(rawZones.eyebrow, def.zonesSection.eyebrow),
      title: pickNonEmptyString(rawZones.title, def.zonesSection.title),
      subtitle: pickNonEmptyString(rawZones.subtitle, def.zonesSection.subtitle),
      ctaLabel: pickNonEmptyString(rawZones.ctaLabel, def.zonesSection.ctaLabel),
      ctaHref: pickNonEmptyString(rawZones.ctaHref, def.zonesSection.ctaHref),
      items: resolveArray(rawZones.items, parseZone, () =>
        def.zonesSection.items.map((z) => ({ ...z, highlights: [...z.highlights] }))
      ),
    },
    processSection: {
      eyebrow: pickNonEmptyString(rawProcess.eyebrow, def.processSection.eyebrow),
      title: pickNonEmptyString(rawProcess.title, def.processSection.title),
      subtitle: pickNonEmptyString(rawProcess.subtitle, def.processSection.subtitle),
      ctaLabel: pickNonEmptyString(rawProcess.ctaLabel, def.processSection.ctaLabel),
      ctaHref: pickNonEmptyString(rawProcess.ctaHref, def.processSection.ctaHref),
      image: pickNonEmptyString(rawProcess.image, def.processSection.image),
      steps: resolveArray(rawProcess.steps, parseProcessStep, () =>
        def.processSection.steps.map((s) => ({ ...s }))
      ),
    },
    testimonialsSection: {
      eyebrow: pickNonEmptyString(rawTestimonials.eyebrow, def.testimonialsSection.eyebrow),
      title: pickNonEmptyString(rawTestimonials.title, def.testimonialsSection.title),
      items: resolveArray(rawTestimonials.items, parseTestimonial, () =>
        def.testimonialsSection.items.map((t) => ({ ...t }))
      ),
    },
    bottomCta: {
      title: pickNonEmptyString(rawBottomCta.title, def.bottomCta.title),
      subtitle: pickNonEmptyString(rawBottomCta.subtitle, def.bottomCta.subtitle),
      buttonLabel: pickNonEmptyString(rawBottomCta.buttonLabel, def.bottomCta.buttonLabel),
      buttonHref: pickNonEmptyString(rawBottomCta.buttonHref, def.bottomCta.buttonHref),
      image: pickNonEmptyString(rawBottomCta.image, def.bottomCta.image),
    },
  };
}
