import { describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import api from '@/api/client';
import { mainProductUrl, parseCatalogueSearch, updateCatalogueSearch, useWondergartenCatalogue, useWondergartenProduct } from './useWondergartenCatalogue';

vi.mock('@/api/client', () => ({ default: { get: vi.fn() } }));
function wrapper({ children }: { children: React.ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return createElement(QueryClientProvider, { client }, createElement(MemoryRouter, { initialEntries: ['/catalogue?rooms=art&page=2'] }, children));
}

describe('Wondergarten catalogue URLs', () => {
  it('round-trips all facets and category and preserves unrelated campaign parameters', () => {
    const initial = new URLSearchParams('utm_source=show&page=3');
    const filters = { ageGroups: ['3-4'], productTypes: ['chairs'], materials: ['wood'], rooms: ['wonder'], learningPurposes: ['reading'] };
    const updated = updateCatalogueSearch(initial, { filters, category: 'furniture' });
    expect(updated.get('utm_source')).toBe('show');
    expect(updated.has('page')).toBe(false);
    expect(parseCatalogueSearch(updated)).toEqual({ filters, category: 'furniture', page: 1 });
    expect(parseCatalogueSearch(updateCatalogueSearch(updated, { page: 4 })).page).toBe(4);
  });
  it('clears selections and ignores malformed page values', () => {
    const updated = updateCatalogueSearch(new URLSearchParams('page=bad&rooms=a&rooms=a'), {
      filters: { ageGroups: [], productTypes: [], materials: [], rooms: [], learningPurposes: [] },
    });
    expect(parseCatalogueSearch(updated).filters.rooms).toEqual([]);
    expect(parseCatalogueSearch(new URLSearchParams('page=-4')).page).toBe(1);
  });
  it('rejects unsafe product paths', () => {
    expect(() => mainProductUrl('../admin')).toThrow();
    expect(mainProductUrl('blue-chair')).toContain('/product/blue-chair');
  });
  it('requests an active server-filtered page and exposes empty results', async () => {
    vi.mocked(api.get).mockResolvedValueOnce({ data: { products: [], total: 0, page: 2, totalPages: 1, facets: {} } });
    const { result } = renderHook(() => useWondergartenCatalogue(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.products).toEqual([]);
    const params = vi.mocked(api.get).mock.calls.at(-1)?.[1]?.params as URLSearchParams;
    expect(params.get('rooms')).toBe('art');
    expect(params.get('page')).toBe('2');
    expect(params.get('active')).toBe('true');
    expect(params.get('site')).toBe('wondergarten');
  });
  it('treats a removed product as unavailable', async () => {
    vi.mocked(api.get).mockRejectedValueOnce({ response: { status: 404 } });
    const { result } = renderHook(() => useWondergartenProduct('missing'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBeNull();
  });
  it('does not expose an inactive product even for an admin session', async () => {
    vi.mocked(api.get).mockResolvedValueOnce({ data: { id: 4, slug: 'chair', active: false } });
    const { result } = renderHook(() => useWondergartenProduct('chair'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBeNull();
  });
});
