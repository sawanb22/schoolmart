import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { vi, it, expect } from 'vitest';
import api from '@/api/client';
import { readWondergartenProjects, useWondergartenProjects } from './useWondergartenProjects';
vi.mock('@/api/client', () => ({ default: { get: vi.fn() } }));

it('reads visible projects and rejects hidden entries', () => {
  const projects = readWondergartenProjects({ home_sidebar: JSON.stringify({ completedProjects: [
    { label: 'Little Stars', slug: 'Little Stars!', image: ' /photo.jpg ' },
    { label: 'Gallery', images: ['', '/one.jpg', null] },
    { label: 'No media' }, { label: 'Draft', active: false },
  ] }) });
  expect(projects.map(p => p.title)).toEqual(['Little Stars', 'Gallery', 'No media']);
  expect(projects[0].href).toContain('/completed-projects/little-stars');
  expect(projects.map(p => p.images)).toEqual([['/photo.jpg'], ['/one.jpg'], []]);
  expect(readWondergartenProjects({ home_sidebar: { hideCompletedProjects: true, completedProjects: [{ label: 'Hidden' }] } })).toEqual([]);
});

it('reports an unavailable request', async () => {
  vi.mocked(api.get).mockRejectedValueOnce(new Error('offline'));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const { result } = renderHook(() => useWondergartenProjects('missing'), { wrapper });
  await waitFor(() => expect(result.current.isError).toBe(true));
  expect(result.current.project).toBeNull();
});

it('updates projects after a shared site content invalidation', async () => {
  vi.mocked(api.get)
    .mockResolvedValueOnce({ data: { home_sidebar: JSON.stringify({ completedProjects: [{ label: 'First' }] }) } })
    .mockResolvedValueOnce({ data: { home_sidebar: JSON.stringify({ completedProjects: [{ label: 'Second' }] }) } });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const { result } = renderHook(() => useWondergartenProjects(), { wrapper });
  await waitFor(() => expect(result.current.projects[0]?.title).toBe('First'));
  await client.invalidateQueries({ queryKey: ['siteContent'] });
  await waitFor(() => expect(result.current.projects[0]?.title).toBe('Second'));
  expect(client.getQueryData<{ home_sidebar: { completedProjects: unknown[] } }>(['siteContent'])?.home_sidebar.completedProjects).toHaveLength(1);
});
