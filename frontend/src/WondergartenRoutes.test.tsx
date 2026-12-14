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
vi.mock('@/components/layout/topbar', () => ({ default: () => null }));
vi.mock('@/components/layout/header', () => ({ default: () => null }));
vi.mock('@/components/layout/footer', () => ({ default: () => null }));
vi.mock('@/components/sections/category-bar', () => ({ default: () => null }));
vi.mock('@/components/layout/scroll-to-top', () => ({ default: () => null }));
vi.mock('@/pages/not-found', () => ({ default: () => <div>Not found</div> }));

// Load the real page module before timing route changes on a cold Vitest worker.
import './components/cms/GenericPageRenderer';
import App from './App';

beforeEach(() => { resolve.mockReset(); });
afterEach(() => { cleanup(); window.history.replaceState({}, '', '/'); });

it.each([['services', '/articles/services'], ['learning-resources', '/learning-resources']])(
  'redirects old Schoolmart links to the original CMS document for %s', async (slug, path) => {
    window.history.replaceState({}, '', '/p/' + slug + '?q=x#intro');
    resolve.mockReturnValue({ data: { type: 'page', slug, page: { slug, title: 'Rendered ' + slug, template: 'article', published: true } }, isLoading: false });
    render(<App />);
    expect(await screen.findByText('Rendered ' + slug)).toBeInTheDocument();
    expect(resolve).toHaveBeenCalledWith('/' + slug, 'main');
    expect(window.location.href).toBe(window.location.origin + path + '?q=x#intro');
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe('https://schoolmart.in' + path);
  },
);

describe('Wondergarten routes in the real app', () => {
  it('opens a custom page from its clean public path', async () => {
    window.history.replaceState({}, '', '/preview/wondergarten/learning-resources');
    const slug = 'wondergarten-page-learning-resources';
    resolve.mockReturnValue({ data: { type: 'page', slug, page: { slug, title: 'Rendered ' + slug, template: 'article', published: true } }, isLoading: false });
    render(<App />);
    expect(await screen.findByText('Rendered ' + slug)).toBeInTheDocument();
    expect(resolve).toHaveBeenCalledWith('/learning-resources', 'wondergarten');
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe('https://wondergarten.schoolmart.in/learning-resources');
  });

  it.each(['story-room', 'art-studio'])('resolves a room with its own canonical URL for %s', async key => {
    const path = '/learning-spaces/' + key;
    window.history.replaceState({}, '', '/preview/wondergarten' + path);
    const slug = 'wondergarten-room-' + key;
    resolve.mockReturnValue({ data: { type: 'page', slug, page: { slug, title: key, template: 'article', published: true } }, isLoading: false });
    render(<App />);
    expect(await screen.findByText(key)).toBeInTheDocument();
    expect(resolve).toHaveBeenCalledWith(path, 'wondergarten');
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe('https://wondergarten.schoolmart.in' + path);
  });

  it('resolves a nested preview URL using its CMS slug', async () => {
    window.history.replaceState({}, '', '/preview/wondergarten/learning-spaces/wonder-room?campaign=demo#details');
    resolve.mockReturnValue({
      data: { type: 'page', slug: 'wondergarten-wonder-room', page: { slug: 'wondergarten-wonder-room', title: 'Rendered wondergarten-wonder-room', template: 'article', published: true } },
      isLoading: false,
    });
    render(<App />);
    expect(await screen.findByText('Rendered wondergarten-wonder-room')).toBeInTheDocument();
    expect(resolve).toHaveBeenCalledWith('/learning-spaces/wonder-room', 'wondergarten');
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
    expect(resolve).toHaveBeenCalledWith('/design-planning', 'wondergarten');
  });

  it('shows Not found for an unrelated route without resolving CMS content', async () => {
    window.history.replaceState({}, '', '/preview/wondergarten/campus-design');
    render(<App />);
    expect(await screen.findByText('Not found')).toBeInTheDocument();
    expect(resolve).not.toHaveBeenCalled();
  });
});
