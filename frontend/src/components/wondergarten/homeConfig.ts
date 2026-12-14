import { safeHref } from '@/lib/richtext-normalizer';
import type { SiteContext } from '@/lib/site-routing';
import type { WondergartenProject } from '@/hooks/useWondergartenProjects';
import {
  filterVisibleWgItems,
  normalizeWgHeading,
  normalizeWgLink,
  normalizeWgMedia,
  type WgBeforeAfterItem,
  type WgFeatureItem,
  type WgHeadingBlock,
  type WgHomeAgeProjectsContract,
  type WgHomeBeforeAfterContract,
  type WgHomeClosingContract,
  type WgHomeContract,
  type WgHomeEcosystemContract,
  type WgHomeHeroContract,
  type WgHomePedagogyContract,
  type WgHomeProcessContract,
  type WgHomeRoomsContract,
  type WgHomeSolutionsContract,
  type WgLinkField,
  type WgProcessStepItem,
  type WgShowcaseItem,
} from './contracts';
import {
  isCleanNavigationPath,
  isDestinationPublished,
  resolveWgDestination,
  type ResolveWgDestinationOptions,
  type ResolvedWgDestination,
} from './headerConfig';
import { WONDERGARTEN_TONES, type WgTone } from './tokens';
import { WONDERGARTEN_ICON_MAP, type WgIconKey } from './WondergartenMedia';

export interface ResolveWgHomeConfigOptions {
  publishedPaths?: ReadonlySet<string>;
}

export const DEFAULT_WG_HOME_CONFIG: WgHomeContract = {
  hero: {
    visible: true,
    heading: {
      eyebrow: 'Wondergarten by Schoolmart',
      title: 'Where Little Minds Find a World of Wonder.',
      accentWord: 'Wonder',
      subtitle:
        'We design, furnish and equip inspiring Kindergarten environments through curriculum-based architecture, innovative furniture, learning technology and experiential play.',
    },
    primaryCta: {
      label: 'Explore Our Solutions',
      href: '/design-planning',
      visible: true,
    },
    secondaryCta: {
      label: 'Design My Kindergarten',
      href: '/request-quote',
      visible: true,
    },
    heroMedia: {
      src: '/images/wondergarten/home/hero-wonder-world.jpg',
      alt: 'Sunlit Scandinavian-inspired Wondergarten early learning studio with curved birch furniture, reading alcove, and greenery',
      width: 1152,
      height: 864,
    },
    highlights: [
      'Curriculum-Led Spatial Architecture',
      'Child-Safe Rounded Birch Joinery',
      'End-to-End Turnkey Setup',
    ],
  },
  solutionCategories: {
    visible: true,
    heading: {
      eyebrow: 'Complete Ecosystem',
      title: 'Everything Your Kindergarten Needs. Under One Roof.',
      accentWord: 'Under One Roof',
      subtitle:
        'Eight integrated disciplines spanning spatial architecture, signature rooms, child-safe furniture, smart classroom technology, and turnkey delivery.',
    },
    items: [
      {
        id: 'sol-design-architecture',
        title: 'Design & Architecture',
        description:
          '2D space zoning, elevation concepts, acoustic warmth, and daylight-first early years floor plans.',
        icon: 'architecture',
        tone: 'sky',
        href: '/design-planning',
        visible: true,
      },
      {
        id: 'sol-learning-environments',
        title: 'Learning Environments',
        description:
          'Signature themed studios thoughtfully tailored for exploration, storytelling, focus, and calm rest.',
        icon: 'environment',
        tone: 'mint',
        href: '/learning-spaces/wonder-room',
        visible: true,
      },
      {
        id: 'sol-kindergarten-furniture',
        title: 'Kindergarten Furniture',
        description:
          'Ergonomic, height-graded birchwood chairs, tables, nooks, and modular storage built for daily play.',
        icon: 'furniture',
        tone: 'sun',
        href: '/furniture',
        visible: true,
      },
      {
        id: 'sol-learning-resources',
        title: 'Learning Resources',
        description:
          'Montessori manipulatives, literacy kits, numeracy trays, and open-ended tactile exploration tools.',
        icon: 'resources',
        tone: 'lavender',
        href: '/learning-resources',
        visible: true,
      },
      {
        id: 'sol-smart-technology',
        title: 'Smart Technology',
        description:
          'Interactive learning walls, age-appropriate digital storytelling panels, and tactile coding kits.',
        icon: 'tech',
        tone: 'sky',
        href: '/technology',
        visible: true,
      },
      {
        id: 'sol-indoor-outdoor-play',
        title: 'Indoor & Outdoor Play',
        description:
          'High-density soft play structures, movement ramps, sensory gardens, and safe motor-skill zones.',
        icon: 'play',
        tone: 'mint',
        href: '/play-solutions',
        visible: true,
      },
      {
        id: 'sol-safety-infrastructure',
        title: 'Safety & Infrastructure',
        description:
          'Rounded corner joinery, non-toxic waterborne finishes, anti-pinch hinges, and acoustic soft flooring.',
        icon: 'safety',
        tone: 'sun',
        href: '/safety-infrastructure',
        visible: true,
      },
      {
        id: 'sol-complete-setup',
        title: 'Complete Kindergarten Setup',
        description:
          'Single-window turnkey orchestration from empty concrete shell to ready-for-first-bell campus.',
        icon: 'setup',
        tone: 'lavender',
        href: '/complete-setup',
        visible: true,
      },
    ],
  },
  featuredRooms: {
    visible: true,
    heading: {
      eyebrow: 'Signature Spaces',
      title: 'Spaces Designed to Inspire Little Wonders.',
      accentWord: 'Little Wonders',
      subtitle:
        'Seven purposeful early-years environments crafted to nurture curiosity, artistic expression, sensory balance, and active movement.',
    },
    cta: {
      label: 'Explore Wonder Room',
      href: '/learning-spaces/wonder-room',
      visible: true,
    },
    items: [
      {
        id: 'room-wonder',
        title: 'Wonder Room',
        subtitle: 'Holistic multi-zone flagship studio',
        badge: 'Flagship Studio',
        image: '/images/wondergarten/home/room-wonder.jpg',
        alt: 'Wonder Room signature classroom with circular rug, low timber shelves, and house reading den',
        href: '/learning-spaces/wonder-room',
        highlights: [
          'Zoned for circle time, quiet reading, and collaborative table inquiry',
          'Child-height birch cubbies promote independent material selection',
          'Warm diffused daylight and acoustic timber baffling',
        ],
        visible: true,
      },
      {
        id: 'room-art-creativity',
        title: 'Art & Creativity Studio',
        subtitle: 'Atelier for painting, clay, and collage',
        image: '/images/wondergarten/home/room-art-studio.jpg',
        alt: 'Preschool Art & Creativity Studio with twin timber easels, craft tables, and brush trays',
        href: '/learning-spaces/art-creativity-studio',
        highlights: [
          'Wipe-clean architectural surfaces and dual child-height painting easels',
          'Visible craft stations spark autonomous creative expression',
        ],
        visible: true,
      },
      {
        id: 'room-rumpus',
        title: 'Rumpus Room',
        subtitle: 'Gross-motor climbing & balanced play',
        image: '/images/wondergarten/home/room-rumpus.jpg',
        alt: 'Sunlit Rumpus Room with pastel soft play climbers, timber balance ramps, and safety mats',
        href: '/learning-spaces/rumpus-room',
        highlights: [
          'Modular soft-play mounds and timber movement arches',
          'Shock-absorbing perimeter padding for joyful active confidence',
        ],
        visible: true,
      },
      {
        id: 'room-maker-space',
        title: 'Maker Space',
        subtitle: 'Early engineering & loose-parts build',
        image: '/images/wondergarten/home/room-maker-space.jpg',
        alt: 'Preschool Maker Space featuring birchwood workbench, wooden pegboards, and sorted loose parts',
        href: '/learning-spaces/maker-space',
        highlights: [
          'Safe timber joinery benches with gears, blocks, and pattern boards',
          'Encourages early spatial reasoning and tactile prototyping',
        ],
        visible: true,
      },
      {
        id: 'room-story',
        title: 'Story Room',
        subtitle: 'Acoustic amphitheater & book nook',
        image: '/images/wondergarten/home/room-story.jpg',
        alt: 'Cozy preschool Story Room with curved tiered timber seating and front-facing picture book shelves',
        href: '/learning-spaces/story-room',
        highlights: [
          'Two-tier curved amphitheater risers cushioned for group storytelling',
          'Front-facing book ledges turn picture covers into invitations to read',
        ],
        visible: true,
      },
      {
        id: 'room-sensorial',
        title: 'Sensorial Room',
        subtitle: 'Tactile exploration & calm focus',
        image: '/images/wondergarten/home/room-sensorial.jpg',
        alt: 'Calm preschool Sensorial Room with Montessori tactile boards and soft lightbox station',
        href: '/learning-spaces/sensorial-room',
        highlights: [
          'Soft acoustic textiles, tactile discovery panels, and illuminated sorting tables',
          'Supports self-regulation and refined sensory discrimination',
        ],
        visible: true,
      },
      {
        id: 'room-discovery',
        title: 'Discovery Room',
        subtitle: 'Nature inquiry & foundational STEM',
        image: '/images/wondergarten/home/room-discovery.jpg',
        alt: 'Preschool Discovery Room with low observation tables, magnifying kits, and indoor plants',
        href: '/learning-spaces/discovery-room',
        highlights: [
          'Low botanical observation benches with magnifying lenses and nature specimens',
          'Invites wonder-driven questions about light, growth, and textures',
        ],
        visible: true,
      },
    ],
  },
  teachingApproaches: {
    visible: true,
    heading: {
      eyebrow: 'Pedagogical Foundation',
      title: 'Designed Around How Children Learn.',
      accentWord: 'Children Learn',
      subtitle:
        'Every floor plan connects educational philosophy directly to spatial flow, sightlines, furniture scale, and hands-on activity zones.',
    },
    items: [
      {
        id: 'ped-montessori',
        title: 'Montessori-Inspired',
        description:
          'Ordered open shelving at eye level empowers independence, concentration, and purposeful movement.',
        icon: 'curriculum',
        tone: 'sun',
        visible: true,
      },
      {
        id: 'ped-reggio',
        title: 'Reggio Emilia-Inspired',
        description:
          'Warm light, natural timber, and atelier corners let the environment serve as the third teacher.',
        icon: 'creative',
        tone: 'mint',
        visible: true,
      },
      {
        id: 'ped-play-based',
        title: 'Play-Based Learning',
        description:
          'Flexible role-play alcoves and soft movement zones build joyful social and emotional resilience.',
        icon: 'play',
        tone: 'sky',
        visible: true,
      },
      {
        id: 'ped-experiential',
        title: 'Experiential & Activity-Based',
        description:
          'Tactile sensory labs and maker workbenches turn everyday curiosity into active discovery.',
        icon: 'discovery',
        tone: 'lavender',
        visible: true,
      },
    ],
    sequenceTitle: 'From Curriculum Intent to Lived Classroom Experience',
    sequenceSteps: [
      { id: 'seq-1', label: 'Curriculum Learning', description: 'Educational vision & developmental goals', tone: 'sky', stepNumber: 1, visible: true },
      { id: 'seq-2', label: 'Learning Objectives', description: 'Age-stage sensory & motor milestones', tone: 'mint', stepNumber: 2, visible: true },
      { id: 'seq-3', label: 'Space Planning', description: 'Circulation zones, acoustics & sightlines', tone: 'sun', stepNumber: 3, visible: true },
      { id: 'seq-4', label: 'Resources', description: 'Montessori kits, books & loose parts', tone: 'lavender', stepNumber: 4, visible: true },
      { id: 'seq-5', label: 'Furniture', description: 'Height-graded ergonomic birch joinery', tone: 'sky', stepNumber: 5, visible: true },
      { id: 'seq-6', label: 'Activities', description: 'Play, craft, STEM & storytelling zones', tone: 'mint', stepNumber: 6, visible: true },
      { id: 'seq-7', label: 'Learning Experience', description: 'Joyful independent daily discovery', tone: 'sun', stepNumber: 7, visible: true },
    ],
  },
  furnitureTechActivity: {
    visible: true,
    heading: {
      eyebrow: 'Ergonomic Furniture System',
      title: 'Furniture Made for Growing Minds.',
      accentWord: 'Growing Minds',
      subtitle:
        'Height-graded rounded birch joinery, wipe-clean edges, and flexible modules proportioned specifically for early learners.',
    },
    furnitureCta: {
      label: 'Browse Full Furniture Catalogue',
      href: '/furniture',
      visible: true,
    },
    furnitureItems: [
      {
        id: 'furn-chairs',
        title: 'Chairs',
        icon: 'furniture',
        tone: 'sky',
        href: '/furniture?category=kindergarten-chairs',
        visible: true,
      },
      {
        id: 'furn-tables',
        title: 'Tables',
        icon: 'design',
        tone: 'sun',
        href: '/furniture?category=kindergarten-tables-chairs',
        visible: true,
      },
      {
        id: 'furn-storage',
        title: 'Storage',
        icon: 'resources',
        tone: 'mint',
        href: '/furniture?category=kindergarten-storage',
        visible: true,
      },
      {
        id: 'furn-montessori-shelves',
        title: 'Montessori Shelves',
        icon: 'curriculum',
        tone: 'lavender',
        href: '/furniture?category=montessori-shelves',
        visible: true,
      },
      {
        id: 'furn-reading',
        title: 'Reading',
        icon: 'reading',
        tone: 'sky',
        href: '/furniture?category=kindergarten-reading-nooks',
        visible: true,
      },
      {
        id: 'furn-soft-seating',
        title: 'Soft Seating',
        icon: 'play',
        tone: 'sun',
        href: '/furniture?category=kindergarten-soft-play',
        visible: true,
      },
      {
        id: 'furn-teacher',
        title: 'Teacher Furniture',
        icon: 'architecture',
        tone: 'mint',
        href: '/furniture?category=teacher-furniture',
        visible: true,
      },
      {
        id: 'furn-dining',
        title: 'Dining',
        icon: 'environment',
        tone: 'lavender',
        href: '/furniture?category=kindergarten-dining',
        visible: true,
      },
    ],
    techHeading: {
      eyebrow: 'Blended EdTech Integration',
      title: 'Making Early Learning Interactive.',
      accentWord: 'Interactive',
      subtitle:
        'Purposeful screen and wall technology recessed cleanly into warm cabinetry so digital discovery complements hands-on play.',
    },
    techMedia: {
      src: '/images/wondergarten/home/tech-interactive-learning.jpg',
      alt: 'Warm birch classroom wall with recessed matte interactive flat panel and tabletop early coding tray',
      width: 1152,
      height: 864,
    },
    techCta: {
      label: 'Explore Smart Technology',
      href: '/technology',
      visible: true,
    },
    techItems: [
      { id: 'tech-ifp', title: 'Interactive Flat Panels', icon: 'tech', tone: 'sky', visible: true },
      { id: 'tech-apps', title: 'Digital Learning Apps', icon: 'curriculum', tone: 'mint', visible: true },
      { id: 'tech-walls', title: 'Interactive Learning Walls', icon: 'design', tone: 'sun', visible: true },
      { id: 'tech-arvr', title: 'AR/VR Experiences', icon: 'discovery', tone: 'lavender', visible: true },
      { id: 'tech-coding', title: 'Early Coding & Robotics', icon: 'setup', tone: 'sky', visible: true },
      { id: 'tech-storytelling', title: 'Digital Storytelling', icon: 'reading', tone: 'mint', visible: true },
    ],
    activityHeading: {
      eyebrow: 'Experiential Zones',
      title: 'Every Activity is an Opportunity to Discover.',
      accentWord: 'Discover',
      subtitle:
        'Dedicated classroom micro-stations supporting fine motor skill building, sensory focus, numeracy, language, and imaginative play.',
    },
    activityCta: {
      label: 'Explore Activity Kits',
      href: '/learning-resources',
      visible: true,
    },
    activityItems: [
      { id: 'act-art', title: 'Art & Creativity', icon: 'creative', tone: 'sun', visible: true },
      { id: 'act-fine-motor', title: 'Fine Motor', icon: 'design', tone: 'sky', visible: true },
      { id: 'act-gross-motor', title: 'Gross Motor', icon: 'play', tone: 'mint', visible: true },
      { id: 'act-language', title: 'Language', icon: 'reading', tone: 'lavender', visible: true },
      { id: 'act-numeracy', title: 'Numeracy', icon: 'curriculum', tone: 'sun', visible: true },
      { id: 'act-sensory', title: 'Sensory', icon: 'discovery', tone: 'sky', visible: true },
      { id: 'act-pretend-play', title: 'Pretend Play', icon: 'environment', tone: 'mint', visible: true },
      { id: 'act-music-stem', title: 'Music & STEM', icon: 'award', tone: 'lavender', visible: true },
    ],
  },
  beforeAfter: {
    visible: true,
    heading: {
      eyebrow: 'Campus Transformation',
      title: 'From Empty Space to Extraordinary Learning Environment.',
      accentWord: 'Learning Environment',
      subtitle:
        'See how an unadorned concrete room becomes a warm, zoned early childhood sanctuary crafted for daylight and active learning.',
    },
    items: [
      {
        id: 'ba-classroom-studio',
        label: 'Bare Shell to Wondergarten Studio',
        beforeImage: '/images/wondergarten/home/transform-before.svg',
        beforeAlt: 'Unfurnished bare concrete school room before Wondergarten interior transformation',
        afterImage: '/images/wondergarten/home/transform-after.jpg',
        afterAlt: 'Transformed Wondergarten early learning room with oak acoustic slats, birch cubbies, and curved reading alcove',
        caption: 'Bare shell structure converted with acoustic wall treatments, integrated reading alcoves, and modular timber storage.',
        visible: true,
      },
    ],
  },
  setupProcess: {
    visible: true,
    heading: {
      eyebrow: 'Turnkey Delivery Roadmap',
      title: 'Eight Precision Steps From Assessment to Handover.',
      accentWord: 'Handover',
      subtitle:
        'Single-team accountability covering architectural assessment, 3D visualisations, custom manufacture, and classroom handover.',
    },
    steps: [
      { id: 'proc-1', label: 'Site Assessment', description: 'Architectural measurements, natural daylight & safety survey.', stepNumber: 1, tone: 'sky', visible: true },
      { id: 'proc-2', label: 'Curriculum Planning', description: 'Align room program with Montessori or Reggio pedagogy.', stepNumber: 2, tone: 'mint', visible: true },
      { id: 'proc-3', label: 'Space Planning', description: '2D layout zoning, circulation flow, and teacher sightlines.', stepNumber: 3, tone: 'sun', visible: true },
      { id: 'proc-4', label: '3D Design', description: 'Photorealistic room elevations, finishes, and moodboards.', stepNumber: 4, tone: 'lavender', visible: true },
      { id: 'proc-5', label: 'Product Selection', description: 'Curated age-graded furniture, play equipment & EdTech.', stepNumber: 5, tone: 'sky', visible: true },
      { id: 'proc-6', label: 'Manufacturing', description: 'Precision birch joinery, rounded edges & child-safe coatings.', stepNumber: 6, tone: 'mint', visible: true },
      { id: 'proc-7', label: 'Installation', description: 'Coordinated on-site fit-out, cabling & soft flooring.', stepNumber: 7, tone: 'sun', visible: true },
      { id: 'proc-8', label: 'Final Handover', description: 'Safety walkthrough, teacher orientation & launch readiness.', stepNumber: 8, tone: 'lavender', visible: true },
    ],
    cta: {
      label: 'Explore Design & Planning Process',
      href: '/design-planning#process',
      visible: true,
    },
  },
  ageGroupsProjects: {
    visible: true,
    heading: {
      eyebrow: 'Developmental Fit',
      title: 'Age-Wise Learning Solutions.',
      accentWord: 'Learning Solutions',
      subtitle:
        'Every classroom stage scales desk height, reach envelopes, sensory texture, and challenge progression to the child.',
    },
    ageGroups: [
      {
        id: 'age-toddler',
        title: 'Toddler / Playgroup (2–3 Years)',
        description:
          'Soft cushioned floor paths, sensory textures, low cruising bars, and calming discovery baskets.',
        icon: 'play',
        tone: 'sun',
        href: '/age-wise-solutions#toddler',
        visible: true,
      },
      {
        id: 'age-nursery',
        title: 'Nursery (3–4 Years)',
        description:
          'Pretend-play kitchens, front-facing story shelves, wipe-clean craft nooks, and gentle balance structures.',
        icon: 'reading',
        tone: 'sky',
        href: '/age-wise-solutions#nursery',
        visible: true,
      },
      {
        id: 'age-lkg',
        title: 'LKG (4–5 Years)',
        description:
          'Modular 4-seater group tables, tactile numeracy stations, and collaborative construction shelves.',
        icon: 'creative',
        tone: 'mint',
        href: '/age-wise-solutions#lkg',
        visible: true,
      },
      {
        id: 'age-ukg',
        title: 'UKG (5–6 Years)',
        description:
          'Early STEM discovery corners, guided reading alcoves, and focused school-readiness workstations.',
        icon: 'curriculum',
        tone: 'lavender',
        href: '/age-wise-solutions#ukg',
        visible: true,
      },
    ],
    projectsHeading: {
      eyebrow: 'Proven Execution',
      title: 'Our Projects.',
      accentWord: 'Projects',
      subtitle:
        'Real preschool and kindergarten campuses designed, furnished, and handed over in partnership with educators.',
    },
    projects: [
      {
        id: 'proj-wonder-wing',
        title: 'Wondergarten Early Years Wing',
        location: 'Bengaluru',
        subtitle: 'Holistic preschool campus spanning six activity rooms',
        image: '/images/wondergarten/home/room-rumpus.jpg',
        alt: 'Completed Wondergarten early years wing with sunlit timber play movement structures and reading zones',
        href: '/completed-projects',
        highlights: [
          'Full spatial layout, custom birch joinery, and acoustic reading zones',
          'Designed around natural daylight and unobstructed sightlines',
        ],
        visible: true,
      },
      {
        id: 'proj-atelier-campus',
        title: 'Sunbeam Atelier & Maker Campus',
        location: 'Hyderabad',
        subtitle: 'Dedicated Reggio art studio and tactile STEM corners',
        image: '/images/wondergarten/home/room-art-studio.jpg',
        alt: 'Completed kindergarten art studio with wooden easels and storage',
        href: '/completed-projects',
        highlights: [
          'Washable creative craft stations integrated beside sensory alcoves',
        ],
        visible: true,
      },
      {
        id: 'proj-meadow-prep',
        title: 'Meadow Creek Pre-Primary',
        location: 'Pune',
        subtitle: 'Age-graded Toddler to UKG learning environments',
        image: '/images/wondergarten/home/room-story.jpg',
        alt: 'Completed preschool story room featuring tiered reading risers',
        href: '/completed-projects',
        highlights: [
          'Acoustic story amphitheater and child-safe birch seating across 8 classrooms',
        ],
        visible: true,
      },
      {
        id: 'proj-horizon-discovery',
        title: 'Horizon Discovery Early Wing',
        location: 'Chennai',
        subtitle: 'Integrated play, botanical discovery, and smart walls',
        image: '/images/wondergarten/home/room-discovery.jpg',
        alt: 'Completed kindergarten discovery room with plant stations and wooden display shelves',
        href: '/completed-projects',
        highlights: [
          'Combines hands-on science tables with soft movement play zones',
        ],
        visible: true,
      },
    ],
    cta: {
      label: 'View All Projects',
      href: '/completed-projects',
      visible: true,
    },
  },
  differentiatorsCta: {
    visible: true,
    heading: {
      eyebrow: 'The Wondergarten Standard',
      title: 'Why Wondergarten?',
      subtitle:
        'Built specifically for early childhood development rather than scaled-down adult interiors.',
    },
    differentiators: [
      {
        id: 'diff-curriculum',
        title: 'Curriculum-Oriented Design',
        description: 'Spatial layouts mapped to NEP foundational stage and early pedagogy outcomes.',
        icon: 'curriculum',
        tone: 'sun',
        visible: true,
      },
      {
        id: 'diff-infra',
        title: 'Complete Infrastructure',
        description: 'Flooring, lighting, wall treatments, acoustics, and storage cohesive under one team.',
        icon: 'architecture',
        tone: 'sky',
        visible: true,
      },
      {
        id: 'diff-integrated',
        title: 'Integrated Products',
        description: 'Architectural zones matched seamlessly with custom-scaled classroom furniture.',
        icon: 'furniture',
        tone: 'mint',
        visible: true,
      },
      {
        id: 'diff-child-centred',
        title: 'Child-Centred Architecture',
        description: 'Child sightlines, reachable storage heights, and safe rounded tactile finishes.',
        icon: 'age',
        tone: 'lavender',
        visible: true,
      },
      {
        id: 'diff-tech',
        title: 'Technology Integration',
        description: 'Screen and robotics tools woven naturally into furniture without visual clutter.',
        icon: 'tech',
        tone: 'sky',
        visible: true,
      },
      {
        id: 'diff-end-to-end',
        title: 'End-to-End Execution',
        description: 'One dedicated partner from first site survey through final handover.',
        icon: 'award',
        tone: 'mint',
        visible: true,
      },
    ],
    closingHeading: {
      eyebrow: 'Start Your Campus Journey',
      title: 'Planning a New Kindergarten?',
      accentWord: 'Kindergarten',
      subtitle:
        'Tell us about your space, student capacity and vision. Our design team will help you plan your complete kindergarten.',
    },
    closingCta: {
      label: 'Get a Free Design Consultation',
      href: '/request-quote',
      visible: true,
    },
    closingImage: {
      src: '/images/wondergarten/home/closing-consultation.jpg',
      alt: 'Architectural birchwood scale model of a kindergarten classroom alongside calm pastel finish swatches',
      width: 1152,
      height: 864,
    },
  },
};

const VALID_TONES = new Set<string>(WONDERGARTEN_TONES);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function pickTone(raw: unknown, fallback?: WgTone): WgTone | undefined {
  if (typeof raw === 'string' && VALID_TONES.has(raw)) {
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

function hasControlCharsOrBackslash(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code < 0x20 || code === 0x7f || code === 0x5c) {
      return true;
    }
  }
  return false;
}

/**
 * Validates homepage links, allowing clean relative paths, http(s) URLs without
 * legacy `/p/` segments, and in-page `#section` hash links.
 */
export function isCleanHomepageHref(rawHref: unknown): rawHref is string {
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
 * Returns `true` when an edited destination is reachable in the live site:
 * in-page `#` anchors are always reachable; paths delegate to `isDestinationPublished`.
 */
export function isHomepageDestinationPublished(
  rawHref: unknown,
  publishedPaths?: ReadonlySet<string>
): boolean {
  if (!isCleanHomepageHref(rawHref)) {
    return false;
  }
  const trimmed = rawHref.trim();
  if (trimmed.startsWith('#')) {
    return true;
  }
  return isDestinationPublished(trimmed, publishedPaths);
}

/**
 * Resolves a homepage CTA or card href across Wondergarten pages, shared
 * Schoolmart paths, hash anchors, and external URLs.
 */
export function resolveHomepageDestination(
  rawHref: unknown,
  siteContext: SiteContext,
  options?: ResolveWgDestinationOptions
): ResolvedWgDestination | null {
  if (!isCleanHomepageHref(rawHref)) {
    return null;
  }
  const trimmed = rawHref.trim();
  if (trimmed.startsWith('#')) {
    return {
      kind: 'anchor',
      href: trimmed,
      isShared: false,
      pathname: '/',
    };
  }
  return resolveWgDestination(trimmed, siteContext, options);
}

function resolveOptionalLink(
  rawLink: unknown,
  fallback: WgLinkField | undefined,
  publishedPaths?: ReadonlySet<string>
): WgLinkField | undefined {
  if (rawLink === undefined && !fallback) {
    return undefined;
  }
  if (isPlainObject(rawLink) && rawLink.visible === false) {
    return {
      label: typeof rawLink.label === 'string' ? rawLink.label.trim() : (fallback?.label ?? ''),
      href: '',
      visible: false,
    };
  }
  const normalized = normalizeWgLink(rawLink, fallback);
  if (!normalized.label) {
    return undefined;
  }
  if (!isHomepageDestinationPublished(normalized.href, publishedPaths)) {
    return { ...normalized, href: '', visible: false };
  }
  return normalized;
}

function sanitizeCardHref(
  rawHref: unknown,
  fallbackHref: string | undefined,
  publishedPaths?: ReadonlySet<string>
): string | undefined {
  const candidate =
    typeof rawHref === 'string' && rawHref.trim().length > 0
      ? rawHref.trim()
      : rawHref === ''
        ? ''
        : fallbackHref;
  if (!candidate || !isHomepageDestinationPublished(candidate, publishedPaths)) {
    return undefined;
  }
  return candidate;
}

function normalizeFeatureList(
  rawItems: unknown,
  fallbackItems: WgFeatureItem[],
  publishedPaths?: ReadonlySet<string>
): WgFeatureItem[] {
  const source = Array.isArray(rawItems) ? rawItems : fallbackItems;
  const normalized: WgFeatureItem[] = [];

  for (let index = 0; index < source.length; index += 1) {
    const raw = source[index];
    if (!isPlainObject(raw)) continue;
    const fallback = fallbackItems[index];
    const title =
      typeof raw.title === 'string' && raw.title.trim().length > 0
        ? raw.title.trim()
        : (fallback?.title ?? '');
    if (!title) continue;

    const id =
      typeof raw.id === 'string' && raw.id.trim().length > 0
        ? raw.id.trim()
        : (fallback?.id ?? `item-${index + 1}`);
    const description =
      typeof raw.description === 'string' && raw.description.trim().length > 0
        ? raw.description.trim()
        : undefined;
    const image =
      typeof raw.image === 'string' && raw.image.trim().length > 0
        ? normalizeWgMedia(raw.image).src
        : undefined;
    const alt =
      typeof raw.alt === 'string' && raw.alt.trim().length > 0 ? raw.alt.trim() : undefined;
    const href = sanitizeCardHref(raw.href, fallback?.href, publishedPaths);

    normalized.push({
      id,
      title,
      ...(description ? { description } : {}),
      ...(pickIcon(raw.icon, fallback?.icon) ? { icon: pickIcon(raw.icon, fallback?.icon) } : {}),
      ...(pickTone(raw.tone, fallback?.tone) ? { tone: pickTone(raw.tone, fallback?.tone) } : {}),
      ...(image ? { image } : {}),
      ...(alt ? { alt } : {}),
      ...(href ? { href } : {}),
      visible: raw.visible !== false,
    });
  }

  return filterVisibleWgItems(normalized);
}

function normalizeShowcaseList(
  rawItems: unknown,
  fallbackItems: WgShowcaseItem[],
  publishedPaths?: ReadonlySet<string>
): WgShowcaseItem[] {
  const source = Array.isArray(rawItems) ? rawItems : fallbackItems;
  const normalized: WgShowcaseItem[] = [];

  for (let index = 0; index < source.length; index += 1) {
    const raw = source[index];
    if (!isPlainObject(raw)) continue;
    const fallback = fallbackItems[index];
    const title =
      typeof raw.title === 'string' && raw.title.trim().length > 0
        ? raw.title.trim()
        : (fallback?.title ?? '');
    if (!title) continue;

    const id =
      typeof raw.id === 'string' && raw.id.trim().length > 0
        ? raw.id.trim()
        : (fallback?.id ?? `showcase-${index + 1}`);
    const media = normalizeWgMedia(
      { src: raw.image, alt: raw.alt },
      fallback ? { src: fallback.image, alt: fallback.alt ?? fallback.title } : undefined
    );
    const subtitle =
      typeof raw.subtitle === 'string' && raw.subtitle.trim().length > 0
        ? raw.subtitle.trim()
        : undefined;
    const badge =
      typeof raw.badge === 'string' && raw.badge.trim().length > 0 ? raw.badge.trim() : undefined;
    const location =
      typeof raw.location === 'string' && raw.location.trim().length > 0
        ? raw.location.trim()
        : undefined;
    const categorySlug =
      typeof raw.categorySlug === 'string' && raw.categorySlug.trim().length > 0
        ? raw.categorySlug.trim()
        : undefined;
    const highlights = Array.isArray(raw.highlights)
      ? raw.highlights
          .filter((entry): entry is string => typeof entry === 'string' && entry.trim().length > 0)
          .map((entry) => entry.trim())
      : undefined;
    const href = sanitizeCardHref(raw.href, fallback?.href, publishedPaths);

    normalized.push({
      id,
      title,
      image: media.src,
      ...(media.alt ? { alt: media.alt } : {}),
      ...(subtitle ? { subtitle } : {}),
      ...(badge ? { badge } : {}),
      ...(location ? { location } : {}),
      ...(href ? { href } : {}),
      ...(categorySlug ? { categorySlug } : {}),
      ...(highlights && highlights.length > 0 ? { highlights } : {}),
      visible: raw.visible !== false,
    });
  }

  return filterVisibleWgItems(normalized);
}

function normalizeProcessSteps(
  rawItems: unknown,
  fallbackItems: WgProcessStepItem[]
): WgProcessStepItem[] {
  const source = Array.isArray(rawItems) ? rawItems : fallbackItems;
  const normalized: WgProcessStepItem[] = [];

  for (let index = 0; index < source.length; index += 1) {
    const raw = source[index];
    if (!isPlainObject(raw)) continue;
    const fallback = fallbackItems[index];
    const label =
      typeof raw.label === 'string' && raw.label.trim().length > 0
        ? raw.label.trim()
        : (fallback?.label ?? '');
    if (!label) continue;

    const id =
      typeof raw.id === 'string' && raw.id.trim().length > 0
        ? raw.id.trim()
        : (fallback?.id ?? `step-${index + 1}`);
    const description =
      typeof raw.description === 'string' && raw.description.trim().length > 0
        ? raw.description.trim()
        : (fallback?.description ?? '');
    const stepNumber =
      typeof raw.stepNumber === 'number' && Number.isFinite(raw.stepNumber) && raw.stepNumber > 0
        ? Math.floor(raw.stepNumber)
        : (fallback?.stepNumber ?? index + 1);

    normalized.push({
      id,
      label,
      description,
      stepNumber,
      tone: pickTone(raw.tone, fallback?.tone as WgTone | undefined) ?? 'sky',
      visible: raw.visible !== false,
    });
  }

  return filterVisibleWgItems(normalized);
}

function normalizeBeforeAfterItems(
  rawItems: unknown,
  fallbackItems: WgBeforeAfterItem[]
): WgBeforeAfterItem[] {
  const source = Array.isArray(rawItems) ? rawItems : fallbackItems;
  const normalized: WgBeforeAfterItem[] = [];

  for (let index = 0; index < source.length; index += 1) {
    const raw = source[index];
    if (!isPlainObject(raw)) continue;
    const fallback = fallbackItems[index];

    const beforeMedia = normalizeWgMedia(
      { src: raw.beforeImage, alt: raw.beforeAlt },
      fallback ? { src: fallback.beforeImage, alt: fallback.beforeAlt ?? 'Before view' } : undefined
    );
    const afterMedia = normalizeWgMedia(
      { src: raw.afterImage, alt: raw.afterAlt },
      fallback ? { src: fallback.afterImage, alt: fallback.afterAlt ?? 'After view' } : undefined
    );

    if (!beforeMedia.src && !afterMedia.src) {
      continue;
    }

    const id =
      typeof raw.id === 'string' && raw.id.trim().length > 0
        ? raw.id.trim()
        : (fallback?.id ?? `ba-${index + 1}`);
    const label =
      typeof raw.label === 'string' && raw.label.trim().length > 0 ? raw.label.trim() : undefined;
    const caption =
      typeof raw.caption === 'string' && raw.caption.trim().length > 0 ? raw.caption.trim() : undefined;

    normalized.push({
      id,
      ...(label ? { label } : {}),
      beforeImage: beforeMedia.src,
      ...(beforeMedia.alt ? { beforeAlt: beforeMedia.alt } : {}),
      afterImage: afterMedia.src,
      ...(afterMedia.alt ? { afterAlt: afterMedia.alt } : {}),
      ...(caption ? { caption } : {}),
      visible: raw.visible !== false,
    });
  }

  return filterVisibleWgItems(normalized);
}

function mergeListWithFallbackDefaults(
  rawItems: unknown,
  fallbackItems: WgFeatureItem[] | WgShowcaseItem[] | WgProcessStepItem[]
): unknown {
  if (!Array.isArray(rawItems)) {
    return fallbackItems;
  }
  return rawItems;
}

/**
 * Normalizes `pageData?.wondergartenHome` (or direct `WgHomeContract` payload)
 * and hides destinations whose paths are unpublished or invalid.
 */
export function resolveWgHomeConfig(
  pageData?: Record<string, unknown> | null,
  options?: ResolveWgHomeConfigOptions
): WgHomeContract {
  const publishedPaths = options?.publishedPaths;
  const rawHome = isPlainObject(pageData?.wondergartenHome)
    ? pageData.wondergartenHome
    : isPlainObject(pageData?.hero) || isPlainObject(pageData?.solutionCategories)
      ? pageData
      : {};

  const rawHero = isPlainObject(rawHome.hero) ? rawHome.hero : {};
  const heroHeadingFallback: WgHeadingBlock = {
    ...DEFAULT_WG_HOME_CONFIG.hero.heading,
    ...(typeof pageData?.heroTitle === 'string' && pageData.heroTitle.trim()
      ? { title: pageData.heroTitle.trim() }
      : {}),
    ...(typeof pageData?.heroSubtitle === 'string' && pageData.heroSubtitle.trim()
      ? { subtitle: pageData.heroSubtitle.trim() }
      : {}),
    ...(typeof pageData?.heroEyebrow === 'string' && pageData.heroEyebrow.trim()
      ? { eyebrow: pageData.heroEyebrow.trim() }
      : {}),
  };

  const hero: WgHomeHeroContract = {
    visible: rawHero.visible !== false,
    heading: normalizeWgHeading(rawHero.heading, heroHeadingFallback),
    primaryCta:
      resolveOptionalLink(rawHero.primaryCta, DEFAULT_WG_HOME_CONFIG.hero.primaryCta, publishedPaths) ??
      { label: DEFAULT_WG_HOME_CONFIG.hero.primaryCta.label, href: '', visible: false },
    secondaryCta: resolveOptionalLink(
      rawHero.secondaryCta,
      DEFAULT_WG_HOME_CONFIG.hero.secondaryCta,
      publishedPaths
    ),
    heroMedia: normalizeWgMedia(
      rawHero.heroMedia ?? (typeof pageData?.heroImage === 'string' ? pageData.heroImage : undefined),
      DEFAULT_WG_HOME_CONFIG.hero.heroMedia
    ),
    ...(Array.isArray(rawHero.heroSlides)
      ? {
          heroSlides: rawHero.heroSlides
            .map((slide) => normalizeWgMedia(slide))
            .filter((slide) => Boolean(slide.src)),
        }
      : {}),
    highlights: Array.isArray(rawHero.highlights)
      ? rawHero.highlights
          .filter((entry): entry is string => typeof entry === 'string' && entry.trim().length > 0)
          .map((entry) => entry.trim())
      : DEFAULT_WG_HOME_CONFIG.hero.highlights,
  };

  const rawSolutions = isPlainObject(rawHome.solutionCategories) ? rawHome.solutionCategories : {};
  const solutionCategories: WgHomeSolutionsContract = {
    visible: rawSolutions.visible !== false,
    heading: normalizeWgHeading(
      rawSolutions.heading,
      DEFAULT_WG_HOME_CONFIG.solutionCategories.heading
    ),
    items: normalizeFeatureList(
      mergeListWithFallbackDefaults(rawSolutions.items, DEFAULT_WG_HOME_CONFIG.solutionCategories.items),
      DEFAULT_WG_HOME_CONFIG.solutionCategories.items,
      publishedPaths
    ),
  };

  const rawRooms = isPlainObject(rawHome.featuredRooms) ? rawHome.featuredRooms : {};
  const featuredRooms: WgHomeRoomsContract = {
    visible: rawRooms.visible !== false,
    heading: normalizeWgHeading(rawRooms.heading, DEFAULT_WG_HOME_CONFIG.featuredRooms.heading),
    cta: resolveOptionalLink(rawRooms.cta, DEFAULT_WG_HOME_CONFIG.featuredRooms.cta, publishedPaths),
    items: normalizeShowcaseList(
      mergeListWithFallbackDefaults(rawRooms.items, DEFAULT_WG_HOME_CONFIG.featuredRooms.items),
      DEFAULT_WG_HOME_CONFIG.featuredRooms.items,
      publishedPaths
    ),
  };

  const rawPedagogy = isPlainObject(rawHome.teachingApproaches) ? rawHome.teachingApproaches : {};
  const teachingApproaches: WgHomePedagogyContract = {
    visible: rawPedagogy.visible !== false,
    heading: normalizeWgHeading(
      rawPedagogy.heading,
      DEFAULT_WG_HOME_CONFIG.teachingApproaches.heading
    ),
    items: normalizeFeatureList(
      mergeListWithFallbackDefaults(rawPedagogy.items, DEFAULT_WG_HOME_CONFIG.teachingApproaches.items),
      DEFAULT_WG_HOME_CONFIG.teachingApproaches.items,
      publishedPaths
    ),
    sequenceTitle:
      typeof rawPedagogy.sequenceTitle === 'string' && rawPedagogy.sequenceTitle.trim().length > 0
        ? rawPedagogy.sequenceTitle.trim()
        : DEFAULT_WG_HOME_CONFIG.teachingApproaches.sequenceTitle,
    sequenceSteps: normalizeProcessSteps(
      mergeListWithFallbackDefaults(
        rawPedagogy.sequenceSteps,
        DEFAULT_WG_HOME_CONFIG.teachingApproaches.sequenceSteps
      ),
      DEFAULT_WG_HOME_CONFIG.teachingApproaches.sequenceSteps
    ),
  };

  const rawEco = isPlainObject(rawHome.furnitureTechActivity) ? rawHome.furnitureTechActivity : {};
  const furnitureTechActivity: WgHomeEcosystemContract = {
    visible: rawEco.visible !== false,
    heading: normalizeWgHeading(rawEco.heading, DEFAULT_WG_HOME_CONFIG.furnitureTechActivity.heading),
    furnitureCta: resolveOptionalLink(
      rawEco.furnitureCta,
      DEFAULT_WG_HOME_CONFIG.furnitureTechActivity.furnitureCta,
      publishedPaths
    ),
    furnitureItems: normalizeFeatureList(
      mergeListWithFallbackDefaults(
        rawEco.furnitureItems,
        DEFAULT_WG_HOME_CONFIG.furnitureTechActivity.furnitureItems
      ),
      DEFAULT_WG_HOME_CONFIG.furnitureTechActivity.furnitureItems,
      publishedPaths
    ),
    techHeading: normalizeWgHeading(
      rawEco.techHeading,
      DEFAULT_WG_HOME_CONFIG.furnitureTechActivity.techHeading!
    ),
    techMedia: normalizeWgMedia(
      rawEco.techMedia,
      DEFAULT_WG_HOME_CONFIG.furnitureTechActivity.techMedia
    ),
    techCta: resolveOptionalLink(
      rawEco.techCta,
      DEFAULT_WG_HOME_CONFIG.furnitureTechActivity.techCta,
      publishedPaths
    ),
    techItems: normalizeFeatureList(
      mergeListWithFallbackDefaults(
        rawEco.techItems,
        DEFAULT_WG_HOME_CONFIG.furnitureTechActivity.techItems
      ),
      DEFAULT_WG_HOME_CONFIG.furnitureTechActivity.techItems,
      publishedPaths
    ),
    activityHeading: normalizeWgHeading(
      rawEco.activityHeading,
      DEFAULT_WG_HOME_CONFIG.furnitureTechActivity.activityHeading!
    ),
    activityCta: resolveOptionalLink(
      rawEco.activityCta,
      DEFAULT_WG_HOME_CONFIG.furnitureTechActivity.activityCta,
      publishedPaths
    ),
    activityItems: normalizeFeatureList(
      mergeListWithFallbackDefaults(
        rawEco.activityItems,
        DEFAULT_WG_HOME_CONFIG.furnitureTechActivity.activityItems
      ),
      DEFAULT_WG_HOME_CONFIG.furnitureTechActivity.activityItems,
      publishedPaths
    ),
  };

  const rawBeforeAfter = isPlainObject(rawHome.beforeAfter) ? rawHome.beforeAfter : {};
  const beforeAfter: WgHomeBeforeAfterContract = {
    visible: rawBeforeAfter.visible !== false,
    heading: normalizeWgHeading(rawBeforeAfter.heading, DEFAULT_WG_HOME_CONFIG.beforeAfter.heading),
    items: normalizeBeforeAfterItems(rawBeforeAfter.items, DEFAULT_WG_HOME_CONFIG.beforeAfter.items),
  };

  const rawProcess = isPlainObject(rawHome.setupProcess) ? rawHome.setupProcess : {};
  const setupProcess: WgHomeProcessContract = {
    visible: rawProcess.visible !== false,
    heading: normalizeWgHeading(rawProcess.heading, DEFAULT_WG_HOME_CONFIG.setupProcess.heading),
    steps: normalizeProcessSteps(
      mergeListWithFallbackDefaults(rawProcess.steps, DEFAULT_WG_HOME_CONFIG.setupProcess.steps),
      DEFAULT_WG_HOME_CONFIG.setupProcess.steps
    ),
    cta: resolveOptionalLink(rawProcess.cta, DEFAULT_WG_HOME_CONFIG.setupProcess.cta, publishedPaths),
  };

  const rawAgeProjects = isPlainObject(rawHome.ageGroupsProjects) ? rawHome.ageGroupsProjects : {};
  const ageGroupsProjects: WgHomeAgeProjectsContract = {
    visible: rawAgeProjects.visible !== false,
    heading: normalizeWgHeading(
      rawAgeProjects.heading,
      DEFAULT_WG_HOME_CONFIG.ageGroupsProjects.heading
    ),
    ageGroups: normalizeFeatureList(
      mergeListWithFallbackDefaults(
        rawAgeProjects.ageGroups,
        DEFAULT_WG_HOME_CONFIG.ageGroupsProjects.ageGroups
      ),
      DEFAULT_WG_HOME_CONFIG.ageGroupsProjects.ageGroups,
      publishedPaths
    ),
    projectsHeading: normalizeWgHeading(
      rawAgeProjects.projectsHeading,
      DEFAULT_WG_HOME_CONFIG.ageGroupsProjects.projectsHeading!
    ),
    projects: normalizeShowcaseList(
      mergeListWithFallbackDefaults(
        rawAgeProjects.projects,
        DEFAULT_WG_HOME_CONFIG.ageGroupsProjects.projects
      ),
      DEFAULT_WG_HOME_CONFIG.ageGroupsProjects.projects,
      publishedPaths
    ),
    cta: resolveOptionalLink(
      rawAgeProjects.cta,
      DEFAULT_WG_HOME_CONFIG.ageGroupsProjects.cta,
      publishedPaths
    ),
  };

  const rawClosing = isPlainObject(rawHome.differentiatorsCta) ? rawHome.differentiatorsCta : {};
  const differentiatorsCta: WgHomeClosingContract = {
    visible: rawClosing.visible !== false,
    heading: normalizeWgHeading(
      rawClosing.heading,
      DEFAULT_WG_HOME_CONFIG.differentiatorsCta.heading
    ),
    differentiators: normalizeFeatureList(
      mergeListWithFallbackDefaults(
        rawClosing.differentiators,
        DEFAULT_WG_HOME_CONFIG.differentiatorsCta.differentiators
      ),
      DEFAULT_WG_HOME_CONFIG.differentiatorsCta.differentiators,
      publishedPaths
    ),
    closingHeading: normalizeWgHeading(
      rawClosing.closingHeading,
      DEFAULT_WG_HOME_CONFIG.differentiatorsCta.closingHeading
    ),
    closingCta:
      resolveOptionalLink(
        rawClosing.closingCta,
        DEFAULT_WG_HOME_CONFIG.differentiatorsCta.closingCta,
        publishedPaths
      ) ?? {
        label: DEFAULT_WG_HOME_CONFIG.differentiatorsCta.closingCta.label,
        href: '',
        visible: false,
      },
    closingImage: normalizeWgMedia(
      rawClosing.closingImage,
      DEFAULT_WG_HOME_CONFIG.differentiatorsCta.closingImage
    ),
  };

  return {
    hero,
    solutionCategories,
    featuredRooms,
    teachingApproaches,
    furnitureTechActivity,
    beforeAfter,
    setupProcess,
    ageGroupsProjects,
    differentiatorsCta,
  };
}

/**
 * Combines live Schoolmart completed projects from `useWondergartenProjects()`
 * with CMS-edited homepage showcase projects, keeping live project URLs clean.
 */
export function mergeHomepageProjects(
  liveProjects: readonly WondergartenProject[],
  cmsProjects: readonly WgShowcaseItem[]
): WgShowcaseItem[] {
  const liveMapped: WgShowcaseItem[] = liveProjects.map((proj) => ({
    id: `live-${proj.slug}`,
    title: proj.title,
    ...(proj.category ? { location: proj.category } : {}),
    image: proj.images[0] || '/images/wondergarten/home/room-wonder.jpg',
    alt: `${proj.title}${proj.category ? ` in ${proj.category}` : ''}`,
    href: `/completed-projects/${encodeURIComponent(proj.slug)}`,
    ...(proj.description ? { subtitle: proj.description } : {}),
    visible: true,
  }));

  if (liveMapped.length === 0) {
    return [...cmsProjects];
  }

  const seenTitles = new Set(liveMapped.map((item) => item.title.toLowerCase()));
  const extraCms = cmsProjects.filter(
    (item) => item.visible !== false && !seenTitles.has(item.title.toLowerCase())
  );

  return [...liveMapped, ...extraCms].slice(0, 4);
}
