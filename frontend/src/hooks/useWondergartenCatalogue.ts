import { useQuery } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '@/api/client';
import type { WgCatalogueFilterConfig, WgCatalogueFilterState } from '@/components/wondergarten/contracts';
import { resolveSite, siteUrl } from '@/lib/site-routing';

const facets = ['ageGroups', 'productTypes', 'materials', 'rooms', 'learningPurposes'] as const;
export type CatalogueFilters = WgCatalogueFilterState;
export interface CatalogueProduct {
  id: number;
  slug: string;
  name: string;
  price: number;
  imageUrl?: string | null;
  active?: boolean;
  specifications?: string | null;
  category?: { name: string; slug: string } | null;
}
export interface CatalogueResponse {
  products: CatalogueProduct[];
  total: number;
  page: number;
  totalPages: number;
  facets: WgCatalogueFilterConfig;
}

const emptyFilters = (): CatalogueFilters => ({
  ageGroups: [], productTypes: [], materials: [], rooms: [], learningPurposes: [],
});
const clean = (value: string) => value.trim().slice(0, 100);
export function parseCatalogueSearch(params: URLSearchParams) {
  const filters = emptyFilters();
  for (const facet of facets) {
    filters[facet] = [...new Set(params.getAll(facet).map(clean).filter(Boolean))].slice(0, 20);
  }
  const rawPage = params.get('page') || '1';
  const page = /^\d+$/.test(rawPage) ? Math.max(1, Math.min(Number(rawPage), 100000)) : 1;
  return { filters, page, category: clean(params.get('category') || '') };
}

export function updateCatalogueSearch(previous: URLSearchParams, patch: {
  filters?: CatalogueFilters; page?: number; category?: string;
}): URLSearchParams {
  const next = new URLSearchParams(previous);
  if (patch.filters) for (const facet of facets) {
    next.delete(facet);
    [...new Set(patch.filters[facet].map(clean).filter(Boolean))].slice(0, 20).forEach(v => next.append(facet, v));
  }
  if (patch.category !== undefined) {
    next.delete('category');
    if (clean(patch.category)) next.set('category', clean(patch.category));
  }
  if (patch.page !== undefined) next.set('page', String(Math.max(1, Math.floor(patch.page) || 1)));
  else if (patch.filters || patch.category !== undefined) next.delete('page');
  return next;
}

export function mainProductUrl(slug: string): string {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error('Invalid product slug');
  const { hostname, protocol, port, pathname } = window.location;
  const { mainOrigin } = resolveSite(hostname, protocol, port, pathname);
  return siteUrl(mainOrigin, '/product/' + encodeURIComponent(slug));
}

export function useWondergartenCatalogue() {
  const [params, setParams] = useSearchParams();
  const state = useMemo(() => parseCatalogueSearch(params), [params]);
  const update = useCallback((patch: Parameters<typeof updateCatalogueSearch>[1]) => {
    setParams(prev => updateCatalogueSearch(prev, patch));
  }, [setParams]);
  const query = useQuery<CatalogueResponse>({
    queryKey: ['wondergarten-catalogue', state],
    queryFn: async ({ signal }) => {
      const request = updateCatalogueSearch(new URLSearchParams(), state);
      request.set('limit', '12');
      request.set('active', 'true');
      request.set('site', 'wondergarten');
      const { data } = await api.get<CatalogueResponse>('/products', { params: request, signal });
      return data;
    },
  });
  return { ...state, ...query, update };
}

export function useWondergartenProduct(slug?: string) {
  return useQuery<CatalogueProduct | null>({
    queryKey: ['wondergarten-product', slug],
    enabled: !!slug && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug),
    queryFn: async ({ signal }) => {
      try {
        const { data } = await api.get<CatalogueProduct>('/products/' + encodeURIComponent(slug!), { signal });
        return data.active === false || data.slug !== slug ? null : data;
      } catch (error) {
        if ((error as { response?: { status?: number } })?.response?.status === 404) return null;
        throw error;
      }
    },
    retry: false,
  });
}

export function useReferencedProducts(slugs: string[], enabled: boolean) {
  return useQuery<CatalogueProduct[]>({
    queryKey: ['wondergarten-referenced-products', slugs],
    enabled: enabled && slugs.length > 0,
    queryFn: async ({ signal }) => {
      const products: CatalogueProduct[] = [];
      for (let i = 0; i < slugs.length; i += 25) {
        const { data } = await api.get<CatalogueResponse>('/products', {
          params: { site: 'wondergarten', resourceSlugs: slugs.slice(i, i + 25).join(','), limit: 25 },
          signal,
        });
        products.push(...data.products);
      }
      return products;
    },
    staleTime: 60_000,
    retry: false,
  });
}
