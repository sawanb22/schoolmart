import { describe, it, expect, vi } from 'vitest';
import fs from 'fs';
import path from 'path';
import {
  KINDERGARTEN_SEED_CATEGORIES,
  KINDERGARTEN_SEED_PRODUCTS,
  seedKindergartenCatalog,
} from '../../scripts/seed-kindergarten-catalog';
import { sanitizePageData } from '../../src/lib/sanitize';

interface FakeCategory {
  id: number;
  name: string;
  slug: string;
  page: string;
}

interface FakeProduct {
  id: number;
  name: string;
  slug: string;
  sku: string | null;
  description: string | null;
  price: number;
  categoryId: number;
  imageUrl: string | null;
  images: string | null;
  stock: number;
  active: boolean;
  featured: boolean;
}

function createFakePrisma() {
  let nextCategoryId = 1;
  let nextProductId = 1;
  const categories: FakeCategory[] = [];
  const products: FakeProduct[] = [];

  const category = {
    async upsert(args: {
      where: { slug: string };
      update: { name: string; page: string };
      create: { name: string; slug: string; page: string };
    }): Promise<FakeCategory> {
      const existing = categories.find((c) => c.slug === args.where.slug);
      if (existing) {
        existing.name = args.update.name;
        existing.page = args.update.page;
        return { ...existing };
      }
      const created: FakeCategory = {
        id: nextCategoryId++,
        name: args.create.name,
        slug: args.create.slug,
        page: args.create.page,
      };
      categories.push(created);
      return { ...created };
    },
  };

  const product = {
    async upsert(args: {
      where: { slug: string };
      update: {
        name: string;
        sku: string;
        description: string;
        price: number;
        categoryId: number;
        imageUrl: string;
        images: string;
        stock: number;
        active: boolean;
        featured: boolean;
      };
      create: {
        name: string;
        slug: string;
        sku: string;
        description: string;
        price: number;
        categoryId: number;
        imageUrl: string;
        images: string;
        stock: number;
        active: boolean;
        featured: boolean;
      };
    }): Promise<FakeProduct> {
      const existing = products.find((p) => p.slug === args.where.slug);
      const targetSku = existing ? args.update.sku : args.create.sku;
      const skuCollision = products.find(
        (p) => p.sku !== null && p.sku === targetSku && p.slug !== args.where.slug
      );
      if (skuCollision) {
        throw new Error(`Unique constraint failed on sku: ${targetSku}`);
      }

      if (existing) {
        existing.name = args.update.name;
        existing.sku = args.update.sku;
        existing.description = args.update.description;
        existing.price = args.update.price;
        existing.categoryId = args.update.categoryId;
        existing.imageUrl = args.update.imageUrl;
        existing.images = args.update.images;
        existing.stock = args.update.stock;
        existing.active = args.update.active;
        existing.featured = args.update.featured;
        return { ...existing };
      }

      const created: FakeProduct = {
        id: nextProductId++,
        name: args.create.name,
        slug: args.create.slug,
        sku: args.create.sku,
        description: args.create.description,
        price: args.create.price,
        categoryId: args.create.categoryId,
        imageUrl: args.create.imageUrl,
        images: args.create.images,
        stock: args.create.stock,
        active: args.create.active,
        featured: args.create.featured,
      };
      products.push(created);
      return { ...created };
    },

    async findMany(args?: {
      where?: {
        active?: boolean;
        category?: { slug?: string };
      };
    }): Promise<Array<FakeProduct & { category: FakeCategory | null }>> {
      return products
        .filter((item) => {
          if (args?.where?.active !== undefined && item.active !== args.where.active) {
            return false;
          }
          if (args?.where?.category?.slug !== undefined) {
            const cat = categories.find((c) => c.id === item.categoryId);
            if (!cat || cat.slug !== args.where.category.slug) {
              return false;
            }
          }
          return true;
        })
        .map((item) => ({
          ...item,
          category: categories.find((c) => c.id === item.categoryId) ?? null,
        }));
    },
  };

  return {
    categories,
    products,
    category,
    product,
  };
}

describe('kindergarten catalog seed', () => {
  it('idempotently seeds 4 unique furniture categories and all sample products without duplicates across repeated runs', async () => {
    const fakePrisma = createFakePrisma();

    const firstRun = await seedKindergartenCatalog(fakePrisma);
    const secondRun = await seedKindergartenCatalog(fakePrisma);

    expect(firstRun).toEqual({
      categoriesUpserted: 4,
      productsUpserted: KINDERGARTEN_SEED_PRODUCTS.length,
    });
    expect(secondRun).toEqual(firstRun);

    expect(fakePrisma.categories).toHaveLength(4);
    expect(fakePrisma.categories.every((c) => c.page === 'furniture')).toBe(true);
    expect(fakePrisma.categories.map((c) => c.slug).sort()).toEqual([
      'kindergarten-reading-nooks',
      'kindergarten-soft-play',
      'kindergarten-storage',
      'kindergarten-tables-chairs',
    ]);
    expect(new Set(fakePrisma.categories.map((c) => c.slug)).size).toBe(4);
    expect(KINDERGARTEN_SEED_CATEGORIES).toHaveLength(4);

    expect(fakePrisma.products).toHaveLength(KINDERGARTEN_SEED_PRODUCTS.length);
    expect(new Set(fakePrisma.products.map((p) => p.slug)).size).toBe(
      KINDERGARTEN_SEED_PRODUCTS.length
    );
    expect(new Set(fakePrisma.products.map((p) => p.sku)).size).toBe(
      KINDERGARTEN_SEED_PRODUCTS.length
    );
  });

  it('links active seeded products to valid categoryIds queryable by each kindergarten category slug', async () => {
    const fakePrisma = createFakePrisma();
    await seedKindergartenCatalog(fakePrisma);

    const expectedCounts: Record<string, number> = {
      'kindergarten-tables-chairs': 2,
      'kindergarten-storage': 1,
      'kindergarten-reading-nooks': 1,
      'kindergarten-soft-play': 1,
    };

    for (const [slug, expectedCount] of Object.entries(expectedCounts)) {
      const cat = fakePrisma.categories.find((c) => c.slug === slug);
      expect(cat).toBeDefined();

      const items = await fakePrisma.product.findMany({
        where: { active: true, category: { slug } },
      });

      expect(items).toHaveLength(expectedCount);
      for (const item of items) {
        expect(item.active).toBe(true);
        expect(item.categoryId).toBe(cat!.id);
        expect(item.category?.slug).toBe(slug);
        expect(item.price).toBeGreaterThan(0);
        expect(item.stock).toBeGreaterThan(0);
        expect(item.images).toBe(JSON.stringify([item.imageUrl]));
      }
    }
  });

  it('ensures every seeded product imageUrl resolves to an existing file under frontend/public/images/kindergarten/', () => {
    const publicDir = path.resolve(__dirname, '../../../frontend/public');
    const kindergartenImagesDir = path.join(publicDir, 'images', 'kindergarten');

    expect(fs.existsSync(kindergartenImagesDir)).toBe(true);
    expect(KINDERGARTEN_SEED_PRODUCTS.length).toBeGreaterThanOrEqual(5);

    for (const product of KINDERGARTEN_SEED_PRODUCTS) {
      expect(product.imageUrl.startsWith('/images/kindergarten/')).toBe(true);
      const relativeAssetPath = product.imageUrl.replace(/^\/+/, '');
      const fullPath = path.join(publicDir, relativeAssetPath);
      expect(fs.existsSync(fullPath)).toBe(true);
    }
  });

  it('preserves a complete kindergartenLayout payload through sanitizePageData', () => {
    const pageData = {
      kindergartenLayout: {
        hero: {
          eyebrow: 'Kindergarten Solutions',
          headlineLine1: 'Play. Learn.',
          headlineAccentWord: 'Grow',
          subtitle: 'Thoughtfully designed kindergarten spaces.',
          ctaLabel: 'Explore Our Solutions',
          ctaHref: '#products',
          image: '/images/kindergarten/hero-child.jpg',
        },
        productsSection: {
          eyebrow: 'Our Products',
          title: 'Everything your Kindergarten needs',
          subtitle: 'Child-friendly furniture and learning solutions.',
          viewAllLabel: 'View All Products',
          viewAllHref: '/furniture',
          categories: [
            {
              id: 'tables-chairs',
              title: 'Tables & Chairs',
              image: '/images/kindergarten/product-tables-chairs.jpg',
              categorySlug: 'kindergarten-tables-chairs',
            },
            {
              id: 'storage-solutions',
              title: 'Storage Solutions',
              image: '/images/kindergarten/product-storage.jpg',
              categorySlug: 'kindergarten-storage',
            },
            {
              id: 'reading-nooks',
              title: 'Reading Nooks',
              image: '/images/kindergarten/product-reading-nook.jpg',
              categorySlug: 'kindergarten-reading-nooks',
            },
            {
              id: 'soft-play',
              title: 'Soft Play',
              image: '/images/kindergarten/product-soft-play.svg',
              categorySlug: 'kindergarten-soft-play',
            },
          ],
          brochures: [
            {
              id: 'kg-catalog-2026',
              title: 'Kindergarten Furniture Catalogue 2026',
              fileUrl: '/uploads/kindergarten-catalogue-2026.pdf',
            },
          ],
        },
        projectsSection: {
          eyebrow: 'Our Projects',
          title: "Spaces we've brought to life",
          subtitle: 'Inspiring kindergarten interiors across India.',
          ctaLabel: 'View All Projects',
          ctaHref: '/request-quote',
          items: [
            {
              id: 'little-explorers',
              name: 'Little Explorers',
              city: 'Bengaluru',
              image: '/images/kindergarten/project-little-explorers.jpg',
              href: '/completed-projects/little-explorers',
              summary: 'Turnkey early years campus.',
            },
          ],
        },
        zonesSection: {
          eyebrow: 'Design by Zones',
          title: 'Create spaces for every stage',
          subtitle: 'Thoughtfully designed learning zones.',
          ctaLabel: 'Explore Zones',
          ctaHref: '/furniture',
          items: [
            {
              id: 'active-play',
              title: 'Active Play',
              icon: 'play',
              image: '/images/kindergarten/zone-active-play.jpg',
              href: '/furniture',
              highlights: ['Gross-motor climbing frames', 'Impact-cushioned flooring'],
            },
          ],
        },
        processSection: {
          eyebrow: 'Our Process',
          title: 'From ideas to inspiring spaces',
          subtitle: 'A seamless journey, from concept to completion.',
          ctaLabel: 'Know More',
          ctaHref: '/contact-us',
          image: '/images/kindergarten/process-classroom.jpg',
          steps: [
            {
              id: 'plan',
              label: 'Plan',
              tone: 'plan',
              description: 'We map your floor plan and classroom flow.',
            },
          ],
        },
        testimonialsSection: {
          eyebrow: 'What Our Clients Say',
          title: 'Trusted by 1000+ Schools',
          items: [
            {
              id: 'priya-sharma',
              quote: 'Schoolmart helped us create a warm, inspiring space.',
              author: 'Mrs. Priya Sharma',
              role: 'Founder, Little Explorers Preschool',
              avatar: '/images/kindergarten/testimonial-founder.jpg',
              initials: 'PS',
            },
          ],
        },
        bottomCta: {
          title: 'Let’s build a happier kindergarten together!',
          subtitle: 'Get a free consultation for your school project.',
          buttonLabel: 'Contact Us',
          buttonHref: '/contact-us',
          image: '/images/kindergarten/cta-chair.jpg',
        },
      },
    };

    const sanitized = sanitizePageData(pageData);
    expect(sanitized).toEqual(pageData);
  });

  it('imports seed module cleanly without triggering dotenv or prisma initialization side effects', async () => {
    vi.resetModules();
    const dotenvSpy = vi.fn();
    const prismaFactorySpy = vi.fn();

    vi.doMock('dotenv/config', () => {
      dotenvSpy();
      return {};
    });
    vi.doMock('../../src/lib/prisma', () => {
      prismaFactorySpy();
      return {
        default: {
          $disconnect: vi.fn(),
        },
      };
    });

    try {
      const mod = await import('../../scripts/seed-kindergarten-catalog');
      expect(typeof mod.seedKindergartenCatalog).toBe('function');
      expect(typeof mod.main).toBe('function');
      expect(dotenvSpy).not.toHaveBeenCalled();
      expect(prismaFactorySpy).not.toHaveBeenCalled();
    } finally {
      vi.doUnmock('dotenv/config');
      vi.doUnmock('../../src/lib/prisma');
      vi.resetModules();
    }
  });
});
