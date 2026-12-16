import { resolveLearningSpaceRoomConfig, resolveLearningSpacesIndexConfig } from '@/components/wondergarten/learning-spaces/learningSpacesConfig';
import { resolveWgFurnitureCatalogueConfig } from '@/components/wondergarten/furnitureCatalogueConfig';
import { resolveWgHomeConfig } from '@/components/wondergarten/homeConfig';
import { resolveKindergartenConfig } from '@/components/cms/kindergarten-config';
import { completeSetupConfig } from '@/components/wondergarten/completeSetupConfig';
import { kindergartenPlannerConfig, DEFAULT_PLANNER_CONFIG } from '@/components/wondergarten/plannerConfig';
import { contactConfig } from '@/components/wondergarten/contactConfig';
import { resourcesConfig } from '@/components/wondergarten/resourcesConfig';
import { ageWiseConfig } from '@/components/wondergarten/ageWiseConfig';
import { projectsConfig } from '@/components/wondergarten/projectsConfig';
import { learningResourcesConfig } from '@/components/wondergarten/learningResourcesConfig';
import { playSolutionsConfig } from '@/components/wondergarten/playSolutionsConfig';
import { aboutUsConfig } from '@/components/wondergarten/aboutUsConfig';
import { technologyConfig } from '@/components/wondergarten/technologyConfig';
import { useMemo } from 'react';
import type { SeoProps } from '@/components/seo/Seo';

function firstText(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value !== 'string') continue;
    const clean = value.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    if (clean) return clean;
  }
  return '';
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function mediaSource(value: unknown): string {
  const source = typeof value === 'string' ? value : record(value).src;
  if (typeof source !== 'string') return '';
  const cleaned = source.replace(/\p{Cc}/gu, '').trim();
  return /^(javascript|vbscript):/i.test(cleaned) || /^data:(?!image\/)/i.test(cleaned) ? '' : cleaned;
}

function structuredHero(data: Record<string, unknown>, slug?: string) {
  if (slug === 'wondergarten-page-learning-resources') {
    const { hero } = learningResourcesConfig(data.wondergartenLearningResources);
    if (hero.visible === false) return {};
    return { title: hero.heading.title.trim() || 'Learning Resources', description: hero.heading.subtitle, image: hero.heroImage.src };
  }
  if (slug === 'wondergarten-page-play-solutions') {
    const { hero } = playSolutionsConfig(data.wondergartenPlaySolutions);
    return { title: hero.heading.title.trim() || 'Indoor, Outdoor, Sensory & Soft Play.', description: hero.heading.subtitle, image: hero.heroImage.src };
  }
  if (slug === 'wondergarten-page-projects') {
    const { hero } = projectsConfig(data.wondergartenProjects);
    return { title: hero.title, description: hero.subtitle, image: hero.heroImage.src };
  }
  if (slug === 'wondergarten-page-age-wise-solutions') {
    const { hero } = ageWiseConfig(data.wondergartenAgeWise);
    if (!hero.visible) return {};
    return { title: hero.heading.title.trim() || 'Age-Wise Learning Solutions.', description: hero.heading.subtitle, image: hero.heroImage.src };
  }
  if (slug === 'wondergarten-page-resources') {
    const { hero } = resourcesConfig(data.wondergartenResources);
    if (!hero.visible) return {};
    return { title: hero.heading.title, description: hero.heading.subtitle, image: hero.heroImage.src };
  }
  if (slug === 'wondergarten-page-kindergarten-planner') {
    const { intro } = kindergartenPlannerConfig(data.wondergartenKindergartenPlanner);
    if (!intro.visible) return {};
    return { title: intro.heading.title.trim() || DEFAULT_PLANNER_CONFIG.intro.heading.title,
      description: intro.heading.subtitle, image: intro.previewImage?.src };
  }
  if (slug === 'wondergarten-page-complete-setup' || slug === 'wondergarten-page-contact') {
    const setup = slug === 'wondergarten-page-complete-setup';
    const { hero } = setup ? completeSetupConfig(data.wondergartenCompleteSetup) : contactConfig(data.wondergartenContact);
    if (!hero.visible) return {};
    const fallback = setup ? 'From Empty Shell to Launch-Ready Kindergarten.' : 'Speak With Our Kindergarten Specialists.';
    return { title: hero.heading.title.trim() || fallback, description: hero.heading.subtitle, image: hero.heroImage.src };
  }
  if (slug === 'wondergarten-page-about-us') {
    const { hero } = aboutUsConfig(data.wondergartenAboutUs);
    return { title: hero.heading.title.trim() || 'About Wondergarten', description: hero.heading.subtitle, image: hero.heroImage.src };
  }
  if (slug === 'wondergarten-page-technology') {
    const { hero } = technologyConfig(data.wondergartenTechnology);
    return { title: hero.heading.title.trim() || 'Classroom technology', description: hero.heading.subtitle, image: hero.heroImage.src };
  }
  if (slug === 'wondergarten-wonder-room' || slug?.startsWith('wondergarten-room-')) {
    const roomKey = slug === 'wondergarten-wonder-room' ? 'wonder-room' : slug.slice('wondergarten-room-'.length);
    const { roomOverview: hero } = resolveLearningSpaceRoomConfig(data, { roomKey });
    return { title: hero.heading.title, description: hero.heading.subtitle || hero.purpose, image: hero.heroImage.src };
  }
  if (slug === 'wondergarten-page-learning-spaces') {
    const { hero } = resolveLearningSpacesIndexConfig(data);
    return !hero.visible ? {} : { title: hero.heading.title, description: hero.heading.subtitle, image: hero.heroMedia.src };
  }
  if (slug === 'wondergarten-furniture') {
    const { hero } = resolveWgFurnitureCatalogueConfig(data);
    return !hero.visible ? {} : { title: hero.heading.title, description: hero.heading.subtitle, image: hero.heroImage?.src };
  }
  if (slug === 'wondergarten-home') {
    const { hero } = resolveWgHomeConfig(data);
    if (!hero.visible) return {};
    return { title: hero.heading.title, description: hero.heading.subtitle,
      image: hero.heroSlides?.map(mediaSource).find(Boolean) || hero.heroMedia.src };
  }
  if (slug === 'kindergarten-design') {
    const { hero } = resolveKindergartenConfig(data);
    return { title: [hero.headlineLine1, hero.headlineAccentWord].join(' '), description: hero.subtitle, image: hero.image };
  }
  return {};
}

export interface UsePageSeoOptions {
  settings?: object | null;
  fallbackTitle?: string;
  fallbackDescription?: string;
  path?: string;
}

/** Editorial overrides take priority over the visible Wondergarten hero and legacy fields. */
export function usePageSeo(
  settings?: object | null,
  fallbackTitle?: string,
  fallbackDescription?: string,
  path?: string,
  wondergartenSlug?: string
): SeoProps {
  return useMemo(() => {
    const s = record(settings);
    const hero = structuredHero(s, wondergartenSlug);
    const title = firstText(s.seoTitle, hero.title, s.heroTitle, s.title, s.pageTitle, fallbackTitle, 'SchoolMart');

    const description = firstText(s.seoDescription, hero.description, s.heroSubtitle, s.summary, s.description, fallbackDescription,
      wondergartenSlug === 'kindergarten-design' ? 'Beautiful, engaging and thoughtfully designed kindergarten spaces — by Schoolmart.' : undefined);

    const image = [s.ogImage, hero.image, s.heroImage, s.featuredImage, s.image]
      .find((value): value is string => typeof value === 'string' && !!value.trim());

    const noindex = Boolean(s.noindex || record(s.settings).noindex === true || record(s.seo).noindex === true);

    return {
      title,
      description,
      image,
      path,
      noindex,
    };
  }, [settings, fallbackTitle, fallbackDescription, path, wondergartenSlug]);
}

export default usePageSeo;
