/**
 * @vitest-environment jsdom
 * @vitest-environment-options {"url":"https://schoolmart-preview.vercel.app/"}
 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { resolve } = vi.hoisted(() => ({ resolve: vi.fn() }));
vi.mock('@/hooks/useResolvePath', () => ({ useResolvePath: resolve }));
vi.mock('@/contexts/SiteContentContext', () => ({ SiteContentProvider: ({ children }: { children: React.ReactNode }) => children }));
vi.mock('@/contexts/WishlistContext', () => ({ WishlistProvider: ({ children }: { children: React.ReactNode }) => children }));
vi.mock('@/components/layout/scroll-to-top', () => ({ default: () => null }));
vi.mock('@/pages/not-found', () => ({ default: () => <div>Not found</div> }));
vi.mock('@/components/cms/GenericPageRenderer', () => ({
  default: ({ page }: { page: { slug: string } }) => <div>Rendered {page.slug}</div>,
}));

import App from './App';

beforeEach(() => { resolve.mockReset(); });
afterEach(() => { cleanup(); window.history.replaceState({}, '', '/'); });

describe('Wondergarten routes in the real app', () => {
  it('resolves a nested preview URL using its CMS slug', async () => {
    window.history.replaceState({}, '', '/preview/wondergarten/learning-spaces/wonder-room?campaign=demo#details');
    resolve.mockReturnValue({
      data: { type: 'page', slug: 'wondergarten-wonder-room', page: { slug: 'wondergarten-wonder-room', published: true } },
      isLoading: false,
    });
    render(<App />);
    expect(await screen.findByText('Rendered wondergarten-wonder-room')).toBeInTheDocument();
    expect(resolve).toHaveBeenCalledWith('/wondergarten-wonder-room');
    expect(window.location.search).toBe('?campaign=demo');
    expect(window.location.hash).toBe('#details');
  });

  it.each([
    ['unrelated', { type: 'page', page: { slug: 'home', published: true } }],
    ['unpublished', { type: 'page', page: { slug: 'kindergarten-design', published: false } }],
    ['missing', { type: 'not_found' }],
  ])('shows Not found for an %s CMS record', async (_label, data) => {
    window.history.replaceState({}, '', '/preview/wondergarten/design-planning');
    resolve.mockReturnValue({ data, isLoading: false });
    render(<App />);
    expect(await screen.findByText('Not found')).toBeInTheDocument();
    expect(resolve).toHaveBeenCalledWith('/kindergarten-design');
  });

  it('shows Not found for an unrelated route without resolving CMS content', async () => {
    window.history.replaceState({}, '', '/preview/wondergarten/campus-design');
    render(<App />);
    expect(await screen.findByText('Not found')).toBeInTheDocument();
    expect(resolve).not.toHaveBeenCalled();
  });
});
