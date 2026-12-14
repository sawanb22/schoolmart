import { lazy, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { server } from '@/test/msw/server';
import WondergartenSiteLayout, {
  WondergartenSiteLayout as NamedWondergartenSiteLayout,
} from './WondergartenSiteLayout';

function renderLayout(
  ui: ReactElement,
  { initialEntries = ['/design-planning'] }: { initialEntries?: string[] } = {}
) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
    },
  });

  const view = render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
    </QueryClientProvider>
  );

  return { ...view, queryClient };
}

describe('WondergartenSiteLayout', () => {
  beforeEach(() => {
    window.history.replaceState({}, '', '/design-planning');
  });

  afterEach(() => {
    window.history.replaceState({}, '', '/');
  });

  it('exports default and named component and renders children immediately without blocking even if CMS queries fail', async () => {
    expect(WondergartenSiteLayout).toBe(NamedWondergartenSiteLayout);

    let releaseHome!: () => void;
    const homePending = new Promise<void>((resolve) => {
      releaseHome = resolve;
    });
    let homeHandled = false;
    let publishedHandled = false;

    server.use(
      http.get('*/api/pages/wondergarten-home', async () => {
        await homePending;
        homeHandled = true;
        return new HttpResponse(null, { status: 404 });
      }),
      http.get('*/api/pages/published', () => {
        publishedHandled = true;
        return new HttpResponse(null, { status: 500 });
      })
    );

    const { container, queryClient } = renderLayout(
      <WondergartenSiteLayout>
        <section>
          <h1>Design &amp; Planning Content</h1>
        </section>
      </WondergartenSiteLayout>
    );

    // Children and header render synchronously while queries are still pending
    expect(screen.getByRole('heading', { name: /Design & Planning Content/i })).toBeInTheDocument();
    const shell = container.querySelector('[data-site="wondergarten"].wg-shell');
    expect(shell).toBeInTheDocument();

    const header = container.querySelector('header[data-wg-header]');
    expect(header).toBeInTheDocument();

    const skipLink = screen.getByRole('link', { name: 'Skip to main content' });
    expect(skipLink).toHaveAttribute('href', '#wg-main-content');

    const mains = container.querySelectorAll('main');
    expect(mains).toHaveLength(1);
    expect(mains[0]).toHaveAttribute('id', 'wg-main-content');
    expect(mains[0]).toHaveAttribute('tabindex', '-1');
    expect(mains[0]).toHaveClass('wg-site-main');
    expect(within(mains[0]).getByRole('heading', { name: /Design & Planning Content/i })).toBeInTheDocument();

    releaseHome();

    await waitFor(() => {
      expect(homeHandled).toBe(true);
      expect(publishedHandled).toBe(true);
      expect(queryClient.isFetching()).toBe(0);
      expect(queryClient.getQueryState(['wgSiteHeaderConfig'])?.status).toBe('success');
      expect(queryClient.getQueryState(['wgSitePublishedPages'])?.status).toBe('error');
    });
    expect(screen.getByRole('link', { name: 'Wondergarten home' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Design & Planning' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Learning Spaces' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Furniture' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'More' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Get a Quote' })).toBeInTheDocument();
  });

  it('propagates 500 error on wondergarten-home while keeping children and default header non-blocking', async () => {
    let homeHandled = false;

    server.use(
      http.get('*/api/pages/wondergarten-home', () => {
        homeHandled = true;
        return new HttpResponse(null, { status: 500 });
      }),
      http.get('*/api/pages/published', () => HttpResponse.json([]))
    );

    const { queryClient } = renderLayout(
      <WondergartenSiteLayout>
        <p>Non-blocking content</p>
      </WondergartenSiteLayout>
    );

    expect(screen.getByText('Non-blocking content')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Wondergarten home' })).toBeInTheDocument();

    await waitFor(() => {
      expect(homeHandled).toBe(true);
      expect(queryClient.isFetching()).toBe(0);
      expect(queryClient.getQueryState(['wgSiteHeaderConfig'])?.status).toBe('error');
    });
    expect(screen.getByRole('link', { name: 'Get a Quote' })).toBeInTheDocument();
  });

  it('hydrates CMS header config from wondergarten-home and hides unpublished Wondergarten routes from /api/pages/published', async () => {
    const user = userEvent.setup();

    server.use(
      http.get('*/api/pages/wondergarten-home', () =>
        HttpResponse.json({
          id: 901,
          slug: 'wondergarten-home',
          published: true,
          pageData: JSON.stringify({
            wondergartenHeader: {
              brandTitle: 'Wonder Studio',
              cta: {
                label: 'Plan Your Campus',
                href: '/request-quote',
                visible: true,
              },
              primaryItems: [
                {
                  id: 'design-planning',
                  label: 'Design Studio',
                  href: '/design-planning',
                  items: [
                    { label: 'Zones Overview', href: '/design-planning#zones' },
                  ],
                },
                {
                  id: 'learning-spaces',
                  label: 'Learning Spaces',
                  href: '/learning-spaces/wonder-room',
                  items: [
                    { label: 'Wonder Room', href: '/learning-spaces/wonder-room' },
                    { label: 'Sensory Room', href: '/learning-spaces/sensory-room' },
                  ],
                },
                {
                  id: 'furniture',
                  label: 'Furniture',
                  href: '/furniture',
                  items: [
                    { label: 'All Furniture', href: '/furniture' },
                  ],
                },
                {
                  id: 'draft-only-group',
                  label: 'Draft Extras',
                  href: '/draft-extra-page',
                  items: [
                    { label: 'Unpublished Custom', href: '/draft-extra-page' },
                  ],
                },
              ],
            },
          }),
        })
      ),
      http.get('*/api/pages/published', () =>
        HttpResponse.json([
          { slug: 'wondergarten-home', published: true },
          { slug: 'kindergarten-design', published: true },
          { slug: 'wondergarten-wonder-room', published: false },
        ])
      )
    );

    renderLayout(
      <WondergartenSiteLayout>
        <p>Page body</p>
      </WondergartenSiteLayout>
    );

    expect(await screen.findByRole('link', { name: 'Wonder Studio home' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Plan Your Campus' })).toBeInTheDocument();

    // Published Wondergarten route and shared route stay visible
    const designTrigger = await screen.findByRole('button', { name: 'Design Studio' });
    expect(designTrigger).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Furniture' })).toBeInTheDocument();

    // Unpublished Wondergarten groups/items are hidden once published array resolves
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Learning Spaces' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Draft Extras' })).not.toBeInTheDocument();
    });

    await user.click(designTrigger);
    expect(screen.getByRole('link', { name: 'Zones Overview' })).toBeInTheDocument();
  });

  it('ignores non-array /api/pages/published stubs and unpublished wondergarten-home draft headers', async () => {
    let homeHandled = false;
    let publishedHandled = false;

    server.use(
      http.get('*/api/pages/wondergarten-home', () => {
        homeHandled = true;
        return HttpResponse.json({
          id: 902,
          slug: 'wondergarten-home',
          published: false,
          pageData: {
            wondergartenHeader: {
              brandTitle: 'Draft Only Header',
            },
          },
        });
      }),
      http.get('*/api/pages/published', () => {
        publishedHandled = true;
        return HttpResponse.json({
          id: 1,
          slug: 'published',
          published: true,
        });
      })
    );

    const { queryClient } = renderLayout(
      <WondergartenSiteLayout>
        <p>Child content</p>
      </WondergartenSiteLayout>
    );

    expect(screen.getByText('Child content')).toBeInTheDocument();

    await waitFor(() => {
      expect(homeHandled).toBe(true);
      expect(publishedHandled).toBe(true);
      expect(queryClient.isFetching()).toBe(0);
      expect(queryClient.getQueryState(['wgSiteHeaderConfig'])?.status).toBe('success');
      expect(queryClient.getQueryState(['wgSitePublishedPages'])?.status).toBe('success');
    });

    expect(screen.getByRole('link', { name: 'Wondergarten home' })).toBeInTheDocument();

    // Draft header must not replace default brand title
    expect(screen.queryByRole('link', { name: 'Draft Only Header home' })).not.toBeInTheDocument();

    // Non-array fallback must not strip default Wondergarten destinations
    expect(screen.getByRole('button', { name: 'Design & Planning' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Learning Spaces' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Furniture' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'More' })).toBeInTheDocument();
  });

  it('keeps a single <main> landmark while a lazy child is suspended', async () => {
    let resolveChild!: (mod: { default: () => ReactElement }) => void;
    const LazyChild = lazy(
      () =>
        new Promise<{ default: () => ReactElement }>((resolve) => {
          resolveChild = resolve;
        })
    );

    const { container } = renderLayout(
      <WondergartenSiteLayout>
        <LazyChild />
      </WondergartenSiteLayout>
    );

    expect(container.querySelector('header[data-wg-header]')).toBeInTheDocument();
    expect(container.querySelector('.animate-pulse')).toBeInTheDocument();
    expect(container.querySelectorAll('main')).toHaveLength(1);
    expect(container.querySelector('main#wg-main-content')).toBeInTheDocument();

    resolveChild({
      default: () => <section>Loaded lazy child</section>,
    });

    expect(await screen.findByText('Loaded lazy child')).toBeInTheDocument();
    expect(container.querySelectorAll('main')).toHaveLength(1);
    expect(container.querySelector('main#wg-main-content')).toBeInTheDocument();
  });
});
