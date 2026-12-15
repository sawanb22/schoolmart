import { describe, it, expect } from 'vitest';
import { resolveSite, siteUrl, wondergartenEntry, wondergartenUrl } from './site-routing';
import { isWondergartenPath } from './site-paths';

describe('site routing', () => {
  it('recognizes only explicitly allowed hosts and staging prefix', () => {
    expect(resolveSite('wondergarten.localhost', 'http:', '5173', '/').site).toBe('wondergarten');
    expect(resolveSite('wondergarten.schoolmart.in', 'https:', '', '/').site).toBe('wondergarten');
    expect(resolveSite('preview.vercel.app', 'https:', '', '/preview/wondergarten/design-planning').basename).toBe('/preview/wondergarten');
    expect(resolveSite('evil.com', 'https:', '', '/preview/wondergarten').site).toBe('main');
    expect(resolveSite('preview.vercel.app', 'https:', '', '/preview/wondergartenx').site).toBe('main');
  });
  it('constructs cross-site destinations preserving queries and hashes', () => {
    expect(wondergartenUrl('localhost', 'http:', '5173', '/design-planning?x=1#intro')).toBe('http://wondergarten.localhost:5173/design-planning?x=1#intro');
    expect(wondergartenUrl('test.vercel.app', 'https:', '', '/?x=1#top')).toBe('https://test.vercel.app/preview/wondergarten?x=1#top');
    expect(wondergartenUrl('schoolmart.in', 'https:', '', '/')).toBe('https://wondergarten.schoolmart.in/');
    expect(siteUrl('https://schoolmart.in', '/login?next=x#top')).toBe('https://schoolmart.in/login?next=x#top');
  });
  it('rejects external redirects and only accepts known routes', () => {
    expect(() => siteUrl('https://schoolmart.in', '//evil.test')).toThrow();
    expect(() => siteUrl('https://schoolmart.in', '/\\evil.test')).toThrow();
    expect(isWondergartenPath('/design-planning')).toBe(true);
    expect(isWondergartenPath('/admin/pages')).toBe(true);
    expect(isWondergartenPath('/furniture')).toBe(true);
    expect(isWondergartenPath('/product/chair')).toBe(true);
    expect(isWondergartenPath('/campus-design')).toBe(false);
  });
});

it.each([
  ['localhost', 'http:', '5173', 'http://wondergarten.localhost:5173/'],
  ['review.vercel.app', 'https:', '', 'https://review.vercel.app/preview/wondergarten'],
  ['schoolmart.in', 'https:', '', 'https://wondergarten.schoolmart.in/'],
])('routes CMS and footer entries on %s', (hostname, protocol, port, home) => {
  const host = { hostname, protocol, port };
  expect(wondergartenEntry('https://wondergarten.schoolmart.in/', host)).toBe(home);
  expect(wondergartenEntry('/wondergartens', host)).toBe(home);
  expect(wondergartenEntry('/kindergarten-design', host)).toBe(home.replace(/\/$/, '') + '/design-planning');
  expect(wondergartenEntry('/science', host)).toBeUndefined();
});
