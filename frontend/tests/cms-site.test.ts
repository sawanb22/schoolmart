import { expect, it } from 'vitest';
import { cmsPagePath, cmsPageSite, isNavigationHref } from '../src/lib/cms-site';
import { isCustomPageKey, SHARED_PATHS, WONDERGARTEN_PAGES } from '../src/lib/site-paths';
import { wondergartenSlug } from '../../backend/src/lib/site-pages';
import { WONDERGARTEN_PAGES as backendRoutes, validWondergartenNavigation } from '../../backend/src/lib/site-pages';

it('keeps custom paths clean and excludes shared or reserved destinations', () => {
  expect(cmsPagePath('wondergarten-page-learning-resources')).toBe('/learning-resources');
  expect(wondergartenSlug('/learning-resources')).toBe('wondergarten-page-learning-resources');
  expect(isNavigationHref('/p/old')).toBe(false);
  for (const path of [...SHARED_PATHS, '/design-planning', '/p/old', '/campus-design', '/bad--slug']) {
    expect(isCustomPageKey(path.slice(1))).toBe(false);
    expect(wondergartenSlug(path)).not.toBe('wondergarten-page-' + path.slice(1));
  }
});

it('uses the same registered site routes across both deployment packages', () => {
  expect(WONDERGARTEN_PAGES).toEqual(backendRoutes);
  expect(cmsPageSite('home')).toBe('main');
  expect(cmsPagePath('home')).toBe('/');
  for (const [path, slug] of Object.entries(backendRoutes)) {
    expect(cmsPageSite(slug)).toBe('wondergarten');
    expect(cmsPagePath(slug)).toBe(path);
  }
});

it('aligns browser and server validation for internal destinations', () => {
  for (const href of ['/', '/design-planning?source=menu#top', '//other.test', 'javascript:foo', '/\\other', '/bad\npath']) {
    expect(isNavigationHref(href)).toBe(validWondergartenNavigation([{label: 'Link', href}]));
  }
});
