import { mainSiteLink } from '@/lib/enquiry-attribution';
import { safeHref } from '@/lib/richtext-normalizer';
import {
  normalizeWgHeading,
  normalizeWgMedia,
  type WgHeadingBlock,
  type WgLinkField,
  type WgMediaField,
  type WgPlannerFormContract,
  type WgPlannerInputState,
} from './contracts';
import { isCleanNavigationPath, isDestinationPublished } from './headerConfig';

export const PLANNER_ROUTE_PATH = '/kindergarten-planner' as const;
export const PLANNER_PAGE_KEY = 'wondergarten-page-kindergarten-planner' as const;
export const PLANNER_PAGE_DATA_KEY = 'wondergartenKindergartenPlanner' as const;
export const PLANNER_FALLBACK_CONTACT_PATH = '/contact' as const;
export const PLANNER_COMPLETE_SETUP_PATH = '/complete-setup' as const;

const CLEAN_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const CONTACT_HREF_RE = /^(mailto:[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}|tel:\+?[0-9() -]{5,24})$/i;

export interface WgPlannerPackageAlias {
  id: string;
  slug: string;
  label: string;
  visible?: boolean;
}

export interface WgPlannerFieldCopy {
  projectTypeLabel: string;
  projectTypeHint: string;
  capacityLabel: string;
  capacityHint: string;
  floorAreaLabel: string;
  floorAreaHint: string;
  classroomCountLabel: string;
  classroomCountHint: string;
  requiredRoomsLabel: string;
  requiredRoomsHint: string;
  budgetRangeLabel: string;
  budgetRangeHint: string;
  notesLabel: string;
  notesHint: string;
  notesPlaceholder: string;
  briefHeading: string;
  briefSubtitle: string;
  nameLabel: string;
  institutionLabel: string;
  emailLabel: string;
  phoneLabel: string;
  consentLabel: string;
  privacyNote: string;
  submittingLabel: string;
  resetLabel: string;
  emptyInputsMessage: string;
}

export interface WgPlannerConfig {
  intro: {
    visible: boolean;
    heading: Required<Pick<WgHeadingBlock, 'eyebrow' | 'title' | 'accentWord' | 'subtitle'>>;
    previewImage: WgMediaField;
    highlights: string[];
  };
  plannerInputs: WgPlannerFormContract & {
    visible: boolean;
    sectionHeading: Required<Pick<WgHeadingBlock, 'eyebrow' | 'title' | 'subtitle'>>;
    packageLabels: WgPlannerPackageAlias[];
  };
  submission: {
    visible: boolean;
    submitLabel: string;
    allowEditableBrief: boolean;
    successTitle: string;
    successMessage: string;
    fallbackCta: WgLinkField;
    contactHeading: Required<Pick<WgHeadingBlock, 'eyebrow' | 'title' | 'subtitle'>>;
    copy: WgPlannerFieldCopy;
  };
}

export const DEFAULT_PLANNER_PACKAGE_ALIASES: WgPlannerPackageAlias[] = [
  { id: 'pkg-alias-1', slug: 'foundation-room-setup', label: 'Foundation Classroom Setup' },
  { id: 'pkg-alias-2', slug: 'signature-wing-setup', label: 'Signature Kindergarten Wing' },
  { id: 'pkg-alias-3', slug: 'full-campus-turnkey-setup', label: 'Complete Campus Turnkey' },
];

export const DEFAULT_PLANNER_CONFIG: WgPlannerConfig = {
  intro: {
    visible: true,
    heading: {
      eyebrow: 'Kindergarten Brief Builder',
      title: 'Plan Your Early-Years Campus.',
      accentWord: 'Campus',
      subtitle:
        'Select your project scope, student capacity, floor area, classrooms, required rooms, and budget range to assemble a reviewable planning brief for our specialists.',
    },
    previewImage: {
      src: '/images/wondergarten/home/transform-after.jpg',
      alt: 'Bright sunlit kindergarten room arranged with curved timber shelving, reading nook, and activity stations',
      width: 1152,
      height: 864,
    },
    highlights: [
      '6 Structured Planning Inputs',
      'Live Reviewable Project Brief',
      'Private Direct Specialist Review',
    ],
  },
  plannerInputs: {
    visible: true,
    sectionHeading: {
      eyebrow: 'Step 1 to 4 · Campus Parameters',
      title: 'Define Your Kindergarten Space.',
      subtitle:
        'Each choice updates your live project brief below. You can refine notes or switch options anytime before submitting.',
    },
    projectTypeOptions: [
      'New Preschool / Kindergarten',
      'Campus Expansion / New Wing',
      'Existing Classroom Renovation',
      'Turnkey Multi-Room Upgrade',
    ],
    capacityOptions: [
      'Up to 40 students',
      '40–80 students',
      '80–150 students',
      '150+ students',
    ],
    floorAreaOptions: [
      'Under 1,200 sq ft',
      '1,200–2,500 sq ft',
      '2,500–5,000 sq ft',
      '5,000+ sq ft',
    ],
    classroomCountOptions: [
      '1–2 classrooms',
      '3–5 classrooms',
      '6–10 classrooms',
      '10+ classrooms',
    ],
    requiredRoomOptions: [
      'Wonder Room',
      'Art & Creativity Studio',
      'Rumpus Room',
      'Maker Space',
      'Story Room',
      'Sensorial Room',
      'Discovery Room',
      'Indoor / Outdoor Play Zone',
    ],
    budgetRangeOptions: [
      'Under ₹10 Lakhs',
      '₹10–25 Lakhs',
      '₹25–50 Lakhs',
      '₹50 Lakhs+',
      'Undecided / Need Estimate',
    ],
    submitLabel: 'Send Kindergarten Plan',
    packageLabels: DEFAULT_PLANNER_PACKAGE_ALIASES.map((item) => ({ ...item })),
  },
  submission: {
    visible: true,
    submitLabel: 'Send Kindergarten Plan',
    allowEditableBrief: true,
    successTitle: 'Your kindergarten project brief has been received.',
    successMessage:
      'Thank you for sharing your campus parameters. A Wondergarten planning specialist will review your room list, floor area, and budget notes and respond soon.',
    fallbackCta: {
      label: 'Speak With a Specialist Directly',
      href: '/contact',
      visible: true,
    },
    contactHeading: {
      eyebrow: 'Step 5 · Private Submission',
      title: 'Where Should We Send Your Plan Review?',
      subtitle:
        'Complete your contact details below to submit your generated brief cleanly. Nothing entered here is added to public URLs or search indexes.',
    },
    copy: {
      projectTypeLabel: 'Project type',
      projectTypeHint: 'Choose whether you are launching a new school or upgrading classrooms.',
      capacityLabel: 'Student capacity',
      capacityHint: 'Expected early-years learners accommodated across the planned space.',
      floorAreaLabel: 'Available floor area',
      floorAreaHint: 'Approximate total carpet or floor footprint under planning.',
      classroomCountLabel: 'Number of classrooms',
      classroomCountHint: 'Total homerooms or age-wise learning rooms included.',
      requiredRoomsLabel: 'Required rooms & spaces',
      requiredRoomsHint: 'Choose one or more priority Wondergarten learning rooms or play areas.',
      budgetRangeLabel: 'Estimated budget range',
      budgetRangeHint: 'Pick an approximate band or request guidance with your brief.',
      notesLabel: 'Editable brief notes & site context',
      notesHint: 'Optional notes appended directly to your generated brief (timelines, age mix, floor constraints).',
      notesPlaceholder:
        'Share preferred launch timeline, age groups (Playgroup, Nursery, LKG, UKG), or room constraints...',
      briefHeading: 'Reviewable Project Brief',
      briefSubtitle: 'Generated live from your selections and included once with your submission.',
      nameLabel: 'Full Name',
      institutionLabel: 'School / Trust / Organization',
      emailLabel: 'Work Email',
      phoneLabel: 'Phone Number',
      consentLabel:
        'I consent to Schoolmart & Wondergarten reviewing my kindergarten planner brief and contacting me about this project.',
      privacyNote:
        'Privacy guarantee: Your personal contact details and generated brief remain private in your session until submitted, and are never placed into URLs or public indexes.',
      submittingLabel: 'Sending Plan...',
      resetLabel: 'Plan Another Kindergarten',
      emptyInputsMessage:
        'Planner options are currently hidden or awaiting configuration in the CMS.',
    },
  },
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readText(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback;
}

function pickNonEmptyString(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : fallback;
}

function normalizeStringOptions(raw: unknown, fallback: readonly string[]): string[] {
  if (raw === undefined) {
    return [...fallback];
  }
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.filter((item): item is string => typeof item === 'string');
}

export function cleanPlannerPackageSlug(raw: unknown): string {
  if (typeof raw !== 'string') {
    return '';
  }
  const trimmed = raw.trim().toLowerCase();
  return CLEAN_SLUG_RE.test(trimmed) ? trimmed : '';
}

export function formatPackageLabelFromSlug(
  slug: string,
  aliases: readonly WgPlannerPackageAlias[] = DEFAULT_PLANNER_PACKAGE_ALIASES
): string {
  const clean = cleanPlannerPackageSlug(slug);
  if (!clean) {
    return '';
  }
  const match = aliases.find((item) => cleanPlannerPackageSlug(item.slug) === clean);
  if (match && match.label.trim()) {
    return match.label.trim();
  }
  return clean
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function isCleanPlannerHref(rawHref: unknown): rawHref is string {
  if (typeof rawHref !== 'string') {
    return false;
  }
  const trimmed = rawHref.trim();
  if (!trimmed || /^\/p(?:[/?#]|$)/i.test(trimmed)) {
    return false;
  }
  if (trimmed.startsWith('#')) {
    return /^#[a-z0-9_-]+$/i.test(trimmed);
  }
  if (CONTACT_HREF_RE.test(trimmed)) {
    return true;
  }
  return isCleanNavigationPath(trimmed);
}

export function resolvePlannerFallbackHref(
  rawHref: unknown,
  publishedPaths?: ReadonlySet<string>
): string {
  if (!isCleanPlannerHref(rawHref)) {
    return '';
  }
  const trimmed = rawHref.trim();
  if (trimmed.startsWith('#') || CONTACT_HREF_RE.test(trimmed)) {
    return trimmed;
  }
  if (/^\/(contact-us|request-quote)\/?(?:[?#]|$)/i.test(trimmed)) {
    return mainSiteLink(trimmed);
  }
  return isDestinationPublished(trimmed, publishedPaths) ? trimmed : '';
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

function normalizePackageAliases(raw: unknown): WgPlannerPackageAlias[] {
  if (raw === undefined) {
    return DEFAULT_PLANNER_PACKAGE_ALIASES.map((item) => ({ ...item }));
  }
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw
    .filter(isPlainObject)
    .map((entry, idx) => ({
      id: typeof entry.id === 'string' && entry.id.trim() ? entry.id.trim() : `pkg-alias-${idx + 1}`,
      slug: readText(entry.slug, ''),
      label: readText(entry.label, ''),
      ...(typeof entry.visible === 'boolean' ? { visible: entry.visible } : {}),
    }))
    .filter((entry) => entry.slug.trim().length > 0 || entry.label.trim().length > 0);
}

export function extractPlannerValue(pageDataOrValue: unknown, directValue?: unknown): unknown {
  if (directValue !== undefined) {
    if (isPlainObject(directValue) && isPlainObject(directValue[PLANNER_PAGE_DATA_KEY])) {
      return directValue[PLANNER_PAGE_DATA_KEY];
    }
    return directValue;
  }
  if (!isPlainObject(pageDataOrValue)) {
    return pageDataOrValue;
  }
  if (isPlainObject(pageDataOrValue[PLANNER_PAGE_DATA_KEY])) {
    return pageDataOrValue[PLANNER_PAGE_DATA_KEY];
  }
  if (
    isPlainObject(pageDataOrValue.pageData) &&
    isPlainObject(pageDataOrValue.pageData[PLANNER_PAGE_DATA_KEY])
  ) {
    return pageDataOrValue.pageData[PLANNER_PAGE_DATA_KEY];
  }
  return pageDataOrValue;
}

export function kindergartenPlannerConfig(value: unknown): WgPlannerConfig {
  const source = extractPlannerValue(value);
  const data = isPlainObject(source) ? source : {};

  const rawIntro = isPlainObject(data.intro) ? data.intro : {};
  const rawIntroHeading = isPlainObject(rawIntro.heading) ? rawIntro.heading : data.heading;
  const introHeading = normalizeWgHeading(rawIntroHeading, DEFAULT_PLANNER_CONFIG.intro.heading);
  const rawPreviewImage =
    rawIntro.previewImage !== undefined
      ? rawIntro.previewImage
      : data.previewImage !== undefined
        ? data.previewImage
        : DEFAULT_PLANNER_CONFIG.intro.previewImage;

  const rawInputs = isPlainObject(data.plannerInputs) ? data.plannerInputs : {};
  const sectionHeading = normalizeWgHeading(
    rawInputs.sectionHeading,
    DEFAULT_PLANNER_CONFIG.plannerInputs.sectionHeading
  );

  const rawSubmission = isPlainObject(data.submission) ? data.submission : {};
  const contactHeading = normalizeWgHeading(
    rawSubmission.contactHeading,
    DEFAULT_PLANNER_CONFIG.submission.contactHeading
  );
  const rawCopy = isPlainObject(rawSubmission.copy) ? rawSubmission.copy : {};

  const submitLabel =
    typeof rawSubmission.submitLabel === 'string'
      ? rawSubmission.submitLabel
      : typeof data.submitLabel === 'string'
        ? data.submitLabel
        : DEFAULT_PLANNER_CONFIG.submission.submitLabel;

  const defaultCopy = DEFAULT_PLANNER_CONFIG.submission.copy;

  return {
    intro: {
      visible: rawIntro.visible !== false,
      heading: {
        eyebrow: introHeading.eyebrow ?? '',
        title:
          typeof (isPlainObject(rawIntroHeading) ? rawIntroHeading.title : undefined) === 'string'
            ? ((rawIntroHeading as Record<string, unknown>).title as string)
            : DEFAULT_PLANNER_CONFIG.intro.heading.title,
        accentWord: introHeading.accentWord ?? '',
        subtitle: introHeading.subtitle ?? '',
      },
      previewImage: normalizeWgMedia(rawPreviewImage),
      highlights: normalizeStringOptions(
        rawIntro.highlights,
        DEFAULT_PLANNER_CONFIG.intro.highlights
      ),
    },
    plannerInputs: {
      visible: rawInputs.visible !== false,
      sectionHeading: {
        eyebrow: sectionHeading.eyebrow ?? '',
        title: sectionHeading.title,
        subtitle: sectionHeading.subtitle ?? '',
      },
      projectTypeOptions: normalizeStringOptions(
        rawInputs.projectTypeOptions !== undefined
          ? rawInputs.projectTypeOptions
          : data.projectTypeOptions,
        DEFAULT_PLANNER_CONFIG.plannerInputs.projectTypeOptions
      ),
      capacityOptions: normalizeStringOptions(
        rawInputs.capacityOptions !== undefined ? rawInputs.capacityOptions : data.capacityOptions,
        DEFAULT_PLANNER_CONFIG.plannerInputs.capacityOptions
      ),
      floorAreaOptions: normalizeStringOptions(
        rawInputs.floorAreaOptions !== undefined
          ? rawInputs.floorAreaOptions
          : data.floorAreaOptions,
        DEFAULT_PLANNER_CONFIG.plannerInputs.floorAreaOptions
      ),
      classroomCountOptions: normalizeStringOptions(
        rawInputs.classroomCountOptions !== undefined
          ? rawInputs.classroomCountOptions
          : data.classroomCountOptions,
        DEFAULT_PLANNER_CONFIG.plannerInputs.classroomCountOptions
      ),
      requiredRoomOptions: normalizeStringOptions(
        rawInputs.requiredRoomOptions !== undefined
          ? rawInputs.requiredRoomOptions
          : data.requiredRoomOptions,
        DEFAULT_PLANNER_CONFIG.plannerInputs.requiredRoomOptions
      ),
      budgetRangeOptions: normalizeStringOptions(
        rawInputs.budgetRangeOptions !== undefined
          ? rawInputs.budgetRangeOptions
          : data.budgetRangeOptions,
        DEFAULT_PLANNER_CONFIG.plannerInputs.budgetRangeOptions
      ),
      submitLabel,
      packageLabels: normalizePackageAliases(rawInputs.packageLabels),
    },
    submission: {
      visible: rawSubmission.visible !== false,
      submitLabel,
      allowEditableBrief:
        typeof rawSubmission.allowEditableBrief === 'boolean'
          ? rawSubmission.allowEditableBrief
          : typeof data.allowEditableBrief === 'boolean'
            ? data.allowEditableBrief
            : DEFAULT_PLANNER_CONFIG.submission.allowEditableBrief,
      successTitle: readText(
        rawSubmission.successTitle ?? data.successTitle,
        DEFAULT_PLANNER_CONFIG.submission.successTitle
      ),
      successMessage: readText(
        rawSubmission.successMessage ?? data.successMessage,
        DEFAULT_PLANNER_CONFIG.submission.successMessage
      ),
      fallbackCta: normalizeLinkPreservingTypedHref(
        rawSubmission.fallbackCta ?? data.fallbackCta,
        DEFAULT_PLANNER_CONFIG.submission.fallbackCta
      ),
      contactHeading: {
        eyebrow: contactHeading.eyebrow ?? '',
        title: contactHeading.title,
        subtitle: contactHeading.subtitle ?? '',
      },
      copy: {
        projectTypeLabel: pickNonEmptyString(rawCopy.projectTypeLabel, defaultCopy.projectTypeLabel),
        projectTypeHint: readText(rawCopy.projectTypeHint, defaultCopy.projectTypeHint),
        capacityLabel: pickNonEmptyString(rawCopy.capacityLabel, defaultCopy.capacityLabel),
        capacityHint: readText(rawCopy.capacityHint, defaultCopy.capacityHint),
        floorAreaLabel: pickNonEmptyString(rawCopy.floorAreaLabel, defaultCopy.floorAreaLabel),
        floorAreaHint: readText(rawCopy.floorAreaHint, defaultCopy.floorAreaHint),
        classroomCountLabel: pickNonEmptyString(
          rawCopy.classroomCountLabel,
          defaultCopy.classroomCountLabel
        ),
        classroomCountHint: readText(rawCopy.classroomCountHint, defaultCopy.classroomCountHint),
        requiredRoomsLabel: pickNonEmptyString(
          rawCopy.requiredRoomsLabel,
          defaultCopy.requiredRoomsLabel
        ),
        requiredRoomsHint: readText(rawCopy.requiredRoomsHint, defaultCopy.requiredRoomsHint),
        budgetRangeLabel: pickNonEmptyString(rawCopy.budgetRangeLabel, defaultCopy.budgetRangeLabel),
        budgetRangeHint: readText(rawCopy.budgetRangeHint, defaultCopy.budgetRangeHint),
        notesLabel: pickNonEmptyString(rawCopy.notesLabel, defaultCopy.notesLabel),
        notesHint: readText(rawCopy.notesHint, defaultCopy.notesHint),
        notesPlaceholder: readText(rawCopy.notesPlaceholder, defaultCopy.notesPlaceholder),
        briefHeading: pickNonEmptyString(rawCopy.briefHeading, defaultCopy.briefHeading),
        briefSubtitle: readText(rawCopy.briefSubtitle, defaultCopy.briefSubtitle),
        nameLabel: pickNonEmptyString(rawCopy.nameLabel, defaultCopy.nameLabel),
        institutionLabel: pickNonEmptyString(rawCopy.institutionLabel, defaultCopy.institutionLabel),
        emailLabel: pickNonEmptyString(rawCopy.emailLabel, defaultCopy.emailLabel),
        phoneLabel: pickNonEmptyString(rawCopy.phoneLabel, defaultCopy.phoneLabel),
        consentLabel: pickNonEmptyString(rawCopy.consentLabel, defaultCopy.consentLabel),
        privacyNote: readText(rawCopy.privacyNote, defaultCopy.privacyNote),
        submittingLabel: pickNonEmptyString(rawCopy.submittingLabel, defaultCopy.submittingLabel),
        resetLabel: pickNonEmptyString(rawCopy.resetLabel, defaultCopy.resetLabel),
        emptyInputsMessage: pickNonEmptyString(
          rawCopy.emptyInputsMessage,
          defaultCopy.emptyInputsMessage
        ),
      },
    },
  };
}

export const EMPTY_PLANNER_STATE: WgPlannerInputState = {
  projectType: '',
  studentCapacity: '',
  floorArea: '',
  classroomCount: '',
  requiredRooms: [],
  budgetRange: '',
  notes: '',
};

export function countCompletedPlannerParameters(plan: WgPlannerInputState): number {
  let count = 0;
  if (plan.projectType.trim()) count += 1;
  if (plan.studentCapacity.trim()) count += 1;
  if (plan.floorArea.trim()) count += 1;
  if (plan.classroomCount.trim()) count += 1;
  if (plan.requiredRooms.some((room) => room.trim().length > 0)) count += 1;
  if (plan.budgetRange.trim()) count += 1;
  return count;
}

export function cleanOptionList(options: readonly string[]): string[] {
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const option of options) {
    const trimmed = option.trim();
    if (!trimmed || seen.has(trimmed)) {
      continue;
    }
    seen.add(trimmed);
    cleaned.push(trimmed);
  }
  return cleaned;
}

export function sanitizeSlugOptionList(options: string): string[] {
  return options.split('\n');
}
