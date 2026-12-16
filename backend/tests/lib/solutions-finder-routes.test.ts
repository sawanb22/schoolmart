import { beforeEach, describe, expect, it, vi } from 'vitest';
import express from 'express';
import request from 'supertest';

const prismaMock = vi.hoisted(() => ({
  searchQueryLog: {
    create: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
  },
}));

vi.mock('../../src/lib/prisma', () => ({
  default: {
    ...prismaMock,
    product: { findMany: vi.fn() },
    category: { findMany: vi.fn() },
  },
}));

import { createSolutionsFinderRouter } from '../../src/routes/solutions-finder.routes';
import { FinderHttpError } from '../../src/services/solutions-finder/finder.service';

function replyFor(input: any) {
  return {
    success: true,
    traceId: 'trace-route',
    executionTimeMs: 2,
    unmatchedFallback: false,
    provider: 'local-nlp',
    confidenceScore: 0.8,
    requirementSummary: {
      intentSummary: input.query,
      institutionId: input.institution || 'all',
      institutionLabel: 'All Educational Institutions',
      categoryId: input.category || 'furniture',
      categoryLabel: 'Furniture & Interiors',
      subcategoryLabel: input.subcategory || null,
      scale: null,
      scopeTags: [],
      headline: 'Solutions for your Campus: Chairs',
      narrative: 'We understand your requirement.',
      userTags: ['Chairs'],
    },
    curatedSolutions: [],
    complementaryInfra: [],
    caseStudies: [],
    productRecommendations: {
      status: 'ready',
      requestedQuantity: 20,
      requestedCapacity: null,
      placement: 'primary',
      matches: [],
      related: [],
      totalMatches: 0,
      hasMore: false,
    },
    planningSolutions: [],
    verticalPages: [],
    site: input.site,
    followUps: ['make that 30'],
  };
}

function makeApp(overrides: { search?: any; loadMore?: any } = {}) {
  const finder = {
    search: overrides.search ?? vi.fn(async (input: any) => replyFor(input)),
    loadMoreProducts: overrides.loadMore ?? vi.fn(async () => ({
      status: 'ready',
      requestedQuantity: 20,
      requestedCapacity: null,
      placement: 'primary',
      matches: [],
      related: [],
      totalMatches: 32,
      hasMore: true,
      continuationToken: 'next-token',
    })),
  };
  const app = express();
  app.use(express.json());
  app.use('/api/solutions-finder', createSolutionsFinderRouter({
    finderService: finder as any,
    prisma: prismaMock as any,
  }));
  return { app, finder };
}

describe('solutions finder routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('validates POST search input and returns FinderReply directly', async () => {
    const { app, finder } = makeApp();
    const res = await request(app)
      .post('/api/solutions-finder/search')
      .send({ site: 'wondergarten', query: '  20   chairs for nursery  ', previousQueries: [' 20 chairs '], category: 'furniture' });
    expect(res.status).toBe(200);
    expect(finder.search).toHaveBeenCalledWith({
      site: 'wondergarten',
      query: '20 chairs for nursery',
      previousQueries: ['20 chairs'],
      institution: '',
      category: 'furniture',
      subcategory: '',
    });
    expect(res.body).toMatchObject({
      success: true,
      site: 'wondergarten',
      followUps: ['make that 30'],
      productRecommendations: expect.objectContaining({ status: 'ready' }),
      planningSolutions: [],
      verticalPages: [],
    });
    expect(res.body.curatedSolutions).toBeDefined();
    expect(prismaMock.searchQueryLog.create).not.toHaveBeenCalled();
  });

  it('returns 400 for invalid search criteria without echoing values', async () => {
    const { app, finder } = makeApp();
    for (const body of [
      { site: 'bogus-secret-value', query: 'chairs' },
      {},
      { query: 'chairs', previousQueries: ['a', 'b', 'c', 'd', 'e'] },
      { query: 'chairs', previousQueries: [{}] },
      { query: 'chairs', institution: 42 },
    ]) {
      const res = await request(app).post('/api/solutions-finder/search').send(body);
      expect(res.status).toBe(400);
      expect(JSON.stringify(res.body)).not.toContain('bogus-secret-value');
    }
    expect(finder.search).not.toHaveBeenCalled();
    await request(app).post('/api/solutions-finder/search').send([{ query: 'chairs' }]).expect(400);
    await request(app).get('/api/solutions-finder/search?q=').expect(400);
    await request(app).get('/api/solutions-finder/search?site=other&q=chairs').expect(400);
    expect(finder.search).not.toHaveBeenCalled();
  });

  it('keeps legacy POST hints and GET search callers working', async () => {
    const { app, finder } = makeApp();
    const legacyPost = await request(app)
      .post('/api/solutions-finder/search')
      .send({ queryText: 'science labs', institutionType: 'schools', categorySlug: 'labs', subcategoryHint: 'Physics' });
    expect(legacyPost.status).toBe(200);
    expect(finder.search).toHaveBeenLastCalledWith({
      site: 'main',
      query: 'science labs',
      previousQueries: [],
      institution: 'schools',
      category: 'labs',
      subcategory: 'Physics',
    });

    const legacyGet = await request(app)
      .get('/api/solutions-finder/search?q=science+labs&institution=universities&category=labs&previousQueries=hidden');
    expect(legacyGet.status).toBe(200);
    expect(finder.search).toHaveBeenLastCalledWith({
      site: 'main',
      query: 'science labs',
      previousQueries: [],
      institution: 'universities',
      category: 'labs',
      subcategory: '',
    });
    expect(legacyGet.body.success).toBe(true);
    expect(legacyGet.body.requirementSummary).toBeDefined();
    expect(legacyGet.body.productRecommendations).toBeDefined();
    expect(prismaMock.searchQueryLog.create).not.toHaveBeenCalled();
  });

  it('validates products continuation input and maps continuation errors', async () => {
    const loadMore = vi.fn(async () => ({
      status: 'ready',
      requestedQuantity: 20,
      requestedCapacity: null,
      placement: 'primary',
      matches: [],
      related: [],
      totalMatches: 32,
      hasMore: true,
      continuationToken: 'next-token',
    }));
    const { app } = makeApp({ loadMore });

    for (const body of [
      { token: 'abc', offset: 12 },
      { site: 'other', token: 'abc', offset: 12 },
      { site: 'main', offset: 12 },
      { site: 'main', token: '', offset: 12 },
      { site: 'main', token: 7, offset: 12 },
      { site: 'main', token: 'abc' },
      { site: 'main', token: 'abc', offset: '12' },
      { site: 'main', token: 'abc', offset: -1 },
      { site: 'main', token: 'abc', offset: 1.5 },
    ]) {
      await request(app).post('/api/solutions-finder/products').send(body).expect(400);
    }
    expect(loadMore).not.toHaveBeenCalled();

    const ok = await request(app)
      .post('/api/solutions-finder/products')
      .send({ site: 'wondergarten', token: 'abc', offset: 12 });
    expect(ok.status).toBe(200);
    expect(loadMore).toHaveBeenCalledWith('wondergarten', 'abc', 12);
    expect(ok.body).toMatchObject({ status: 'ready', totalMatches: 32, hasMore: true });

    loadMore.mockRejectedValueOnce(new FinderHttpError(410, 'Run the search again to refresh these results.'));
    const expired = await request(app)
      .post('/api/solutions-finder/products')
      .send({ site: 'main', token: 'abc', offset: 12 });
    expect(expired.status).toBe(410);
    expect(expired.body.error).toMatch(/search again/i);

    loadMore.mockRejectedValueOnce(new FinderHttpError(400, 'The result offset is outside the saved search context.'));
    await request(app)
      .post('/api/solutions-finder/products')
      .send({ site: 'main', token: 'abc', offset: 999 })
      .expect(400);

    loadMore.mockRejectedValueOnce(new FinderHttpError(503, 'Unable to load additional products. Please try again.'));
    await request(app)
      .post('/api/solutions-finder/products')
      .send({ site: 'main', token: 'abc', offset: 12 })
      .expect(503);

    loadMore.mockRejectedValueOnce(new Error('secret stack detail'));
    const generic = await request(app)
      .post('/api/solutions-finder/products')
      .send({ site: 'main', token: 'abc', offset: 12 });
    expect(generic.status).toBe(503);
    expect(generic.body.error).not.toContain('secret stack detail');
  });

  it('keeps legacy log endpoints with private data filtered', async () => {
    prismaMock.searchQueryLog.create.mockResolvedValue({ id: 9, queryText: 'redacted', matchedCount: 1, createdAt: new Date() });
    prismaMock.searchQueryLog.findUnique.mockResolvedValue({ id: 9, converted: false });
    prismaMock.searchQueryLog.update.mockResolvedValue({ id: 9, converted: true });
    const { app } = makeApp();

    await request(app).post('/api/solutions-finder/log').send({}).expect(400);
    const created = await request(app)
      .post('/api/solutions-finder/log')
      .send({
        queryText: '20 chairs for user@example.com',
        matchedCardSlugs: ['card-1', '', 5],
        matchedCount: 2,
        confidenceScore: 4,
      });
    expect(created.status).toBe(201);
    expect(created.body).toEqual({ success: true, logId: 9 });
    const stored = prismaMock.searchQueryLog.create.mock.calls[0][0].data;
    expect(stored.queryText).toBe('20 chairs for [email]');
    expect(stored.matchedCardSlugs).toEqual(['card-1']);
    expect(stored.confidenceScore).toBe(1);
    expect(stored.userIp).not.toContain('192.168.1.123');

    await request(app).patch('/api/solutions-finder/log/abc/convert').expect(400);
    const converted = await request(app).patch('/api/solutions-finder/log/9/convert');
    expect(converted.status).toBe(200);
    expect(prismaMock.searchQueryLog.update).toHaveBeenCalledWith({
      where: { id: 9 },
      data: { converted: true },
    });
    prismaMock.searchQueryLog.findUnique.mockResolvedValueOnce(null);
    await request(app).patch('/api/solutions-finder/log/10/convert').expect(404);
  });
});
