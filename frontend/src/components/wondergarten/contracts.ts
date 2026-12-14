import { safeHref } from '@/lib/richtext-normalizer';
import type { WgTone } from './tokens';
import type { WgIconKey } from './WondergartenMedia';
import type {
  BrochureItem,
  WgQuoteItem,
  WgStepItem,
  WgStepTone,
} from './WondergartenCards';

// ---------------------------------------------------------------------------
// Base Field Contracts
// ---------------------------------------------------------------------------

export interface WgLinkField {
  label: string;
  href: string;
  openInNewTab?: boolean;
  visible?: boolean;
}

export interface WgMediaField {
  src: string;
  alt: string;
  width?: number;
  height?: number;
}

export interface WgHeadingBlock {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  accentWord?: string;
}

export interface WgSectionBase {
  id: string;
  visible: boolean;
  heading: WgHeadingBlock;
  cta?: WgLinkField;
}

// ---------------------------------------------------------------------------
// Repeatable Collection Contracts
// ---------------------------------------------------------------------------

export interface WgFeatureItem {
  id: string;
  title: string;
  description?: string;
  icon?: WgIconKey;
  tone?: WgTone;
  image?: string;
  alt?: string;
  href?: string;
  visible?: boolean;
}

export interface WgShowcaseItem {
  id: string;
  title: string;
  subtitle?: string;
  badge?: string;
  location?: string;
  image: string;
  alt?: string;
  href?: string;
  categorySlug?: string;
  highlights?: string[];
  visible?: boolean;
}

export interface WgProcessStepItem extends WgStepItem {
  description: string;
  tone?: WgStepTone;
}

export interface WgBeforeAfterItem {
  id?: string;
  label?: string;
  beforeImage: string;
  beforeAlt?: string;
  afterImage: string;
  afterAlt?: string;
  caption?: string;
  visible?: boolean;
}

export type WgTestimonialItem = WgQuoteItem;

export type WgBrochureItem = BrochureItem;

// ---------------------------------------------------------------------------
// Template & Site-Config Contracts
// ---------------------------------------------------------------------------

export const WONDERGARTEN_TEMPLATE_KEYS = [
  'wondergarten-home',
  'design-planning',
  'learning-space',
  'furniture-catalogue',
  'product-detail',
  'project-case-study',
  'kindergarten-planner',
] as const;

export type WgTemplateKey = (typeof WONDERGARTEN_TEMPLATE_KEYS)[number];

export interface WgCatalogueFilterConfig {
  ageGroups: string[];
  productTypes: string[];
  materials: string[];
  rooms: string[];
  learningPurposes: string[];
}

export interface WgCatalogueFilterState {
  ageGroups: string[];
  productTypes: string[];
  materials: string[];
  rooms: string[];
  learningPurposes: string[];
}

export interface WgProductColorOption {
  name: string;
  hex?: string;
}

export interface WgProductSpecContract {
  code?: string;
  dimensions?: string;
  material?: string;
  ageGroup?: string;
  colorOptions?: WgProductColorOption[];
  gallery?: WgMediaField[];
}

export interface WgProjectCaseStudyContract {
  title: string;
  schoolName?: string;
  location: string;
  brief: string;
  concept: string;
  scopeOfWork: string[];
  heroImage: WgMediaField;
  gallery?: WgMediaField[];
  cta?: WgLinkField;
}

export interface WgPlannerFormContract {
  projectTypeOptions: string[];
  capacityOptions: string[];
  floorAreaOptions: string[];
  classroomCountOptions: string[];
  requiredRoomOptions: string[];
  budgetRangeOptions: string[];
  submitLabel: string;
}

export interface WgPlannerInputState {
  projectType: string;
  studentCapacity: string;
  floorArea: string;
  classroomCount: string;
  requiredRooms: string[];
  budgetRange: string;
  notes?: string;
}

export interface WgHeaderLinkItem extends WgLinkField {
  description?: string;
}

export interface WgNavigationGroupContract {
  id: string;
  label: string;
  href?: string;
  description?: string;
  items: WgHeaderLinkItem[];
  visible?: boolean;
}

export interface WgHeaderContract {
  brandTitle?: string;
  brandLogo?: WgMediaField;
  primaryItems: Array<WgNavigationGroupContract & { items: WgHeaderLinkItem[] }>;
  searchEnabled?: boolean;
  searchPlaceholder: string;
  searchTargetPath?: string;
  cta: WgLinkField;
}

export interface WgFooterContactItem {
  id: string;
  label: string;
  value: string;
  href?: string;
  visible?: boolean;
}

export interface WgFooterContract {
  groups: WgNavigationGroupContract[];
  contacts: WgFooterContactItem[];
  schoolmartReturnLink: WgLinkField;
  legalLinks: WgLinkField[];
}

export interface WgHomeHeroContract {
  visible?: boolean;
  heading: WgHeadingBlock;
  primaryCta: WgLinkField;
  secondaryCta?: WgLinkField;
  heroMedia: WgMediaField;
  heroSlides?: WgMediaField[];
  highlights?: string[];
}

export interface WgHomeSolutionsContract {
  visible?: boolean;
  heading: WgHeadingBlock;
  items: WgFeatureItem[];
}

export interface WgHomeRoomsContract {
  visible?: boolean;
  heading: WgHeadingBlock;
  cta?: WgLinkField;
  items: WgShowcaseItem[];
}

export interface WgHomePedagogyContract {
  visible?: boolean;
  heading: WgHeadingBlock;
  items: WgFeatureItem[];
  sequenceTitle?: string;
  sequenceSteps: WgProcessStepItem[];
}

export interface WgHomeEcosystemContract {
  visible?: boolean;
  heading: WgHeadingBlock;
  furnitureCta?: WgLinkField;
  furnitureItems: WgFeatureItem[];
  techHeading?: WgHeadingBlock;
  techMedia?: WgMediaField;
  techCta?: WgLinkField;
  techItems: WgFeatureItem[];
  activityHeading?: WgHeadingBlock;
  activityCta?: WgLinkField;
  activityItems: WgFeatureItem[];
}

export interface WgHomeBeforeAfterContract {
  visible?: boolean;
  heading: WgHeadingBlock;
  items: WgBeforeAfterItem[];
}

export interface WgHomeProcessContract {
  visible?: boolean;
  heading: WgHeadingBlock;
  steps: WgProcessStepItem[];
  cta?: WgLinkField;
}

export interface WgHomeAgeProjectsContract {
  visible?: boolean;
  heading: WgHeadingBlock;
  ageGroups: WgFeatureItem[];
  projectsHeading?: WgHeadingBlock;
  projects: WgShowcaseItem[];
  cta?: WgLinkField;
}

export interface WgHomeClosingContract {
  visible?: boolean;
  heading: WgHeadingBlock;
  differentiators: WgFeatureItem[];
  closingHeading: WgHeadingBlock;
  closingCta: WgLinkField;
  closingImage?: WgMediaField;
}

export interface WgHomeContract {
  hero: WgHomeHeroContract;
  solutionCategories: WgHomeSolutionsContract;
  featuredRooms: WgHomeRoomsContract;
  teachingApproaches: WgHomePedagogyContract;
  furnitureTechActivity: WgHomeEcosystemContract;
  beforeAfter: WgHomeBeforeAfterContract;
  setupProcess: WgHomeProcessContract;
  ageGroupsProjects: WgHomeAgeProjectsContract;
  differentiatorsCta: WgHomeClosingContract;
}

// ---------------------------------------------------------------------------
// Declarative Editor Schema Registry
// ---------------------------------------------------------------------------

export type WgFieldKind =
  | 'text'
  | 'textarea'
  | 'richtext'
  | 'media'
  | 'link'
  | 'boolean'
  | 'select'
  | 'document'
  | 'list';

export interface WgFieldDescriptor {
  key: string;
  label: string;
  kind: WgFieldKind;
  required?: boolean;
  placeholder?: string;
  helperText?: string;
  maxLength?: number;
}

export interface WgSectionSchema {
  id: string;
  title: string;
  description?: string;
  supportsVisibility: boolean;
  fields: WgFieldDescriptor[];
}

export const WG_EDITOR_CONTRACT_REGISTRY: Record<WgTemplateKey, WgSectionSchema[]> = {
  'wondergarten-home': [
    {
      id: 'hero',
      title: 'Hero & Primary Actions',
      description: 'Top showcase headline, highlight word, primary solutions CTA, planning CTA, and hero media.',
      supportsVisibility: true,
      fields: [
        { key: 'heading.eyebrow', label: 'Eyebrow', kind: 'text', maxLength: 60 },
        { key: 'heading.title', label: 'Hero Headline', kind: 'text', required: true, maxLength: 120 },
        { key: 'heading.accentWord', label: 'Highlighted Word', kind: 'text', maxLength: 40 },
        { key: 'heading.subtitle', label: 'Hero Subtitle', kind: 'textarea', maxLength: 260 },
        { key: 'primaryCta', label: 'Primary Solutions Link', kind: 'link', required: true },
        { key: 'secondaryCta', label: 'Planning Action Link', kind: 'link' },
        { key: 'heroMedia', label: 'Hero Visual', kind: 'media', required: true },
      ],
    },
    {
      id: 'solution-categories',
      title: 'Solution Categories',
      description: 'Eight early-years solution category cards.',
      supportsVisibility: true,
      fields: [
        { key: 'heading.title', label: 'Section Title', kind: 'text', required: true },
        { key: 'heading.subtitle', label: 'Section Subtitle', kind: 'textarea' },
        { key: 'items', label: 'Solution Category Cards', kind: 'list', required: true },
      ],
    },
    {
      id: 'featured-rooms',
      title: 'Featured Learning Rooms',
      description: 'Seven featured learning spaces and destination links.',
      supportsVisibility: true,
      fields: [
        { key: 'heading.title', label: 'Section Title', kind: 'text', required: true },
        { key: 'cta', label: 'Explore Rooms CTA', kind: 'link' },
        { key: 'items', label: 'Featured Room Cards', kind: 'list', required: true },
      ],
    },
    {
      id: 'teaching-approaches',
      title: 'Teaching Approaches & Learning Sequence',
      description: 'Pedagogical pillars and progressive learning stages.',
      supportsVisibility: true,
      fields: [
        { key: 'heading.title', label: 'Section Title', kind: 'text', required: true },
        { key: 'items', label: 'Teaching Approach Items', kind: 'list', required: true },
        { key: 'sequenceSteps', label: 'Learning Sequence Steps', kind: 'list' },
      ],
    },
    {
      id: 'furniture-tech-activity',
      title: 'Furniture, Technology & Activity Groups',
      description: 'Product types, classroom technology, and early-years activity groups.',
      supportsVisibility: true,
      fields: [
        { key: 'heading.title', label: 'Section Title', kind: 'text', required: true },
        { key: 'furnitureItems', label: 'Furniture Type Cards', kind: 'list' },
        { key: 'techItems', label: 'Technology Integration Items', kind: 'list' },
        { key: 'activityItems', label: 'Activity Group Cards', kind: 'list' },
      ],
    },
    {
      id: 'before-after',
      title: 'Before & After Transformations',
      description: 'Visual comparison pairs showcasing campus upgrades.',
      supportsVisibility: true,
      fields: [
        { key: 'heading.title', label: 'Section Title', kind: 'text', required: true },
        { key: 'items', label: 'Before/After Comparisons', kind: 'list', required: true },
      ],
    },
    {
      id: 'setup-process',
      title: 'Turnkey Setup Process',
      description: 'Ordered planning, design, and installation workflow steps.',
      supportsVisibility: true,
      fields: [
        { key: 'heading.title', label: 'Section Title', kind: 'text', required: true },
        { key: 'steps', label: 'Process Steps', kind: 'list', required: true },
        { key: 'cta', label: 'Process CTA', kind: 'link' },
      ],
    },
    {
      id: 'age-groups-projects',
      title: 'Age Groups & Project Gallery',
      description: 'Age-stage collections and completed campus gallery.',
      supportsVisibility: true,
      fields: [
        { key: 'ageGroups', label: 'Age Group Cards', kind: 'list' },
        { key: 'projects', label: 'Featured Projects', kind: 'list' },
        { key: 'cta', label: 'View Projects CTA', kind: 'link' },
      ],
    },
    {
      id: 'differentiators-cta',
      title: 'Differentiators & Closing Consultation',
      description: 'Why Wondergarten differentiators and closing consultation banner.',
      supportsVisibility: true,
      fields: [
        { key: 'differentiators', label: 'Key Differentiators', kind: 'list' },
        { key: 'closingHeading.title', label: 'Consultation Title', kind: 'text', required: true },
        { key: 'closingCta', label: 'Consultation Link', kind: 'link', required: true },
        { key: 'closingImage', label: 'Consultation Visual', kind: 'media' },
      ],
    },
  ],
  'design-planning': [
    {
      id: 'hero',
      title: 'Hero & Top CTA',
      description: 'Editorial intro, highlighted word, primary button, and hero photograph.',
      supportsVisibility: true,
      fields: [
        { key: 'eyebrow', label: 'Eyebrow', kind: 'text' },
        { key: 'headlineLine1', label: 'Headline Line 1', kind: 'text', required: true },
        { key: 'headlineAccentWord', label: 'Highlighted Word', kind: 'text' },
        { key: 'subtitle', label: 'Subtitle', kind: 'textarea' },
        { key: 'cta', label: 'Primary CTA', kind: 'link' },
        { key: 'image', label: 'Hero Image', kind: 'media', required: true },
      ],
    },
    {
      id: 'products',
      title: 'Products & PDF Brochures',
      description: 'Showcase category cards and downloadable PDF brochures.',
      supportsVisibility: true,
      fields: [
        { key: 'heading.title', label: 'Section Title', kind: 'text', required: true },
        { key: 'viewAll', label: 'View All Link', kind: 'link' },
        { key: 'categories', label: 'Product Category Cards', kind: 'list' },
        { key: 'brochures', label: 'PDF Brochures', kind: 'list' },
      ],
    },
    {
      id: 'projects',
      title: 'Our Projects Showcase',
      description: 'Completed preschool interior case study cards.',
      supportsVisibility: true,
      fields: [
        { key: 'heading.title', label: 'Section Title', kind: 'text', required: true },
        { key: 'cta', label: 'Projects CTA', kind: 'link' },
        { key: 'items', label: 'Project Cards', kind: 'list' },
      ],
    },
    {
      id: 'zones',
      title: 'Learning Zones & Floor Layouts',
      description: 'Edit each zone’s icon, photo, optional link and highlights.',
      supportsVisibility: true,
      fields: [
        { key: 'heading.title', label: 'Section Title', kind: 'text', required: true },
        { key: 'cta', label: 'Explore Zones Link', kind: 'link' },
        { key: 'items', label: 'Zone Cards', kind: 'list' },
      ],
    },
    {
      id: 'process',
      title: 'Our Process',
      description: 'Plan, Design, and Install workflow with studio photograph.',
      supportsVisibility: true,
      fields: [
        { key: 'heading.title', label: 'Section Title', kind: 'text', required: true },
        { key: 'image', label: 'Process Classroom Image', kind: 'media' },
        { key: 'steps', label: 'Process Steps', kind: 'list' },
        { key: 'cta', label: 'Process CTA', kind: 'link' },
      ],
    },
    {
      id: 'testimonials',
      title: 'Client Testimonials',
      description: 'Founder and principal testimonials carousel.',
      supportsVisibility: true,
      fields: [
        { key: 'heading.title', label: 'Section Title', kind: 'text', required: true },
        { key: 'items', label: 'Testimonials', kind: 'list' },
      ],
    },
    {
      id: 'bottom-cta',
      title: 'Bottom Consultation CTA',
      description: 'Final consultation banner and visual.',
      supportsVisibility: true,
      fields: [
        { key: 'title', label: 'Banner Title', kind: 'text', required: true },
        { key: 'subtitle', label: 'Banner Subtitle', kind: 'textarea' },
        { key: 'cta', label: 'Consultation Link', kind: 'link', required: true },
        { key: 'image', label: 'Banner Visual', kind: 'media' },
      ],
    },
  ],
  'learning-space': [
    {
      id: 'room-overview',
      title: 'Room Overview & Purpose',
      description: 'Room heading, pedagogical purpose, and hero visual.',
      supportsVisibility: true,
      fields: [
        { key: 'heading.eyebrow', label: 'Zone Category', kind: 'text' },
        { key: 'heading.title', label: 'Room Title', kind: 'text', required: true },
        { key: 'purpose', label: 'Developmental Purpose', kind: 'richtext', required: true },
        { key: 'heroImage', label: 'Room Hero Photo', kind: 'media', required: true },
      ],
    },
    {
      id: 'gallery-and-plan',
      title: 'Room Gallery & Floor Plan',
      description: 'Visual gallery and 2D/3D spatial plan.',
      supportsVisibility: true,
      fields: [
        { key: 'gallery', label: 'Room Gallery Images', kind: 'list' },
        { key: 'floorPlan', label: 'Annotated Floor Plan', kind: 'media' },
        { key: 'floorPlanNotes', label: 'Layout Guidance', kind: 'textarea' },
      ],
    },
    {
      id: 'inventory-and-activities',
      title: 'Related Inventory & Activities',
      description: 'Recommended furniture inventory and classroom activities.',
      supportsVisibility: true,
      fields: [
        { key: 'inventory', label: 'Recommended Furniture', kind: 'list' },
        { key: 'activities', label: 'Learning Activities', kind: 'list' },
        { key: 'cta', label: 'Plan This Room Link', kind: 'link' },
      ],
    },
  ],
  'furniture-catalogue': [
    {
      id: 'hero',
      title: 'Catalogue Header & Brochure',
      description: 'Catalogue headline, intro copy, and downloadable PDF spec book.',
      supportsVisibility: true,
      fields: [
        { key: 'heading.title', label: 'Catalogue Title', kind: 'text', required: true },
        { key: 'heading.subtitle', label: 'Catalogue Intro', kind: 'textarea' },
        { key: 'heroImage', label: 'Banner Image', kind: 'media' },
        { key: 'cataloguePdf', label: 'Full Catalogue PDF', kind: 'document' },
      ],
    },
    {
      id: 'filter-facets',
      title: 'Filter Facets & Empty State',
      description: 'Filter option groups and zero-results guidance.',
      supportsVisibility: true,
      fields: [
        { key: 'filters.ageGroups', label: 'Age Group Options', kind: 'list' },
        { key: 'filters.productTypes', label: 'Product Type Options', kind: 'list' },
        { key: 'filters.materials', label: 'Material Options', kind: 'list' },
        { key: 'filters.rooms', label: 'Room Options', kind: 'list' },
        { key: 'filters.learningPurposes', label: 'Learning Purpose Options', kind: 'list' },
        { key: 'emptyMessage', label: 'No Results Message', kind: 'text' },
      ],
    },
    {
      id: 'featured-collections',
      title: 'Featured Collections & Consultation CTA',
      description: 'Curated collections and custom bulk quote link.',
      supportsVisibility: true,
      fields: [
        { key: 'collections', label: 'Featured Collection Cards', kind: 'list' },
        { key: 'cta', label: 'Request Bulk Quote Link', kind: 'link' },
      ],
    },
  ],
  'product-detail': [
    {
      id: 'product-overview',
      title: 'Product Gallery & Summary',
      description: 'Product identity, SKU code, overview, and image gallery.',
      supportsVisibility: true,
      fields: [
        { key: 'title', label: 'Product Name', kind: 'text', required: true },
        { key: 'code', label: 'Product Code / SKU', kind: 'text' },
        { key: 'summary', label: 'Product Overview', kind: 'richtext', required: true },
        { key: 'gallery', label: 'Product Gallery', kind: 'list', required: true },
      ],
    },
    {
      id: 'specifications',
      title: 'Specifications & Finishes',
      description: 'Dimensions, materials, age suitability, colour finishes, and spec sheet.',
      supportsVisibility: true,
      fields: [
        { key: 'dimensions', label: 'Dimensions', kind: 'text' },
        { key: 'material', label: 'Primary Material', kind: 'text' },
        { key: 'ageGroup', label: 'Recommended Age Group', kind: 'select' },
        { key: 'colorOptions', label: 'Colour Finishes', kind: 'list' },
        { key: 'specSheet', label: 'Technical Spec PDF', kind: 'document' },
      ],
    },
    {
      id: 'enquiry',
      title: 'Enquiry Call to Action',
      description: 'Quote and consultation action for this product.',
      supportsVisibility: true,
      fields: [
        { key: 'heading.title', label: 'Enquiry Heading', kind: 'text', required: true },
        { key: 'cta', label: 'Enquire Now Link', kind: 'link', required: true },
      ],
    },
  ],
  'project-case-study': [
    {
      id: 'case-study-header',
      title: 'Case Study Overview',
      description: 'Project title, school name, approved city/location, and hero image.',
      supportsVisibility: true,
      fields: [
        { key: 'title', label: 'Project Title', kind: 'text', required: true },
        { key: 'schoolName', label: 'School Name', kind: 'text' },
        { key: 'location', label: 'Location', kind: 'text', required: true },
        { key: 'heroImage', label: 'Hero Photo', kind: 'media', required: true },
      ],
    },
    {
      id: 'narrative',
      title: 'Brief, Concept & Scope',
      description: 'Client brief, spatial design concept, and scope deliverables.',
      supportsVisibility: true,
      fields: [
        { key: 'brief', label: 'Client Brief', kind: 'richtext', required: true },
        { key: 'concept', label: 'Design Concept', kind: 'richtext', required: true },
        { key: 'scopeOfWork', label: 'Scope of Work Items', kind: 'list', required: true },
      ],
    },
    {
      id: 'gallery-and-cta',
      title: 'Project Gallery & Next Step',
      description: 'Completed classroom gallery and consultation call to action.',
      supportsVisibility: true,
      fields: [
        { key: 'gallery', label: 'Project Photos', kind: 'list' },
        { key: 'cta', label: 'Plan Similar Campus Link', kind: 'link' },
      ],
    },
  ],
  'kindergarten-planner': [
    {
      id: 'intro',
      title: 'Planner Header & Guidance',
      description: 'Introductory heading, helper text, and sample campus preview.',
      supportsVisibility: true,
      fields: [
        { key: 'heading.eyebrow', label: 'Eyebrow', kind: 'text' },
        { key: 'heading.title', label: 'Planner Headline', kind: 'text', required: true },
        { key: 'heading.subtitle', label: 'Guidance Copy', kind: 'textarea' },
        { key: 'previewImage', label: 'Studio Preview Visual', kind: 'media' },
      ],
    },
    {
      id: 'planner-inputs',
      title: 'Planner Input Options',
      description: 'Configurable options for the six kindergarten planning inputs.',
      supportsVisibility: true,
      fields: [
        { key: 'projectTypeOptions', label: 'Project Type Options', kind: 'list', required: true },
        { key: 'capacityOptions', label: 'Student Capacity Options', kind: 'list', required: true },
        { key: 'floorAreaOptions', label: 'Floor Area Options', kind: 'list', required: true },
        { key: 'classroomCountOptions', label: 'Classroom Count Options', kind: 'list', required: true },
        { key: 'requiredRoomOptions', label: 'Required Room Options', kind: 'list', required: true },
        { key: 'budgetRangeOptions', label: 'Budget Range Options', kind: 'list', required: true },
      ],
    },
    {
      id: 'submission',
      title: 'Editable Brief & Submission Feedback',
      description: 'Submit button label, confirmation feedback, and contact fallback.',
      supportsVisibility: true,
      fields: [
        { key: 'submitLabel', label: 'Submit Button Label', kind: 'text', required: true },
        { key: 'allowEditableBrief', label: 'Allow Editable Summary Brief', kind: 'boolean' },
        { key: 'successTitle', label: 'Confirmation Title', kind: 'text', required: true },
        { key: 'successMessage', label: 'Confirmation Copy', kind: 'textarea' },
        { key: 'fallbackCta', label: 'Direct Contact Link', kind: 'link' },
      ],
    },
  ],
};

export const WG_HEADER_EDITOR_SCHEMA: WgSectionSchema[] = [
  {
    id: 'brand',
    title: 'Brand Identity',
    description: 'Header brand title and optional custom logo image.',
    supportsVisibility: false,
    fields: [
      {
        key: 'brandTitle',
        label: 'Brand Title',
        kind: 'text',
        required: true,
        maxLength: 80,
        placeholder: 'Wondergarten',
      },
      {
        key: 'brandLogo',
        label: 'Custom Brand Logo',
        kind: 'media',
        helperText: 'Optional override for the default Wondergarten clover mark.',
      },
    ],
  },
  {
    id: 'navigation',
    title: 'Primary Navigation & Mega Menu',
    description:
      'Top-level menu groups, overview destinations, descriptions, and mega menu sub-links.',
    supportsVisibility: false,
    fields: [
      {
        key: 'primaryItems',
        label: 'Navigation Groups',
        kind: 'list',
        required: true,
        helperText:
          'Use clean internal paths (e.g. /design-planning) or approved URLs. Legacy /p/ paths are not allowed.',
      },
    ],
  },
  {
    id: 'search',
    title: 'Site Search',
    description: 'Header search toggle, placeholder copy, and target results route.',
    supportsVisibility: true,
    fields: [
      { key: 'searchEnabled', label: 'Enable Header Search', kind: 'boolean' },
      {
        key: 'searchPlaceholder',
        label: 'Search Placeholder',
        kind: 'text',
        maxLength: 120,
        placeholder: 'Search spaces, furniture, planning...',
      },
      {
        key: 'searchTargetPath',
        label: 'Search Results Path',
        kind: 'text',
        placeholder: '/find-solutions',
        helperText: 'Clean internal path where search submissions navigate (e.g. /find-solutions).',
      },
    ],
  },
  {
    id: 'cta',
    title: 'Primary Header CTA',
    description: 'High-contrast action button on the right side of the header and mobile drawer.',
    supportsVisibility: true,
    fields: [{ key: 'cta', label: 'Quote Action Link', kind: 'link', required: true }],
  },
];

export const WG_FOOTER_EDITOR_SCHEMA: WgSectionSchema[] = [
  {
    id: 'groups',
    title: 'Footer Navigation Groups',
    description:
      'Grouped footer columns with clean internal paths (including /login and /catalogues?brochure=<slug>).',
    supportsVisibility: false,
    fields: [
      {
        key: 'groups',
        label: 'Navigation Columns',
        kind: 'list',
        helperText:
          'Use clean internal paths (e.g. /design-planning, /furniture, /login, /catalogues?brochure=<slug>). Legacy /p/ and external URLs are not allowed.',
      },
    ],
  },
  {
    id: 'contacts',
    title: 'Contact Details',
    description: 'Direct campus planning contacts with optional mailto:, tel:, or internal path links.',
    supportsVisibility: false,
    fields: [
      {
        key: 'contacts',
        label: 'Footer Contacts',
        kind: 'list',
        helperText:
          'Leave Destination URL blank for text-only contact details, or use mailto:, tel:, or a clean internal path.',
      },
    ],
  },
  {
    id: 'schoolmartReturnLink',
    title: 'Schoolmart Return Link',
    description: 'Prominent link taking visitors back to the main Schoolmart portal.',
    supportsVisibility: true,
    fields: [
      {
        key: 'schoolmartReturnLink',
        label: 'Return Link',
        kind: 'link',
        required: true,
        helperText: 'Use https://schoolmart.in/ or / to route visitors back to the active Schoolmart host.',
      },
    ],
  },
  {
    id: 'legalLinks',
    title: 'Legal & Policy Links',
    description: 'Policy and compliance links displayed in the bottom utility bar.',
    supportsVisibility: false,
    fields: [
      {
        key: 'legalLinks',
        label: 'Legal Links',
        kind: 'list',
        helperText: 'Use clean internal policy paths (e.g. /privacy-policy, /terms-of-use).',
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// Pure Normalizers & Helpers
// ---------------------------------------------------------------------------

const HONORIFIC_PREFIXES = new Set(['mr', 'mrs', 'ms', 'miss', 'dr', 'prof']);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sanitizeLinkHref(raw: unknown): string | null {
  return typeof raw === 'string' ? safeHref(raw) : null;
}

function stripAsciiControlChars(value: string): string {
  let result = '';
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code >= 0x20 && code !== 0x7f) {
      result += value[i];
    }
  }
  return result;
}

function sanitizeMediaSrc(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = stripAsciiControlChars(raw).trim();
  if (!trimmed) return '';
  if (/^(javascript|vbscript):/i.test(trimmed)) return '';
  if (/^data:(?!image\/)/i.test(trimmed)) return '';
  return trimmed;
}

function pickPositiveDimension(raw: unknown, fallback?: number): number | undefined {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
    return raw;
  }
  if (typeof fallback === 'number' && Number.isFinite(fallback) && fallback > 0) {
    return fallback;
  }
  return undefined;
}

function pickNonEmptyString(raw: unknown, fallback?: string): string | undefined {
  if (typeof raw === 'string' && raw.trim().length > 0) {
    return raw.trim();
  }
  if (typeof fallback === 'string' && fallback.trim().length > 0) {
    return fallback.trim();
  }
  return undefined;
}

export function normalizeWgLink(raw: unknown, fallback?: WgLinkField): WgLinkField {
  const safeFallbackHref = fallback ? (sanitizeLinkHref(fallback.href) ?? '') : '';
  const base: WgLinkField = fallback
    ? {
        label: typeof fallback.label === 'string' ? fallback.label : '',
        href: safeFallbackHref,
        ...(typeof fallback.openInNewTab === 'boolean'
          ? { openInNewTab: fallback.openInNewTab }
          : {}),
        ...(typeof fallback.visible === 'boolean' ? { visible: fallback.visible } : {}),
      }
    : { label: '', href: '' };

  if (!isPlainObject(raw)) {
    return base;
  }

  const label =
    typeof raw.label === 'string' && raw.label.trim().length > 0
      ? raw.label.trim()
      : base.label;

  const href = sanitizeLinkHref(raw.href) ?? base.href;
  const openInNewTab =
    typeof raw.openInNewTab === 'boolean' ? raw.openInNewTab : base.openInNewTab;
  const visible = typeof raw.visible === 'boolean' ? raw.visible : base.visible;

  const result: WgLinkField = { label, href };
  if (typeof openInNewTab === 'boolean') {
    result.openInNewTab = openInNewTab;
  }
  if (typeof visible === 'boolean') {
    result.visible = visible;
  }
  return result;
}

export function normalizeWgMedia(raw: unknown, fallback?: WgMediaField): WgMediaField {
  const baseSrc = sanitizeMediaSrc(fallback?.src);
  const baseAlt = typeof fallback?.alt === 'string' ? fallback.alt.trim() : '';
  const baseWidth = pickPositiveDimension(fallback?.width);
  const baseHeight = pickPositiveDimension(fallback?.height);

  const buildResult = (
    src: string,
    alt: string,
    width?: number,
    height?: number
  ): WgMediaField => {
    const result: WgMediaField = { src, alt };
    if (width !== undefined) result.width = width;
    if (height !== undefined) result.height = height;
    return result;
  };

  if (typeof raw === 'string') {
    const cleanSrc = sanitizeMediaSrc(raw);
    return buildResult(cleanSrc || baseSrc, baseAlt, baseWidth, baseHeight);
  }

  if (!isPlainObject(raw)) {
    return buildResult(baseSrc, baseAlt, baseWidth, baseHeight);
  }

  const cleanSrc = sanitizeMediaSrc(raw.src);
  const resolvedSrc = cleanSrc || baseSrc;

  let resolvedAlt = baseAlt;
  if (typeof raw.alt === 'string') {
    const trimmedAlt = raw.alt.trim();
    if (trimmedAlt.length > 0 || cleanSrc.length > 0) {
      resolvedAlt = trimmedAlt;
    }
  }

  const resolvedWidth = pickPositiveDimension(raw.width, baseWidth);
  const resolvedHeight = pickPositiveDimension(raw.height, baseHeight);

  return buildResult(resolvedSrc, resolvedAlt, resolvedWidth, resolvedHeight);
}

export function normalizeWgHeading(
  raw: unknown,
  fallback: WgHeadingBlock
): WgHeadingBlock {
  const source = isPlainObject(raw) ? raw : {};
  const title = pickNonEmptyString(source.title, fallback.title) ?? '';
  const eyebrow = pickNonEmptyString(source.eyebrow, fallback.eyebrow);
  const subtitle = pickNonEmptyString(source.subtitle, fallback.subtitle);
  const accentWord = pickNonEmptyString(source.accentWord, fallback.accentWord);

  const result: WgHeadingBlock = { title };
  if (eyebrow !== undefined) result.eyebrow = eyebrow;
  if (subtitle !== undefined) result.subtitle = subtitle;
  if (accentWord !== undefined) result.accentWord = accentWord;
  return result;
}

export function filterVisibleWgItems<T extends { visible?: boolean }>(
  items: readonly T[] | null | undefined
): T[] {
  if (!Array.isArray(items)) {
    return [];
  }
  return items.filter((item) => Boolean(item) && item.visible !== false);
}

export function isWgSectionVisible(section?: { visible?: boolean } | null): boolean {
  return section?.visible !== false;
}

export function deriveWgInitials(name: string): string {
  if (typeof name !== 'string') {
    return 'WG';
  }
  const rawParts = name
    .trim()
    .split(/\s+/)
    .map((part) => part.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''))
    .filter(Boolean);

  if (rawParts.length === 0) {
    return 'WG';
  }

  const parts =
    rawParts.length > 1 && HONORIFIC_PREFIXES.has(rawParts[0].toLowerCase())
      ? rawParts.slice(1)
      : rawParts;

  if (parts.length === 1) {
    return Array.from(parts[0]).slice(0, 2).join('').toUpperCase();
  }

  const firstChar = Array.from(parts[0])[0] ?? '';
  const lastChar = Array.from(parts[parts.length - 1])[0] ?? '';
  return `${firstChar}${lastChar}`.toUpperCase();
}
