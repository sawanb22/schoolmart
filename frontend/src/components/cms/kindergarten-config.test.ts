import { describe, it, expect } from 'vitest';
import {
  DEFAULT_KINDERGARTEN_CONFIG,
  resolveKindergartenConfig,
} from './kindergarten-config';

describe('resolveKindergartenConfig', () => {
  it('ignores legacy flat article keys when kindergartenLayout is missing', () => {
    const legacyPageData = {
      articleLayout: 'illustrated',
      heroTitle: 'KINDERGARTEN DESIGN',
      heroSubtitle: 'Legacy flat subtitle that must not overwrite defaults',
      heroImage: '/uploads/legacy-hero.png',
      heroButtonLabel: 'Legacy Button',
      heroButtonHref: '/legacy-link',
      bodyHeading: 'Legacy Heading',
      body: '<p>Legacy article body content</p>',
      ctaTitle: 'Legacy CTA Title',
      ctaSubtitle: 'Legacy CTA Subtitle',
      ctaButtonLabel: 'Legacy CTA Button',
      ctaHref: '/legacy-cta',
    };

    const resolved = resolveKindergartenConfig(legacyPageData);

    expect(resolved).toEqual(DEFAULT_KINDERGARTEN_CONFIG);
    expect(resolved.hero.headlineLine1).toBe('Play. Learn.');
    expect(resolved.hero.headlineAccentWord).toBe('Grow');
    expect(resolved.hero.eyebrow).toBe('Kindergarten Solutions');
    expect(resolved.hero.image).toBe('/images/kindergarten/hero-child.jpg');
    expect(resolved.bottomCta.title).toBe('Let’s build a happier kindergarten together!');
    expect(resolveKindergartenConfig(null)).toEqual(DEFAULT_KINDERGARTEN_CONFIG);
    expect(resolveKindergartenConfig(undefined)).toEqual(DEFAULT_KINDERGARTEN_CONFIG);
  });

  it('merges partial kindergartenLayout overrides while preserving untouched defaults', () => {
    const resolved = resolveKindergartenConfig({
      heroTitle: 'KINDERGARTEN DESIGN',
      kindergartenLayout: {
        hero: {
          eyebrow: 'Early Years Studio',
          headlineAccentWord: 'Thrive',
          ctaLabel: '  ',
        },
        productsSection: {
          title: 'Furniture & Play Solutions',
          viewAllHref: '/product-catalog',
        },
        processSection: {
          ctaLabel: 'Book Walkthrough',
        },
        bottomCta: {
          buttonLabel: 'Schedule Consultation',
        },
      },
    });

    expect(resolved.hero.eyebrow).toBe('Early Years Studio');
    expect(resolved.hero.headlineLine1).toBe(DEFAULT_KINDERGARTEN_CONFIG.hero.headlineLine1);
    expect(resolved.hero.headlineAccentWord).toBe('Thrive');
    expect(resolved.hero.subtitle).toBe(DEFAULT_KINDERGARTEN_CONFIG.hero.subtitle);
    expect(resolved.hero.ctaLabel).toBe(DEFAULT_KINDERGARTEN_CONFIG.hero.ctaLabel);
    expect(resolved.hero.image).toBe(DEFAULT_KINDERGARTEN_CONFIG.hero.image);

    expect(resolved.productsSection.title).toBe('Furniture & Play Solutions');
    expect(resolved.productsSection.viewAllHref).toBe('/product-catalog');
    expect(resolved.productsSection.eyebrow).toBe(DEFAULT_KINDERGARTEN_CONFIG.productsSection.eyebrow);
    expect(resolved.productsSection.categories).toEqual(
      DEFAULT_KINDERGARTEN_CONFIG.productsSection.categories
    );

    expect(resolved.projectsSection).toEqual(DEFAULT_KINDERGARTEN_CONFIG.projectsSection);
    expect(resolved.zonesSection).toEqual(DEFAULT_KINDERGARTEN_CONFIG.zonesSection);
    expect(resolved.processSection.ctaLabel).toBe('Book Walkthrough');
    expect(resolved.processSection.steps).toEqual(DEFAULT_KINDERGARTEN_CONFIG.processSection.steps);
    expect(resolved.testimonialsSection).toEqual(DEFAULT_KINDERGARTEN_CONFIG.testimonialsSection);
    expect(resolved.bottomCta.buttonLabel).toBe('Schedule Consultation');
    expect(resolved.bottomCta.title).toBe(DEFAULT_KINDERGARTEN_CONFIG.bottomCta.title);
  });

  it('preserves explicit empty brochures or testimonials and filters malformed items', () => {
    const emptyResolved = resolveKindergartenConfig({
      kindergartenLayout: {
        productsSection: {
          brochures: [],
        },
        testimonialsSection: {
          items: [],
        },
      },
    });

    expect(emptyResolved.productsSection.brochures).toEqual([]);
    expect(emptyResolved.testimonialsSection.items).toEqual([]);

    const filteredResolved = resolveKindergartenConfig({
      kindergartenLayout: {
        productsSection: {
          categories: [
            null,
            { id: 'bad-missing-image', title: 'No Image', categorySlug: 'x' },
            {
              id: 'custom-cat',
              title: 'Art Easels',
              image: '/images/kindergarten/product-tables-chairs.jpg',
              categorySlug: 'kindergarten-art-easels',
            },
          ],
          brochures: [
            'not-an-object',
            { id: 'missing-url', title: 'Empty Brochure', fileUrl: '   ' },
            {
              id: 'kg-2026',
              title: 'Kindergarten Furniture Catalogue 2026',
              fileUrl: '/uploads/kg-catalogue.pdf',
            },
          ],
        },
        projectsSection: {
          items: [
            123,
            { id: 'missing-name', city: 'Mumbai', image: '/x.jpg', summary: 'S' },
            {
              id: 'oakridge',
              name: 'Oakridge Early Years',
              city: 'Bengaluru',
              image: '/images/kindergarten/project-little-explorers.jpg',
              summary: 'Full preschool interior fit-out.',
            },
          ],
        },
        zonesSection: {
          items: [
            { id: 'bad-icon', title: 'Bad Icon', icon: 'unknown', image: '/x.jpg', highlights: [] },
            {
              id: 'sensory',
              title: 'Sensory Corner',
              icon: 'discovery',
              image: '/images/kindergarten/zone-discovery.webp',
              highlights: ['Tactile bins', 42, ''],
            },
          ],
        },
        processSection: {
          steps: [
            { id: 'bad-tone', label: 'Oops', tone: 'ship', description: 'Invalid tone' },
            {
              id: 'plan-step',
              label: 'Plan',
              tone: 'plan',
              description: 'Custom planning step',
            },
          ],
        },
        testimonialsSection: {
          items: [
            null,
            { quote: '', author: 'Empty Quote' },
            {
              id: 't-valid',
              quote: 'Warm and safe furniture for our toddlers.',
              author: 'Dr. Meera Iyer',
              role: 'Director, Sunbeam Preschool',
              initials: 'MI',
            },
          ],
        },
      },
    });

    expect(filteredResolved.productsSection.categories).toEqual([
      {
        id: 'custom-cat',
        title: 'Art Easels',
        image: '/images/kindergarten/product-tables-chairs.jpg',
        categorySlug: 'kindergarten-art-easels',
      },
    ]);
    expect(filteredResolved.productsSection.brochures).toEqual([
      {
        id: 'kg-2026',
        title: 'Kindergarten Furniture Catalogue 2026',
        fileUrl: '/uploads/kg-catalogue.pdf',
      },
    ]);
    expect(filteredResolved.projectsSection.items).toEqual([
      {
        id: 'oakridge',
        name: 'Oakridge Early Years',
        city: 'Bengaluru',
        image: '/images/kindergarten/project-little-explorers.jpg',
        summary: 'Full preschool interior fit-out.',
      },
    ]);
    expect(filteredResolved.zonesSection.items).toEqual([
      {
        id: 'sensory',
        title: 'Sensory Corner',
        icon: 'discovery',
        image: '/images/kindergarten/zone-discovery.webp',
        highlights: ['Tactile bins'],
      },
    ]);
    expect(filteredResolved.processSection.steps).toEqual([
      {
        id: 'plan-step',
        label: 'Plan',
        tone: 'plan',
        description: 'Custom planning step',
      },
    ]);
    expect(filteredResolved.testimonialsSection.items).toEqual([
      {
        id: 't-valid',
        quote: 'Warm and safe furniture for our toddlers.',
        author: 'Dr. Meera Iyer',
        role: 'Director, Sunbeam Preschool',
        initials: 'MI',
      },
    ]);
  });

  it('falls back safely when kindergartenLayout or nested sections are non-objects', () => {
    expect(resolveKindergartenConfig({ kindergartenLayout: null })).toEqual(
      DEFAULT_KINDERGARTEN_CONFIG
    );
    expect(resolveKindergartenConfig({ kindergartenLayout: 'invalid' })).toEqual(
      DEFAULT_KINDERGARTEN_CONFIG
    );
    expect(resolveKindergartenConfig({ kindergartenLayout: ['array'] })).toEqual(
      DEFAULT_KINDERGARTEN_CONFIG
    );
    expect(
      resolveKindergartenConfig({
        kindergartenLayout: {
          hero: ['not-an-object'],
          productsSection: 'invalid',
          projectsSection: null,
          zonesSection: 42,
          processSection: false,
          testimonialsSection: 'bad',
          bottomCta: [],
        },
      })
    ).toEqual(DEFAULT_KINDERGARTEN_CONFIG);
  });

  it('points all default images to /images/kindergarten/ approved assets', () => {
    const assetUrls = [
      DEFAULT_KINDERGARTEN_CONFIG.hero.image,
      ...DEFAULT_KINDERGARTEN_CONFIG.productsSection.categories.map((c) => c.image),
      ...DEFAULT_KINDERGARTEN_CONFIG.projectsSection.items.map((p) => p.image),
      ...DEFAULT_KINDERGARTEN_CONFIG.zonesSection.items.map((z) => z.image),
      DEFAULT_KINDERGARTEN_CONFIG.processSection.image,
      ...DEFAULT_KINDERGARTEN_CONFIG.testimonialsSection.items
        .map((t) => t.avatar)
        .filter((v): v is string => Boolean(v)),
      DEFAULT_KINDERGARTEN_CONFIG.bottomCta.image,
    ];

    for (const url of assetUrls) {
      expect(url.startsWith('/images/kindergarten/')).toBe(true);
      expect(url.includes('kindergarten-preview')).toBe(false);
    }
  });

  it('omits href on default projectsSection items while preserving explicit admin href overrides', () => {
    expect(DEFAULT_KINDERGARTEN_CONFIG.projectsSection.items).toHaveLength(4);
    for (const project of DEFAULT_KINDERGARTEN_CONFIG.projectsSection.items) {
      expect(project.href).toBeUndefined();
      expect(project.summary.trim().length).toBeGreaterThan(0);
    }

    const defaultResolved = resolveKindergartenConfig({});
    for (const project of defaultResolved.projectsSection.items) {
      expect(project.href).toBeUndefined();
    }

    const customResolved = resolveKindergartenConfig({
      kindergartenLayout: {
        projectsSection: {
          items: [
            {
              id: 'custom-campus',
              name: 'Custom Campus',
              city: 'Jaipur',
              image: '/images/kindergarten/project-little-explorers.jpg',
              href: '/completed-projects/custom',
              summary: 'Custom campus summary.',
            },
          ],
        },
      },
    });
    expect(customResolved.projectsSection.items[0].href).toBe('/completed-projects/custom');
  });

  it('provides all 5 Section E.1 Design & Planning pillars by default, supports custom pillar overrides, and blocks /p/ hrefs', () => {
    expect(DEFAULT_KINDERGARTEN_CONFIG.planningSection.visible).toBe(true);
    expect(
      DEFAULT_KINDERGARTEN_CONFIG.planningSection.pillars.map((p) => p.title)
    ).toEqual([
      'Design Philosophy',
      'Curriculum Approaches',
      'Classroom Layouts',
      'Floor Plans',
      '3D Visualisation',
    ]);

    const resolved = resolveKindergartenConfig({
      kindergartenLayout: {
        planningSection: {
          visible: false,
          eyebrow: 'Studio Architecture',
          title: 'Early Years Spatial Planning',
          pillars: [
            null,
            { title: 'Missing summary' },
            {
              id: 'custom-plans',
              anchorId: 'Floor Plans Studio',
              title: 'Bespoke Floor Plans',
              summary: 'Custom 1:50 plans for multi-floor preschools.',
              visualKey: 'floor-plans',
              ctaLabel: 'Request Plans',
              ctaHref: '/p/legacy-plans',
              highlights: ['1:50 scaling', 99, ''],
              metrics: ['1:50 CAD'],
            },
          ],
        },
      },
    });

    expect(resolved.planningSection.visible).toBe(false);
    expect(resolved.planningSection.eyebrow).toBe('Studio Architecture');
    expect(resolved.planningSection.title).toBe('Early Years Spatial Planning');
    expect(resolved.planningSection.pillars).toHaveLength(1);
    expect(resolved.planningSection.pillars[0]).toMatchObject({
      id: 'custom-plans',
      anchorId: 'floor-plans-studio',
      title: 'Bespoke Floor Plans',
      visualKey: 'floor-plans',
      highlights: ['1:50 scaling'],
      metrics: ['1:50 CAD'],
    });
    expect(resolved.planningSection.pillars[0].ctaHref).not.toContain('/p/');
  });
});
