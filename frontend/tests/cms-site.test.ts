import { formatCanonicalUrl } from '../src/components/seo/Seo';
import { canonicalUrl, mainPagePath } from '../../backend/src/lib/site-pages';
import { fixedSchoolmartRoutes, legacyPagePath } from '../src/lib/legacy-page-path';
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

it('maps reserved article names to the same destinations as legacy redirects', () => {
  for (const slug of [...fixedSchoolmartRoutes, 'learning-resources']) {
    expect(mainPagePath(slug, 'article')).toBe(legacyPagePath(slug));
  }
});

it('uses matching public canonical URLs in the browser and server for both sites', () => {
  for (const site of ['main', 'wondergarten'] as const) {
    for (const path of [...Object.keys(backendRoutes), '/learning-resources']) {
      const origin = site === 'main' ? 'https://schoolmart.in' : 'https://wondergarten.schoolmart.in';
      expect(formatCanonicalUrl(path + '?campaign=1#intro', origin)).toBe(canonicalUrl(site, path));
    }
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

it('keeps the independently deployed room metadata defaults aligned with the visible room presets', async () => {
  const { DEFAULT_LEARNING_SPACES_CATALOG } = await import('../src/components/wondergarten/learning-spaces/learningSpacesConfig');
  const { default: defaults } = await import('../../backend/src/lib/room-hero-defaults.json');
  expect(defaults).toEqual(Object.fromEntries(DEFAULT_LEARNING_SPACES_CATALOG.map(({ key, roomOverview }) => [
    key, { title: roomOverview.heading.title, description: roomOverview.heading.subtitle, image: roomOverview.heroImage.src },
  ])));
});
