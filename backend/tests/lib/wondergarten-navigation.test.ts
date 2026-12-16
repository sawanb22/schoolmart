import { beforeEach, describe, expect, it, vi } from 'vitest';
import express from 'express';
import request from 'supertest';
import { validStructuredNavigation } from '../../src/lib/wondergarten-navigation';
const db = vi.hoisted(() => ({ home: vi.fn(), pages: vi.fn() }));
vi.mock('../../src/lib/prisma', () => ({ default: { page: { findFirst: db.home, findMany: db.pages } } }));
vi.mock('../../src/middleware/auth.middleware', () => ({
  verifyToken: vi.fn(),
  requireAdmin: vi.fn(),
  optionalAuth: vi.fn(),
}));
vi.mock('../../src/middleware/upload.middleware', () => ({ uploadDocument: { single: () => vi.fn() } }));
vi.mock('../../src/services/cms-cache', () => ({
  publicCmsCache: () => (_: unknown, __: unknown, next: () => void) => next(),
}));
vi.mock('../../src/services/page-content/page-content.service', () => ({ pageContentService: {} }));
vi.mock('../../src/services/page-content/after-content-write', () => ({ afterContentWrite: vi.fn() }));
vi.mock('../../src/services/bootstrap-pages', () => ({ bootstrapPages: vi.fn() }));
import router from '../../src/routes/pages.routes';
const app = express();
app.use('/api/pages', router);
const group = {
  id: 'spaces',
  label: 'Spaces',
  items: [{ label: 'Room', href: '/learning-spaces/wonder-room' }],
};
const header = {
  primaryItems: [group],
  searchPlaceholder: 'Search',
  cta: { label: 'Quote', href: '/request-quote' },
};
const footer = {
  groups: [group],
  contacts: [{ id: 'mail', label: 'Email', value: 'hello', href: 'mailto:hello@example.com' }],
  schoolmartReturnLink: { label: 'Schoolmart', href: '/' },
  legalLinks: [],
};
it.each([{ privateNote: 'secret' }, 'x'.repeat(501)])('rejects invalid descriptions on every link', description => {
  const badLink = { label: 'Link', href: '/design-planning', description };
  for (const data of [
    { wondergartenHeader: { ...header, cta: badLink } },
    { wondergartenFooter: { ...footer, legalLinks: [badLink] } },
    { wondergartenFooter: { ...footer, schoolmartReturnLink: badLink } },
  ]) {
    expect(validStructuredNavigation('wondergarten-home', data)).toBe(false);
  }
});

beforeEach(() => {
  vi.resetAllMocks();
  db.home.mockResolvedValue({
    pageData: {
      wondergartenHeader: header,
      wondergartenFooter: footer,
      wondergartenNavigation: [{ label: 'Home', href: '/' }],
      privateNote: 'secret',
    },
  });
  db.pages.mockResolvedValue([
    { slug: 'wondergarten-home' },
    { slug: 'kindergarten-design' },
    { slug: 'furniture' },
    { slug: 'wondergarten-page-room' },
  ]);
});
describe('structured navigation', () => {
  it('preserves HTTPS header links while restricting search and rejecting invalid URLs', async () => {
    const href = 'https://example.org/learn';
    const cta = { label: 'Learn', href };
    const settings = { ...header, cta, primaryItems: [{ ...group, href, items: [cta] }] };
    db.home.mockResolvedValue({ pageData: { wondergartenHeader: settings } });
    const result = await request(app).get('/api/pages/wondergarten/navigation');
    expect(result.body.pageData.wondergartenHeader).toEqual(settings);
    expect(validStructuredNavigation('wondergarten-home', { wondergartenHeader: { ...settings, searchTargetPath: href } })).toBe(false);
    for (const bad of ['https://user@example.org/path', 'https://schoolmart.in/p/old', '/x/../p/old', 'https:///']) {
      expect(validStructuredNavigation('wondergarten-home', { wondergartenHeader: { ...header, cta: { ...cta, href: bad } } })).toBe(false);
    }
  });
  it('validates nested links and restricts settings ownership', () => {
    expect(
      validStructuredNavigation('wondergarten-home', {
        wondergartenHeader: header,
        wondergartenFooter: footer,
      }),
    ).toBe(true);
    expect(validStructuredNavigation('home', { wondergartenHeader: header })).toBe(false);
    for (const href of ['/p/legacy', '//evil.test', '/\\evil', 'javascript:alert(1)'])
      expect(
        validStructuredNavigation('wondergarten-home', {
          wondergartenHeader: { ...header, cta: { label: 'Bad', href } },
        }),
      ).toBe(false);
  });
  it('returns only public navigation fields and mapped published paths', async () => {
    const response = await request(app).get('/api/pages/wondergarten/navigation');
    expect(response.status).toBe(200);
    expect(response.body.pageData).toEqual({
      wondergartenHeader: header,
      wondergartenFooter: footer,
      wondergartenNavigation: [{ label: 'Home', href: '/' }],
    });
    expect(response.body.publishedPaths).toEqual(['/', '/design-planning', '/room']);
    expect(db.home.mock.calls[0][0]).toEqual({
      where: { slug: 'wondergarten-home', published: true },
      select: { pageData: true },
    });
    expect(db.pages.mock.calls[0][0]).toEqual({ where: expect.objectContaining({ published: true }), select: { slug: true, pageData: true } });
  });
  it('keeps valid footer when header is invalid and strips private fields', async () => {
    db.home.mockResolvedValue({
      pageData: {
        wondergartenHeader: { ...header, cta: { label: 'bad', href: '//evil' } },
        wondergartenFooter: {
          ...footer,
          schoolmartReturnLink: { label: 'Schoolmart', href: 'https://schoolmart.in/' },
        },
        wondergartenNavigation: [{ label: 'Home', href: '/', privateNote: 'secret' }],
      },
    });
    const response = await request(app).get('/api/pages/wondergarten/navigation');
    expect(response.body.pageData.wondergartenHeader).toBeUndefined();
    expect(response.body.pageData.wondergartenFooter.schoolmartReturnLink.href).toBe(
      'https://schoolmart.in/',
    );
    expect(response.body.pageData.wondergartenNavigation).toEqual([{ label: 'Home', href: '/' }]);
  });
  it('allows blank descriptions and https logos while rejecting extra nested properties', () => {
    const next = {
      ...header,
      brandLogo: { src: 'https://images.example.com/logo.png', alt: '' },
      primaryItems: [{ ...group, description: '', items: [{ ...group.items[0], description: '' }] }],
    };
    expect(validStructuredNavigation('wondergarten-home', { wondergartenHeader: next })).toBe(true);
    expect(
      validStructuredNavigation('wondergarten-home', { wondergartenHeader: { ...next, secret: 'private' } }),
    ).toBe(false);
    expect(
      validStructuredNavigation('wondergarten-home', {
        wondergartenHeader: {
          ...next,
          primaryItems: [{ ...group, items: [{ ...group.items[0], secret: 'private' }] }],
        },
      }),
    ).toBe(false);
  });
  it('does not reveal draft home configuration', async () => {
    db.home.mockResolvedValue(null);
    db.pages.mockResolvedValue([]);
    const response = await request(app).get('/api/pages/wondergarten/navigation');
    expect(response.body).toEqual({ pageData: {}, publishedPaths: [] });
  });
});

it('removes private case studies and hidden images from the public page list', async () => {
  const caseStudies = [
    { slug: 'oak', published: true, gallery: [{ src: 'private-photo', visible: false }] },
    { slug: 'private-draft', published: false },
  ];
  db.pages.mockResolvedValueOnce([
    { slug: 'wondergarten-page-projects', pageData: { wondergartenProjects: { caseStudies } } },
    { slug: 'home', pageData: { title: 'Schoolmart' } },
  ]);
  const result = await request(app).get('/api/pages/published').expect(200);
  expect(result.text).not.toContain('private-');
  expect(result.text).toContain('oak');
  expect(result.text).toContain('Schoolmart');
});
