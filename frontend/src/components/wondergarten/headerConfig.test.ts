import { resolveWgFooterConfig } from './footerConfig';
import { describe, expect, it } from 'vitest';
import { resolveSite } from '@/lib/site-routing';
import { SHARED_PATHS } from '@/lib/site-paths';
import {
  WG_HEADER_EDITOR_SCHEMA,
  WONDERGARTEN_TEMPLATE_KEYS,
  type WgFieldKind,
  type WgHeaderContract,
} from './contracts';
import {
  DEFAULT_WG_HEADER_CONFIG,
  extractPublishedWgPaths,
  filterHeaderSearchSuggestions,
  isCleanInternalPath,
  isCleanNavigationPath,
  isDestinationPublished,
  isSafeBrandLogoSrc,
  resolveWgDestination,
  resolveWgHeaderConfig,
} from './headerConfig';

describe('Wondergarten Header Contracts & Config (WG-06 T1)', () => {
  describe('WG_HEADER_EDITOR_SCHEMA & template contract stability', () => {
    it('keeps WONDERGARTEN_TEMPLATE_KEYS at the 7 page templates and defines valid WG_HEADER_EDITOR_SCHEMA sections', () => {
      expect(WONDERGARTEN_TEMPLATE_KEYS).toHaveLength(7);

      const validKinds = new Set<WgFieldKind>([
        'text',
        'textarea',
        'richtext',
        'media',
        'link',
        'boolean',
        'select',
        'document',
        'list',
      ]);

      expect(WG_HEADER_EDITOR_SCHEMA.length).toBeGreaterThanOrEqual(4);
      const sectionIds = new Set<string>();

      for (const section of WG_HEADER_EDITOR_SCHEMA) {
        expect(section.id.trim().length).toBeGreaterThan(0);
        expect(sectionIds.has(section.id)).toBe(false);
        sectionIds.add(section.id);
        expect(section.title.trim().length).toBeGreaterThan(0);
        expect(typeof section.supportsVisibility).toBe('boolean');
        expect(section.fields.length).toBeGreaterThan(0);

        const fieldKeys = new Set<string>();
        for (const field of section.fields) {
          expect(field.key.trim().length).toBeGreaterThan(0);
          expect(fieldKeys.has(field.key)).toBe(false);
          fieldKeys.add(field.key);
          expect(field.label.trim().length).toBeGreaterThan(0);
          expect(validKinds.has(field.kind)).toBe(true);
        }
      }

      const keys = WG_HEADER_EDITOR_SCHEMA.flatMap((s) => s.fields.map((f) => f.key));
      expect(keys).toEqual(
        expect.arrayContaining([
          'brandTitle',
          'brandLogo',
          'primaryItems',
          'searchEnabled',
          'searchPlaceholder',
          'searchTargetPath',
          'cta',
        ])
      );
    });
  });

  describe('DEFAULT_WG_HEADER_CONFIG wireframe structure', () => {
    it('defines the four wireframe groups, search defaults, CTA, and clean URLs without /p/', () => {
      expect(DEFAULT_WG_HEADER_CONFIG.brandTitle).toBe('Wondergarten');
      expect(DEFAULT_WG_HEADER_CONFIG.searchEnabled).toBe(true);
      expect(DEFAULT_WG_HEADER_CONFIG.searchPlaceholder).toBe(
        'Search spaces, furniture, planning...'
      );
      expect(DEFAULT_WG_HEADER_CONFIG.searchTargetPath).toBe('/find-solutions');
      expect(DEFAULT_WG_HEADER_CONFIG.cta).toEqual({
        label: 'Get a Quote',
        href: '/request-quote',
        visible: true,
      });

      expect(
        DEFAULT_WG_HEADER_CONFIG.primaryItems.map((group) => ({
          id: group.id,
          label: group.label,
        }))
      ).toEqual([
        { id: 'design-planning', label: 'Design & Planning' },
        { id: 'learning-spaces', label: 'Learning Spaces' },
        { id: 'furniture', label: 'Furniture' },
        { id: 'more', label: 'More' },
      ]);

      const [designGroup, spacesGroup, furnitureGroup, moreGroup] =
        DEFAULT_WG_HEADER_CONFIG.primaryItems;

      expect(designGroup.href).toBe('/design-planning');
      expect(designGroup.items.length).toBeGreaterThanOrEqual(3);
      expect(
        designGroup.items.every((item) => item.href.startsWith('/design-planning#'))
      ).toBe(true);

      expect(spacesGroup.href).toBe('/learning-spaces');
      expect(spacesGroup.items.map((i) => i.href)).toContain('/learning-spaces/wonder-room');
      expect(
        spacesGroup.items.every((item) => item.href.startsWith('/learning-spaces/'))
      ).toBe(true);

      expect(furnitureGroup.href).toBe('/furniture');
      expect(
        furnitureGroup.items.some((item) => item.href.startsWith('/furniture?category='))
      ).toBe(true);

      const moreHrefs = moreGroup.items.map((item) => item.href);
      expect(moreHrefs).toEqual(
        expect.arrayContaining([
          '/learning-resources',
          '/technology',
          '/play-solutions',
          '/complete-setup',
          '/age-wise-solutions',
          '/kindergarten-planner',
          '/completed-projects',
          '/catalogues',
          '/resources',
          '/about-us',
          '/contact-us',
        ])
      );

      for (const group of DEFAULT_WG_HEADER_CONFIG.primaryItems) {
        if (group.href) {
          expect(isCleanNavigationPath(group.href)).toBe(true);
          expect(group.href).not.toMatch(/^\/p(?:\/|$)/i);
        }
        for (const item of group.items) {
          expect(isCleanNavigationPath(item.href)).toBe(true);
          expect(item.href).not.toMatch(/^\/p(?:\/|$)/i);
        }
      }
    });
  });

  describe('isCleanNavigationPath', () => {
    it('accepts clean internal paths and safe http(s) URLs while rejecting /p/ and unsafe inputs', () => {
      expect(isCleanNavigationPath('/')).toBe(true);
      expect(isCleanNavigationPath('/design-planning')).toBe(true);
      expect(isCleanNavigationPath('/design-planning#process')).toBe(true);
      expect(isCleanNavigationPath('/furniture?category=soft-play')).toBe(true);
      expect(isCleanNavigationPath('/play-solutions')).toBe(true);
      expect(isCleanNavigationPath('/product/birch-chair')).toBe(true);
      expect(isCleanNavigationPath('https://schoolmart.in/request-quote')).toBe(true);
      expect(isCleanNavigationPath('http://localhost:5173/furniture')).toBe(true);

      expect(isCleanNavigationPath('')).toBe(false);
      expect(isCleanNavigationPath('   ')).toBe(false);
      expect(isCleanNavigationPath(null)).toBe(false);
      expect(isCleanNavigationPath(undefined)).toBe(false);
      expect(isCleanNavigationPath(42)).toBe(false);
      expect(isCleanNavigationPath('/p')).toBe(false);
      expect(isCleanNavigationPath('/p/')).toBe(false);
      expect(isCleanNavigationPath('/p/kindergarten-design')).toBe(false);
      expect(isCleanNavigationPath('/P/legacy-slug?x=1')).toBe(false);
      expect(isCleanNavigationPath('/./p/legacy')).toBe(false);
      expect(isCleanNavigationPath('/x/../p/legacy')).toBe(false);
      expect(isCleanNavigationPath('/foo/../p?x=1')).toBe(false);
      expect(isCleanNavigationPath('https://wondergarten.schoolmart.in/p/legacy')).toBe(false);
      expect(isCleanNavigationPath('https://schoolmart.in/p/legacy')).toBe(false);
      expect(isCleanNavigationPath('https://schoolmart.in/./p/legacy')).toBe(false);
      expect(isCleanNavigationPath('http://wondergarten.localhost:5173/p/legacy')).toBe(false);
      expect(isCleanNavigationPath('http://localhost:5173/p/legacy')).toBe(false);
      expect(
        isCleanNavigationPath('https://schoolmart-demo.vercel.app/preview/wondergarten/p/legacy')
      ).toBe(false);
      expect(
        isCleanNavigationPath(
          'https://schoolmart-demo.vercel.app/preview/wondergarten/x/../p/legacy'
        )
      ).toBe(false);
      expect(isCleanNavigationPath('https://schoolmart-demo.vercel.app/p/legacy')).toBe(false);
      expect(isCleanNavigationPath('https://partner.example.org/p/guide')).toBe(true);
      expect(isCleanNavigationPath('javascript:alert(1)')).toBe(false);
      expect(isCleanNavigationPath('JAVASCRIPT:void(0)')).toBe(false);
      expect(isCleanNavigationPath('vbscript:msgbox(1)')).toBe(false);
      expect(isCleanNavigationPath('data:text/html,<script>alert(1)</script>')).toBe(false);
      expect(isCleanNavigationPath('//evil.test/phish')).toBe(false);
      expect(isCleanNavigationPath('/\\evil.test')).toBe(false);
      expect(isCleanNavigationPath('/bad\npath')).toBe(false);
      expect(isCleanNavigationPath('/bad\u0000path')).toBe(false);
      expect(isCleanNavigationPath('/bad\u007fpath')).toBe(false);
      expect(isCleanNavigationPath('design-planning')).toBe(false);
      expect(isCleanNavigationPath('#section-only')).toBe(false);
      expect(isCleanNavigationPath('mailto:hello@schoolmart.in')).toBe(false);
      expect(isCleanNavigationPath('https://user:pass@evil.test/login')).toBe(false);
    });
  });

  describe('resolveWgDestination', () => {
    it('routes Wondergarten links to router-link and shared links to mainOrigin on wondergarten.localhost', () => {
      const ctx = resolveSite('wondergarten.localhost', 'http:', '5173', '/design-planning');

      expect(resolveWgDestination('/design-planning?src=nav#zones', ctx)).toEqual({
        kind: 'router-link',
        href: '/design-planning?src=nav#zones',
        isShared: false,
        pathname: '/design-planning',
      });

      expect(resolveWgDestination('/furniture?category=soft-play#catalog', ctx)).toEqual({
        kind: 'router-link',
        href: '/furniture?category=soft-play#catalog',
        isShared: false,
        pathname: '/furniture',
      });

      expect(resolveWgDestination('/find-solutions?q=wooden+chairs', ctx)).toEqual({
        kind: 'router-link',
        href: '/find-solutions?q=wooden+chairs',
        isShared: false,
        pathname: '/find-solutions',
      });

      expect(resolveWgDestination('/request-quote', ctx)).toEqual({
        kind: 'anchor',
        href: 'http://localhost:5173/request-quote',
        isShared: true,
        pathname: '/request-quote',
      });
    });

    it('routes shared paths to https://schoolmart.in in the same tab on wondergarten.schoolmart.in', () => {
      const ctx = resolveSite('wondergarten.schoolmart.in', 'https:', '', '/');

      expect(resolveWgDestination('/', ctx)).toEqual({
        kind: 'router-link',
        href: '/',
        isShared: false,
        pathname: '/',
      });

      expect(resolveWgDestination('/request-quote?ref=wg', ctx)).toEqual({
        kind: 'anchor',
        href: 'https://schoolmart.in/request-quote?ref=wg',
        isShared: true,
        pathname: '/request-quote',
      });

      expect(
        resolveWgDestination('/catalogues', ctx, { openInNewTab: true })
      ).toEqual({
        kind: 'anchor',
        href: 'https://schoolmart.in/catalogues',
        isShared: true,
        pathname: '/catalogues',
        target: '_blank',
        rel: 'noopener noreferrer',
      });
    });

    it('escapes /preview/wondergarten basename for shared links while keeping Wondergarten routes inside basename', () => {
      const ctx = resolveSite(
        'schoolmart-demo.vercel.app',
        'https:',
        '',
        '/preview/wondergarten/design-planning'
      );

      expect(ctx.basename).toBe('/preview/wondergarten');

      expect(resolveWgDestination('/learning-spaces/wonder-room?tab=plan#floor', ctx)).toEqual({
        kind: 'router-link',
        href: '/learning-spaces/wonder-room?tab=plan#floor',
        isShared: false,
        pathname: '/learning-spaces/wonder-room',
      });

      expect(resolveWgDestination('/contact-us?topic=turnkey', ctx)).toEqual({
        kind: 'anchor',
        href: 'https://schoolmart-demo.vercel.app/contact-us?topic=turnkey',
        isShared: true,
        pathname: '/contact-us',
      });
    });

    it('builds full wondergartenUrl targets when hosted off-site on main Schoolmart', () => {
      const vercelMainCtx = resolveSite('schoolmart-demo.vercel.app', 'https:', '', '/furniture');
      expect(
        resolveWgDestination('/design-planning?step=2#process', vercelMainCtx, {
          currentLocation: { hostname: 'schoolmart-demo.vercel.app', protocol: 'https:', port: '' },
        })
      ).toEqual({
        kind: 'anchor',
        href: 'https://schoolmart-demo.vercel.app/preview/wondergarten/design-planning?step=2#process',
        isShared: false,
        pathname: '/design-planning',
      });

      const localMainCtx = resolveSite('localhost', 'http:', '5173', '/');
      expect(resolveWgDestination('/design-planning', localMainCtx)).toEqual({
        kind: 'anchor',
        href: 'http://wondergarten.localhost:5173/design-planning',
        isShared: false,
        pathname: '/design-planning',
      });
    });

    it('handles external URLs safely and returns null for invalid or /p/ URLs', () => {
      const ctx = resolveSite('wondergarten.schoolmart.in', 'https:', '', '/');

      expect(resolveWgDestination('https://partner.example.org/guide?v=1', ctx)).toEqual({
        kind: 'anchor',
        href: 'https://partner.example.org/guide?v=1',
        isShared: false,
        pathname: '/guide',
        target: '_blank',
        rel: 'noopener noreferrer',
      });

      expect(
        resolveWgDestination('https://partner.example.org/guide', ctx, { openInNewTab: false })
      ).toEqual({
        kind: 'anchor',
        href: 'https://partner.example.org/guide',
        isShared: false,
        pathname: '/guide',
      });

      expect(resolveWgDestination('/p/old-page', ctx)).toBeNull();
      expect(resolveWgDestination('/./p/legacy', ctx)).toBeNull();
      expect(resolveWgDestination('/x/../p/legacy', ctx)).toBeNull();
      expect(resolveWgDestination('https://wondergarten.schoolmart.in/p/legacy', ctx)).toBeNull();
      expect(resolveWgDestination('https://schoolmart.in/p/legacy', ctx)).toBeNull();
      expect(
        resolveWgDestination('https://schoolmart-demo.vercel.app/preview/wondergarten/p/legacy', ctx)
      ).toBeNull();
      expect(
        resolveWgDestination('https://custom-stage.example/p/legacy', {
          site: 'wondergarten',
          mainOrigin: 'https://custom-stage.example',
          basename: '',
        })
      ).toBeNull();
      expect(resolveWgDestination('javascript:alert(1)', ctx)).toBeNull();
      expect(resolveWgDestination('//evil.test/redirect', ctx)).toBeNull();
      expect(resolveWgDestination('', ctx)).toBeNull();
    });
  });

  describe('isCleanInternalPath & isSafeBrandLogoSrc', () => {
    it('restricts internal paths strictly to clean leading / routes without // or /p/', () => {
      expect(isCleanInternalPath('/furniture')).toBe(true);
      expect(isCleanInternalPath('/design-planning?tab=catalogue#zones')).toBe(true);

      expect(isCleanInternalPath('https://schoolmart.in/furniture')).toBe(false);
      expect(isCleanInternalPath('https://evil.test/search')).toBe(false);
      expect(isCleanInternalPath('//evil.test/search')).toBe(false);
      expect(isCleanInternalPath('/p/legacy')).toBe(false);
      expect(isCleanInternalPath('/./p/legacy')).toBe(false);
      expect(isCleanInternalPath('/x/../p/legacy')).toBe(false);
      expect(isCleanInternalPath('furniture')).toBe(false);
      expect(isCleanInternalPath('#zones')).toBe(false);
    });

    it('accepts safe brand logo paths, http(s) URLs, and raster data URIs while rejecting //, ftp:, backslashes, and SVG data URIs', () => {
      expect(isSafeBrandLogoSrc('/uploads/wg-logo.svg')).toBe(true);
      expect(isSafeBrandLogoSrc('/images/kindergarten/logo.png')).toBe(true);
      expect(isSafeBrandLogoSrc('https://cdn.schoolmart.in/logo.webp')).toBe(true);
      expect(isSafeBrandLogoSrc('data:image/png;base64,iVBORw0KGgo=')).toBe(true);
      expect(isSafeBrandLogoSrc('data:image/jpeg;base64,AAAA')).toBe(true);
      expect(isSafeBrandLogoSrc('data:image/webp;base64,AAAA')).toBe(true);
      expect(isSafeBrandLogoSrc('data:image/gif;base64,AAAA')).toBe(true);
      expect(isSafeBrandLogoSrc('data:image/avif;base64,AAAA')).toBe(true);

      expect(isSafeBrandLogoSrc('data:image/svg+xml,<svg></svg>')).toBe(false);
      expect(isSafeBrandLogoSrc('data:image/svg+xml;base64,PHN2Zz4=')).toBe(false);
      expect(isSafeBrandLogoSrc('//evil.test/logo.png')).toBe(false);
      expect(isSafeBrandLogoSrc('ftp://files.example.com/logo.png')).toBe(false);
      expect(isSafeBrandLogoSrc('/\\evil.test/logo.png')).toBe(false);
      expect(isSafeBrandLogoSrc('https://example.com/\\logo.png')).toBe(false);
      expect(isSafeBrandLogoSrc('/./p/legacy-logo.png')).toBe(false);
      expect(isSafeBrandLogoSrc('https://user:pass@example.com/logo.png')).toBe(false);
      expect(isSafeBrandLogoSrc('/bad\nlogo.png')).toBe(false);
    });
  });

  describe('extractPublishedWgPaths & isDestinationPublished', () => {
    it('returns undefined when pagesPayload is not an array so stubbed object responses do not hide menus', () => {
      expect(extractPublishedWgPaths(undefined)).toBeUndefined();
      expect(extractPublishedWgPaths(null)).toBeUndefined();
      expect(extractPublishedWgPaths({ id: 1, slug: 'published', published: true })).toBeUndefined();
      expect(extractPublishedWgPaths('not-an-array')).toBeUndefined();
    });

    it('extracts only published Wondergarten paths and maps custom pages cleanly', () => {
      const paths = extractPublishedWgPaths([
        { slug: 'wondergarten-home', published: true },
        { slug: 'kindergarten-design', published: true },
        { slug: 'wondergarten-wonder-room', published: false },
        { slug: 'wondergarten-page-about-us', published: true },
        { slug: 'wondergarten-page-play-solutions', published: true },
        { slug: 'wondergarten-page-curriculum-guide', published: true },
        { slug: 'wondergarten-page-admin', published: true },
        { slug: 'wondergarten-page-learning-resources', published: true },
        { slug: 'wondergarten-page-technology', published: false },
        { slug: 'wondergarten-page-', published: true },
        { slug: 'smart-classrooms', published: true },
        { slug: 'home', published: true },
      ]);

      expect(paths).toBeInstanceOf(Set);
      expect(Array.from(paths!).sort()).toEqual([
        '/',
        '/about-us',
        '/curriculum-guide',
        '/design-planning',
        '/learning-resources',
        '/play-solutions',
      ]);
      expect(extractPublishedWgPaths([])).toEqual(new Set());
    });

    it('checks destination publication while always allowing /, external URLs, and SHARED_PATHS', () => {
      const published = new Set(['/design-planning']);

      expect(isDestinationPublished('/p/legacy', undefined)).toBe(false);
      expect(isDestinationPublished('javascript:alert(1)', undefined)).toBe(false);
      expect(isDestinationPublished('/technology', undefined)).toBe(true);

      expect(isDestinationPublished('/', published)).toBe(true);
      expect(isDestinationPublished('/find-solutions', published)).toBe(true);
      expect(isDestinationPublished('https://wondergarten.schoolmart.in/find-solutions?q=chairs', published)).toBe(true);
      expect(isDestinationPublished('/design-planning#process', published)).toBe(true);
      expect(isDestinationPublished('/design-planning/', published)).toBe(true);
      expect(isDestinationPublished('https://external.example.com/pdf', published)).toBe(true);
      expect(isDestinationPublished('https://wondergarten.schoolmart.in/design-planning', published)).toBe(true);
      expect(isDestinationPublished('https://wondergarten.schoolmart.in/technology', published)).toBe(false);
      expect(isDestinationPublished('https://schoolmart.vercel.app/preview/wondergarten/technology', published)).toBe(false);

      for (const shared of ['/request-quote', '/contact-us', '/completed-projects', '/catalogues']) {
        expect(SHARED_PATHS).toContain(shared);
        expect(isDestinationPublished(`${shared}?view=wg`, published)).toBe(true);
      }

      expect(isDestinationPublished('/learning-spaces/wonder-room', published)).toBe(false);
      expect(isDestinationPublished('/technology', published)).toBe(false);
      expect(isDestinationPublished('/p/kindergarten-design', published)).toBe(false);
    });
  });

  describe('resolveWgHeaderConfig', () => {
    it('returns wireframe defaults cleanly without mutating DEFAULT_WG_HEADER_CONFIG', () => {
      const resolved = resolveWgHeaderConfig(null);
      expect(resolved.brandTitle).toBe('Wondergarten');
      expect(resolved.primaryItems).toHaveLength(4);
      resolved.primaryItems[0].label = 'Mutated';
      expect(DEFAULT_WG_HEADER_CONFIG.primaryItems[0].label).toBe('Design & Planning');
    });

    it('sanitizes /p/, unsafe schemes, visible: false items, and preserves >120-char labels', () => {
      const longTitle =
        'Early Childhood Spatial Architecture, Biophilic Sensory Play Environments and Custom Birchwood Classroom Solutions Studio for Preschools';
      expect(longTitle.length).toBeGreaterThan(120);

      const resolved = resolveWgHeaderConfig({
        wondergartenHeader: {
          brandTitle: longTitle,
          brandLogo: { src: 'javascript:alert(1)', alt: 'Bad logo' },
          searchEnabled: true,
          searchTargetPath: '/p/bad-search',
          cta: { label: 'Bad CTA', href: '//evil.test/steal' },
          primaryItems: [
            {
              id: 'hidden-group',
              label: 'Hidden Group',
              href: '/design-planning',
              visible: false,
              items: [{ label: 'Still Hidden', href: '/furniture' }],
            },
            {
              id: 'custom-group',
              label: longTitle,
              href: '/p/legacy-group',
              items: [
                { label: longTitle, href: '/design-planning#process' },
                { label: 'Legacy Item', href: '/p/old-item' },
                { label: 'XSS Item', href: 'javascript:alert(2)' },
                { label: 'Protocol Relative', href: '//evil.test/bad' },
                { label: 'Hidden Item', href: '/furniture', visible: false },
              ],
            },
            {
              id: 'empty-after-strip',
              label: 'Unsafe Only',
              href: 'javascript:void(0)',
              items: [{ label: 'Old', href: '/p/bad' }],
            },
          ],
        },
      });

      expect(resolved.brandTitle).toBe(longTitle);
      expect(resolved.brandLogo).toBeUndefined();
      expect(resolved.searchTargetPath).toBe('/find-solutions');
      expect(resolved.cta).toEqual({
        label: 'Bad CTA',
        href: '',
        visible: false,
      });

      expect(resolved.primaryItems).toHaveLength(1);
      expect(resolved.primaryItems[0]).toEqual({
        id: 'custom-group',
        label: longTitle,
        items: [{ label: longTitle, href: '/design-planning#process' }],
      });

      const withValidOverrides = resolveWgHeaderConfig({
        wondergartenHeader: {
          brandLogo: { src: '/uploads/wg-logo.svg', alt: 'Wondergarten Logo', width: 140, height: 36 },
          searchEnabled: false,
          searchPlaceholder: 'Find classroom kits...',
          searchTargetPath: '/catalogues',
        },
      });

      expect(withValidOverrides.brandLogo).toEqual({
        src: '/uploads/wg-logo.svg',
        alt: 'Wondergarten Logo',
        width: 140,
        height: 36,
      });
      expect(withValidOverrides.searchEnabled).toBe(false);
      expect(withValidOverrides.searchPlaceholder).toBe('Find classroom kits...');
      expect(withValidOverrides.searchTargetPath).toBe('/catalogues');

      const rejectedExternalSearchAndUnsafeLogos = resolveWgHeaderConfig({
        wondergartenHeader: {
          brandLogo: { src: 'data:image/svg+xml,<svg></svg>', alt: 'SVG Data Logo' },
          searchTargetPath: 'https://evil.example.com/search',
        },
      });
      expect(rejectedExternalSearchAndUnsafeLogos.brandLogo).toBeUndefined();
      expect(rejectedExternalSearchAndUnsafeLogos.searchTargetPath).toBe('/find-solutions');

      expect(
        resolveWgHeaderConfig({
          wondergartenHeader: {
            brandLogo: { src: 'ftp://files.example.com/logo.png', alt: 'FTP Logo' },
            searchTargetPath: 'https://schoolmart.in/furniture',
          },
        }).brandLogo
      ).toBeUndefined();
      expect(
        resolveWgHeaderConfig({
          wondergartenHeader: {
            searchTargetPath: 'https://schoolmart.in/furniture',
          },
        }).searchTargetPath
      ).toBe('/find-solutions');
    });

    it('merges WG-03 flat wondergartenNavigation both without and alongside wondergartenHeader without duplicating', () => {
      const mergedFromDefaults = resolveWgHeaderConfig({
        wondergartenNavigation: [
          { label: 'Spatial Design Studio', href: '/design-planning' },
          { label: 'Wonder Flagship Room', href: '/learning-spaces/wonder-room' },
          { label: 'Summer Camp Showcase', href: '/summer-camp' },
          { label: 'Summer Camp Updated', href: '/summer-camp' },
          { label: 'Legacy Link', href: '/p/old-nav' },
          { label: 'Bad Script', href: 'javascript:alert(1)' },
        ],
      });

      const designGroup = mergedFromDefaults.primaryItems.find((g) => g.id === 'design-planning');
      expect(designGroup?.label).toBe('Spatial Design Studio');

      const spacesGroup = mergedFromDefaults.primaryItems.find((g) => g.id === 'learning-spaces');
      expect(spacesGroup?.label).toBe('Learning Spaces');
      expect(
        spacesGroup?.items.find((i) => i.href === '/learning-spaces/wonder-room')?.label
      ).toBe('Wonder Flagship Room');

      const moreGroup = mergedFromDefaults.primaryItems.find((g) => g.id === 'more');
      expect(moreGroup?.items.filter((i) => i.href === '/summer-camp')).toEqual([
        { label: 'Summer Camp Updated', href: '/summer-camp' },
      ]);
      expect(moreGroup?.items.some((i) => i.href === '/design-planning')).toBe(false);
      expect(moreGroup?.items.some((i) => i.href === '/learning-spaces/wonder-room')).toBe(false);
      expect(moreGroup?.items.some((i) => i.href.startsWith('/p/'))).toBe(false);

      const mergedWithCustomHeader = resolveWgHeaderConfig({
        wondergartenHeader: {
          primaryItems: [
            {
              id: 'furniture',
              label: 'Furniture',
              href: '/furniture',
              items: [{ label: 'Tables', href: '/furniture?category=tables' }],
            },
          ],
          searchPlaceholder: 'Search WG...',
          cta: { label: 'Get a Quote', href: '/request-quote', visible: true },
        },
        wondergartenNavigation: [
          { label: 'Classroom Furniture', href: '/furniture' },
          { label: 'Open House', href: '/open-house' },
        ],
      });

      expect(mergedWithCustomHeader.primaryItems).toHaveLength(2);
      expect(mergedWithCustomHeader.primaryItems[0].label).toBe('Classroom Furniture');
      expect(mergedWithCustomHeader.primaryItems[1]).toEqual({
        id: 'more',
        label: 'More',
        items: [{ label: 'Open House', href: '/open-house' }],
      });
    });

    it('hides unpublished Wondergarten routes and prunes empty groups while preserving SHARED_PATHS', () => {
      const onlyDesignPublished = new Set(['/design-planning']);
      const resolved = resolveWgHeaderConfig(null, { publishedPaths: onlyDesignPublished });

      expect(resolved.cta).toEqual({
        label: 'Get a Quote',
        href: '/request-quote',
        visible: true,
      });

      const groupIds = resolved.primaryItems.map((g) => g.id);
      expect(groupIds).toEqual(['design-planning', 'more']);
      expect(groupIds).not.toContain('learning-spaces');

      const moreGroup = resolved.primaryItems.find((g) => g.id === 'more');
      expect(moreGroup?.items.map((i) => i.href)).toEqual([
        '/completed-projects',
        '/catalogues',
        '/contact-us',
      ]);

      const customOnlyPublished = resolveWgHeaderConfig(
        {
          wondergartenHeader: {
            primaryItems: [
              {
                id: 'draft-group',
                label: 'Draft Room',
                href: '/learning-spaces/draft-room',
                items: [{ label: 'Sensory Corner', href: '/learning-spaces/sensory-room' }],
              },
              {
                id: 'design-no-children',
                label: 'Design Overview',
                href: '/design-planning',
                items: [{ label: 'Draft Resource', href: '/resources' }],
              },
            ],
            searchPlaceholder: 'Search...',
            cta: { label: 'Planner CTA', href: '/kindergarten-planner', visible: true },
          },
        },
        { publishedPaths: onlyDesignPublished }
      );

      expect(customOnlyPublished.primaryItems).toEqual([
        {
          id: 'design-no-children',
          label: 'Design Overview',
          href: '/design-planning',
          items: [],
        },
      ]);
      expect(customOnlyPublished.cta.visible).toBe(false);
    });
  });

  describe('filterHeaderSearchSuggestions', () => {
    it('returns deduplicated matches sorted with prefix matches before substring matches and respects limit', () => {
      expect(filterHeaderSearchSuggestions(DEFAULT_WG_HEADER_CONFIG, '')).toEqual([]);
      expect(filterHeaderSearchSuggestions(DEFAULT_WG_HEADER_CONFIG, '   ')).toEqual([]);
      expect(filterHeaderSearchSuggestions(DEFAULT_WG_HEADER_CONFIG, 'play', 0)).toEqual([]);

      const playMatches = filterHeaderSearchSuggestions(DEFAULT_WG_HEADER_CONFIG, 'play');
      expect(playMatches.length).toBeGreaterThanOrEqual(3);
      expect(playMatches[0].label).toBe('Play Solutions');
      expect(playMatches.map((m) => m.href)).toEqual(
        Array.from(new Set(playMatches.map((m) => m.href)))
      );

      const wonderConfig: WgHeaderContract = {
        ...DEFAULT_WG_HEADER_CONFIG,
        primaryItems: [
          {
            id: 'spaces',
            label: 'Learning Spaces',
            href: '/learning-spaces/wonder-room',
            items: [
              { label: 'Wonder Room', href: '/learning-spaces/wonder-room' },
              { label: 'Hidden Wonder', href: '/learning-spaces/hidden', visible: false },
            ],
          },
        ],
      };

      const wonderMatches = filterHeaderSearchSuggestions(wonderConfig, 'wonder', 5);
      expect(wonderMatches).toEqual([
        {
          label: 'Wonder Room',
          href: '/learning-spaces/wonder-room',
          groupLabel: 'Learning Spaces',
        },
      ]);

      const limited = filterHeaderSearchSuggestions(DEFAULT_WG_HEADER_CONFIG, 'a', 2);
      expect(limited).toHaveLength(2);

      const unlimited = filterHeaderSearchSuggestions(DEFAULT_WG_HEADER_CONFIG, 'a', Infinity);
      expect(unlimited.length).toBeGreaterThan(8);
      expect(unlimited).toEqual(
        filterHeaderSearchSuggestions(DEFAULT_WG_HEADER_CONFIG, 'a', 1000)
      );
      expect(filterHeaderSearchSuggestions(DEFAULT_WG_HEADER_CONFIG, 'a', Number.NaN)).toEqual([]);
      expect(filterHeaderSearchSuggestions(DEFAULT_WG_HEADER_CONFIG, 'a', -Infinity)).toEqual([]);
    });
  });
});

it.each([true, false])('keeps contact and setup navigation in sync with publication (%s)', live => {
  const options = { publishedPaths: new Set(live ? ['/contact', '/complete-setup'] : []) };
  const header = resolveWgHeaderConfig(undefined, options);
  const footer = resolveWgFooterConfig(undefined, options);
  const target = live ? '/contact' : '/contact-us';
  for (const groups of [header.primaryItems, footer.groups]) {
    const links = groups.flatMap(group => group.items.map(item => item.href));
    expect(links).toContain(target);
    expect(links.includes('/complete-setup')).toBe(live);
  }
  expect(footer.contacts.find(item => item.id === 'consultation')?.href).toBe(target);
});
