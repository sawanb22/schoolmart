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
  expect(text).toContain('Resources &amp; Guides for Early-Years Spaces.');
  expect(text).toContain('https://wondergarten.schoolmart.in/resources"');
  expect(text).not.toContain('campaign');
  expect(text).not.toContain('Institutional School Infrastructure');
  expect(JSON.parse(text.match(/application\/ld\+json">([^<]+)</)![1])).toMatchObject({ '@type': 'WebPage', name: 'Resources & Guides for Early-Years Spaces. | SchoolMart' });
  const edited = await get('/resources').expect(200).expect('X-Robots-Tag', 'noindex');
  expect(edited.text).toContain('New title');
  expect(edited.text).not.toContain('application/ld+json');
  await get('/resources').expect(404).expect('X-Robots-Tag', 'noindex');
});

it('checks separate nested room records and serves the search route locally as noindex', async () => {
  find.mockResolvedValueOnce(page).mockResolvedValueOnce(null);
  await get('/learning-spaces/story-room').expect(200);
  await get('/learning-spaces/art-studio').expect(404);
  expect(find.mock.calls.map(([query]) => query.where.slug)).toEqual([
    'wondergarten-room-story-room', 'wondergarten-room-art-studio',
  ]);
  const search = await get('/find-solutions?q=art%20studio').expect(200)
    .expect('X-Robots-Tag', 'noindex').expect('Cache-Control', 'no-store');
  expect(search.headers.location).toBeUndefined();
  expect(search.text).toContain('Find Solutions | SchoolMart');
  expect(search.text).toContain('name="robots" content="noindex"');
  expect(search.text).toContain('<div id="root"></div>');
  expect(find).toHaveBeenCalledTimes(2);
  await get('/request-quote?plan=annual').expect(302)
    .expect('Location', 'https://schoolmart.in/request-quote?plan=annual');
});

it('serves proxied Wondergarten search locally with legacy query input', async () => {
  const search = await request(app).get('/_sites/wondergarten/find-solutions?q=art%20studio')
    .expect(200).expect('X-Robots-Tag', 'noindex');
  expect(search.headers.location).toBeUndefined();
  expect(search.text).toContain('name="robots" content="noindex"');
  expect(search.text).toContain('<div id="root"></div>');
  expect(find).not.toHaveBeenCalled();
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

it('updates visible structured homepage metadata and honours SEO overrides on the next request', async () => {
  const hero = { heading: { title: 'World & Wonder', subtitle: 'Fresh & bright' }, heroMedia: { src: '/hero.jpg' }, heroSlides: [{ src: '' }, { src: '/slide.jpg' }] };
  find.mockResolvedValueOnce({ title: 'Home', pageData: { wondergartenHome: { hero } } })
    .mockResolvedValueOnce({ title: 'Home', pageData: { wondergartenHome: { hero }, seoTitle: 'Override', seoDescription: 'Custom', ogImage: '/override.jpg', noindex: true } })
    .mockResolvedValueOnce({ title: 'Home', pageData: { heroTitle: 'Safe fallback', wondergartenHome: { hero: { ...hero, visible: false } } } });
  const first = await get('/').expect(200);
  expect(first.text).toContain('World &amp; Wonder');
  expect(first.text).toContain('Fresh &amp; bright');
  expect(first.text).toContain('https://schoolmart.in/slide.jpg');
  expect(first.text).toContain('https://wondergarten.schoolmart.in/');
  const second = await get('/').expect(200).expect('X-Robots-Tag', 'noindex');
  expect(second.text).toContain('Override');
  expect(second.text).toContain('https://schoolmart.in/override.jpg');
  expect(second.text).not.toContain('application/ld+json');
  const hidden = await get('/').expect(200);
  expect(hidden.text).toContain('Safe fallback');
  expect(hidden.text).not.toContain('World &amp; Wonder');
});
it('derives design metadata from the kindergarten hero without affecting other pages', async () => {
  const data = { heroTitle: 'Legacy', kindergartenLayout: { hero: { headlineLine1: 'Play.', headlineAccentWord: 'Grow.', subtitle: 'Learn together', image: '/room.jpg' } } };
  find.mockResolvedValue({ title: 'Page', pageData: data });
  const design = await get('/design-planning').expect(200);
  expect(design.text).toContain('Play. Grow.');
  expect(design.text).toContain('Learn together');
  expect(design.text).toContain('https://schoolmart.in/room.jpg');
  const other = await get('/resources').expect(200);
  expect(other.text).toContain('Resources &amp; Guides for Early-Years Spaces.');
  expect(other.text).not.toContain('Play. Grow.');
});

it.each(['https://wondergarten.localhost/photo.jpg', 'https://preview.onrender.com/image.png', '//preview.test/image'])(
  'excludes non-public hero image %s from social cards', async src => {
    find.mockResolvedValueOnce({ title: 'Home', pageData: { wondergartenHome: { hero: { heroMedia: { src } } } } });
    const { text } = await get('/').expect(200);
    expect(text).not.toContain('og:image');
  },
);

it('uses the visible subtitle on legacy design records and respects overrides', async () => {
  find.mockResolvedValueOnce({ title: 'Design', pageData: { kindergartenLayout: { productsSection: {} } } })
    .mockResolvedValueOnce({ title: 'Design', pageData: { seoDescription: 'Custom copy' } });
  const legacy = await get('/design-planning').expect(200);
  expect(legacy.text).toContain('property="og:description" content="Beautiful, engaging and thoughtfully designed kindergarten spaces');
  const edited = await get('/design-planning').expect(200);
  expect(edited.text).toContain('property="og:description" content="Custom copy"');
});

it.each([
  ['/learning-resources', 'wondergartenLearningResources', 'hero'],
  ['/play-solutions', 'wondergartenPlaySolutions', 'hero'],
  ['/about-us', 'wondergartenAboutUs', 'hero'],
  ['/technology', 'wondergartenTechnology', 'hero'],
  ['/furniture', 'wondergartenFurnitureCatalogue', 'hero'],
  ['/learning-spaces', 'wondergartenLearningSpacesIndex', 'hero'],
  ['/learning-spaces/story-room', 'wondergartenLearningSpace', 'roomOverview'],
])('derives public metadata and strips filter queries on %s', async (path, field, section) => {
  find.mockResolvedValueOnce({title:'Page', pageData:{[field]:{[section]:{
    heading:{title:'Edited title',subtitle:'Edited description'},[path === '/learning-spaces' ? 'heroMedia' : 'heroImage']:{src:'/photo.jpg'},
  }}}});
  const response = await get(path + '?page=2').expect(200);
  expect(response.text).toContain('https://wondergarten.schoolmart.in' + path + '"');
  expect(response.text).toContain('Edited title');
  expect(response.text).toContain('Edited description');
  expect(response.text).toContain('https://schoolmart.in/photo.jpg');
  expect(response.text).not.toContain('?page=2');
});

it('matches technology defaults for incomplete drafts and preserves overrides', async () => {
  find.mockResolvedValueOnce({ title: 'Internal draft', pageData: {} });
  const response = await get('/technology').expect(200);
  expect(response.text).toContain('Classroom technology');
  expect(response.text).toContain('Purposeful screen and wall technology');
  expect(response.text).toContain('tech-interactive-learning.jpg');
  find.mockResolvedValueOnce({ title: 'Draft', pageData: { seoTitle: 'Approved metadata', wondergartenTechnology: { hero: { heroImage: {} } } } });
  const custom = await get('/technology').expect(200);
  expect(custom.text).toContain('Approved metadata');
  expect(custom.text).not.toContain('tech-interactive-learning.jpg');
});

it('uses the edited portfolio heading and serves only approved direct case studies', async () => {
  const study = { slug: 'oak', title: 'Oak campus', brief: 'Reading nooks', published: true };
  find.mockResolvedValue({ title: 'Portfolio', pageData: { wondergartenProjects: {
    hero: { title: 'Our featured spaces' }, caseStudies: [study, { slug: 'hidden', published: false }],
  } } });
  expect((await get('/projects').expect(200)).text).toContain('Our featured spaces');
  const detail = await get('/projects/oak').expect(200);
  expect(detail.text).toContain('https://wondergarten.schoolmart.in/projects/oak"');
  expect(detail.text).toContain('Oak campus');
  expect(detail.text).toContain('Reading nooks');
  await get('/projects/hidden').expect(404).expect('X-Robots-Tag', 'noindex');
  study.published = false;
  await get('/projects/oak').expect(404);
});

it('uses age-wise hero metadata and preserves editorial overrides', async () => {
  const path = '/age-wise-solutions';
  const pageData = { wondergartenAgeWise: { hero: { heading: { title: 'Age groups', subtitle: 'Rooms by age' } } } };
  find.mockResolvedValueOnce({ title: 'Stages', pageData })
    .mockResolvedValueOnce({ title: 'Stages', pageData: { ...pageData, seoTitle: 'Editor choice', noindex: true } })
    .mockResolvedValueOnce(null);
  const result = await get(path).expect(200);
  expect(result.text).toContain('https://wondergarten.schoolmart.in/age-wise-solutions"');
  expect(result.text).toContain('og:title" content="Age groups');
  expect(result.text).toContain('Rooms by age');
  expect((await get(path).expect('X-Robots-Tag', 'noindex')).text).toContain('Editor choice');
  await get(path).expect(404);
});

it('uses CMS resource metadata without listing protected file data', async () => {
  const pageData = { wondergartenResources: {
    hero: { heading: { title: 'Planning library', subtitle: 'Answers for schools' } },
    downloads: { items: [{ fileUrl: '/uploads/private.pdf', token: 'secret-token' }] },
  } };
  find.mockResolvedValueOnce({ title: 'Resources', pageData })
    .mockResolvedValueOnce({ title: 'Resources', pageData: { ...pageData, seoTitle: 'Library override' } });
  const result = await get('/resources').expect(200);
  expect(result.text).toContain('og:title" content="Planning library');
  expect(result.text).toContain('Answers for schools');
  expect(result.text).not.toMatch(/private\.pdf|secret-token/);
  expect((await get('/resources').expect(200)).text).toContain('Library override');
});

it.each([
  ['/complete-setup', 'wondergartenCompleteSetup'],
  ['/kindergarten-planner', 'wondergartenKindergartenPlanner'],
  ['/contact', 'wondergartenContact'],
])('keeps %s metadata tied to the published hero and omits visitor choices', async (path, field) => {
  const pageData = { [field]: { [path === '/kindergarten-planner' ? 'intro' : 'hero']: { heading: { title: 'Updated title', subtitle: 'Edited subtitle' } } } };
  find.mockResolvedValueOnce({ title: 'Page', pageData })
    .mockResolvedValueOnce({ title: 'Page', pageData: { ...pageData, seoTitle: 'Custom override', noindex: true } })
    .mockResolvedValueOnce(null);
  const result = await get(path + '?topic=test-topic&package=test-package').expect(200);
  expect(result.text).toContain('https://wondergarten.schoolmart.in' + path + '"');
  expect(result.text).toContain('og:title" content="Updated title');
  expect(result.text).toContain('Edited subtitle');
  expect(result.text).not.toMatch(/test-topic|test-package/);
  expect(JSON.parse(result.text.match(/application\/ld\+json">([^<]+)</)![1])).toMatchObject({ name: 'Updated title | SchoolMart' });
  const hidden = await get(path).expect(200).expect('X-Robots-Tag', 'noindex');
  expect(hidden.text).toContain('Custom override');
  await get(path).expect(404);
});

it('withholds a payload-hidden room and its metadata from public documents', async () => {
  find.mockResolvedValueOnce({ title: 'Private room', pageData: { wondergartenLearningSpace: { published: false } } });
  const response = await get('/learning-spaces/wonder-room').expect(404).expect('X-Robots-Tag', 'noindex');
  expect(response.text).not.toContain('Private room');
});

it('preserves the room hero when only overview content is hidden and truncates social copy', async () => {
  const description = 'Room planning for discovery and storytelling. '.repeat(6);
  find.mockResolvedValueOnce({ title: 'Story', pageData: {
    wondergartenLearningSpace: { roomOverview: { visible: false, heading: { subtitle: description } } },
  } });
  const { text } = await get('/learning-spaces/story-room').expect(200);
  const facts = JSON.parse(text.match(/application\/ld\+json">([^<]+)</)![1]);
  expect(facts.name).toMatch(/Story Room.*SchoolMart/);
  expect(facts.description.length).toBeLessThanOrEqual(160);
  expect(facts.description).toMatch(/\.\.\.$/);
  expect(text).toContain('og:description" content="' + facts.description + '"');
});
