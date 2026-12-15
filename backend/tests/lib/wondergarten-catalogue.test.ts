import { beforeEach, expect, it, vi } from 'vitest';
import express from 'express';
import request from 'supertest';
const db = vi.hoisted(() => ({ findMany: vi.fn(), count: vi.fn() }));
vi.mock('../../src/lib/prisma', () => ({ default: { product: { findMany: db.findMany, count: db.count } } }));
vi.mock('../../src/middleware/auth.middleware', () => ({
  optionalAuth: (_: unknown, __: unknown, next: () => void) => next(),
  verifyToken: vi.fn(),
  requireAdmin: vi.fn(),
}));
vi.mock('../../src/middleware/upload.middleware', () => ({ uploadImage: { single: () => vi.fn() } }));
import router from '../../src/routes/products.routes';
const app = express();
app.use('/products', router);
const p = (id: number, specifications: string | null) => ({
  id,
  slug: `item-${id}`,
  name: 'Chair',
  price: 10,
  active: true,
  imageUrl: null,
  specifications,
  category: { name: 'Furniture', slug: 'furniture' },
});
beforeEach(() => {
  vi.resetAllMocks();
  db.findMany.mockResolvedValue([
    p(1, '{"ageGroups":["3-4","4-5"],"material":"Wood"}'),
    p(2, '{"ageGroup":"4-5","material":"Steel"}'),
    p(3, 'broken'),
  ]);
  db.count.mockResolvedValue(3);
});
it('filters candidates before pagination with active-only facets', async () => {
  const r = await request(app).get(
    '/products?site=wondergarten&ageGroups=3-4&ageGroups=4-5&materials=Steel&limit=1&page=1&category=furniture',
  );
  expect(r.status).toBe(200);
  expect(r.body.total).toBe(1);
  expect(r.body.products[0].id).toBe(2);
  expect(r.body.facets.materials).toEqual(['Steel', 'Wood']);
  expect(r.body.facets.productTypes).toEqual(['Furniture']);
  expect(db.findMany.mock.calls[0][0].where).toEqual({ active: true, category: { page: 'furniture', slug: 'furniture' } });
  expect(db.findMany.mock.calls[0][0]).not.toHaveProperty('skip');
});
it('handles malformed specifications and paging', async () => {
  const r = await request(app).get('/products?site=wondergarten&limit=1&page=3');
  expect(r.body.total).toBe(3);
  expect(r.body.totalPages).toBe(3);
  expect(r.body.products[0].id).toBe(3);
});
it('bounds text facet work without returning partial results', async () => {
  db.findMany.mockResolvedValueOnce(Array(2001).fill(p(1, '{}')));
  const result = await request(app).get('/products?site=wondergarten');
  expect(db.findMany.mock.calls[0][0].take).toBe(2001);
  expect(result.status).toBe(422);
  expect(result.body).not.toHaveProperty('products');
});
it('preserves legacy shape and pagination', async () => {
  const r = await request(app).get('/products?limit=1');
  expect(r.status).toBe(200);
  expect(r.body).not.toHaveProperty('facets');
  expect(db.findMany.mock.calls[0][0]).toMatchObject({ skip: 0, take: 1, where: { active: true } });
});

it('resolves only named active learning products outside furniture and rejects invalid references', async () => {
  await request(app).get('/products?site=wondergarten&resourceSlugs=art-kit,stem-kit').expect(200);
  expect(db.findMany.mock.calls[0][0].where).toEqual({ active: true, slug: { in: ['art-kit', 'stem-kit'] } });
  await request(app).get('/products?site=wondergarten&resourceSlugs=bad/path').expect(400);
  expect(db.findMany).toHaveBeenCalledTimes(1);
});
