import express from 'express';
import request from 'supertest';
import { beforeEach, expect, it, vi } from 'vitest';
import { wondergartenDocuments } from '../../src/services/wondergarten-documents';

const find = vi.hoisted(() => vi.fn());
vi.mock('../../src/lib/prisma', () => ({ default: { page: { findFirst: find } } }));
const app = express();
app.use(wondergartenDocuments('../frontend/index.html'));
app.use((_req, res) => { res.sendStatus(418); });
const get = (path: string) => request(app).get(path).set('Host', 'wondergarten.schoolmart.in');
const page = { title: 'Room', pageData: { heroTitle: 'Play & learn', heroSubtitle: 'Classroom' } };
beforeEach(() => { find.mockReset(); });

it('reflects publish, edit, noindex and removal on the very next document request', async () => {
  find.mockResolvedValueOnce(null).mockResolvedValueOnce(page)
    .mockResolvedValueOnce({ ...page, pageData: { seoTitle: 'New title', noindex: true } })
    .mockResolvedValueOnce(null);
  await get('/resources').expect(404);
  const { text } = await get('/resources?campaign=x').expect(200).expect('Cache-Control', 'no-store');
  expect(find).toHaveBeenCalledWith(expect.objectContaining({ where: { slug: 'wondergarten-page-resources', published: true } }));
  expect(text).toContain('Play &amp; learn');
  expect(text).toContain('https://wondergarten.schoolmart.in/resources"');
  expect(text).not.toContain('campaign');
  expect(text).not.toContain('Institutional School Infrastructure');
  expect(JSON.parse(text.match(/application\/ld\+json">([^<]+)</)![1])).toMatchObject({ '@type': 'WebPage', name: 'Play & learn' });
  const edited = await get('/resources').expect(200).expect('X-Robots-Tag', 'noindex');
  expect(edited.text).toContain('New title');
  expect(edited.text).not.toContain('application/ld+json');
  await get('/resources').expect(404).expect('X-Robots-Tag', 'noindex');
});

it('checks separate nested room records and hands search to the main site', async () => {
  find.mockResolvedValueOnce(page).mockResolvedValueOnce(null);
  await get('/learning-spaces/story-room').expect(200);
  await get('/learning-spaces/art-studio').expect(404);
  expect(find.mock.calls.map(([query]) => query.where.slug)).toEqual([
    'wondergarten-room-story-room', 'wondergarten-room-art-studio',
  ]);
  await get('/find-solutions?q=art%20studio').expect(302).expect('Location', 'https://schoolmart.in/find-solutions?q=art%20studio');
});

it('supports proxy delivery, nested pages and safe metadata', async () => {
  find.mockResolvedValue({ title: '</script><script>bad()', pageData: {} });
  const result = await request(app).get('/_sites/wondergarten/learning-spaces/wonder-room').expect(200);
  expect(result.text).not.toContain('<script>bad()');
  expect(result.text).toContain('https://wondergarten.schoolmart.in/learning-spaces/wonder-room');
  await get('/').expect(200);
  await get('/design-planning').expect(200);
  await get('/no/nested').expect(404);
  await get('/product/desk?c=x').expect(302).expect('Location', 'https://schoolmart.in/product/desk?c=x');
  await get('/assets/app.js').expect(418);
  await request(app).get('/resources').expect(418);
  expect(find).toHaveBeenCalledTimes(3);
});

it('delivers the site robots file and fails closed on a temporary database outage', async () => {
  const robots = await get('/robots.txt').expect(200);
  expect(robots.text).toContain('Sitemap: https://wondergarten.schoolmart.in/sitemap.xml');
  find.mockRejectedValueOnce(new Error('unavailable')).mockResolvedValueOnce(page);
  await get('/').expect(503);
  await get('/').expect(200);
});
