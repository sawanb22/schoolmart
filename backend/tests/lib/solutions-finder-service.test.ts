import { beforeEach, describe, expect, it, vi } from 'vitest';
import jwt from 'jsonwebtoken';
import { FinderService, FinderHttpError } from '../../src/services/solutions-finder/finder.service';
import { extractLocalCatalogIntent } from '../../src/services/solutions-finder/ai-providers/catalog-intent';
import type { FindCatalogProducts } from '../../src/services/solutions-finder/catalog-recommendations.service';

interface FakeProduct {
  id: number;
  name: string;
  slug: string;
  sku: string;
  imageUrl: string | null;
  description: string;
  specifications: string | null;
  price: number;
  active: boolean;
  category: { name: string; slug: string; page: string };
}

function product(id: number, page = 'furniture'): FakeProduct {
  return {
    id,
    name: `Wooden Chair ${id}`,
    slug: `wooden-chair-${id}`,
    sku: `SKU-${id}`,
    imageUrl: '/images/chair.jpg',
    description: 'Wooden nursery chair.',
    specifications: null,
    price: 1000 + id,
    active: true,
    category: {
      name: page === 'furniture' ? 'Kindergarten Tables & Chairs' : 'Lab Equipment',
      slug: page === 'furniture' ? 'kindergarten-tables-chairs' : 'labs',
      page,
    },
  };
}

function containsMatch(args: any, row: FakeProduct): boolean {
  const or = args?.where?.OR;
  if (!Array.isArray(or)) return true;
  const terms: string[] = [];
  const visit = (node: any) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      node.forEach(visit);
      return;
    }
    if (typeof node.contains === 'string') terms.push(node.contains.toLowerCase());
    Object.values(node).forEach(visit);
  };
  visit(or);
  if (terms.length === 0) return true;
  const haystack = `${row.name} ${row.slug} ${row.sku} ${row.description} ${row.category.name}`.toLowerCase();
  return terms.some(term => haystack.includes(term));
}

const furnitureProducts = Array.from({ length: 30 }, (_, index) => product(index + 1, 'furniture'));
const labProducts = [product(101, 'labs'), product(102, 'labs')];

function makeProductFinder(rows: FakeProduct[] = [...furnitureProducts, ...labProducts], fail = false) {
  return vi.fn(async (args: any) => {
    if (fail) throw new Error('catalog offline');
    return rows
      .filter(row => {
        if (args.where.active === true && !row.active) return false;
        if (args.where.category?.page && row.category.page !== args.where.category.page) return false;
        if (typeof args.where.id?.gt === 'number' && row.id <= args.where.id.gt) return false;
        return containsMatch(args, row);
      })
      .sort((a, b) => a.id - b.id)
      .slice(0, args.take);
  }) as unknown as FindCatalogProducts;
}

const continuationKey = Buffer.from('finder-test-signing-key');

function makeService(overrides: { findProducts?: FindCatalogProducts; failProducts?: boolean } = {}) {
  const calls = {
    ensureFresh: vi.fn(async () => undefined),
    generateProposal: vi.fn(async (request: any, _categories: any, options: any) => ({
      success: true,
      traceId: 'trace-test',
      executionTimeMs: 1,
      unmatchedFallback: false,
      provider: 'local-nlp',
      confidenceScore: 0.85,
      requirementSummary: {
        intentSummary: request.queryText,
        institutionId: 'all',
        institutionLabel: 'All Educational Institutions',
        categoryId: 'furniture',
        categoryLabel: 'Furniture & Interiors',
        subcategoryLabel: null,
        scale: null,
        scopeTags: [],
        headline: `Solutions for your Campus: Chairs (${options.site})`,
        narrative: `We understand that you are looking for ${request.queryText} for your institution.`,
        userTags: ['Furniture'],
      },
      curatedSolutions: [],
      complementaryInfra: [],
      caseStudies: [],
      catalogIntent: extractLocalCatalogIntent(request.queryText),
    })),
    findProductCategories: vi.fn(async () => [{ name: 'Kindergarten Tables & Chairs', slug: 'kindergarten-tables-chairs' }]),
  };
  const findProducts = overrides.findProducts ?? makeProductFinder(undefined, Boolean(overrides.failProducts));
  const service = new FinderService({
    indexService: {
      ensureFresh: calls.ensureFresh,
      getSiteCards: () => [],
      getPublishedFinderPages: () => [],
    },
    intentScorer: { generateProposal: calls.generateProposal },
    findProducts,
    findProductCategories: calls.findProductCategories,
    continuationKey: () => continuationKey,
  });
  return { service, calls, findProducts };
}

describe('finder service', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('orchestrates search with grounded product pagination and a signed continuation', async () => {
    const { service, calls, findProducts } = makeService();
    const reply = await service.search({ site: 'main', query: '20 chairs for nursery' });
    expect(calls.ensureFresh).toHaveBeenCalled();
    expect(calls.generateProposal).toHaveBeenCalledWith(
      expect.objectContaining({ queryText: '20 chairs for nursery' }),
      expect.any(Array),
      { site: 'main' },
    );
    expect(reply.site).toBe('main');
    expect(reply.productRecommendations).toMatchObject({
      status: 'ready',
      requestedQuantity: 20,
      placement: 'primary',
      totalMatches: 32,
      hasMore: true,
    });
    expect(reply.productRecommendations.matches).toHaveLength(12);
    expect(reply.productRecommendations.continuationToken).toEqual(expect.any(String));
    expect(reply.followUps).toContain('make that 30');
    expect(reply.followUps).toContain('wooden only');
    const decoded = jwt.verify(reply.productRecommendations.continuationToken!, continuationKey, { audience: 'finder-products' }) as any;
    expect(decoded.site).toBe('main');
    expect(decoded.query).toBe('20 chairs for nursery');
    expect(decoded.initialShown).toBe(12);
    expect(decoded.totalMatches).toBe(32);
    expect(findProducts.mock.calls[0][0].where.category).toBeUndefined();
  });

  it('pages continuation results without rerunning AI and validates offsets', async () => {
    const { service, calls } = makeService();
    const first = await service.search({ site: 'main', query: '20 chairs for nursery' });
    const token = first.productRecommendations.continuationToken!;
    const firstIds = first.productRecommendations.matches.map(match => match.id);
    const second = await service.loadMoreProducts('main', token, 12);
    expect(second.matches).toHaveLength(12);
    expect(second.matches.some(match => firstIds.includes(match.id))).toBe(false);
    expect(second.totalMatches).toBe(32);
    expect(second.hasMore).toBe(true);
    expect(second.continuationToken).toEqual(expect.any(String));
    const third = await service.loadMoreProducts('main', token, 24);
    expect(third.matches).toHaveLength(8);
    expect(third.hasMore).toBe(false);
    expect(third.continuationToken).toBeUndefined();
    expect(calls.generateProposal).toHaveBeenCalledTimes(1);
    expect(calls.ensureFresh).toHaveBeenCalledTimes(1);

    await expect(service.loadMoreProducts('main', token, 0)).rejects.toMatchObject({ status: 400 });
    await expect(service.loadMoreProducts('main', token, 11)).rejects.toMatchObject({ status: 400 });
    await expect(service.loadMoreProducts('main', token, 33)).rejects.toMatchObject({ status: 400 });
    await expect(service.loadMoreProducts('main', token, -1)).rejects.toMatchObject({ status: 400 });
  });

  it('keeps site scoping and binds tokens to the site', async () => {
    const { service, findProducts } = makeService();
    const wonder = await service.search({ site: 'wondergarten', query: '20 chairs for nursery' });
    expect(wonder.productRecommendations.totalMatches).toBe(30);
    expect(wonder.productRecommendations.matches.every(match => match.slug.startsWith('wooden-chair-'))).toBe(true);
    expect(findProducts.mock.calls[0][0].where.category).toEqual({ page: 'furniture' });
    const token = wonder.productRecommendations.continuationToken!;
    await expect(service.loadMoreProducts('main', token, 12)).rejects.toMatchObject({ status: 400 });
    const main = await service.search({ site: 'main', query: '20 chairs for nursery' });
    await expect(service.loadMoreProducts('wondergarten', main.productRecommendations.continuationToken!, 12))
      .rejects.toMatchObject({ status: 400 });
  });

  it('preserves refinement context and supersedes old counts before retrieval', async () => {
    const { service, calls } = makeService();
    const reply = await service.search({
      site: 'wondergarten',
      query: 'make that 30, wooden only',
      previousQueries: ['20 chairs for nursery'],
    });
    expect(calls.generateProposal).toHaveBeenCalledWith(
      expect.objectContaining({ queryText: '30 wooden chairs for nursery' }),
      expect.any(Array),
      { site: 'wondergarten' },
    );
    expect(reply.productRecommendations.requestedQuantity).toBe(30);
    expect(reply.requirementSummary.narrative).toContain('30 wooden chairs for nursery');
    expect(reply.requirementSummary.narrative).not.toContain('20');
    expect(reply.followUps).toContain('make that 40');
    expect(reply.followUps).not.toContain('wooden only');
  });

  it('preserves requested quantity and capacity separately through retrieval and refinements', async () => {
    const { service, calls } = makeService();
    const initial = await service.search({ site: 'wondergarten', query: '20 chairs for 30 students' });
    expect(calls.generateProposal).toHaveBeenCalledWith(
      expect.objectContaining({ queryText: '20 chairs for 30 students' }),
      expect.any(Array),
      { site: 'wondergarten' },
    );
    expect(initial.productRecommendations.requestedQuantity).toBe(20);
    expect(initial.productRecommendations.requestedCapacity).toBe(30);

    const refined = await service.search({
      site: 'wondergarten',
      query: 'for 40 students',
      previousQueries: ['20 chairs for 30 students'],
    });
    expect(calls.generateProposal).toHaveBeenLastCalledWith(
      expect.objectContaining({ queryText: '20 chairs for 40 students' }),
      expect.any(Array),
      { site: 'wondergarten' },
    );
    expect(refined.productRecommendations.requestedQuantity).toBe(20);
    expect(refined.productRecommendations.requestedCapacity).toBe(40);

    const capacityFirst = await service.search({
      site: 'wondergarten',
      query: 'chairs',
      previousQueries: ['for 30 students'],
    });
    expect(capacityFirst.productRecommendations.requestedQuantity).toBeNull();
    expect(capacityFirst.productRecommendations.requestedCapacity).toBe(30);
  });

  it('asks a specific clarifying question without retrieval', async () => {
    const { service, calls, findProducts } = makeService();
    const reply = await service.search({ site: 'main', query: 'make that 30' });
    expect(reply.clarification).toBe('What would you like 30 of?');
    expect(calls.ensureFresh).not.toHaveBeenCalled();
    expect(calls.generateProposal).not.toHaveBeenCalled();
    expect(findProducts).not.toHaveBeenCalled();
    expect(reply.productRecommendations.totalMatches).toBe(0);
    expect(reply.followUps).toHaveLength(2);
  });

  it('reports unavailable product lookups instead of zero matches', async () => {
    const { service } = makeService({ failProducts: true });
    const reply = await service.search({ site: 'main', query: '20 chairs for nursery' });
    expect(reply.success).toBe(true);
    expect(reply.productRecommendations.status).toBe('unavailable');
    expect(reply.productRecommendations.matches).toEqual([]);
    expect(reply.productRecommendations.totalMatches).toBe(0);
  });

  it('returns 503 on continuation lookup failures and rejects invalid or expired tokens', async () => {
    const healthy = makeService();
    const first = await healthy.service.search({ site: 'main', query: '20 chairs for nursery' });
    const token = first.productRecommendations.continuationToken!;
    let failNext = false;
    const flakyFinder: FindCatalogProducts = vi.fn(async args => {
      if (failNext) throw new Error('offline');
      return makeProductFinder()(args);
    }) as unknown as FindCatalogProducts;
    const flaky = makeService({ findProducts: flakyFinder });
    const flakyFirst = await flaky.service.search({ site: 'main', query: '20 chairs for nursery' });
    failNext = true;
    await expect(flaky.service.loadMoreProducts('main', flakyFirst.productRecommendations.continuationToken!, 12))
      .rejects.toMatchObject({ status: 503 });

    await expect(healthy.service.loadMoreProducts('main', `${token}tampered`, 12)).rejects.toMatchObject({ status: 410 });

    const payload = jwt.decode(token) as Record<string, unknown>;
    const { exp: _exp, iat: _iat, aud: _aud, ...rest } = payload;
    const expired = jwt.sign(rest, continuationKey, {
      algorithm: 'HS256',
      audience: 'finder-products',
      expiresIn: -10,
    });
    await expect(healthy.service.loadMoreProducts('main', expired, 12)).rejects.toMatchObject({ status: 410 });

    const wrongAudience = jwt.sign(rest, continuationKey, { algorithm: 'HS256', audience: 'other', expiresIn: '10m' });
    await expect(healthy.service.loadMoreProducts('main', wrongAudience, 12)).rejects.toBeInstanceOf(FinderHttpError);
  });
});
