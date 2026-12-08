import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Blog from './blog';
import BlogPost from './blog-post';
import api from '@/api/client';

vi.mock('@/api/client', () => ({ default: { get: vi.fn() } }));
vi.mock('@/hooks/usePageData', () => ({ usePageData: () => ({ data: {} }) }));

beforeEach(() => { vi.clearAllMocks(); document.head.querySelectorAll('meta, link[rel="canonical"]').forEach(el => el.remove()); });

describe('public blog', () => {
  it('loads the selected category, search and page from the URL and offers real pagination links', async () => {
    vi.mocked(api.get).mockImplementation((url) => Promise.resolve({ data: url === '/blog/categories?populated=true' ? [{ id: 1, name: 'Labs', slug: 'labs' }] : { posts: [{ id: 1, title: 'Older article', slug: 'older', excerpt: 'Summary' }], total: 30 } }));
    render(<MemoryRouter initialEntries={['/blog?category=labs&q=design&page=2']}><Blog /></MemoryRouter>);
    await screen.findByText('Older article');
    const request = vi.mocked(api.get).mock.calls.map(call => call[0]).find(url => url.startsWith('/blog?'))!;
    const params = new URLSearchParams(request.split('?')[1]);
    expect(Object.fromEntries(params)).toMatchObject({ category: 'labs', q: 'design', page: '2', limit: '9', summary: 'true' });
    expect(screen.getByRole('link', { name: /next/i }).getAttribute('href')).toContain('page=3');
    expect(screen.getByRole('link', { name: 'Labs' }).getAttribute('href')).toContain('category=labs');
  });
  it('uses article SEO overrides and falls back to plain excerpt and cover', async () => {
    vi.mocked(api.get).mockResolvedValueOnce({ data: { title: 'Headline', body: '<p>Body</p>', excerpt: '<p>Plain summary</p>', imageUrl: 'https://example.com/cover.jpg', seoTitle: 'Custom title', seoDescription: 'Custom description', ogImage: 'https://example.com/social.jpg', noindex: true } });
    const view = render(<MemoryRouter initialEntries={['/blog/one']}><Routes><Route path="/blog/:slug" element={<BlogPost />} /></Routes></MemoryRouter>);
    await screen.findByRole('heading', { name: 'Headline' });
    await waitFor(() => expect(document.title).toBe('Custom title | SchoolMart'));
    expect(document.querySelector('meta[name="description"]')?.getAttribute('content')).toBe('Custom description');
    expect(document.querySelector('meta[property="og:image"]')?.getAttribute('content')).toBe('https://example.com/social.jpg');
    expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toContain('noindex');
    view.unmount();
    vi.mocked(api.get).mockResolvedValueOnce({ data: { title: 'Fallback', body: '', excerpt: '<p>Plain summary</p>', imageUrl: 'https://example.com/cover.jpg' } });
    render(<MemoryRouter initialEntries={['/blog/two']}><Routes><Route path="/blog/:slug" element={<BlogPost />} /></Routes></MemoryRouter>);
    await screen.findByRole('heading', { name: 'Fallback' });
    await waitFor(() => expect(document.title).toBe('Fallback | SchoolMart'));
    expect(document.querySelector('meta[name="description"]')?.getAttribute('content')).toBe('Plain summary');
    expect(document.querySelector('meta[property="og:image"]')?.getAttribute('content')).toBe('https://example.com/cover.jpg');
  });
});
