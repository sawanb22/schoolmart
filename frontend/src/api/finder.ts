import api from './client';
import type { FinderQuery, FinderReply, ProductRecommendationsDto, SearchSite } from '../../../backend/src/services/solutions-finder/types/solutions-search.types';
export type { FinderQuery, FinderReply, ProductRecommendationsDto, SearchSite };

// Keep refinements in memory. A fresh search starts with no history.
export function refineSearch(previous: FinderQuery, message: string): FinderQuery {
  const query = message.trim().slice(0, 300);
  if (!query) throw new Error('Please describe the change you want.');
  const previousQueries = [...(previous.previousQueries ?? []), previous.query].filter(Boolean).slice(-4);
  return { ...previous, query, previousQueries };
}

export async function findSolutions(input: FinderQuery, signal?: AbortSignal): Promise<FinderReply> {
  const { data } = await api.post<FinderReply>('/solutions-finder/search', input, { signal });
  if (data.site !== input.site) throw new Error('Search site mismatch');
  return data;
}

export async function loadMoreProducts(site: SearchSite, token: string, offset: number, signal?: AbortSignal) {
  const { data } = await api.post<ProductRecommendationsDto>('/solutions-finder/products', { site, token, offset }, { signal });
  return data;
}
