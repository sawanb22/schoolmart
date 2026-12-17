import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { wondergartenUrl } from '@/lib/site-routing';
import api from '@/api/client';
import { useWondergartenNavigation } from './useWondergartenNavigation';

vi.mock('@/api/client', () => ({ default: { get: vi.fn() } }));

it('shares a single scoped request and exposes only valid published specialist paths', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const pageData = { wondergartenNavigation: [{ label: 'Story', href: '/learning-spaces/story' }] };
  vi.mocked(api.get).mockResolvedValueOnce({
    data: { pageData, publishedPaths: ['/', '/learning-spaces/story', '/p/old', '/admin', '/find-solutions'] },
  });
  const { result } = renderHook(() => [useWondergartenNavigation(), useWondergartenNavigation()], {
    wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
  });
  expect(result.current[0].publishedPaths.size).toBe(0);
  await waitFor(() => expect(result.current[1].pageData).toEqual(pageData));
  expect(result.current[0].publishedPaths).toEqual(new Set(['/', '/learning-spaces/story']));
  expect(api.get).toHaveBeenCalledTimes(1);
  expect(api.get).toHaveBeenCalledWith('/pages/wondergarten/navigation', expect.anything());
  client.clear();
});

it('removes unpublished destinations on the next active menu refresh', async () => {
  vi.useFakeTimers();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  try {
    vi.mocked(api.get)
      .mockResolvedValueOnce({ data: { pageData: {}, publishedPaths: ['/learning-spaces/art'] } })
      .mockResolvedValueOnce({ data: { pageData: {}, publishedPaths: [] } });
    const { result, unmount } = renderHook(useWondergartenNavigation, {
      wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
    });
    await act(async () => { await vi.advanceTimersByTimeAsync(10); });
    expect(result.current.publishedPaths.has('/learning-spaces/art')).toBe(true);
    await act(async () => { await vi.advanceTimersByTimeAsync(60_010); });
    expect(result.current.publishedPaths.size).toBe(0);
    unmount();
  } finally {
    client.clear();
    vi.useRealTimers();
  }
});

it.each([
  'https://wondergarten.schoolmart.in',
  'http://wondergarten.localhost:5173',
  'https://preview.vercel.app/preview/wondergarten',
])('keeps search on Wondergarten at %s', (base) => {
  const { hostname, protocol, port } = new URL(base);
  expect(wondergartenUrl(hostname, protocol, port, '/find-solutions')).toBe(base + '/find-solutions');
});
