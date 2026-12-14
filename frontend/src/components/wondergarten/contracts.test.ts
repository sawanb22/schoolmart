import { describe, expect, it } from 'vitest';
import {
  WG_EDITOR_CONTRACT_REGISTRY,
  WG_FOOTER_EDITOR_SCHEMA,
  deriveWgInitials,
  filterVisibleWgItems,
  isWgSectionVisible,
  normalizeWgHeading,
  normalizeWgLink,
  normalizeWgMedia,
  type BrochureItem,
  type WgBeforeAfterItem,
  type WgBrochureItem,
  type WgCatalogueFilterConfig,
  type WgCatalogueFilterState,
  type WgFeatureItem,
  type WgFieldKind,
  type WgFooterContract,
  type WgHeaderContract,
  type WgHeadingBlock,
  type WgLinkField,
  type WgMediaField,
  type WgPlannerFormContract,
  type WgPlannerInputState,
  type WgProcessStepItem,
  type WgProductSpecContract,
  type WgProjectCaseStudyContract,
  type WgQuoteItem,
  type WgShowcaseItem,
  type WgStepItem,
  type WgTemplateKey,
  type WgTestimonialItem,
} from './index';

describe('Wondergarten CMS contracts & normalizers', () => {
  describe('normalizeWgLink', () => {
    const fallback: WgLinkField = {
      label: 'Explore Solutions',
      href: '/design-planning',
      openInNewTab: false,
      visible: true,
    };

    it('sanitizes unsafe protocols and non-string hrefs with safe fallback', () => {
      expect(
        normalizeWgLink({ label: 'XSS', href: 'javascript:alert(1)' }, fallback)
      ).toEqual({
        label: 'XSS',
        href: '/design-planning',
        openInNewTab: false,
        visible: true,
      });

      expect(
        normalizeWgLink({ label: 'Data URL', href: 'data:text/html,<script>1</script>' }, fallback)
      ).toEqual({
        label: 'Data URL',
        href: '/design-planning',
        openInNewTab: false,
        visible: true,
      });

      expect(
        normalizeWgLink({ label: 'Protocol Relative', href: '//evil.example/phish' }, fallback)
      ).toEqual({
        label: 'Protocol Relative',
        href: '/design-planning',
        openInNewTab: false,
        visible: true,
      });

      expect(normalizeWgLink({ label: 'Bad Type', href: 12345 }, fallback)).toEqual({
        label: 'Bad Type',
        href: '/design-planning',
        openInNewTab: false,
        visible: true,
      });

      expect(normalizeWgLink({ label: 'Unsafe No Fallback', href: 'javascript:void(0)' })).toEqual({
        label: 'Unsafe No Fallback',
        href: '',
      });
    });

    it('preserves valid internal paths, section anchors, external URLs, and visible: false', () => {
      expect(
        normalizeWgLink({
          label: 'Design & Planning',
          href: '/design-planning',
          visible: false,
        })
      ).toEqual({
        label: 'Design & Planning',
        href: '/design-planning',
        visible: false,
      });

      expect(
        normalizeWgLink({
          label: 'Jump to Products',
          href: '#products',
        })
      ).toEqual({
        label: 'Jump to Products',
        href: '#products',
      });

      expect(
        normalizeWgLink({
          label: 'View Catalogue',
          href: 'https://schoolmart.in/catalogue',
          openInNewTab: true,
          visible: true,
        })
      ).toEqual({
        label: 'View Catalogue',
        href: 'https://schoolmart.in/catalogue',
        openInNewTab: true,
        visible: true,
      });

      expect(
        normalizeWgLink(
          {
            label: 'Hidden Unsafe',
            href: 'vbscript:msgbox(1)',
            visible: false,
          },
          fallback
        )
      ).toEqual({
        label: 'Hidden Unsafe',
        href: '/design-planning',
        openInNewTab: false,
        visible: false,
      });
    });

    it('falls back cleanly on non-object input or blank label', () => {
      expect(normalizeWgLink(null, fallback)).toEqual(fallback);
      expect(normalizeWgLink('https://example.com', fallback)).toEqual(fallback);
      expect(normalizeWgLink({ label: '   ', href: '/furniture' }, fallback)).toEqual({
        label: 'Explore Solutions',
        href: '/furniture',
        openInNewTab: false,
        visible: true,
      });
    });
  });

  describe('normalizeWgMedia', () => {
    const fallback: WgMediaField = {
      src: '/images/kindergarten/hero-child.jpg',
      alt: 'Children playing in sunlit classroom',
      width: 1200,
      height: 800,
    };

    it('accepts plain string URLs and full media objects', () => {
      expect(normalizeWgMedia('/uploads/classroom.webp')).toEqual({
        src: '/uploads/classroom.webp',
        alt: '',
      });

      expect(normalizeWgMedia('/uploads/classroom.webp', fallback)).toEqual({
        src: '/uploads/classroom.webp',
        alt: 'Children playing in sunlit classroom',
        width: 1200,
        height: 800,
      });

      expect(
        normalizeWgMedia({
          src: ' https://cdn.schoolmart.in/room.jpg ',
          alt: ' Montessori reading corner ',
          width: 1440,
          height: 960,
        })
      ).toEqual({
        src: 'https://cdn.schoolmart.in/room.jpg',
        alt: 'Montessori reading corner',
        width: 1440,
        height: 960,
      });
    });

    it('falls back safely on empty, malformed, or unsafe sources', () => {
      expect(normalizeWgMedia('', fallback)).toEqual(fallback);
      expect(normalizeWgMedia(null, fallback)).toEqual(fallback);
      expect(normalizeWgMedia(undefined)).toEqual({ src: '', alt: '' });
      expect(normalizeWgMedia({ src: 'javascript:alert(1)', alt: 'Bad' }, fallback)).toEqual({
        src: '/images/kindergarten/hero-child.jpg',
        alt: 'Bad',
        width: 1200,
        height: 800,
      });
      expect(normalizeWgMedia({ src: 'data:text/html,<svg></svg>' }, fallback)).toEqual(fallback);
      expect(
        normalizeWgMedia({ src: 'data:image/svg+xml,<svg></svg>', alt: 'Icon' })
      ).toEqual({
        src: 'data:image/svg+xml,<svg></svg>',
        alt: 'Icon',
      });
      expect(
        normalizeWgMedia({ src: '/images/kindergarten/pattern.svg', alt: '' }, fallback)
      ).toEqual({
        src: '/images/kindergarten/pattern.svg',
        alt: '',
        width: 1200,
        height: 800,
      });
      expect(normalizeWgMedia({ src: 'java\u0000script:alert(1)', alt: 'Ctrl XSS' }, fallback)).toEqual({
        src: '/images/kindergarten/hero-child.jpg',
        alt: 'Ctrl XSS',
        width: 1200,
        height: 800,
      });
      expect(normalizeWgMedia('\u0007javascript:alert(1)')).toEqual({ src: '', alt: '' });
      expect(normalizeWgMedia('data\u0000:text/html,<svg></svg>', fallback)).toEqual(fallback);
    });
  });

  describe('normalizeWgHeading', () => {
    const fallback: WgHeadingBlock = {
      eyebrow: 'Our Products',
      title: 'Everything your Kindergarten needs',
      subtitle: 'Durable and child-friendly furniture.',
      accentWord: 'needs',
    };

    it('merges partial heading overrides while preserving fallback fields', () => {
      expect(
        normalizeWgHeading(
          {
            eyebrow: '  Early Years  ',
            title: 'Play. Learn. Grow',
            subtitle: '',
          },
          fallback
        )
      ).toEqual({
        eyebrow: 'Early Years',
        title: 'Play. Learn. Grow',
        subtitle: 'Durable and child-friendly furniture.',
        accentWord: 'needs',
      });
    });

    it('returns fallback on non-object or empty inputs without inventing undefined keys', () => {
      expect(normalizeWgHeading(null, { title: 'Only Title' })).toEqual({ title: 'Only Title' });
      expect(normalizeWgHeading({}, { title: 'Only Title' })).toEqual({ title: 'Only Title' });
    });
  });

  describe('filterVisibleWgItems & isWgSectionVisible', () => {
    it('filters out items with visible: false while keeping undefined and true', () => {
      const items = [
        { id: '1', label: 'Visible explicit', visible: true },
        { id: '2', label: 'Hidden', visible: false },
        { id: '3', label: 'Visible default' },
      ];
      expect(filterVisibleWgItems(items)).toEqual([
        { id: '1', label: 'Visible explicit', visible: true },
        { id: '3', label: 'Visible default' },
      ]);
      expect(filterVisibleWgItems(null)).toEqual([]);
      expect(filterVisibleWgItems(undefined)).toEqual([]);
    });

    it('evaluates section visibility defaulting to true unless explicitly false', () => {
      expect(isWgSectionVisible({ visible: false })).toBe(false);
      expect(isWgSectionVisible({ visible: true })).toBe(true);
      expect(isWgSectionVisible({})).toBe(true);
      expect(isWgSectionVisible(null)).toBe(true);
      expect(isWgSectionVisible(undefined)).toBe(true);
    });
  });

  describe('deriveWgInitials', () => {
    it('derives clean 2-letter uppercase initials across full names, honorifics, single words, Unicode names, and empty strings', () => {
      expect(deriveWgInitials('Priya Sharma')).toBe('PS');
      expect(deriveWgInitials('Mrs. Priya Sharma')).toBe('PS');
      expect(deriveWgInitials('Dr. Meera Iyer')).toBe('MI');
      expect(deriveWgInitials('Ananya')).toBe('AN');
      expect(deriveWgInitials('A')).toBe('A');
      expect(deriveWgInitials('Élodie Moreau')).toBe('ÉM');
      expect(deriveWgInitials('Dr. Álvaro Núñez')).toBe('ÁN');
      expect(deriveWgInitials('Åsa')).toBe('ÅS');
      expect(deriveWgInitials('张 伟')).toBe('张伟');
      expect(deriveWgInitials('(Élodie) —')).toBe('ÉL');
      expect(deriveWgInitials('... —')).toBe('WG');
      expect(deriveWgInitials('')).toBe('WG');
      expect(deriveWgInitials('   ')).toBe('WG');
    });
  });

  describe('WG_EDITOR_CONTRACT_REGISTRY & template contract compatibility', () => {
    const ALL_TEMPLATE_KEYS: WgTemplateKey[] = [
      'wondergarten-home',
      'design-planning',
      'learning-space',
      'furniture-catalogue',
      'product-detail',
      'project-case-study',
      'kindergarten-planner',
    ];

    const VALID_FIELD_KINDS = new Set<WgFieldKind>([
      'text',
      'textarea',
      'richtext',
      'media',
      'link',
      'boolean',
      'select',
      'document',
      'list',
    ]);

    it('covers all 7 WgTemplateKey entries with non-empty sections and valid field descriptors', () => {
      expect(Object.keys(WG_EDITOR_CONTRACT_REGISTRY).sort()).toEqual(
        [...ALL_TEMPLATE_KEYS].sort()
      );

      for (const templateKey of ALL_TEMPLATE_KEYS) {
        const sections = WG_EDITOR_CONTRACT_REGISTRY[templateKey];
        expect(sections.length).toBeGreaterThan(0);

        const seenSectionIds = new Set<string>();
        for (const section of sections) {
          expect(section.id.trim().length).toBeGreaterThan(0);
          expect(seenSectionIds.has(section.id)).toBe(false);
          seenSectionIds.add(section.id);
          expect(section.title.trim().length).toBeGreaterThan(0);
          expect(typeof section.supportsVisibility).toBe('boolean');
          expect(section.fields.length).toBeGreaterThan(0);

          const seenFieldKeys = new Set<string>();
          for (const field of section.fields) {
            expect(field.key.trim().length).toBeGreaterThan(0);
            expect(seenFieldKeys.has(field.key)).toBe(false);
            seenFieldKeys.add(field.key);
            expect(field.label.trim().length).toBeGreaterThan(0);
            expect(VALID_FIELD_KINDS.has(field.kind)).toBe(true);
          }
        }
      }

      const designProducts = WG_EDITOR_CONTRACT_REGISTRY['design-planning'].find(
        (s) => s.id === 'products'
      );
      expect(designProducts?.fields.find((f) => f.key === 'brochures')?.kind).toBe('list');
    });

    it('reuses T2 item contracts and validates template/site config contracts', () => {
      const feature: WgFeatureItem = {
        id: 'f-1',
        title: 'Active Play',
        icon: 'play',
        tone: 'sky',
        href: '/learning-spaces/active-play',
        visible: true,
      };
      const showcase: WgShowcaseItem = {
        id: 's-1',
        title: 'Little Explorers',
        location: 'Bengaluru',
        image: '/images/kindergarten/project-little-explorers.jpg',
        highlights: ['Reading tree', 'Birch tables'],
      };
      const step: WgProcessStepItem = {
        id: 'step-1',
        label: 'Plan',
        description: 'Map floor plan and age groups.',
        tone: 'plan',
        stepNumber: 1,
      };
      const stepCompatible: WgStepItem = step;

      const beforeAfter: WgBeforeAfterItem = {
        id: 'ba-1',
        label: 'Nursery Room',
        beforeImage: '/images/before.jpg',
        afterImage: '/images/after.jpg',
        caption: '4-week transformation',
      };
      const testimonial: WgTestimonialItem = {
        id: 't-1',
        quote: 'Warm and thoughtful classroom spaces.',
        author: 'Priya Sharma',
        role: 'Founder',
        initials: 'PS',
      };
      const quoteCompatible: WgQuoteItem = testimonial;

      const brochure: WgBrochureItem = {
        id: 'b-1',
        title: 'Early Years Catalogue',
        fileUrl: '/uploads/documents/catalogue.pdf',
      };
      const brochureCompatible: BrochureItem = brochure;

      const filters: WgCatalogueFilterConfig = {
        ageGroups: ['2-3 yrs', '3-5 yrs'],
        productTypes: ['Tables', 'Chairs'],
        materials: ['Birch', 'Soft Foam'],
        rooms: ['Reading Corner'],
        learningPurposes: ['Gross Motor'],
      };
      const filterState: WgCatalogueFilterState = filters;

      const productSpec: WgProductSpecContract = {
        code: 'WG-TBL-01',
        dimensions: '120 x 60 x 52 cm',
        material: 'FSC Birch Plywood',
        ageGroup: '3-5 yrs',
        colorOptions: [{ name: 'Natural Birch', hex: '#e5c89b' }],
        gallery: [{ src: '/images/table.jpg', alt: 'Birch activity table' }],
      };

      const caseStudy: WgProjectCaseStudyContract = {
        title: 'Little Explorers Campus',
        schoolName: 'Little Explorers Preschool',
        location: 'Bengaluru',
        brief: 'Design a calm early-years campus.',
        concept: 'Biophilic birch & pastel learning zones.',
        scopeOfWork: ['Layout planning', 'Custom furniture', 'Installation'],
        heroImage: { src: '/images/hero.jpg', alt: 'Campus atrium' },
        cta: { label: 'Plan a similar school', href: '/kindergarten-planner' },
      };

      const plannerForm: WgPlannerFormContract = {
        projectTypeOptions: ['New Preschool', 'Classroom Upgrade'],
        capacityOptions: ['Up to 50', '50-150'],
        floorAreaOptions: ['1,500 - 3,000 sq ft'],
        classroomCountOptions: ['3-5 classrooms'],
        requiredRoomOptions: ['Active Play', 'Reading Corner'],
        budgetRangeOptions: ['₹10L - ₹25L'],
        submitLabel: 'Generate Layout Brief',
      };
      const plannerInput: WgPlannerInputState = {
        projectType: 'New Preschool',
        studentCapacity: '50-150',
        floorArea: '1,500 - 3,000 sq ft',
        classroomCount: '3-5 classrooms',
        requiredRooms: ['Active Play'],
        budgetRange: '₹10L - ₹25L',
      };

      const header: WgHeaderContract = {
        primaryItems: [
          {
            id: 'design',
            label: 'Design & Planning',
            href: '/design-planning',
            items: [{ label: 'Our Process', href: '/design-planning#process' }],
          },
        ],
        searchPlaceholder: 'Search kindergarten furniture & rooms...',
        cta: { label: 'Get a Quote', href: '/kindergarten-planner' },
      };

      const footer: WgFooterContract = {
        groups: header.primaryItems,
        contacts: [{ id: 'email', label: 'Email', value: 'hello@schoolmart.in', href: 'mailto:hello@schoolmart.in' }],
        schoolmartReturnLink: { label: 'Visit Schoolmart Main Store', href: 'https://schoolmart.in' },
        legalLinks: [{ label: 'Privacy Policy', href: '/privacy-policy' }],
      };

      expect(feature.id).toBe('f-1');
      expect(showcase.id).toBe('s-1');
      expect(stepCompatible.id).toBe('step-1');
      expect(beforeAfter.id).toBe('ba-1');
      expect(quoteCompatible.initials).toBe('PS');
      expect(brochureCompatible.id).toBe('b-1');
      expect(filterState.ageGroups).toHaveLength(2);
      expect(productSpec.code).toBe('WG-TBL-01');
      expect(caseStudy.scopeOfWork).toHaveLength(3);
      expect(plannerForm.submitLabel).toBe('Generate Layout Brief');
      expect(plannerInput.requiredRooms).toEqual(['Active Play']);
      expect(footer.schoolmartReturnLink.href).toBe('https://schoolmart.in');
      expect(WG_FOOTER_EDITOR_SCHEMA.map((s) => s.id)).toEqual([
        'groups',
        'contacts',
        'schoolmartReturnLink',
        'legalLinks',
      ]);
    });
  });
});
