import { describe, expect, it } from 'vitest';
import {
  DEFAULT_WG_HOME_CONFIG,
  isCleanHomepageHref,
  isHomepageDestinationPublished,
  mergeHomepageProjects,
  resolveHomepageDestination,
  resolveWgHomeConfig,
} from './homeConfig';
import type { SiteContext } from '@/lib/site-routing';
import type { WondergartenProject } from '@/hooks/useWondergartenProjects';

const WG_SITE: SiteContext = {
  site: 'wondergarten',
  mainOrigin: 'https://schoolmart.in',
  basename: '',
};

describe('homeConfig', () => {
  it('provides full Section D defaults with original homepage imagery and zero /p/ or inner kindergarten assets', () => {
    expect(DEFAULT_WG_HOME_CONFIG.solutionCategories.items).toHaveLength(8);
    expect(DEFAULT_WG_HOME_CONFIG.featuredRooms.items).toHaveLength(7);
    expect(DEFAULT_WG_HOME_CONFIG.teachingApproaches.items).toHaveLength(4);
    expect(DEFAULT_WG_HOME_CONFIG.teachingApproaches.sequenceSteps).toHaveLength(7);
    expect(DEFAULT_WG_HOME_CONFIG.furnitureTechActivity.furnitureItems).toHaveLength(8);
    expect(DEFAULT_WG_HOME_CONFIG.furnitureTechActivity.techItems).toHaveLength(6);
    expect(DEFAULT_WG_HOME_CONFIG.furnitureTechActivity.activityItems).toHaveLength(8);
    expect(DEFAULT_WG_HOME_CONFIG.beforeAfter.items).toHaveLength(1);
    expect(DEFAULT_WG_HOME_CONFIG.setupProcess.steps).toHaveLength(8);
    expect(DEFAULT_WG_HOME_CONFIG.ageGroupsProjects.ageGroups).toHaveLength(4);
    expect(DEFAULT_WG_HOME_CONFIG.ageGroupsProjects.projects).toHaveLength(0);
    expect(DEFAULT_WG_HOME_CONFIG.differentiatorsCta.differentiators).toHaveLength(6);

    const serialized = JSON.stringify(DEFAULT_WG_HOME_CONFIG);
    expect(serialized).not.toContain('/images/kindergarten/');
    expect(serialized).not.toMatch(/\/p\//);
    expect(serialized).toContain('/images/wondergarten/home/hero-wonder-world.jpg');
    expect(serialized).toContain('/images/wondergarten/home/closing-consultation.jpg');
  });

  it('validates homepage hrefs strictly against legacy /p/, protocol-relative, and unsafe URI schemes', () => {
    expect(isCleanHomepageHref('/design-planning')).toBe(true);
    expect(isCleanHomepageHref('#solutions')).toBe(true);
    expect(isCleanHomepageHref('/furniture?category=kindergarten-chairs')).toBe(true);
    expect(isCleanHomepageHref('/p/old-page')).toBe(false);
    expect(isCleanHomepageHref('https://schoolmart.in/p/legacy')).toBe(false);
    expect(isCleanHomepageHref('//evil.example.com')).toBe(false);
    expect(isCleanHomepageHref('javascript:alert(1)')).toBe(false);
  });

  it('hides unpublished Wondergarten routes until listed in publishedPaths while allowing shared routes and hash anchors', () => {
    const published = new Set(['/', '/design-planning', '/learning-spaces/wonder-room']);

    expect(isHomepageDestinationPublished('#pedagogy', published)).toBe(true);
    expect(isHomepageDestinationPublished('/design-planning', published)).toBe(true);
    expect(isHomepageDestinationPublished('/learning-spaces/wonder-room', published)).toBe(true);
    expect(isHomepageDestinationPublished('/furniture?category=tables', published)).toBe(true);
    expect(isHomepageDestinationPublished('/request-quote', published)).toBe(true);
    expect(isHomepageDestinationPublished('/learning-resources', published)).toBe(false);
    expect(isHomepageDestinationPublished('/learning-spaces/story-room', published)).toBe(false);

    const resolved = resolveWgHomeConfig(
      {
        wondergartenHome: {
          hero: {
            secondaryCta: { label: 'Kindergarten Planner', href: '/kindergarten-planner' },
          },
        },
      },
      { publishedPaths: published }
    );
    expect(resolved.hero.secondaryCta?.visible).toBe(false);

    const expandedPublished = new Set([...published, '/kindergarten-planner']);
    const resolvedWithPlanner = resolveWgHomeConfig(
      {
        wondergartenHome: {
          hero: {
            secondaryCta: { label: 'Kindergarten Planner', href: '/kindergarten-planner' },
          },
        },
      },
      { publishedPaths: expandedPublished }
    );
    expect(resolvedWithPlanner.hero.secondaryCta?.visible).toBe(true);
    expect(resolvedWithPlanner.hero.secondaryCta?.href).toBe('/kindergarten-planner');
  });

  it('resolves shared routes to mainOrigin, Wondergarten routes via router, and #anchors cleanly', () => {
    expect(resolveHomepageDestination('#solutions', WG_SITE)).toEqual({
      kind: 'anchor',
      href: '#solutions',
      isShared: false,
      pathname: '/',
    });

    expect(resolveHomepageDestination('/design-planning', WG_SITE)).toEqual({
      kind: 'router-link',
      href: '/design-planning',
      isShared: false,
      pathname: '/design-planning',
    });

    expect(resolveHomepageDestination('/furniture?category=chairs', WG_SITE)).toEqual({
      kind: 'anchor',
      href: 'https://schoolmart.in/furniture?category=chairs',
      isShared: true,
      pathname: '/furniture',
    });
  });

  it('merges live Schoolmart projects ahead of fallback projects and filters hidden items', () => {
    const liveProjects: WondergartenProject[] = [
      {
        title: 'Little Stars Academy',
        slug: 'little-stars-academy',
        category: 'Hyderabad',
        description: 'Custom birch classroom interior',
        images: ['/uploads/little-stars.jpg'],
        href: 'https://schoolmart.in/completed-projects/little-stars-academy',
      },
    ];

    const merged = mergeHomepageProjects(liveProjects, DEFAULT_WG_HOME_CONFIG.ageGroupsProjects.projects);
    expect(merged[0].title).toBe('Little Stars Academy');
    expect(merged[0].href).toBe('/completed-projects/little-stars-academy');
    expect(merged).toHaveLength(1);
    expect(mergeHomepageProjects([], [])).toEqual([]);
    expect(mergeHomepageProjects([{ ...liveProjects[0], images: [] }], [])).toEqual([]);

    const hiddenConfig = resolveWgHomeConfig({
      wondergartenHome: {
        solutionCategories: {
          visible: false,
        },
        featuredRooms: {
          items: [
            { id: 'r1', title: 'Visible Room', image: '/images/wondergarten/home/room-wonder.jpg', visible: true },
            { id: 'r2', title: 'Hidden Room', image: '/images/wondergarten/home/room-story.jpg', visible: false },
          ],
        },
      },
    });
    expect(hiddenConfig.solutionCategories.visible).toBe(false);
    expect(hiddenConfig.featuredRooms.items).toHaveLength(1);
    expect(hiddenConfig.featuredRooms.items[0].title).toBe('Visible Room');
  });
});
