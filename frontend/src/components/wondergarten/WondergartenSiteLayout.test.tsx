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

    server.use(http.get('*/api/pages/wondergarten/navigation', () => new HttpResponse(null, { status: 500 })));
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
    expect(screen.getByRole('link', { name: 'Wondergarten home' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Design & Planning' })).not.toBeInTheDocument();
    await waitFor(() => expect(queryClient.getQueryState(['wondergarten', 'navigation'])?.status).toBe('error'));
    expect(screen.queryByRole('button', { name: 'Design & Planning' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Learning Spaces' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Furniture' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'More' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Get a Quote' })).toBeInTheDocument();
  });

  it('hydrates CMS header config from wondergarten-home and hides unpublished Wondergarten routes from the shared navigation response', async () => {
    const user = userEvent.setup();

    server.use(
      http.get('*/api/pages/wondergarten/navigation', () =>
        HttpResponse.json({
          publishedPaths: ['/', '/design-planning', '/furniture'],
          pageData: {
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
          },
        })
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

  it('keeps a single <main> landmark while a lazy child is suspended', async () => {
    server.use(http.get('*/api/pages/wondergarten/navigation', () => HttpResponse.json({ pageData: {}, publishedPaths: [] })));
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

  it('mounts WondergartenFooter inside the layout, shares a single navigation fetch, and keeps login in Wondergarten while handing brochures to mainOrigin', async () => {
    let navCalls = 0;
    window.history.replaceState({}, '', '/design-planning');

    server.use(
      http.get('*/api/pages/wondergarten/navigation', () => {
        navCalls += 1;
        return HttpResponse.json({
          publishedPaths: ['/', '/design-planning'],
          pageData: {
            wondergartenHeader: {
              brandTitle: 'Wonder Campus',
              cta: { label: 'Get a Quote', href: '/request-quote' },
              primaryItems: [
                {
                  id: 'design-planning',
                  label: 'Design & Planning',
                  href: '/design-planning',
                  items: [],
                },
              ],
            },
            wondergartenFooter: {
              groups: [
                {
                  id: 'quick-access',
                  label: 'Quick Access',
                  items: [
                    { label: 'Design & Planning', href: '/design-planning' },
                    { label: 'Hidden Draft Room', href: '/learning-spaces/sensory-room' },
                    { label: 'Member Login', href: '/login' },
                    { label: 'Early Learning Brochure', href: '/catalogues?brochure=early-learning' },
                  ],
                },
              ],
              contacts: [
                { id: 'email', label: 'Email', value: 'hello@schoolmart.in', href: 'mailto:hello@schoolmart.in' },
              ],
              schoolmartReturnLink: { label: 'Back to Schoolmart.in', href: 'https://schoolmart.in/' },
              legalLinks: [{ label: 'Privacy Policy', href: '/privacy-policy' }],
            },
          },
        });
      })
    );

    const { container } = renderLayout(
      <WondergartenSiteLayout
        siteContext={{
          site: 'wondergarten',
          mainOrigin: 'http://localhost:5173',
          basename: '',
        }}
      >
        <section>
          <h1>Campus Page</h1>
        </section>
      </WondergartenSiteLayout>
    );

    const footer = container.querySelector('footer[data-wg-footer]');
    expect(footer).toBeInTheDocument();

    const memberLogin = await screen.findByRole('button', { name: 'Member Login' });
    const dialog = container.querySelector('dialog.wg-account-dialog') as HTMLDialogElement;
    dialog.showModal = () => { dialog.open = true; };
    await userEvent.click(memberLogin);
    expect(screen.getByRole('dialog', { name: 'Wondergarten account' })).toBe(dialog);
    expect(screen.getByRole('link', { name: 'Early Learning Brochure' })).toHaveAttribute(
      'href',
      'http://localhost:5173/catalogues?brochure=early-learning'
    );
    expect(screen.getByRole('link', { name: 'Back to Schoolmart.in' })).toHaveAttribute(
      'href',
      'http://localhost:5173/'
    );
    expect(screen.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute(
      'href',
      'http://localhost:5173/privacy-policy'
    );
    expect(screen.queryByRole('link', { name: 'Hidden Draft Room' })).not.toBeInTheDocument();
    expect(navCalls).toBe(1);
  });
});
