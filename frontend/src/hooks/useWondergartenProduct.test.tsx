import { describe, expect, it, vi, beforeEach } from 'vitest';
import { createElement } from 'react';
import type { ReactNode } from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import api from '@/api/client';
import { useWondergartenProduct } from './useWondergartenCatalogue';

vi.mock('@/api/client', () => ({ default: { get: vi.fn() } }));

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: 1, retryDelay: 0 } } });
  return createElement(QueryClientProvider, { client }, children);
}

const product = {
  id: 7,
  slug: 'blue-chair',
  name: 'Blue Chair',
  price: 1200,
  active: true,
};

describe('useWondergartenProduct', () => {
  beforeEach(() => {
    vi.mocked(api.get).mockReset();
  });

  it('returns a valid active product and requests its encoded slug', async () => {
    vi.mocked(api.get).mockResolvedValueOnce({ data: product });
    const { result } = renderHook(() => useWondergartenProduct('blue-chair'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(product);
    expect(api.get).toHaveBeenCalledTimes(1);
    expect(vi.mocked(api.get).mock.calls[0][0]).toBe('/products/blue-chair');
    expect(vi.mocked(api.get).mock.calls[0][1]).toEqual(expect.objectContaining({ signal: expect.anything() }));
  });

  it('treats a response for a different slug as unavailable', async () => {
    vi.mocked(api.get).mockResolvedValueOnce({ data: { ...product, slug: 'red-chair' } });
    const { result } = renderHook(() => useWondergartenProduct('blue-chair'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBeNull();
  });

  it('disables the query for malformed slugs without calling the API', () => {
    for (const slug of ['../admin', 'Blue-Chair', 'blue chair', 'blue--chair', '-leading']) {
      const { result, unmount } = renderHook(() => useWondergartenProduct(slug), { wrapper });
      expect(result.current.fetchStatus).toBe('idle');
      expect(result.current.isSuccess).toBe(false);
      unmount();
    }
    expect(api.get).not.toHaveBeenCalled();
  });

  it('disables the query when no slug is provided', () => {
    for (const slug of [undefined, '']) {
      const { result, unmount } = renderHook(() => useWondergartenProduct(slug), { wrapper });
      expect(result.current.fetchStatus).toBe('idle');
      expect(result.current.isSuccess).toBe(false);
      unmount();
    }
    expect(api.get).not.toHaveBeenCalled();
  });

  it('surfaces network failures without retrying', async () => {
    vi.mocked(api.get).mockRejectedValue(new Error('Network Error'));
    const { result } = renderHook(() => useWondergartenProduct('blue-chair'), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toEqual(new Error('Network Error'));
    expect(api.get).toHaveBeenCalledTimes(1);
  });
});
