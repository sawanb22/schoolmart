import { describe, expect, it, vi } from 'vitest';
import {
  parseCatalogSearchRequest,
  recommendCatalogProducts,
  type FindCatalogProducts,
} from '../../src/services/solutions-finder/catalog-recommendations.service';

interface FakeProduct {
  id: number;
  name: string;
  slug: string;
  sku: string | null;
  imageUrl: string | null;
  description: string | null;
  specifications: string | null;
  price: number;
  active: boolean;
  category: { name: string; slug: string; page: string };
}

function product(id: number, overrides: Partial<FakeProduct> = {}): FakeProduct {
  return {
    id,
    name: 'Classic Beechwood Kindergarten Chair',
    slug: `classic-beechwood-kindergarten-chair-${id}`,
    sku: `SM-KG-${id}`,
    imageUrl: '/images/kindergarten/cta-chair.jpg',
    description: 'Stackable solid beechwood classroom chair with wooden contoured backrest.',
    specifications: null,
    price: 3450,
    active: true,
    category: { name: 'Kindergarten Tables & Chairs', slug: 'kindergarten-tables-chairs', page: 'furniture' },
    ...overrides,
  };
}

function queryContains(args: any, productRow: FakeProduct): boolean {
  const or = args?.where?.OR;
  if (!Array.isArray(or)) return true;
  const terms: string[] = [];
  const visit = (node: any) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) { node.forEach(visit); return; }
    const contains = node.contains;
    if (typeof contains === 'string') terms.push(contains.toLowerCase());
    Object.values(node).forEach(visit);
  };
  visit(or);
  if (terms.length === 0) return true;
  const haystack = `${productRow.name} ${productRow.slug} ${productRow.sku || ''} ${productRow.description || ''} ${productRow.category.name} ${productRow.category.slug}`.toLowerCase();
  return terms.some(term => haystack.includes(term));
}

function makeFinder(rows: FakeProduct[]): FindCatalogProducts {
  return vi.fn(async (args: any) => {
    let result = rows.filter(row => {
      if (args.where.active === true && !row.active) return false;
      if (args.where.category?.page && row.category.page !== args.where.category.page) return false;
      if (typeof args.where.id?.gt === 'number' && row.id <= args.where.id.gt) return false;
      return queryContains(args, row);
    });
    result = result.sort((a, b) => a.id - b.id).slice(0, args.take);
    return result as any;
  }) as unknown as FindCatalogProducts;
}

describe('catalog intent parsing', () => {
  it('understands quantity, setting, attributes and exclusions', () => {
    const parsed = parseCatalogSearchRequest('30 wooden chairs for nursery without plastic');
    expect(parsed.quantity).toBe(30);
    expect(parsed.targets).toHaveLength(1);
    expect(parsed.targets[0]).toMatchObject({ head: 'chair', terms: expect.arrayContaining(['wooden', 'chair']), spaces: expect.arrayContaining(['nursery']) });
    expect(parsed.excluded.flat()).toContain('plastic');
    expect(parsed.project).toBe(false);
  });

  it('separates capacity from requested quantity', () => {
    const parsed = parseCatalogSearchRequest('20 chairs for 30 students');
    expect(parsed.quantity).toBe(20);
    expect(parsed.capacity).toBe(30);
  });
});

describe('catalog recommendations', () => {
  const rows = [
    product(1, { name: 'Classic Beechwood Kindergarten Chair' }),
    product(2, { name: 'Round Birch Activity Table & Chair Set', slug: 'round-birch-activity-table-chair-set', description: 'Baltic birch activity table with four wooden kindergarten chairs.' }),
    product(3, { name: 'Plastic Stack Chair', slug: 'plastic-stack-chair', description: 'Moulded plastic chair for classrooms.', specifications: '{"material":"plastic"}' }),
    product(4, { name: 'Kindergarten Activity Table', slug: 'kindergarten-activity-table', description: 'Standalone wooden activity table.', category: { name: 'Kindergarten Tables & Chairs', slug: 'kindergarten-tables-chairs', page: 'furniture' } }),
    product(5, { name: 'Inactive Chair', slug: 'inactive-chair', active: false }),
    product(6, { name: 'Demo Product', slug: 'demo-product' }),
    product(7, { name: 'Bad Slug Chair', slug: '../bad', active: true }),
    product(8, { name: 'Negative Price Chair', slug: 'negative-price-chair', price: -1 }),
    product(9, { name: 'Lab Chair', slug: 'lab-chair', category: { name: 'Lab Equipment', slug: 'labs', page: 'labs' } }),
  ];

  it('returns grounded direct matches with reasons, quantity and no invented inventory', async () => {
    const result = await recommendCatalogProducts('20 chairs for nursery', makeFinder(rows), [], { site: 'wondergarten' });
    expect(result.status).toBe('ready');
    expect(result.requestedQuantity).toBe(20);
    expect(result.requestedCapacity).toBeNull();
    expect(result.placement).toBe('primary');
    expect(result.matches.map(match => match.slug)).toEqual([
      'classic-beechwood-kindergarten-chair-1',
      'round-birch-activity-table-chair-set',
      'plastic-stack-chair',
    ]);
    for (const match of result.matches) {
      expect(match).toMatchObject({
        id: expect.any(Number),
        name: expect.any(String),
        slug: expect.stringMatching(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
        price: expect.any(Number),
        reason: expect.any(String),
      });
      expect(match.price).toBeGreaterThan(0);
      expect(match.imageUrl).toBe('/images/kindergarten/cta-chair.jpg');
    }
    expect(result.matches.find(match => match.slug === 'plastic-stack-chair')?.price).toBe(3450);
    expect(result.totalMatches).toBe(3);
    expect(result.related.map(match => match.slug)).toContain('kindergarten-activity-table');
    expect(result.related.find(match => match.slug === 'kindergarten-activity-table')?.reason)
      .toMatch(/^Optional work surface/);
    // Excluded inactive, placeholder, invalid slug, invalid price and other-site supply at once.
    const allSlugs = [...result.matches, ...result.related].map(match => match.slug);
    expect(allSlugs).not.toContain('inactive-chair');
    expect(allSlugs).not.toContain('demo-product');
    expect(allSlugs).not.toContain('../bad');
    expect(allSlugs).not.toContain('negative-price-chair');
    expect(allSlugs).not.toContain('lab-chair');
  });

  it('filters explicit attributes and exclusions against grounded catalog details', async () => {
    const woodenOnly = await recommendCatalogProducts('30 wooden chairs for nursery', makeFinder(rows), [], { site: 'wondergarten' });
    expect(woodenOnly.requestedQuantity).toBe(30);
    expect(woodenOnly.matches.map(match => match.slug)).toEqual([
      'classic-beechwood-kindergarten-chair-1',
      'round-birch-activity-table-chair-set',
    ]);
    const withoutWood = await recommendCatalogProducts('chairs without wooden', makeFinder(rows), [], { site: 'wondergarten' });
    expect(withoutWood.matches.map(match => match.slug)).toEqual(['plastic-stack-chair']);
  });

  it('validates product visibility, active state, slug and price even if lookup returns unsafe records', async () => {
    const naiveRows = [rows[4], rows[6], rows[7], rows[8], rows[0], rows[2]];
    const find = vi.fn(async () => naiveRows as any) as unknown as FindCatalogProducts;
    const main = await recommendCatalogProducts('chairs', find, [], { site: 'main' });
    expect(main.matches.map(match => match.slug).sort()).toEqual([
      'classic-beechwood-kindergarten-chair-1',
      'lab-chair',
      'plastic-stack-chair',
    ]);
    const wonder = await recommendCatalogProducts('chairs', find, [], { site: 'wondergarten' });
    expect(wonder.matches.map(match => match.slug).sort()).toEqual([
      'classic-beechwood-kindergarten-chair-1',
      'plastic-stack-chair',
    ]);
    expect(wonder.matches.some(match => match.slug === 'lab-chair')).toBe(false);
  });

  it('passes site scoping into retrieval before ranking', async () => {
    const find = makeFinder(rows);
    await recommendCatalogProducts('chairs', find, [], { site: 'wondergarten' });
    expect((find as any).mock.calls[0][0].where).toMatchObject({
      active: true,
      category: { page: 'furniture' },
    });
  });

  it('pages direct matches at no more than twelve per batch and honors offsets', async () => {
    const many = Array.from({ length: 30 }, (_, index) => product(100 + index, {
      name: `Wooden Chair ${index + 1}`,
      slug: `wooden-chair-${100 + index}`,
      description: 'Wooden nursery chair.',
    }));
    const find = makeFinder(many);
    const first = await recommendCatalogProducts('chairs', find, [], { site: 'main', limit: 50 });
    expect(first.matches).toHaveLength(12);
    expect(first.totalMatches).toBe(30);
    expect(first.hasMore).toBe(true);
    const second = await recommendCatalogProducts('chairs', find, [], { site: 'main', offset: 12, limit: 12 });
    expect(second.matches).toHaveLength(12);
    expect(second.matches[0].id).not.toBe(first.matches[0].id);
    expect(second.hasMore).toBe(true);
    const last = await recommendCatalogProducts('chairs', find, [], { site: 'main', offset: 24, limit: 12 });
    expect(last.matches).toHaveLength(6);
    expect(last.hasMore).toBe(false);
    await expect(recommendCatalogProducts('chairs', find, [], { offset: -1 })).rejects.toThrow(/offset/i);
    await expect(recommendCatalogProducts('chairs', find, [], { limit: 0 })).rejects.toThrow(/batch/i);
  });

  it('offers same-type alternatives without claiming missing features or leaking other sites', async () => {
    const find = makeFinder([
      product(1), product(2, { active: false }),
      product(3, { category: { name: 'Equipment', slug: 'equipment', page: 'labs' } }),
      product(4, { name: 'Chair Cover', slug: 'chair-cover' }),
    ]);
    const reply = await recommendCatalogProducts('purple chairs', find, [], { site: 'wondergarten' });
    expect(reply.matches).toEqual([]);
    expect(reply.related.map(item => item.id)).toEqual([1]);
    expect(reply.related[0].reason).toContain('purple');
  });

  it('keeps quantity and capacity distinct during catalog retrieval', async () => {
    const result = await recommendCatalogProducts('20 chairs for 30 students', makeFinder(rows), [], { site: 'wondergarten' });
    expect(result.requestedQuantity).toBe(20);
    expect(result.requestedCapacity).toBe(30);
    expect(result.matches.length).toBeGreaterThan(0);
  });

  it('explains only unverified attributes and preserves exclusions in same-type alternatives', async () => {
    const find = makeFinder([rows[0], rows[2]]);
    const purpleWooden = await recommendCatalogProducts('purple wooden chairs for nursery', find, [], { site: 'wondergarten' });
    expect(purpleWooden.matches).toEqual([]);
    expect(purpleWooden.related.map(item => item.id)).toEqual([1, 3]);
    expect(purpleWooden.related[0].reason).toContain('purple');
    expect(purpleWooden.related[0].reason).not.toContain('wooden');
    expect(purpleWooden.related[1].reason).toContain('purple');
    expect(purpleWooden.related[1].reason).toContain('wooden');

    const withoutWood = await recommendCatalogProducts('purple chairs without wooden', find, [], { site: 'wondergarten' });
    expect(withoutWood.matches).toEqual([]);
    expect(withoutWood.related.map(item => item.id)).toEqual([3]);
    expect(withoutWood.related[0].reason).toContain('purple');

    const withCapacity = await recommendCatalogProducts('purple chairs for 30 students', makeFinder([product(1)]), [], { site: 'wondergarten' });
    expect(withCapacity.requestedCapacity).toBe(30);
    expect(withCapacity.requestedQuantity).toBeNull();
    expect(withCapacity.related.map(item => item.id)).toEqual([1]);
  });

  it('preserves explicit hard constraints and safety boundaries in alternatives', async () => {
    const find = makeFinder([product(1)]);
    const explicitModifier = await recommendCatalogProducts('purple chairs with armrests', find, [], { site: 'wondergarten' });
    expect(explicitModifier.matches).toEqual([]);
    expect(explicitModifier.related).toEqual([]);

    const auditorium = await recommendCatalogProducts('purple chairs for auditorium', find, [], { site: 'wondergarten' });
    expect(auditorium.matches).toEqual([]);
    expect(auditorium.related).toEqual([]);
  });

  it('returns no alternatives when no plausible same-type product exists and deduplicates alternatives', async () => {
    const noChairs = await recommendCatalogProducts('purple chairs', makeFinder([
      product(4, {
        name: 'Kindergarten Activity Table',
        slug: 'kindergarten-activity-table',
        description: 'Standalone wooden activity table.',
      }),
    ]), [], { site: 'wondergarten' });
    expect(noChairs.matches).toEqual([]);
    expect(noChairs.related).toEqual([]);

    const duplicate = await recommendCatalogProducts('purple chairs and violet chairs', makeFinder([product(1)]), [], { site: 'wondergarten' });
    expect(duplicate.matches).toEqual([]);
    expect(duplicate.related.map(item => item.id)).toEqual([1]);
    expect(duplicate.related[0].reason).toContain('purple');
    expect(duplicate.related[0].reason).toContain('violet');

    const wrongSite = await recommendCatalogProducts('purple chairs', makeFinder([
      product(1, { category: { name: 'Lab Equipment', slug: 'labs', page: 'labs' } }),
    ]), [], { site: 'wondergarten' });
    expect(wrongSite.matches).toEqual([]);
    expect(wrongSite.related).toEqual([]);
  });

  it('keeps active quote-only products searchable without listing a free price', async () => {
    const reply = await recommendCatalogProducts('student chairs', makeFinder([
      product(1, { name: 'Adjustable Student Chair', price: 0 }),
    ]));
    expect(reply.matches).toMatchObject([{ id: 1, price: null }]);
  });

  it.each(['adjustable cha', 'something to sit on for my classroom'])('recovers %s without AI', async query => {
    const reply = await recommendCatalogProducts(query, makeFinder([
      product(1, { name: 'Adjustable Student Chair' }),
      product(2, { name: 'Classroom Table' }),
    ]));
    expect(reply.matches.map(m => m.id)).toEqual([1]);
  });

  it.each(['studnt chrs', 'student cha'])('accepts a provider-supported expansion of %s', async query => {
    const reply = await recommendCatalogProducts(query, makeFinder([
      product(1, { name: 'Student Chair', imageUrl: 'https://example.org/uploads/Student Chair & Pad.png' }),
      product(2, { name: 'Office Chair' }),
    ]), [], { intent: { items: ['student chairs'], kind: 'product' } });
    expect(reply.matches.map(m => m.id)).toEqual([1]);
    expect(reply.matches[0].imageUrl).toBe('/uploads/Student%20Chair%20%26%20Pad.png');
  });

  it('marks failed lookups as unavailable rather than zero matches', async () => {
    const broken = vi.fn(async () => { throw new Error('offline'); }) as unknown as FindCatalogProducts;
    const result = await recommendCatalogProducts('chairs', broken, [], { site: 'main' });
    expect(result.status).toBe('unavailable');
    expect(result.matches).toEqual([]);
    expect(result.related).toEqual([]);
    expect(result.totalMatches).toBe(0);
    await expect(recommendCatalogProducts('chairs', broken, [], { throwOnLookupError: true })).rejects.toThrow('offline');
  });
});
