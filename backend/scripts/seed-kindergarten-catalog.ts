import type { PrismaClient } from '@prisma/client';

export interface SeedCategoryInput {
  name: string;
  slug: string;
  page: string;
}

export interface SeedProductInput {
  name: string;
  slug: string;
  sku: string;
  categorySlug: string;
  description: string;
  price: number;
  imageUrl: string;
  stock: number;
  featured?: boolean;
}

export interface PrismaLike {
  category: {
    upsert: (args: {
      where: { slug: string };
      update: { name: string; page: string };
      create: { name: string; slug: string; page: string };
    }) => Promise<{ id: number; name: string; slug: string; page: string }>;
  };
  product: {
    upsert: (args: {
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
    }) => Promise<{ id: number; slug: string; categoryId: number }>;
  };
}

export const KINDERGARTEN_SEED_CATEGORIES: SeedCategoryInput[] = [
  {
    name: 'Kindergarten Tables & Chairs',
    slug: 'kindergarten-tables-chairs',
    page: 'furniture',
  },
  {
    name: 'Kindergarten Storage Solutions',
    slug: 'kindergarten-storage',
    page: 'furniture',
  },
  {
    name: 'Kindergarten Reading Nooks',
    slug: 'kindergarten-reading-nooks',
    page: 'furniture',
  },
  {
    name: 'Kindergarten Soft Play',
    slug: 'kindergarten-soft-play',
    page: 'furniture',
  },
];

export const KINDERGARTEN_SEED_PRODUCTS: SeedProductInput[] = [
  {
    name: 'Round Birch Activity Table & Chair Set',
    slug: 'round-birch-activity-table-chair-set',
    sku: 'SM-KG-TC-001',
    categorySlug: 'kindergarten-tables-chairs',
    description:
      'Child-safe rounded-edge Baltic birch activity table paired with four ergonomic wooden kindergarten chairs, finished in non-toxic matte lacquer.',
    price: 18500,
    imageUrl: '/images/kindergarten/product-tables-chairs.jpg',
    stock: 24,
    featured: true,
  },
  {
    name: 'Classic Beechwood Kindergarten Chair',
    slug: 'classic-beechwood-kindergarten-chair',
    sku: 'SM-KG-TC-002',
    categorySlug: 'kindergarten-tables-chairs',
    description:
      'Stackable solid beechwood classroom chair sized for ages 3–6 with contoured backrest support, anti-tip leg geometry, and floor-friendly glides.',
    price: 3450,
    imageUrl: '/images/kindergarten/cta-chair.jpg',
    stock: 60,
    featured: false,
  },
  {
    name: '3x4 Birch Cubby Storage Unit with Bins',
    slug: 'birch-3x4-cubby-storage-unit-with-bins',
    sku: 'SM-KG-ST-001',
    categorySlug: 'kindergarten-storage',
    description:
      'Low-profile 12-compartment birch plywood classroom cubby organizer with removable BPA-free storage bins for independent child access.',
    price: 22900,
    imageUrl: '/images/kindergarten/product-storage.jpg',
    stock: 18,
    featured: true,
  },
  {
    name: 'Timber House Reading Nook Bench',
    slug: 'timber-house-reading-nook-bench',
    sku: 'SM-KG-RN-001',
    categorySlug: 'kindergarten-reading-nooks',
    description:
      'Cozy timber house-frame classroom reading alcove featuring plush acoustic seating cushions and integrated under-bench book cubbies.',
    price: 34500,
    imageUrl: '/images/kindergarten/product-reading-nook.jpg',
    stock: 10,
    featured: true,
  },
  {
    name: 'Modular Rainbow Soft-Play Arch & Blocks Set',
    slug: 'modular-rainbow-soft-play-arch-blocks-set',
    sku: 'SM-KG-SP-001',
    categorySlug: 'kindergarten-soft-play',
    description:
      'High-density PU foam climb-and-crawl soft-play arch, steps, and mats upholstered in wipe-clean phthalate-free vegan leather.',
    price: 26800,
    imageUrl: '/images/kindergarten/product-soft-play.svg',
    stock: 15,
    featured: true,
  },
];

export async function seedKindergartenCatalog(
  prismaClient: PrismaLike
): Promise<{ categoriesUpserted: number; productsUpserted: number }> {
  const categoryIdsBySlug = new Map<string, number>();
  let categoriesUpserted = 0;

  for (const cat of KINDERGARTEN_SEED_CATEGORIES) {
    const upsertedCategory = await prismaClient.category.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        page: cat.page,
      },
      create: {
        name: cat.name,
        slug: cat.slug,
        page: cat.page,
      },
    });
    categoryIdsBySlug.set(cat.slug, upsertedCategory.id);
    categoriesUpserted += 1;
  }

  let productsUpserted = 0;

  for (const item of KINDERGARTEN_SEED_PRODUCTS) {
    const categoryId = categoryIdsBySlug.get(item.categorySlug);
    if (categoryId === undefined) {
      throw new Error(`Missing seeded category for slug: ${item.categorySlug}`);
    }

    const productPayload = {
      name: item.name,
      sku: item.sku,
      description: item.description,
      price: item.price,
      categoryId,
      imageUrl: item.imageUrl,
      images: JSON.stringify([item.imageUrl]),
      stock: item.stock,
      active: true,
      featured: Boolean(item.featured),
    };

    await prismaClient.product.upsert({
      where: { slug: item.slug },
      update: productPayload,
      create: {
        slug: item.slug,
        ...productPayload,
      },
    });
    productsUpserted += 1;
  }

  return {
    categoriesUpserted,
    productsUpserted,
  };
}

export async function main(client?: PrismaClient): Promise<void> {
  let resolvedClient = client;
  if (!resolvedClient) {
    await import('dotenv/config');
    resolvedClient = (await import('../src/lib/prisma')).default;
  }

  try {
    const result = await seedKindergartenCatalog(resolvedClient);
    console.log(
      `✓ Seeded kindergarten catalog: ${result.categoriesUpserted} categories, ${result.productsUpserted} products`
    );
    process.exitCode = 0;
  } catch (err) {
    console.error('Failed to seed kindergarten catalog:', err);
    process.exitCode = 1;
  } finally {
    await resolvedClient.$disconnect();
  }
}

if (require.main === module) {
  void main();
}
