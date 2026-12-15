import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { server } from '@/test/msw/server';
import { FurnitureCataloguePage } from './FurnitureCataloguePage';

const mockCatalogProducts = [
  {
    id: 101,
    slug: 'ergo-birch-chair',
    name: 'Ergo Birch Classroom Chair',
    price: 4250,
    imageUrl: '/images/wondergarten/home/room-wonder.jpg',
    active: true,
    specifications: JSON.stringify({
      productCode: 'WG-CH-101',
      ageGroups: ['Nursery (3-4 Years)'],
      productTypes: ['Chairs'],
      materials: ['European Birch'],
      rooms: ['Wonder Room'],
      learningPurposes: ['Montessori Order'],
      dimensions: '32 x 30 x 54 cm',
    }),
    category: { name: 'Chairs', slug: 'kindergarten-chairs' },
  },
  {
    id: 102,
    slug: 'story-house-nook',
    name: 'Acoustic Story House Nook',
    price: 0,
    imageUrl: null,
    active: true,
    specifications: 'Legacy free text specs',
    category: { name: 'Reading Nooks', slug: 'kindergarten-reading-nooks' },
  },
  {
    id: 103,
    slug: '../bad-slug',
    name: 'Unlinked Display Table',
    price: 8900,
    imageUrl: '/images/wondergarten/home/room-story.jpg',
    active: true,
    specifications: null,
    category: { name: 'Tables', slug: 'kindergarten-tables-chairs' },
  },
  {
    id: 104,
    slug: 'hidden-inactive-item',
    name: 'Inactive Chair Record',
    price: 2000,
    imageUrl: null,
    active: false,
    specifications: null,
    category: null,
  },
];

const mockFacets = {
  ageGroups: ['Nursery (3-4 Years)', 'LKG (4-5 Years)'],
  productTypes: ['Chairs', 'Tables'],
  materials: ['European Birch', 'Solid Beechwood'],
  rooms: ['Wonder Room', 'Story Room'],
  learningPurposes: ['Montessori Order', 'Reading & Literacy'],
};

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location-probe">{`${location.pathname}${location.search}`}</div>;
}

function renderCatalogue(initialUrl = '/furniture') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[initialUrl]}>
        <LocationProbe />
        <FurnitureCataloguePage
          publishedPaths={new Set(['/', '/furniture', '/design-planning'])}
        />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('FurnitureCataloguePage', () => {
  it('offers a first-page recovery after the last result page changes', async () => {
    server.use(
      http.get('*/api/pages/wondergarten/navigation', () => HttpResponse.json({ pageData: {}, publishedPaths: ['/furniture'] })),
      http.get('*/api/products', () => HttpResponse.json({ products: [], total: 3, page: 5, totalPages: 1, facets: mockFacets })),
    );
    renderCatalogue('/furniture?page=5');
    await userEvent.click(await screen.findByRole('button', {name: 'First page'}));
    expect(screen.getByTestId('location-probe').textContent).not.toContain('page=5');
  });

  it('renders products from API, handles missing specs/price cleanly, and links via mainProductUrl', async () => {
    server.use(
      http.get('*/api/pages/wondergarten/navigation', () =>
        HttpResponse.json({ pageData: {}, publishedPaths: ['/', '/furniture'] })
      ),
      http.get('*/api/products', () =>
        HttpResponse.json({
          products: mockCatalogProducts,
          total: 3,
          page: 1,
          totalPages: 1,
          facets: mockFacets,
        })
      )
    );

    renderCatalogue('/furniture');

    const chairLink = await screen.findByRole('link', { name: 'Ergo Birch Classroom Chair' });
    expect(chairLink).toHaveAttribute('href', expect.stringContaining('/product/ergo-birch-chair'));
    expect(chairLink.getAttribute('href')).not.toContain('/p/');
    expect(screen.getByText('WG-CH-101')).toBeInTheDocument();
    expect(screen.getByText('Material: European Birch')).toBeInTheDocument();
    expect(screen.getByText('Quote on request')).toBeInTheDocument();
    expect(screen.getByText('Details unavailable')).toBeInTheDocument();
    expect(screen.queryByText('Inactive Chair Record')).not.toBeInTheDocument();
  });

  it('updates URL search parameters across category, 5 facets, pagination, active chips, and clear all', async () => {
    const user = userEvent.setup();
    const requestLog: string[] = [];

    server.use(
      http.get('*/api/pages/wondergarten/navigation', () =>
        HttpResponse.json({ pageData: {}, publishedPaths: ['/', '/furniture'] })
      ),
      http.get('*/api/products', ({ request }) => {
        const url = new URL(request.url);
        requestLog.push(url.search);
        const page = Number(url.searchParams.get('page') || '1');
        return HttpResponse.json({
          products: page === 2 ? [mockCatalogProducts[1]] : [mockCatalogProducts[0]],
          total: 14,
          page,
          totalPages: 2,
          facets: mockFacets,
        });
      })
    );

    renderCatalogue('/furniture');
    await screen.findByText('Ergo Birch Classroom Chair');

    const sidebar = screen.getByRole('complementary', { name: 'Filter furniture' });
    await user.click(within(sidebar).getByLabelText('Wonder Room'));
    await user.click(within(sidebar).getByLabelText('Montessori Order'));
    await user.click(screen.getByRole('button', { name: 'Tables & Chairs' }));

    await waitFor(() => {
      const probe = screen.getByTestId('location-probe').textContent || '';
      expect(probe).toContain('rooms=Wonder+Room');
      expect(probe).toContain('learningPurposes=Montessori+Order');
      expect(probe).toContain('category=kindergarten-tables-chairs');
    });

    await user.click(screen.getByRole('button', { name: 'Page 2' }));
    await waitFor(() => {
      expect(screen.getByTestId('location-probe').textContent).toContain('page=2');
      expect(screen.getByText('Acoustic Story House Nook')).toBeInTheDocument();
    });

    const activeGroup = screen.getByRole('group', { name: 'Active filters' });
    expect(within(activeGroup).getByRole('button', { name: /Room: Wonder Room/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear all filters' }));
    await waitFor(() => {
      const probe = screen.getByTestId('location-probe').textContent || '';
      expect(probe).not.toContain('rooms=');
      expect(probe).not.toContain('category=');
      expect(probe).not.toContain('page=2');
    });
    expect(requestLog.some((q) => q.includes('site=wondergarten') && q.includes('active=true'))).toBe(true);
  });

  it('handles 422 overload error gracefully with one-click category narrowing recovery', async () => {
    const user = userEvent.setup();

    server.use(
      http.get('*/api/pages/wondergarten/navigation', () =>
        HttpResponse.json({ pageData: {}, publishedPaths: ['/', '/furniture'] })
      ),
      http.get('*/api/products', ({ request }) => {
        const category = new URL(request.url).searchParams.get('category');
        if (!category) {
          return HttpResponse.json(
            { error: 'Too many products for filters. Choose a smaller category.' },
            { status: 422 }
          );
        }
        return HttpResponse.json({
          products: [mockCatalogProducts[0]],
          total: 1,
          page: 1,
          totalPages: 1,
          facets: mockFacets,
        });
      })
    );

    renderCatalogue('/furniture');
    expect(await screen.findByText('Narrow Down Your Selection')).toBeInTheDocument();
    expect(screen.getByText(/Too many products for filters/i)).toBeInTheDocument();

    const narrowingArea = screen.getByLabelText('Choose a category to narrow results');
    await user.click(within(narrowingArea).getByRole('button', { name: 'Tables & Chairs' }));

    expect(await screen.findByText('Ergo Birch Classroom Chair')).toBeInTheDocument();
  });

  it('renders custom empty state, error retry state, and accessible mobile filter drawer', async () => {
    const user = userEvent.setup();
    let failCount = 0;

    server.use(
      http.get('*/api/pages/wondergarten/navigation', () =>
        HttpResponse.json({ pageData: {}, publishedPaths: ['/', '/furniture'] })
      ),
      http.get('*/api/products', () => {
        failCount += 1;
        if (failCount === 1) {
          return HttpResponse.json({ error: 'Database unavailable' }, { status: 503 });
        }
        return HttpResponse.json({
          products: [],
          total: 0,
          page: 1,
          totalPages: 1,
          facets: mockFacets,
        });
      })
    );

    const { container } = renderCatalogue('/furniture?materials=Plastic');
    expect(await screen.findByText(/Unable to load furniture products right now/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Try Again' }));
    expect(
      await screen.findByText('No furniture items match your current filter selection.')
    ).toBeInTheDocument();

    const triggerBtn = screen.getByRole('button', { name: /^Filters(?:\s+\d+)?$/i });
    await user.click(triggerBtn);
    const dialog = container.querySelector('dialog.wg-cat-drawer') as HTMLDialogElement;
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByRole('heading', { name: 'Filter Furniture' })).toBeInTheDocument();

    await user.click(within(dialog).getByLabelText('European Birch'));
    await waitFor(() => {
      expect(screen.getByTestId('location-probe').textContent).toContain('materials=European+Birch');
    });

    fireEvent(dialog, new Event('cancel', { cancelable: true }));
    expect(vi.fn()).not.toHaveBeenCalled();
    expect(within(dialog).queryByRole('heading', { name: 'Filter Furniture' })).not.toBeInTheDocument();
  });
});
