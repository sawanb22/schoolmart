import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { vi, it, expect } from 'vitest';
import api from '@/api/client';
import { useWondergartenProjects } from './useWondergartenProjects';
vi.mock('@/api/client', () => ({ default: { get: vi.fn() } }));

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
