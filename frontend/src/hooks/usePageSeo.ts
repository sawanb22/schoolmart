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
  const room = slug === 'wondergarten-wonder-room' || slug?.startsWith('wondergarten-room-');
  const content = room ? data.wondergartenLearningSpace
    : slug === 'wondergarten-page-learning-spaces' ? data.wondergartenLearningSpacesIndex
    : slug === 'wondergarten-furniture' ? data.wondergartenFurnitureCatalogue : undefined;
  if (content || slug === 'wondergarten-page-learning-spaces' || slug === 'wondergarten-furniture') {
    const hero = record(record(content)[room ? 'roomOverview' : 'hero']);
    if (!room && hero.visible === false) return {};
    const heading = record(hero.heading);
    const defaults = slug === 'wondergarten-page-learning-spaces'
      ? ['Signature Rooms Designed to Inspire Little Wonders.', 'Explore seven purpose-built early-years environments—each complete with architectural floor zoning, child-scaled birch furniture, and curriculum-mapped activities.', '/images/wondergarten/home/room-wonder.jpg']
      : slug === 'wondergarten-furniture'
      ? ['Furniture Made for Growing Minds.', 'Height-graded rounded birchwood chairs, classroom tables, Montessori open shelving, reading nooks, and modular soft play engineered for early childhood learning spaces.', '/images/wondergarten/home/room-wonder.jpg'] : [];
    return { title: heading.title ?? defaults[0], description: heading.subtitle || hero.purpose || defaults[1], image: mediaSource(hero.heroImage ?? hero.heroMedia ?? defaults[2]) };
  }
  if (slug === 'wondergarten-home') {
    const hero = record(record(data.wondergartenHome).hero);
    if (hero.visible === false) return {};
    const heading = record(hero.heading);
    const slides = Array.isArray(hero.heroSlides) ? hero.heroSlides : [];
    const firstSlide = slides.map(mediaSource).find(Boolean);
    return { title: heading.title ?? data.heroTitle ?? 'Where Little Minds Find a World of Wonder.', description: heading.subtitle ?? data.heroSubtitle ?? 'We design, furnish and equip inspiring Kindergarten environments through curriculum-based architecture, innovative furniture, learning technology and experiential play.', image: firstSlide || mediaSource(hero.heroMedia ?? data.heroImage ?? '/images/wondergarten/home/hero-wonder-world.jpg') };
  }
  if (slug === 'kindergarten-design') {
    const hero = record(record(data.kindergartenLayout).hero);
    return { title: [hero.headlineLine1 || 'Play. Learn.', hero.headlineAccentWord || 'Grow'].filter(v => typeof v === 'string' && v.trim()).join(' '),
      description: hero.subtitle ?? 'Beautiful, engaging and thoughtfully designed kindergarten spaces — by Schoolmart.', image: hero.image ?? '/images/kindergarten/hero-child.jpg' };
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
