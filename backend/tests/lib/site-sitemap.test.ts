import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import express from 'express';
import request from 'supertest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const db = vi.hoisted(() => ({ pages: vi.fn(), items: vi.fn(), posts: vi.fn() }));
vi.mock('../../src/lib/prisma', () => ({
  default: { page: { findMany: db.pages }, pageItem: { findMany: db.items }, blogPost: { findMany: db.posts } },
}));
import { generateSitemapXml, scheduleSitemapSync, syncSitemapFiles, cancelPendingSitemapSync } from '../../src/services/sitemap.service';
import seo from '../../src/routes/seo.routes';

const page = (id: number, slug: string, pageData: object = {}) => ({
  id, slug, updatedAt: new Date('2026-01-01'), pageData, contentModel: 'document',
});
const app = express();
app.use('/sitemap.xml', seo);
app.use('/wondergarten/sitemap.xml', seo);
let directory: string;

beforeEach(() => {
  vi.resetAllMocks();
  db.items.mockResolvedValue([]);
  db.posts.mockResolvedValue([]);
  db.pages.mockResolvedValue([
    page(1, 'home'), page(2, 'wondergarten-home'), page(3, 'kindergarten-design'),
    page(4, 'wondergarten-page-room'), page(5, 'wondergarten-page-secret', { noindex: true }), page(6, 'furniture'),
  ]);
  directory = fs.mkdtempSync(path.join(os.tmpdir(), 'wg-sitemap-'));
  process.env.SITEMAP_WRITE_PATH = path.join(directory, 'main.xml');
  process.env.WONDERGARTEN_SITEMAP_WRITE_PATH = path.join(directory, 'wondergarten.xml');
});

afterEach(() => {
  cancelPendingSitemapSync();
  vi.useRealTimers();
  delete process.env.SITEMAP_WRITE_PATH;
  delete process.env.WONDERGARTEN_SITEMAP_WRITE_PATH;
  fs.rmSync(directory, { recursive: true, force: true });
});

it('lists the article canonical when a fixed Schoolmart destination owns the root path', async () => {
  db.pages.mockResolvedValue([page(1, 'services'), { ...page(2, 'labs'), template: 'article' }, page(3, 'furniture')]);
  const xml = await generateSitemapXml('main');
  expect(xml).toContain('https://schoolmart.in/articles/services</loc>');
  expect(xml).toContain('https://schoolmart.in/articles/labs</loc>');
  expect(xml).toContain('https://schoolmart.in/furniture</loc>');
  expect(xml).not.toContain('https://schoolmart.in/services</loc>');
});

it('excludes search routes from both sitemaps even when published as CMS pages', async () => {
  const searchPage = { ...page(1, 'find-solutions'), contentModel: 'structured' };
  db.pages.mockResolvedValueOnce([searchPage, page(2, 'wondergarten-page-find-solutions')]);
  db.items.mockResolvedValueOnce([{
    id: 1, pageId: 1, slug: 'suggestions', data: {}, updatedAt: new Date('2026-01-01'),
  }]);
  const main = await generateSitemapXml('main');
  expect(main).not.toContain('find-solutions');
  expect(main).not.toContain('/suggestions');

  db.pages.mockResolvedValueOnce([searchPage, page(2, 'wondergarten-page-find-solutions')]);
  const wondergarten = await generateSitemapXml('wondergarten');
  expect(wondergarten).not.toContain('find-solutions');
});

it('isolates two learning rooms and drops a missing publication', async () => {
  db.pages.mockResolvedValue([page(1, 'wondergarten-room-art'), page(2, 'wondergarten-room-story')]);
  const xml = await generateSitemapXml('wondergarten');
  expect(xml).toContain('/learning-spaces/art</loc>');
  expect(xml).toContain('/learning-spaces/story</loc>');
  expect(await generateSitemapXml('main')).not.toContain('wondergarten-room-');
  db.pages.mockResolvedValue([page(2, 'wondergarten-room-story')]);
  expect(await generateSitemapXml('wondergarten')).not.toContain('/learning-spaces/art');
});

it('emits only published indexable specialist public paths', async () => {
  const xml = await generateSitemapXml('wondergarten');
  expect(xml).toContain('https://wondergarten.schoolmart.in/</loc>');
  expect(xml).toContain('https://wondergarten.schoolmart.in/design-planning');
  expect(xml).toContain('https://wondergarten.schoolmart.in/room');
  expect(xml).not.toMatch(/wondergarten-home|secret|furniture|vercel/);
});

it('updates each file when a page is moved or noindexed', async () => {
  expect(await syncSitemapFiles()).toBe(true);
  const main = fs.readFileSync(process.env.SITEMAP_WRITE_PATH!, 'utf8');
  expect(main).toContain('https://schoolmart.in/furniture');
  expect(main).not.toContain('wondergarten-page-room');
  db.pages.mockResolvedValue([page(2, 'wondergarten-home'), page(4, 'wondergarten-page-new-room')]);
  expect(await syncSitemapFiles()).toBe(true);
  const next = fs.readFileSync(process.env.WONDERGARTEN_SITEMAP_WRITE_PATH!, 'utf8');
  expect(next).toContain('/new-room');
  expect(next).not.toContain('/design-planning');
  expect(next).not.toContain('/room<');
  db.pages.mockResolvedValue([page(2, 'wondergarten-home', { noindex: true })]);
  expect(await syncSitemapFiles()).toBe(true);
  expect(fs.readFileSync(process.env.WONDERGARTEN_SITEMAP_WRITE_PATH!, 'utf8')).not.toContain('<loc>');
});

it('rejects identical configured file paths before writing', async () => {
  process.env.WONDERGARTEN_SITEMAP_WRITE_PATH = process.env.SITEMAP_WRITE_PATH;
  expect(await syncSitemapFiles()).toBe(false);
  expect(db.pages).not.toHaveBeenCalled();
});

it('retains previous files and retries a failed scheduled write once', async () => {
  expect(await syncSitemapFiles()).toBe(true);
  const oldXml = fs.readFileSync(process.env.WONDERGARTEN_SITEMAP_WRITE_PATH!, 'utf8');
  db.pages.mockRejectedValue(new Error('offline'));
  vi.useFakeTimers();
  scheduleSitemapSync(1);
  await vi.advanceTimersByTimeAsync(1);
  expect(db.pages).toHaveBeenCalledTimes(6);
  expect(fs.readFileSync(process.env.WONDERGARTEN_SITEMAP_WRITE_PATH!, 'utf8')).toBe(oldXml);
});

it('isolates fallback XML by host after failures', async () => {
  expect((await request(app).get('/sitemap.xml')).text).toContain('schoolmart.in/furniture');
  expect((await request(app).get('/wondergarten/sitemap.xml')).text).toContain('wondergarten.schoolmart.in/room');
  db.pages.mockRejectedValue(new Error('offline'));
  const response = await request(app).get('/wondergarten/sitemap.xml');
  expect(response.status).toBe(200);
  expect(response.headers['cache-control']).toBe('no-store');
  expect(response.text).toContain('wondergarten.schoolmart.in/room');
  expect(response.text).not.toContain('schoolmart.in/furniture');
});

it('removes Design & Planning on noindex or unpublish and restores one public URL', async () => {
  const design = page(3, 'kindergarten-design');
  db.pages.mockResolvedValueOnce([{ ...design, pageData: { noindex: true } }])
    .mockResolvedValueOnce([]).mockResolvedValueOnce([design]);
  for (const visible of [false, false, true]) {
    const xml = await generateSitemapXml('wondergarten');
    expect(db.pages).toHaveBeenLastCalledWith(expect.objectContaining({ where: { published: true } }));
    expect(xml.includes('https://wondergarten.schoolmart.in/design-planning</loc>')).toBe(visible);
    expect(xml).not.toContain('kindergarten-design');
  }
});

it.each([
  ['wondergarten-page-learning-resources', '/learning-resources'],
  ['wondergarten-page-play-solutions', '/play-solutions'],
  ['wondergarten-page-resources', '/resources'],
  ['wondergarten-page-complete-setup', '/complete-setup'],
  ['wondergarten-page-kindergarten-planner', '/kindergarten-planner'],
  ['wondergarten-page-contact', '/contact'],
  ['wondergarten-page-about-us', '/about-us'],
  ['wondergarten-page-technology', '/technology'],
  ['wondergarten-furniture', '/furniture'],
  ['wondergarten-page-learning-spaces', '/learning-spaces'],
  ['wondergarten-wonder-room', '/learning-spaces/wonder-room'],
  ['wondergarten-room-art-creativity-studio', '/learning-spaces/art-creativity-studio'],
])('tracks publication and noindex for %s', async (slug, route) => {
  const loc = 'https://wondergarten.schoolmart.in' + route + '</loc>';
  db.pages.mockResolvedValueOnce([page(1, slug)])
    .mockResolvedValueOnce([page(1, slug, { noindex: true })])
    .mockResolvedValueOnce([]);
  expect(await generateSitemapXml('wondergarten')).toContain(loc);
  expect(await generateSitemapXml('wondergarten')).not.toContain(loc);
  expect(await generateSitemapXml('wondergarten')).not.toContain(loc);
});

it('lists only approved studies under an indexable published gallery', async () => {
  const data = { wondergartenProjects: { caseStudies: [
    { slug: 'oak', title: 'Oak', published: true }, { slug: 'draft', published: false },
    { slug: 'private', published: true, noindex: true },
  ] } };
  db.pages.mockResolvedValue([page(1, 'wondergarten-page-projects', data)]);
  const xml = await generateSitemapXml('wondergarten');
  expect(xml).toContain('https://wondergarten.schoolmart.in/projects/oak</loc>');
  expect(xml).not.toMatch(/projects\/(private|draft)/);
  db.pages.mockResolvedValue([page(1, 'wondergarten-page-projects', { ...data, noindex: true })]);
  expect(await generateSitemapXml('wondergarten')).not.toContain('/projects');
  db.pages.mockResolvedValue([]);
  expect(await generateSitemapXml('wondergarten')).not.toContain('/projects');
});

it('includes the published age-wise URL until noindex or unpublish', async () => {
  const slug = 'wondergarten-page-age-wise-solutions';
  db.pages.mockResolvedValue([page(1, slug)]);
  expect(await generateSitemapXml('wondergarten')).toContain('https://wondergarten.schoolmart.in/age-wise-solutions</loc>');
  db.pages.mockResolvedValue([page(1, slug, { noindex: true })]);
  expect(await generateSitemapXml('wondergarten')).not.toContain('age-wise-solutions');
  db.pages.mockResolvedValue([]);
  expect(await generateSitemapXml('wondergarten')).not.toContain('age-wise-solutions');
});

it('omits rooms hidden by their own settings and keeps the learning spaces index', async () => {
  db.pages.mockResolvedValue([
    page(1, 'wondergarten-wonder-room', { wondergartenLearningSpace: { published: false } }),
    page(2, 'wondergarten-room-story-room', { learningSpaceLayout: { published: false } }),
    page(3, 'wondergarten-page-learning-spaces'),
  ]);
  const xml = await generateSitemapXml('wondergarten');
  expect(xml).toContain('/learning-spaces</loc>');
  expect(xml).not.toContain('/learning-spaces/');
});
