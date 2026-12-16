/**
 * @vitest-environment jsdom
 * @vitest-environment-options {"url":"https://schoolmart-preview.vercel.app/"}
 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '@/test/msw/server';

const { resolve } = vi.hoisted(() => ({ resolve: vi.fn() }));
vi.mock('@/hooks/useResolvePath', () => ({ useResolvePath: resolve }));
vi.mock('@/contexts/SiteContentContext', () => ({ fetchSiteContent: async () => ({}), SiteContentProvider: ({ children }: { children: React.ReactNode }) => children }));
vi.mock('@/contexts/WishlistContext', () => ({ WishlistProvider: ({ children }: { children: React.ReactNode }) => children }));
vi.mock('@/components/layout/topbar', () => ({ default: () => <div data-testid="schoolmart-topbar" /> }));
vi.mock('@/components/layout/header', () => ({ default: () => <header data-testid="schoolmart-header" /> }));
vi.mock('@/components/layout/footer', () => ({ default: () => <footer data-testid="schoolmart-footer" /> }));
vi.mock('@/components/sections/category-bar', () => ({ default: () => <nav data-testid="schoolmart-category-bar" aria-label="Categories" /> }));
vi.mock('@/components/layout/scroll-to-top', () => ({ default: () => null }));
vi.mock('@/pages/not-found', () => ({ default: () => <div>Not found</div> }));

// Load the real page module before timing route changes on a cold Vitest worker.
import './components/cms/GenericPageRenderer';
import App from './App';

beforeEach(() => {
  resolve.mockReset();
  server.use(
    http.get('*/api/pages/wondergarten/navigation', () => HttpResponse.json({
      pageData: {}, publishedPaths: ['/', '/design-planning', '/furniture', '/learning-spaces', '/learning-spaces/wonder-room', '/learning-resources'],
    })),
    http.get('*/api/products', () => HttpResponse.json({ products: [] })),
    http.get('*/api/pages/published', () =>
      HttpResponse.json([
        { slug: 'wondergarten-home', published: true },
        { slug: 'kindergarten-design', published: true },
        { slug: 'wondergarten-wonder-room', published: true },
        { slug: 'wondergarten-page-learning-resources', published: true },
      ])
    )
  );
});
afterEach(() => { cleanup(); window.history.replaceState({}, '', '/'); });

it.each([['services', '/articles/services'], ['learning-resources', '/learning-resources']])(
  'redirects old Schoolmart links to the original CMS document for %s', async (slug, path) => {
    window.history.replaceState({}, '', '/p/' + slug + '?q=x#intro');
    resolve.mockReturnValue({ data: { type: 'page', slug, page: { slug, title: 'Rendered ' + slug, template: 'article', published: true } }, isLoading: false });
    const { container } = render(<App />);
    expect(await screen.findByText('Rendered ' + slug, {}, { timeout: 5000 })).toBeInTheDocument();
    expect(resolve).toHaveBeenCalledWith('/' + slug, 'main');
    expect(window.location.href).toBe(window.location.origin + path + '?q=x#intro');
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe('https://schoolmart.in' + path);
    expect(screen.getByTestId('schoolmart-header')).toBeInTheDocument();
    expect(container.querySelector('[data-wg-header]')).toBeNull();
    expect(container.querySelector('[data-wg-footer]')).toBeNull();
    expect(container.querySelector('[data-site="wondergarten"]')).toBeNull();
  },
);

describe('Wondergarten routes in the real app', () => {
  it('renders the published homepage with CMS content and one canonical', async () => {
    window.history.replaceState({}, '', '/preview/wondergarten/');
    const slug = 'wondergarten-home';
    const pageData = JSON.stringify({ wondergartenHome: { hero: { heading: { title: 'A new studio' } } } });
    resolve.mockReturnValue({ data: { type: 'page', slug, page: { slug, title: 'Home', template: 'article', published: true, pageData } }, isLoading: false });
    const { container } = render(<App />);
    expect(await screen.findByRole('heading', { level: 1, name: /^A new studio$/i }, { timeout: 5000 })).toBeInTheDocument();
    expect(container.querySelector('.wg-home-hero-actions a[href*="/request-quote"]')?.getAttribute('href')).toContain('#wg-ref=%2F');
    expect(container.querySelectorAll('main')).toHaveLength(1);
    expect(document.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
    expect(document.querySelector('link[rel="canonical"]')).toHaveAttribute('href', 'https://wondergarten.schoolmart.in/');
  });

  it.each([
    ['/learning-spaces', 'wondergarten-page-learning-spaces', 'wondergartenLearningSpacesIndex'],
    ['/learning-resources', 'wondergarten-page-learning-resources', 'wondergartenLearningResources'],
    ['/play-solutions', 'wondergarten-page-play-solutions', 'wondergartenPlaySolutions'],
    ['/projects', 'wondergarten-page-projects', 'wondergartenProjects'],
    ['/age-wise-solutions', 'wondergarten-page-age-wise-solutions', 'wondergartenAgeWise'],
    ['/resources', 'wondergarten-page-resources', 'wondergartenResources'],
    ['/complete-setup', 'wondergarten-page-complete-setup', 'wondergartenCompleteSetup'],
    ['/kindergarten-planner', 'wondergarten-page-kindergarten-planner', 'wondergartenKindergartenPlanner'],
    ['/contact', 'wondergarten-page-contact', 'wondergartenContact'],
    ['/about-us', 'wondergarten-page-about-us', 'wondergartenAboutUs'],
    ['/technology', 'wondergarten-page-technology', 'wondergartenTechnology'],
    ['/furniture', 'wondergarten-furniture', 'wondergartenFurnitureCatalogue'],
  ])('renders %s with its own CMS heading and clean canonical', async (path, slug, field) => {
    window.history.replaceState({}, '', '/preview/wondergarten' + path + '?page=2');
    const pageData = { [field]: { [path === '/kindergarten-planner' ? 'intro' : 'hero']: { heading: { title: 'Edited studio' } } } };
    resolve.mockReturnValue({ data: { type: 'page', slug, page: { slug, title: 'Page', template: 'article', published: true, pageData } }, isLoading: false });
    const { container } = render(<App />);
    expect(await screen.findByRole('heading', { level: 1 }, { timeout: 5000 })).toHaveTextContent('Edited studio');
    expect(container.querySelectorAll('main')).toHaveLength(1);
    expect(document.querySelector('link[rel="canonical"]')).toHaveAttribute('href', 'https://wondergarten.schoolmart.in' + path);
  });

  it('opens a custom page from its clean public path with Wondergarten header, no Schoolmart chrome, and single <main>', async () => {
    window.history.replaceState({}, '', '/preview/wondergarten/curriculum-guide');
    const slug = 'wondergarten-page-curriculum-guide';
    resolve.mockReturnValue({ data: { type: 'page', slug, page: { slug, title: 'Rendered ' + slug, template: 'article', published: true } }, isLoading: false });
    const { container } = render(<App />);
    expect(await screen.findByText('Rendered ' + slug, {}, { timeout: 5000 })).toBeInTheDocument();
    expect(resolve).toHaveBeenCalledWith('/curriculum-guide', 'wondergarten');
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe('https://wondergarten.schoolmart.in/curriculum-guide');

    expect(container.querySelector('header[data-wg-header]')).toBeInTheDocument();
    expect(container.querySelector('footer[data-wg-footer]')).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Design & Planning' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Learning Spaces' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Furniture' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'More' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Get a Quote' })).toHaveAttribute(
      'href',
      'https://schoolmart-preview.vercel.app/request-quote#wg-ref=%2Fcurriculum-guide'
    );

    expect(screen.queryByTestId('schoolmart-topbar')).not.toBeInTheDocument();
    expect(screen.queryByTestId('schoolmart-header')).not.toBeInTheDocument();
    expect(screen.queryByTestId('schoolmart-category-bar')).not.toBeInTheDocument();
    expect(screen.queryByTestId('schoolmart-footer')).not.toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Breadcrumb' })).not.toBeInTheDocument();
    expect(container.querySelectorAll('main')).toHaveLength(1);
    expect(container.querySelector('main#wg-main-content')).toBeInTheDocument();
  });

  it('uses one <main> for Wondergarten grid pages and kindergarten-design inside the dedicated header shell', async () => {
    window.history.replaceState({}, '', '/preview/wondergarten/curriculum-guide');
    const slug = 'wondergarten-page-curriculum-guide';
    resolve.mockReturnValue({
      data: {
        type: 'page',
        slug,
        page: {
          slug,
          title: 'Learning Resources Grid',
          template: 'grid',
          published: true,
          pageData: {
            heroTitle: 'Learning Resources Grid',
            cards: [{ title: 'Play Kit', description: 'Hands-on classroom kit' }],
          },
        },
      },
      isLoading: false,
    });

    const { container, unmount } = render(<App />);
    expect(await screen.findByRole('heading', { name: 'Learning Resources Grid' }, { timeout: 5000 })).toBeInTheDocument();
    expect(container.querySelector('header[data-wg-header]')).toBeInTheDocument();
    expect(container.querySelectorAll('main')).toHaveLength(1);
    expect(container.querySelector('main#wg-main-content')).toBeInTheDocument();
    unmount();

    window.history.replaceState({}, '', '/preview/wondergarten/design-planning');
    resolve.mockReturnValue({
      data: {
        type: 'page',
        slug: 'kindergarten-design',
        page: {
          slug: 'kindergarten-design',
          title: 'Design & Planning',
          template: 'article',
          published: true,
        },
      },
      isLoading: false,
    });

    const kgRender = render(<App />);
    expect(await kgRender.findByRole('heading', { level: 1, name: /Play\. Learn\./i }, { timeout: 5000 })).toBeInTheDocument();
    expect(kgRender.container.querySelector('header[data-wg-header]')).toBeInTheDocument();
    expect(kgRender.container.querySelectorAll('main')).toHaveLength(1);
    expect(kgRender.container.querySelector('main#wg-main-content')).toBeInTheDocument();
    expect(kgRender.container.querySelector('article.kg-page')).toBeInTheDocument();
  });

  it.each(['story-room', 'art-studio'])('resolves a room with its own canonical URL for %s', async key => {
    const path = '/learning-spaces/' + key;
    window.history.replaceState({}, '', '/preview/wondergarten' + path);
    const slug = 'wondergarten-room-' + key;
    resolve.mockReturnValue({ data: { type: 'page', slug, page: { slug, title: key, template: 'article', published: true, pageData: { wondergartenLearningSpace: { key, roomOverview: { heading: { title: key, accentWord: key } } } } } }, isLoading: false });
    render(<App />);
    expect(await screen.findByRole('heading', {level: 1})).toHaveTextContent(key);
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
    expect(await screen.findByRole('heading', {level: 1, name: /Wonder Room/i}, { timeout: 5000 })).toBeInTheDocument();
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

  it('keeps a single <main> landmark while DynamicPageRoute is loading on Wondergarten routes', async () => {
    window.history.replaceState({}, '', '/preview/wondergarten/design-planning');
    resolve.mockReturnValue({ data: undefined, isLoading: true });

    const { container } = render(<App />);

    expect(await screen.findByRole('button', { name: 'Design & Planning' }, { timeout: 5000 })).toBeInTheDocument();
    expect(container.querySelector('header[data-wg-header]')).toBeInTheDocument();
    expect(container.querySelector('.animate-pulse')).toBeInTheDocument();
    expect(container.querySelectorAll('main')).toHaveLength(1);
    expect(container.querySelector('main#wg-main-content')).toBeInTheDocument();
  });

  it('shows Not found for an unrelated route without resolving CMS content', async () => {
    window.history.replaceState({}, '', '/preview/wondergarten/campus-design');
    render(<App />);
    expect(await screen.findByText('Not found')).toBeInTheDocument();
    expect(resolve).not.toHaveBeenCalled();
  });
});

it.each([true, false])('resolves direct project refresh with published=%s and isolated metadata', async published => {
  const slug = 'wondergarten-page-projects';
  const pageData = {
    seoTitle: 'Portfolio title',
    wondergartenProjects: { caseStudies: [
      { slug: 'oak-campus', title: 'Oak campus', brief: 'Quiet reading spaces', published, cta: { label: 'Plan with us', href: '/design-planning' } },
    ] },
  };
  window.history.replaceState({}, '', '/preview/wondergarten/projects/oak-campus?ref=preview');
  resolve.mockReturnValue({ data: { type: 'page', slug, page: { slug, title: 'Projects', published: true, pageData } } });
  render(<App />);
  const heading = await screen.findByRole('heading', { level: 1 }, { timeout: 5000 });
  expect(resolve).toHaveBeenCalledWith('/projects', 'wondergarten');
  expect(heading).toHaveTextContent(published ? /Oak campus/i : /not published|not found/i);
  expect(document.querySelector('link[rel="canonical"]')).toHaveAttribute('href', 'https://wondergarten.schoolmart.in/projects/oak-campus');
  expect(document.title).not.toContain('Portfolio title');
  if (published) {
    expect((await screen.findAllByRole('link', { name: 'Plan with us' }))[0]).toHaveAttribute('href', '/preview/wondergarten/design-planning');
    expect(document.querySelector('meta[property="og:title"]')?.getAttribute('content')).toContain('Oak campus');
    expect(document.querySelector('script[type="application/ld+json"]')?.textContent).toContain('Quiet reading spaces');
  } else {
    expect(document.documentElement.textContent).not.toContain('Quiet reading spaces');
    expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toContain('noindex');
  }
});
