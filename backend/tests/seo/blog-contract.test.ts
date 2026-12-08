import express from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({ blogPost: { findMany: vi.fn(), count: vi.fn(), findUnique: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() }, blogCategory: { findMany: vi.fn() } }));
const changed = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
vi.mock('../../src/lib/prisma', () => ({ default: { ...db, $transaction: (fn: (tx: typeof db) => unknown) => fn(db) } }));
vi.mock('../../src/services/cms-cache', () => ({ bumpCmsVersion: vi.fn(), resetCmsVersionCache: vi.fn() }));
vi.mock('../../src/services/sitemap.service', () => ({ scheduleSitemapSync: changed }));
vi.mock('../../src/middleware/auth.middleware', () => ({ optionalAuth: (_req: any, _res: any, next: any) => next(), verifyToken: (req: any, _res: any, next: any) => { req.user = { id: 1, role: 'admin' }; next(); }, requireAdmin: (_req: any, _res: any, next: any) => next() }));
vi.mock('../../src/middleware/upload.middleware', () => ({ uploadImage: { single: () => (_req: any, _res: any, next: any) => next() } }));
import blogRoutes from '../../src/routes/blog.routes';
const app = express();
app.use(express.json());
app.use('/api/blog', blogRoutes);

describe('blog contract', () => {
  beforeEach(() => { vi.clearAllMocks(); db.blogPost.count.mockResolvedValue(1); db.blogPost.findMany.mockResolvedValue([]); });
  it('keeps the slug and first publication date when partially editing a published post', async () => {
    const date = new Date('2024-01-01');
    db.blogPost.findUnique.mockResolvedValue({ id: 1, slug: 'original', published: true, publishedAt: date });
    db.blogPost.update.mockImplementation(async ({ data }: any) => ({ id: 1, slug: 'original', published: true, publishedAt: date, ...data }));
    const response = await request(app).put('/api/blog/1').send({ title: 'Renamed' });
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ slug: 'original', published: true, publishedAt: date.toISOString() });
    expect(changed).toHaveBeenCalled();
  });
  it('filters a summary search and retains pagination', async () => {
    const response = await request(app).get('/api/blog?q=Science&summary=true&page=2&limit=3');
    expect(response.status).toBe(200);
    const args = db.blogPost.findMany.mock.calls[0][0];
    expect(args.where).toMatchObject({ published: true, OR: expect.arrayContaining([{ title: { contains: 'Science', mode: 'insensitive' } }]) });
    expect(args.select.body).toBeUndefined();
    expect(args).toMatchObject({ skip: 3, take: 3 });
  });
  it('invalidates caches on delete', async () => {
    db.blogPost.delete.mockResolvedValue({ id: 1 });
    expect((await request(app).delete('/api/blog/1')).status).toBe(200);
    expect(changed).toHaveBeenCalled();
  });
});
