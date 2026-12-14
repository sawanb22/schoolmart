import { describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import api from '@/api/client';
import { readWondergartenProjects, useWondergartenProjects } from './useWondergartenProjects';

describe('Wondergarten project reads', () => {
  it('matches visible Schoolmart records, URLs and media fallback', () => {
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

  it('loads a selected project on a fresh deep link and reports unavailable requests', async () => {
    const spy = vi.spyOn(api, 'get').mockResolvedValueOnce({ data: { home_sidebar: { completedProjects: [{ label: 'Fresh project' }] } } }).mockRejectedValueOnce(new Error('offline'));
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{children}</QueryClientProvider>;
    const first = renderHook(() => useWondergartenProjects('fresh-project'), { wrapper });
    await waitFor(() => expect(first.result.current.project?.title).toBe('Fresh project'));
    first.unmount();
    const second = renderHook(() => useWondergartenProjects('missing'), { wrapper });
    await waitFor(() => expect(second.result.current.isError).toBe(true));
    expect(second.result.current.project).toBeNull();
    spy.mockRestore();
  });
});
