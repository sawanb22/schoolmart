import { isRoomDraft, isWondergartenSlug, mainPagePath, wondergartenPath } from '../../lib/site-pages';
import { parsePageData } from '../../lib/page-data';
import type { FinderQuery, SearchSite } from './types/solutions-search.types';

export function searchSite(value: unknown): SearchSite {
  if (value === undefined || value === 'main') return 'main';
  if (value === 'wondergarten') return value;
  throw new Error('Invalid search site');
}

function field(value: unknown, limit: number) {
  if (value == null) return '';
  if (typeof value !== 'string') throw new Error('Invalid search field');
  return value.trim().replace(/\s+/g, ' ').slice(0, limit);
}

export function parseFinderQuery(input: Record<string, unknown>): FinderQuery {
  const site = searchSite(input.site);
  const query = field(input.query || input.q || input.queryText, 300);
  const institution = field(input.institution || input.institutionType, 100);
  const category = field(input.category || input.categorySlug, 100);
  const subcategory = field(input.subcategory, 120);
  const history = input.previousQueries ?? [];
  if (!Array.isArray(history) || history.length > 4) throw new Error('Invalid search history');
  const previousQueries = history.map(text => field(text, 300)).filter(Boolean);
  if (!query && !institution && !category && !subcategory) throw new Error('Search criteria required');
  return { site, query, previousQueries, institution, category, subcategory };
}

/** The server applies this before matching pages, building AI context or caching. */
export function finderPagePath(site: SearchSite, page: {
  slug: string; published: boolean; pageData?: unknown; template?: string | null;
}): string | undefined {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(page.slug) || /^(?:draft-|test-|admin$|find-solutions$)/.test(page.slug)) return;
  if (!page.published || isRoomDraft(page.slug, page.pageData)) return;
  const data = parsePageData(page.pageData);
  const seo = data.seo as { noindex?: boolean } | undefined;
  const settings = data.settings as { noindex?: boolean } | undefined;
  if (data.noindex || seo?.noindex || settings?.noindex) return;
  if (site === 'wondergarten') return wondergartenPath(page.slug);
  if (isWondergartenSlug(page.slug)) return;
  return mainPagePath(page.slug, page.template);
}
