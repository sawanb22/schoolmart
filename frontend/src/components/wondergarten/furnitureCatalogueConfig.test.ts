import { describe, expect, it } from 'vitest';
import { extractRuleSelectors, splitTopLevelSelectors } from './cssTestHelpers';
import {
  DEFAULT_WG_FURNITURE_CATALOGUE_CONFIG,
  buildPaginationItems,
  extractCatalogueErrorInfo,
  isCleanCatalogueHref,
  mergeFacetOptions,
  parseProductSpecifications,
  resolveWgFurnitureCatalogueConfig,
  safeMainProductUrl,
} from './furnitureCatalogueConfig';

const NODE_FS_SPECIFIER: string = 'node:fs';
const NODE_PATH_SPECIFIER: string = 'node:path';
const NODE_PROCESS_SPECIFIER: string = 'node:process';

async function readCatalogueCss(): Promise<string> {
  const fs = (await import(/* @vite-ignore */ NODE_FS_SPECIFIER)) as {
    existsSync: (file: string) => boolean;
    readFileSync: (file: string, encoding: 'utf8') => string;
  };
  const pathMod = (await import(/* @vite-ignore */ NODE_PATH_SPECIFIER)) as {
    resolve: (...segments: string[]) => string;
  };
  const proc = (await import(/* @vite-ignore */ NODE_PROCESS_SPECIFIER)) as {
    cwd: () => string;
  };
  const cssPath = pathMod.resolve(proc.cwd(), 'src/components/wondergarten/furniture-catalogue.css');
  const altPath = pathMod.resolve(
    proc.cwd(),
    'frontend/src/components/wondergarten/furniture-catalogue.css'
  );
  const targetPath = fs.existsSync(cssPath) ? cssPath : altPath;
  return fs.readFileSync(targetPath, 'utf8');
}

describe('furnitureCatalogueConfig', () => {
  it('hydrates defaults, preserves CMS overrides, and rejects legacy /p/ URLs', () => {
    const resolved = resolveWgFurnitureCatalogueConfig(
      {
        wondergartenFurnitureCatalogue: {
          hero: {
            heading: {
              eyebrow: 'Early Years Range',
              title: 'Classroom Furniture.',
              subtitle: 'Custom birch joinery.',
            },
            brochureSlug: 'Invalid Slug!!',
            primaryCta: {
              label: 'Bad Link',
              href: '/p/legacy-quote',
              visible: true,
            },
          },
          filterFacets: {
            emptyMessage: 'Try fewer filters.',
            filters: {
              ageGroups: ['Nursery', 'nursery', 'UKG'],
            },
          },
          featuredCollections: {
            collections: [
              {
                id: 'c1',
                title: 'Birch Chairs',
                image: '/images/wondergarten/home/room-wonder.jpg',
                href: '/p/bad-collection',
                visible: true,
              },
            ],
            cta: {
              label: 'Bulk Quote',
              href: '/request-quote',
              visible: true,
            },
          },
        },
      },
      { publishedPaths: new Set(['/', '/furniture', '/design-planning']) }
    );

    expect(resolved.hero.heading.title).toBe('Classroom Furniture.');
    expect(resolved.hero.brochureSlug).toBe('');
    expect(resolved.hero.primaryCta?.visible).toBe(false);
    expect(resolved.filterFacets.emptyMessage).toBe('Try fewer filters.');
    expect(resolved.filterFacets.filters.ageGroups).toEqual(['Nursery', 'UKG']);
    expect(resolved.featuredCollections.collections[0].href).toBeUndefined();
    expect(resolved.featuredCollections.cta?.visible).toBe(true);
    expect(isCleanCatalogueHref('/p/furniture')).toBe(false);
    expect(isCleanCatalogueHref('/furniture?rooms=Wonder+Room')).toBe(true);
  });

  it('extracts stored JSON specifications without inventing unstored attributes', () => {
    expect(parseProductSpecifications(null)).toEqual({});
    expect(parseProductSpecifications('Solid birchwood desk frame')).toEqual({});
    expect(
      parseProductSpecifications(
        JSON.stringify({
          productCode: 'WG-CH-001',
          material: 'European Birch',
          ageGroups: ['3-4 Years', '4-5 Years'],
          dimensions: '55 x 34 x 32 cm',
        })
      )
    ).toEqual({
      productCode: 'WG-CH-001',
      material: 'European Birch',
      ageGroup: '3-4 Years, 4-5 Years',
      dimensions: '55 x 34 x 32 cm',
    });
  });

  it('resolves safe canonical product URLs and handles invalid slugs cleanly', () => {
    expect(safeMainProductUrl(null)).toBeNull();
    expect(safeMainProductUrl('../secret')).toBeNull();
    expect(safeMainProductUrl('birch-toddler-chair')).toMatch(/\/product\/birch-toddler-chair$/);
  });

  it('merges live API facets with CMS fallback options and keeps active URL selections', () => {
    expect(
      mergeFacetOptions(
        ['European Birch', 'Solid Beechwood'],
        ['European Birch', 'HPL Laminate'],
        ['Bamboo']
      )
    ).toEqual(['European Birch', 'Solid Beechwood', 'HPL Laminate', 'Bamboo']);

    expect(
      mergeFacetOptions([], DEFAULT_WG_FURNITURE_CATALOGUE_CONFIG.filterFacets.filters.rooms, ['Custom Studio'])
    ).toContain('Custom Studio');
  });

  it('detects 422 catalogue limit errors and builds compact pagination sequences', () => {
    expect(
      extractCatalogueErrorInfo({
        response: { status: 422, data: { error: 'Too many products for filters.' } },
      })
    ).toEqual({ isOverload422: true, message: 'Too many products for filters.' });

    expect(extractCatalogueErrorInfo(new Error('Network down'))).toEqual({
      isOverload422: false,
      message: 'Network down',
    });

    expect(buildPaginationItems(1, 3)).toEqual([1, 2, 3]);
    expect(buildPaginationItems(5, 10)).toEqual([1, 'ellipsis', 4, 5, 6, 'ellipsis', 10]);
  });

  it('strictly scopes furniture-catalogue.css selectors under .wg-catalogue-page', async () => {
    const css = await readCatalogueCss();

    expect(css).toMatch(/@import\s+['"]\.\/wondergarten\.css['"];/);
    expect(css).not.toMatch(/@font-face/i);
    const selectors = extractRuleSelectors(css);
    expect(selectors.length).toBeGreaterThan(15);
    for (const group of selectors) {
      for (const sel of splitTopLevelSelectors(group)) {
        expect(sel).toMatch(/^\.wg-catalogue-page\b/);
      }
    }
  });
});
