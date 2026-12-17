import { describe, expect, it } from 'vitest';
import {
  compilePublishedFinderPages,
  recommendSearchPages,
} from '../../src/services/solutions-finder/search-page-suggestions.service';
import type { SolutionCardDto } from '../../src/services/solutions-finder/types/solutions-card.types';

function card(overrides: Partial<SolutionCardDto> = {}): SolutionCardDto {
  return {
    id: 1,
    cardSlug: 'card-1',
    targetSlug: 'wondergarten-page-complete-setup/play-checklist',
    sectionAnchor: null,
    categorySlug: 'furniture',
    subcategorySlug: 'Classroom Furniture',
    secondaryCategorySlugs: [],
    title: 'Nursery Chairs Checklist',
    summary: 'Plan nursery chairs and classroom tables with a clear checklist.',
    inclusions: ['Seating layout', 'Delivery plan', 'Installation check'],
    badge: 'Campus Solution',
    imageUrl: '/images/checklist.jpg',
    keywords: ['nursery', 'chairs', 'tables'],
    institutionTypes: ['all'],
    relatedCardSlugs: [],
    priority: 50,
    active: true,
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  };
}

const pages = [
  {
    slug: 'wondergarten-furniture',
    title: 'Kindergarten Chairs & Furniture',
    published: true,
    template: null,
    pageData: {
      heroTitle: 'Kindergarten Chairs & Furniture',
      heroSubtitle: 'Wooden chairs, nursery seating and classroom tables.',
      cards: [{ title: 'Nursery Seating Guide', slug: 'nursery-seating-guide' }],
    },
  },
  {
    slug: 'wondergarten-page-complete-setup',
    title: 'Complete Furniture Setup',
    published: true,
    template: null,
    pageData: {
      heroTitle: 'Complete Furniture Setup',
      heroSubtitle: 'A coordinated nursery and classroom plan covering chairs and tables.',
      cards: [
        { title: 'Play Checklist', slug: 'play-checklist' },
        { title: 'Draft Checklist', slug: 'draft-checklist', published: false },
      ],
    },
  },
  {
    slug: 'wondergarten-wonder-room',
    title: 'Wonder Room',
    published: true,
    template: null,
    pageData: { heroTitle: 'Wonder Room', heroSubtitle: 'Nursery learning space with wooden chairs.' },
  },
  {
    slug: 'wondergarten-page-learning-spaces',
    title: 'Learning Spaces',
    published: true,
    template: null,
    pageData: { heroTitle: 'Furniture & Learning Spaces', heroSubtitle: 'Signature rooms for early years.' },
  },
  {
    slug: 'wondergarten-room-story-room',
    title: 'Story Room',
    published: true,
    template: null,
    pageData: { heroTitle: 'Story Room Furniture', heroSubtitle: 'Storytelling nursery room with wooden chairs.' },
  },
  {
    slug: 'wondergarten-page-projects',
    title: 'Projects',
    published: true,
    template: null,
    pageData: {
      heroTitle: 'Furniture Projects',
      heroSubtitle: 'Completed early-years campus projects.',
      wondergartenProjects: { caseStudies: [
        { slug: 'oak', title: 'Oak Campus', published: true, visible: true },
        { slug: 'hidden', title: 'Hidden Campus', published: false },
        { slug: 'private', title: 'Private Campus', published: true, noindex: true },
      ] },
    },
  },
  {
    slug: 'wondergarten-room-secret',
    title: 'Secret Room',
    published: true,
    template: null,
    pageData: { wondergartenLearningSpace: { published: false } },
  },
  {
    slug: 'wondergarten-page-contact',
    title: 'Contact',
    published: true,
    template: null,
    pageData: { heroTitle: 'Contact' },
  },
  {
    slug: 'wondergarten-home',
    title: 'Home',
    published: true,
    template: null,
    pageData: { heroTitle: 'Home' },
  },
  {
    slug: 'labs',
    title: 'Science & Labs',
    published: true,
    template: 'labs',
    pageData: {
      heroTitle: 'Science Labs',
      heroSubtitle: 'Chemistry and physics laboratories with lab benches.',
      cards: [
        { title: 'Chemistry Lab', slug: 'chemistry-lab' },
        { title: 'Hidden Lab', slug: 'hidden-lab', visible: false },
      ],
    },
  },
  {
    slug: 'science-tech-labs',
    title: 'Science & Furniture Labs',
    published: true,
    template: 'science-tech-labs',
    pageData: {
      heroTitle: 'Science & Furniture Labs',
      heroSubtitle: 'Nursery chairs and classroom tables for laboratories.',
      cards: [{ title: 'Chemistry Station', slug: 'chemistry-station' }],
    },
  },
  {
    slug: 'services',
    title: 'Services Article',
    published: true,
    template: 'article',
    pageData: { heroTitle: 'Services' },
  },
  {
    slug: 'find-solutions',
    title: 'Finder',
    published: true,
    pageData: {},
  },
  {
    slug: 'labs-hidden',
    title: 'Hidden Labs',
    published: true,
    pageData: { seo: { noindex: true } },
  },
  {
    slug: 'draft-labs',
    title: 'Draft Labs',
    published: true,
    pageData: {},
  },
  {
    slug: 'unpublished-page',
    title: 'Unpublished',
    published: false,
    pageData: {},
  },
  {
    slug: '../bad',
    title: 'Bad',
    published: true,
    pageData: {},
  },
];

describe('published finder pages', () => {
  it('isolates sites and maps nested rooms, custom pages and article paths', () => {
    const wondergarten = compilePublishedFinderPages('wondergarten', pages);
    const main = compilePublishedFinderPages('main', pages);

    expect(wondergarten.find(page => page.slug === 'wondergarten-wonder-room')?.targetUrl)
      .toBe('/learning-spaces/wonder-room');
    expect(wondergarten.find(page => page.slug === 'wondergarten-furniture')?.targetUrl).toBe('/furniture');
    expect(wondergarten.find(page => page.slug === 'wondergarten-page-complete-setup')?.targetUrl).toBe('/complete-setup');
    expect([...wondergarten.find(page => page.slug === 'wondergarten-page-complete-setup')!.detailSlugs]).toEqual([]);
    expect([...wondergarten.find(page => page.slug === 'wondergarten-page-learning-spaces')!.detailSlugs].sort())
      .toEqual(['story-room', 'wonder-room']);
    expect([...wondergarten.find(page => page.slug === 'wondergarten-page-projects')!.detailSlugs]).toEqual(['oak']);
    expect(wondergarten.map(page => page.targetUrl)).toEqual(
      expect.arrayContaining(['/learning-spaces/story-room', '/learning-spaces/wonder-room', '/projects']),
    );
    expect(wondergarten.map(page => page.slug)).not.toContain('wondergarten-room-secret');
    expect(wondergarten.map(page => page.slug)).not.toContain('labs');
    expect(wondergarten.map(page => page.slug)).not.toContain('services');
    expect(wondergarten.map(page => page.targetUrl)).not.toContain('/contact');
    expect(wondergarten.map(page => page.targetUrl)).not.toContain('/');

    expect(main.find(page => page.slug === 'labs')?.targetUrl).toBe('/labs');
    expect(main.find(page => page.slug === 'services')?.targetUrl).toBe('/articles/services');
    expect(main.map(page => page.slug)).not.toContain('wondergarten-furniture');
    expect(main.map(page => page.slug)).not.toContain('wondergarten-wonder-room');
    expect(main.map(page => page.slug)).not.toContain('labs-hidden');
    expect(main.map(page => page.slug)).not.toContain('draft-labs');
    expect(main.map(page => page.slug)).not.toContain('unpublished-page');
    expect(main.map(page => page.slug)).not.toContain('../bad');
    const labs = main.find(page => page.slug === 'labs')!;
    expect([...labs.detailSlugs]).toEqual(['chemistry-lab']);
    expect(labs.summary).toContain('laboratories');
  });

  it('recommends visible planning pages and nested card links without duplicates', () => {
    const wonderPages = compilePublishedFinderPages('wondergarten', pages);
    const mainCards = [
      card({ cardSlug: 'wonder-checklist' }),
      card({ cardSlug: 'main-only', targetSlug: 'labs/chemistry-lab', title: 'Chemistry Lab' }),
    ];
    const result = recommendSearchPages(
      {
        query: '20 chairs for nursery',
        category: 'furniture',
        placement: 'primary',
        curated: [],
      },
      mainCards,
      wonderPages,
    );

    expect(result.planningSolutions.length).toBeLessThanOrEqual(3);
    expect(result.planningSolutions[0]).toMatchObject({
      cardSlug: 'wonder-checklist',
      targetUrl: '/complete-setup',
    });
    expect(result.verticalPages.map(page => page.targetUrl)).toContain('/furniture');
    expect(result.verticalPages.every(page => page.targetUrl.startsWith('/'))).toBe(true);
    expect(result.planningSolutions.every(item => !item.targetUrl.includes('/p/'))).toBe(true);
    const targets = [
      ...result.planningSolutions.map(item => item.targetUrl),
      ...result.verticalPages.map(page => page.targetUrl),
    ];
    expect(new Set(targets).size).toBe(targets.length);
    expect(result.planningSolutions.some(item => item.targetUrl.startsWith('/labs'))).toBe(false);
  });

  it('routes unsupported Wondergarten details to published parents and omits unsafe paths', () => {
    const wonderPages = compilePublishedFinderPages('wondergarten', pages);
    const badCards = [
      card({ cardSlug: 'hidden-child', targetSlug: 'wondergarten-page-complete-setup/draft-checklist' }),
      card({ cardSlug: 'secret-page', targetSlug: 'wondergarten-page-secret/x' }),
      card({ cardSlug: 'unsafe', targetSlug: '../evil' }),
      card({ cardSlug: 'p-prefix', targetSlug: 'p/legacy' }),
    ];
    const result = recommendSearchPages(
      {
        query: '20 chairs for nursery',
        category: 'furniture',
        placement: 'primary',
        curated: [],
      },
      badCards,
      wonderPages,
    );
    expect(result.planningSolutions.map(item => item.targetUrl)).toEqual(['/complete-setup']);
    expect(result.verticalPages.map(page => page.targetUrl)).not.toContain('/secret');
  });

  it('keeps published nested rooms, projects and Schoolmart detail routes', () => {
    const wonderPages = compilePublishedFinderPages('wondergarten', pages);
    const wonderResult = recommendSearchPages(
      {
        query: '20 chairs for nursery',
        category: 'furniture',
        placement: 'primary',
        curated: [],
      },
      [
        card({ cardSlug: 'room-detail', targetSlug: 'wondergarten-page-learning-spaces/story-room', title: 'Nursery Chairs Story Room' }),
        card({ cardSlug: 'project-detail', targetSlug: 'wondergarten-page-projects/oak', title: 'Nursery Chairs Oak Project' }),
        card({ cardSlug: 'project-hidden', targetSlug: 'wondergarten-page-projects/hidden', title: 'Nursery Chairs Hidden Project' }),
      ],
      wonderPages,
    );
    expect(wonderResult.planningSolutions.map(item => item.targetUrl)).toEqual(expect.arrayContaining([
      '/learning-spaces/story-room', '/projects/oak', '/projects',
    ]));

    const mainPages = compilePublishedFinderPages('main', pages);
    const mainResult = recommendSearchPages(
      {
        query: '20 chairs for nursery',
        category: 'furniture',
        placement: 'primary',
        curated: [],
      },
      [card({ cardSlug: 'main-detail', targetSlug: 'science-tech-labs/chemistry-station', title: 'Nursery Chairs Chemistry Station' })],
      mainPages,
    );
    expect(mainResult.planningSolutions.map(item => item.targetUrl)).toContain('/science-tech-labs/chemistry-station');
  });
});
