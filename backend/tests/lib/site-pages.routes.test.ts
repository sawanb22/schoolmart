import { beforeEach, describe, expect, it, vi } from 'vitest';
import express from 'express';
import request from 'supertest';
import type { AuthRequest } from '../../src/middleware/auth.middleware';
import router from '../../src/routes/pages.routes';

const m = vi.hoisted(() => ({
  findFirst: vi.fn(), findMany: vi.fn(), findUnique: vi.fn(), create: vi.fn(), update: vi.fn(), resolve: vi.fn(),
  load: vi.fn(), legacy: vi.fn(), after: vi.fn(),
}));
vi.mock('../../src/lib/prisma', () => ({ default: {
  page: { findFirst: m.findFirst, findMany: m.findMany, findUnique: m.findUnique, create: m.create },
  $transaction: async (fn: (tx: unknown) => unknown) => fn({ page: { update: m.update } }),
} }));
vi.mock('../../src/middleware/auth.middleware', async importOriginal => {
  const actual = await importOriginal<typeof import('../../src/middleware/auth.middleware')>();
  const authenticate = (req: AuthRequest, _res: express.Response, next: express.NextFunction) => {
    const role = req.get('x-test-role');
    if (role) req.user = { id: 1, role, email: 'fixture@example.org' };
    next();
  };
  return { ...actual, verifyToken: authenticate, optionalAuth: authenticate };
});
vi.mock('../../src/middleware/upload.middleware', () => ({ uploadDocument: { single: () => vi.fn() } }));
vi.mock('../../src/services/cms-cache', () => ({ publicCmsCache: () => (_: unknown, __: unknown, next: express.NextFunction) => next() }));
vi.mock('../../src/services/page-content/page-content.service', () => ({
  pageContentService: { resolvePath: m.resolve, loadPage: m.load, getPageLegacy: m.legacy },
}));
vi.mock('../../src/services/page-content/after-content-write', () => ({ afterContentWrite: m.after }));
vi.mock('../../src/services/bootstrap-pages', () => ({ bootstrapPages: vi.fn() }));

const app = express();
app.use(express.json());
app.use('/pages', router);
const page = { id: 1, slug: 'wondergarten-home', published: true, contentModel: 'document', version: 2, pageData: '{}' };
const admin = { 'x-test-role': 'admin' };
const put = (body: object) => request(app).put('/pages/1').set(admin).send(body);
const post = (body: object) => request(app).post('/pages').set(admin).send({ title: 'Garden', slug: page.slug, ...body });
const resolve = (site: string, path = '/') => request(app).get('/pages/resolve').query({ site, path });

beforeEach(() => {
  vi.resetAllMocks();
  m.findUnique.mockResolvedValue(null);
  m.load.mockResolvedValue(page);
  m.legacy.mockResolvedValue(page);
  m.create.mockResolvedValue(page);
  m.update.mockResolvedValue(page);
});

describe('site scoped CMS endpoints', () => {
  it('isolates custom documents by site and prevents reserved route collisions', async () => {
    const slug = 'wondergarten-page-learning-resources';
    await post({ slug }).expect(403);
    m.legacy.mockResolvedValueOnce({ ...page, slug });
    expect((await resolve('wondergarten', '/learning-resources')).body.slug).toBe(slug);
    m.resolve.mockResolvedValueOnce({ type: 'page', slug: 'learning-resources' });
    expect((await resolve('main', '/learning-resources')).body.slug).toBe('learning-resources');
    for (const key of ['admin', 'design-planning', 'login']) {
      await post({ slug: 'wondergarten-page-' + key }).expect(403);
    }
    await resolve('wondergarten', '/p/learning-resources').expect(404);
  });

  it('keeps design and nested rooms in sync with published navigation when a room goes offline', async () => {
    const design = { ...page, slug: 'kindergarten-design' };
    const wonder = { ...page, id: 2, slug: 'wondergarten-wonder-room' };
    const story = { ...page, id: 3, slug: 'wondergarten-room-story-room' };
    const records = [design, wonder, story, { ...page, id: 4, slug: 'home' }];
    m.legacy.mockImplementation(async slug => records.find(record => record.slug === slug));
    m.findMany.mockImplementation(async () => records.filter(record => record.published));
    const navigation = async () => {
      const { body } = await request(app).get('/pages/wondergarten/navigation').expect(200);
      expect(m.findMany).toHaveBeenLastCalledWith({ where: expect.objectContaining({ published: true }), select: { slug: true, pageData: true } });
      return body.publishedPaths;
    };
    const paths = ['/design-planning', '/learning-spaces/wonder-room', '/learning-spaces/story-room'];
    expect(await navigation()).toEqual(paths);
    for (const [index, path] of paths.entries()) {
      const { body } = await resolve('wondergarten', path).expect(200);
      expect(body.page.slug).toBe(records[index].slug);
    }

    story.pageData = JSON.stringify({ wondergartenLearningSpace: { published: false } });
    expect(await navigation()).toEqual(paths.slice(0, 2));
    await resolve('wondergarten', paths[2]).expect(404);
    const list = await request(app).get('/pages/published').expect(200);
    expect(list.body).not.toContainEqual(expect.objectContaining({ slug: story.slug }));
    story.pageData = '{}';
    story.published = false;
    expect(await navigation()).toEqual(paths.slice(0, 2));
    await resolve('wondergarten', paths[2]).set(admin).expect(404);
    expect(m.legacy).toHaveBeenLastCalledWith(story.slug, { isAdmin: false });
    await resolve('wondergarten', '/learning-spaces/unknown-room').expect(404);
    await resolve('wondergarten', paths[1]).expect(200);
    m.resolve.mockResolvedValueOnce({ type: 'page', slug: wonder.slug, page: wonder });
    await resolve('main', '/' + wonder.slug).expect(404);
  });

  it('requires admin for writes', async () => {
    await request(app).put('/pages/1').send({ version: 2 }).expect(401);
    await request(app).put('/pages/1').set('x-test-role', 'user').send({ version: 2 }).expect(403);
    expect(m.update).not.toHaveBeenCalled();
  });

  it('resolves / separately for each site and keeps registered keys private to their site', async () => {
    m.resolve.mockResolvedValueOnce({ type: 'page', slug: 'home' });
    expect((await resolve('main')).body.slug).toBe('home');
    expect(m.resolve).toHaveBeenCalledWith('/home', { isAdmin: false });
    expect((await resolve('wondergarten').set(admin)).body.slug).toBe(page.slug);
    expect(m.legacy).toHaveBeenCalledWith(page.slug, { isAdmin: false });
    m.resolve.mockResolvedValueOnce({ type: 'page', slug: page.slug });
    await resolve('main', '/wondergarten-home').expect(404);
    await resolve('unknown').expect(400);
  });

  it('never exposes unpublished, unrelated, or absent records on public Wondergarten URLs', async () => {
    for (const record of [null, { ...page, published: false }, { ...page, slug: 'home' }]) {
      m.legacy.mockResolvedValueOnce(record);
      await resolve('wondergarten').set(admin).expect(404);
    }
    await resolve('wondergarten', '/unknown').expect(404);
  });

  it.each(['wondergarten-home', 'kindergarten-design', 'wondergarten-furniture',
    'Wondergarten Room Art', 'wondergarten-page-resources'])('blocks admin creation of %s', async slug => {
    await post({ slug, published: false }).expect(403);
    expect(m.create).not.toHaveBeenCalled();
  });

  it('preserves Schoolmart creation and guards generated aliases', async () => {
    await post({ slug: 'main-news' }).expect(201);
    m.findUnique.mockResolvedValueOnce(page);
    await post({ slug: 'wondergarten-room' }).expect(409);
    expect(m.create).toHaveBeenCalledTimes(1);
  });

  it('checks the saved version atomically on publish and suppresses stale writes', async () => {
    await put({ published: true }).expect(400);
    m.update.mockRejectedValueOnce({ code: 'P2025' });
    await put({ version: 1, published: false }).expect(409);
    expect(m.update.mock.calls[0][0].where).toEqual({ id: 1, version: 1 });
    expect(m.after).not.toHaveBeenCalled();
    await put({ version: 2, published: true }).expect(200);
    expect(m.update.mock.calls[1][0].data).toMatchObject({ published: true, version: { increment: 1 } });
    expect(m.after).toHaveBeenCalledOnce();
  });

  it('protects both ends of a rename and prevents registered page deletion', async () => {
    await put({ version: 2, slug: 'unrelated' }).expect(400);
    m.load.mockResolvedValueOnce({ ...page, slug: 'main-page' });
    await put({ slug: page.slug }).expect(400);
    m.findUnique.mockResolvedValueOnce(page);
    await request(app).delete('/pages/1').set(admin).expect(403);
  });

  it('validates both JSON and object navigation and restricts it to the Wondergarten homepage', async () => {
    const invalid = { wondergartenNavigation: [{ label: 'Example', href: '//example.org' }] };
    for (const pageData of [invalid, JSON.stringify(invalid)]) {
      await post({ pageData }).expect(400);
      await put({ version: 2, pageData }).expect(400);
    }
    const pageData = JSON.stringify({ wondergartenNavigation: [{ label: 'Design', href: '/design-planning' }] });
    m.load.mockResolvedValueOnce({ ...page, slug: 'home' });
    await put({ pageData }).expect(400);
    await put({ version: 2, pageData }).expect(200);
    expect(m.update.mock.calls[0][0].data.pageData).toEqual(JSON.parse(pageData));
  });
});
