import { projectSlug, type WondergartenProject } from '@/hooks/useWondergartenProjects';
import { safeHref } from '@/lib/richtext-normalizer';
import {
  normalizeWgHeading,
  normalizeWgLink,
  normalizeWgMedia,
  type WgHeadingBlock,
  type WgLinkField,
  type WgMediaField,
  type WgProjectCaseStudyContract,
} from './contracts';
import { isCleanNavigationPath, isDestinationPublished } from './headerConfig';

export const PROJECTS_PAGE_KEY = 'wondergarten-page-projects';
export const PROJECTS_ROUTE_PATH = '/projects';
export const PROJECT_CASE_STUDY_TEMPLATE_KEY = 'project-case-study';

const SAFE_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export interface WgProjectCaseStudyGalleryItem {
  id: string;
  src: string;
  alt: string;
  caption?: string;
  zoneTag?: string;
  visible?: boolean;
}

export interface WgProjectCaseStudyRecord
  extends Omit<WgProjectCaseStudyContract, 'gallery'> {
  id: string;
  slug: string;
  category: string;
  published: boolean;
  visible?: boolean;
  gallery: WgProjectCaseStudyGalleryItem[];
}

export interface ProjectsPageConfig {
  hero: {
    eyebrow: string;
    title: string;
    accentWord?: string;
    subtitle: string;
    heroImage: WgMediaField;
    primaryCta: WgLinkField;
  };
  gallerySection: {
    visible: boolean;
    heading: Required<Pick<WgHeadingBlock, 'eyebrow' | 'title' | 'subtitle'>> & {
      accentWord?: string;
    };
    showCategoryFilters: boolean;
    emptyMessage: string;
  };
  consultationSection: {
    visible: boolean;
    heading: Required<Pick<WgHeadingBlock, 'eyebrow' | 'title' | 'subtitle'>>;
    ctaLabel: string;
    note: string;
  };
  caseStudies: WgProjectCaseStudyRecord[];
}

export interface ResolvedProjectEntry {
  id: string;
  slug: string;
  title: string;
  category: string;
  schoolName?: string;
  location: string;
  brief: string;
  concept: string;
  scopeOfWork: string[];
  heroImage: WgMediaField;
  gallery: WgProjectCaseStudyGalleryItem[];
  cta?: WgLinkField;
  published: boolean;
  source: 'shared' | 'cms' | 'merged';
  detailHref: string;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readText(raw: unknown, fallback = ''): string {
  return typeof raw === 'string' ? raw : fallback;
}

function readTrimmed(raw: unknown, fallback = ''): string {
  return typeof raw === 'string' && raw.trim() ? raw.trim() : fallback;
}

function readStringLines(raw: unknown): string[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.filter((item): item is string => typeof item === 'string');
}

export function cleanProjectSlug(raw: unknown, fallbackTitle = ''): string {
  const candidate = typeof raw === 'string' && raw.trim() ? raw.trim() : fallbackTitle;
  if (!candidate) {
    return '';
  }
  const normalized = projectSlug(candidate);
  return SAFE_SLUG_PATTERN.test(normalized) ? normalized : '';
}

export function buildProjectDetailPath(slug: string): string {
  const normalized = cleanProjectSlug(slug);
  return normalized
    ? `${PROJECTS_ROUTE_PATH}/${encodeURIComponent(normalized)}`
    : PROJECTS_ROUTE_PATH;
}

export function isCleanProjectsHref(href: string): boolean {
  const trimmed = href.trim();
  if (!trimmed) {
    return false;
  }
  if (/^\/p(?:[/?#]|$)/i.test(trimmed)) {
    return false;
  }
  if (trimmed.startsWith('/')) {
    return isCleanNavigationPath(trimmed) || isDestinationPublished(trimmed, undefined);
  }
  return Boolean(safeHref(trimmed));
}

export function resolvePublishedProjectsHref(
  href: string | undefined,
  publishedPaths?: ReadonlySet<string>,
  isPreview = false
): string {
  const trimmed = (href || '').trim();
  if (!trimmed || !isCleanProjectsHref(trimmed)) {
    return '';
  }
  if (trimmed.startsWith('/')) {
    const basePath = trimmed.split('#')[0].split('?')[0] || '/';
    if (!isPreview && publishedPaths && publishedPaths.size > 0) {
      return isDestinationPublished(basePath, publishedPaths) ? trimmed : '';
    }
    return trimmed;
  }
  return safeHref(trimmed) ?? '';
}

export function buildProjectConsultationParams(
  projectTitle?: string,
  projectLocation?: string
): URLSearchParams {
  const cleanTitle = (projectTitle || '').trim();
  const cleanLocation = (projectLocation || '').trim();
  const solutionSummary = cleanTitle
    ? cleanLocation
      ? `${cleanTitle} (${cleanLocation})`
      : cleanTitle
    : 'Wondergarten Project Consultation';

  return new URLSearchParams({
    ref_sol: solutionSummary,
    ref_intent: cleanTitle ? 'Project case study enquiry' : 'Project gallery consultation',
  });
}

function normalizeGalleryItems(
  rawGallery: unknown,
  fallbackTitle: string
): WgProjectCaseStudyGalleryItem[] {
  if (!Array.isArray(rawGallery)) {
    return [];
  }

  return rawGallery
    .map((entry, idx): WgProjectCaseStudyGalleryItem | null => {
      if (typeof entry === 'string') {
        const media = normalizeWgMedia(entry, {
          src: '',
          alt: fallbackTitle ? `${fallbackTitle} photo ${idx + 1}` : `Project photo ${idx + 1}`,
        });
        return media.src
          ? {
              id: `gallery-${idx + 1}`,
              src: media.src,
              alt: media.alt,
              visible: true,
            }
          : null;
      }

      if (!isPlainObject(entry)) {
        return null;
      }

      const media = normalizeWgMedia(entry, {
        src: '',
        alt: fallbackTitle ? `${fallbackTitle} photo ${idx + 1}` : `Project photo ${idx + 1}`,
      });
      if (!media.src && typeof entry.caption !== 'string') {
        return null;
      }

      return {
        id: readTrimmed(entry.id, `gallery-${idx + 1}`),
        src: media.src,
        alt: media.alt,
        caption: readText(entry.caption, '') || undefined,
        zoneTag: readText(entry.zoneTag, '') || undefined,
        visible: entry.visible !== false,
      };
    })
    .filter((item): item is WgProjectCaseStudyGalleryItem => item !== null);
}

export function normalizeCaseStudyRecord(
  raw: unknown,
  index = 0
): WgProjectCaseStudyRecord | null {
  if (!isPlainObject(raw)) {
    return null;
  }

  const title = readText(raw.title, '');
  const slug = cleanProjectSlug(raw.slug, title);
  const id = readTrimmed(raw.id, slug || `case-study-${index + 1}`);
  const heroImage = normalizeWgMedia(raw.heroImage, {
    src: '',
    alt: title ? `${title} completed campus view` : 'Completed kindergarten space',
  });

  const cta = isPlainObject(raw.cta)
    ? normalizeWgLink(raw.cta, {
        label: 'Plan a Similar Campus',
        href: '/request-quote',
        visible: true,
      })
    : undefined;

  return {
    id,
    slug,
    category: readText(raw.category, ''),
    title,
    schoolName: readText(raw.schoolName, '') || undefined,
    location: readText(raw.location, ''),
    brief: readText(raw.brief, ''),
    concept: readText(raw.concept, ''),
    scopeOfWork: readStringLines(raw.scopeOfWork),
    heroImage,
    gallery: normalizeGalleryItems(raw.gallery, title),
    cta,
    published: raw.published !== false && raw.visible !== false,
    visible: raw.visible !== false,
  };
}

const DEFAULT_HERO: ProjectsPageConfig['hero'] = {
  eyebrow: 'Campus Portfolio',
  title: 'Completed Projects & Case Studies.',
  accentWord: 'Case Studies',
  subtitle:
    'Explore approved early-years environments delivered with Schoolmart—review spatial briefs, design concepts, scopes of work, and finished photography.',
  heroImage: {
    src: '/images/wondergarten/home/transform-after.jpg',
    alt: 'Warm birchwood kindergarten learning environment with natural light and low modular storage',
  },
  primaryCta: {
    label: 'Discuss Your Campus Brief',
    href: '/request-quote',
    visible: true,
  },
};

const DEFAULT_GALLERY_SECTION: ProjectsPageConfig['gallerySection'] = {
  visible: true,
  heading: {
    eyebrow: 'Approved Portfolio',
    title: 'Real Campuses, Built Around Early Learners.',
    accentWord: 'Early Learners',
    subtitle:
      'Every featured campus shares only approved public photography and verified project scope details.',
  },
  showCategoryFilters: true,
  emptyMessage:
    'No published campus projects match this filter yet. Reset filters or request a consultation with our planning team.',
};

const DEFAULT_CONSULTATION_SECTION: ProjectsPageConfig['consultationSection'] = {
  visible: true,
  heading: {
    eyebrow: 'Start Your Campus Journey',
    title: 'Planning a Kindergarten or Early-Years Wing?',
    subtitle:
      'Share your site dimensions, age groups, and timeline to receive a tailored spatial plan and bill of quantities.',
  },
  ctaLabel: 'Book a Project Consultation',
  note: '',
};

export function projectsConfig(value: unknown): ProjectsPageConfig {
  const source = isPlainObject(value) ? value : {};
  const rawHero = isPlainObject(source.hero) ? source.hero : {};
  const rawHeroHeading = isPlainObject(rawHero.heading) ? rawHero.heading : rawHero;
  const normalizedHeroHeading = normalizeWgHeading(rawHeroHeading, {
    eyebrow: DEFAULT_HERO.eyebrow,
    title: DEFAULT_HERO.title,
    accentWord: DEFAULT_HERO.accentWord,
    subtitle: DEFAULT_HERO.subtitle,
  });

  const hasExplicitHeroImage = Object.prototype.hasOwnProperty.call(rawHero, 'heroImage');
  const heroImage = hasExplicitHeroImage
    ? normalizeWgMedia(rawHero.heroImage, {
        src: '',
        alt: DEFAULT_HERO.heroImage.alt,
      })
    : DEFAULT_HERO.heroImage;

  const primaryCta = normalizeWgLink(rawHero.primaryCta, DEFAULT_HERO.primaryCta);

  const rawGallerySection = isPlainObject(source.gallerySection) ? source.gallerySection : {};
  const rawGalleryHeading = isPlainObject(rawGallerySection.heading)
    ? rawGallerySection.heading
    : rawGallerySection;
  const normalizedGalleryHeading = normalizeWgHeading(
    rawGalleryHeading,
    DEFAULT_GALLERY_SECTION.heading
  );

  const rawConsult = isPlainObject(source.consultationSection)
    ? source.consultationSection
    : {};
  const rawConsultHeading = isPlainObject(rawConsult.heading) ? rawConsult.heading : rawConsult;
  const normalizedConsultHeading = normalizeWgHeading(
    rawConsultHeading,
    DEFAULT_CONSULTATION_SECTION.heading
  );

  const rawCaseStudies = Array.isArray(source.caseStudies) ? source.caseStudies : [];
  const caseStudies = rawCaseStudies
    .map((entry, idx) => normalizeCaseStudyRecord(entry, idx))
    .filter((entry): entry is WgProjectCaseStudyRecord => entry !== null);

  return {
    hero: {
      eyebrow: readText(rawHeroHeading.eyebrow, normalizedHeroHeading.eyebrow ?? ''),
      title: readText(rawHeroHeading.title, normalizedHeroHeading.title),
      accentWord: normalizedHeroHeading.accentWord,
      subtitle: readText(rawHeroHeading.subtitle, normalizedHeroHeading.subtitle ?? ''),
      heroImage,
      primaryCta,
    },
    gallerySection: {
      visible: rawGallerySection.visible !== false,
      heading: {
        eyebrow: readText(
          rawGalleryHeading.eyebrow,
          normalizedGalleryHeading.eyebrow ?? DEFAULT_GALLERY_SECTION.heading.eyebrow
        ),
        title: readText(
          rawGalleryHeading.title,
          normalizedGalleryHeading.title || DEFAULT_GALLERY_SECTION.heading.title
        ),
        accentWord: normalizedGalleryHeading.accentWord,
        subtitle: readText(
          rawGalleryHeading.subtitle,
          normalizedGalleryHeading.subtitle ?? DEFAULT_GALLERY_SECTION.heading.subtitle
        ),
      },
      showCategoryFilters: rawGallerySection.showCategoryFilters !== false,
      emptyMessage: readText(
        rawGallerySection.emptyMessage,
        DEFAULT_GALLERY_SECTION.emptyMessage
      ),
    },
    consultationSection: {
      visible: rawConsult.visible !== false,
      heading: {
        eyebrow: readText(
          rawConsultHeading.eyebrow,
          normalizedConsultHeading.eyebrow ?? DEFAULT_CONSULTATION_SECTION.heading.eyebrow
        ),
        title: readText(
          rawConsultHeading.title,
          normalizedConsultHeading.title || DEFAULT_CONSULTATION_SECTION.heading.title
        ),
        subtitle: readText(
          rawConsultHeading.subtitle,
          normalizedConsultHeading.subtitle ?? DEFAULT_CONSULTATION_SECTION.heading.subtitle
        ),
      },
      ctaLabel: readText(rawConsult.ctaLabel, DEFAULT_CONSULTATION_SECTION.ctaLabel),
      note: readText(rawConsult.note, ''),
    },
    caseStudies,
  };
}

function buildResolvedFromMerge(
  shared: WondergartenProject | undefined,
  cms: WgProjectCaseStudyRecord | undefined
): ResolvedProjectEntry | null {
  const title = (cms?.title.trim() || shared?.title.trim() || '').trim();
  const slug = cleanProjectSlug(cms?.slug || shared?.slug, title);
  if (!title || !slug) {
    return null;
  }

  const sharedImages = (shared?.images ?? []).filter(
    (img) => typeof img === 'string' && img.trim().length > 0
  );
  const cmsGallery = (cms?.gallery ?? []).filter((item) => item.visible !== false);

  const heroSrc = cms?.heroImage.src.trim() || sharedImages[0] || cmsGallery.find((g) => g.src.trim())?.src || '';
  const heroAlt =
    cms?.heroImage.alt.trim() || `${title} completed campus view`;

  const galleryMap = new Map<string, WgProjectCaseStudyGalleryItem>();

  for (const item of cmsGallery) {
    const cleanSrc = item.src.trim();
    if (!cleanSrc) continue;
    galleryMap.set(cleanSrc, {
      ...item,
      src: cleanSrc,
      alt: item.alt.trim() || `${title} interior view`,
    });
  }

  for (const [idx, src] of sharedImages.entries()) {
    const cleanSrc = src.trim();
    if (!cleanSrc || galleryMap.has(cleanSrc)) continue;
    galleryMap.set(cleanSrc, {
      id: `shared-photo-${idx + 1}`,
      src: cleanSrc,
      alt: `${title} photo ${idx + 1}`,
      visible: true,
    });
  }

  if (heroSrc && !galleryMap.has(heroSrc)) {
    const combined: WgProjectCaseStudyGalleryItem[] = [
      {
        id: 'hero-photo',
        src: heroSrc,
        alt: heroAlt,
        visible: true,
      },
      ...Array.from(galleryMap.values()),
    ];
    return {
      id: cms?.id || slug,
      slug,
      title,
      category: (cms?.category.trim() || shared?.category.trim() || '').trim(),
      schoolName: cms?.schoolName?.trim() || undefined,
      location: cms?.location.trim() || '',
      brief: (cms?.brief.trim() || shared?.description.trim() || '').trim(),
      concept: cms?.concept.trim() || '',
      scopeOfWork: (cms?.scopeOfWork ?? []).map((item) => item.trim()).filter(Boolean),
      heroImage: { src: heroSrc, alt: heroAlt },
      gallery: combined,
      cta: cms?.cta,
      published: cms ? cms.published !== false && cms.visible !== false : true,
      source: shared && cms ? 'merged' : shared ? 'shared' : 'cms',
      detailHref: buildProjectDetailPath(slug),
    };
  }

  return {
    id: cms?.id || slug,
    slug,
    title,
    category: (cms?.category.trim() || shared?.category.trim() || '').trim(),
    schoolName: cms?.schoolName?.trim() || undefined,
    location: cms?.location.trim() || '',
    brief: (cms?.brief.trim() || shared?.description.trim() || '').trim(),
    concept: cms?.concept.trim() || '',
    scopeOfWork: (cms?.scopeOfWork ?? []).map((item) => item.trim()).filter(Boolean),
    heroImage: { src: heroSrc, alt: heroAlt },
    gallery: Array.from(galleryMap.values()),
    cta: cms?.cta,
    published: cms ? cms.published !== false && cms.visible !== false : true,
    source: shared && cms ? 'merged' : shared ? 'shared' : 'cms',
    detailHref: buildProjectDetailPath(slug),
  };
}

/**
 * Combines live published records from `useWondergartenProjects` with optional CMS
 * case-study enrichments, hiding unpublished projects outside preview mode and
 * never fabricating school names or locations.
 */
export function mergePublishedProjectsAndCaseStudies(
  publishedProjects: readonly WondergartenProject[],
  caseStudies: readonly WgProjectCaseStudyRecord[],
  isPreview = false
): ResolvedProjectEntry[] {
  const cmsBySlug = new Map<string, WgProjectCaseStudyRecord>();
  for (const record of caseStudies) {
    const slug = cleanProjectSlug(record.slug, record.title);
    if (!slug || cmsBySlug.has(slug)) continue;
    cmsBySlug.set(slug, record);
  }

  const results: ResolvedProjectEntry[] = [];
  const handledSlugs = new Set<string>();

  for (const shared of publishedProjects) {
    const slug = cleanProjectSlug(shared.slug, shared.title);
    if (!slug || handledSlugs.has(slug)) continue;
    handledSlugs.add(slug);

    const cmsMatch = cmsBySlug.get(slug);
    const merged = buildResolvedFromMerge(shared, cmsMatch);
    if (!merged) continue;
    if (!isPreview && !merged.published) {
      continue;
    }
    results.push(merged);
  }

  for (const record of caseStudies) {
    const slug = cleanProjectSlug(record.slug, record.title);
    if (!slug || handledSlugs.has(slug)) continue;
    handledSlugs.add(slug);

    const standalone = buildResolvedFromMerge(undefined, record);
    if (!standalone) continue;
    if (!isPreview && !standalone.published) {
      continue;
    }
    results.push(standalone);
  }

  return results;
}

export function resolveProjectCaseStudyBySlug(
  targetSlug: string,
  publishedProjects: readonly WondergartenProject[],
  caseStudies: readonly WgProjectCaseStudyRecord[],
  isPreview = false
): {
  status: 'found' | 'unpublished' | 'not-found';
  entry: ResolvedProjectEntry | null;
} {
  const normalizedTarget = cleanProjectSlug(targetSlug);
  if (!normalizedTarget) {
    return { status: 'not-found', entry: null };
  }

  const shared = publishedProjects.find(
    (item) => cleanProjectSlug(item.slug, item.title) === normalizedTarget
  );
  const cms = caseStudies.find(
    (item) => cleanProjectSlug(item.slug, item.title) === normalizedTarget
  );

  if (!shared && !cms) {
    return { status: 'not-found', entry: null };
  }

  const resolved = buildResolvedFromMerge(shared, cms);
  if (!resolved) {
    return { status: 'not-found', entry: null };
  }

  if (!resolved.published && !isPreview) {
    return { status: 'unpublished', entry: resolved };
  }

  return { status: 'found', entry: resolved };
}
