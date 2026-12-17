import { StrictMode } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SiteContentProvider } from '@/contexts/SiteContentContext';
import { WishlistProvider } from '@/contexts/WishlistContext';
import FindSolutions from './FindSolutions';
import * as finderApi from '@/api/finder';
import api from '@/api/client';
import * as authSession from '@/lib/auth-session';
import type { FinderReply, ProductRecommendationsDto } from '@/api/finder';

vi.mock('@/api/finder', async () => {
  const actual = await vi.importActual<typeof import('@/api/finder')>('@/api/finder');
  return {
    ...actual,
    findSolutions: vi.fn(),
    loadMoreProducts: vi.fn(),
  };
});

function buildReply(overrides?: Partial<FinderReply>): FinderReply {
  return {
    site: 'main',
    success: true,
    traceId: 'trace-nursery-1',
    executionTimeMs: 25,
    unmatchedFallback: false,
    provider: 'local',
    confidenceScore: 0.92,
    clarification: 'What seat height or material do you prefer?',
    followUps: ['Make that 30, wooden only', 'Show matching nursery tables'],
    requirementSummary: {
      intentSummary: '20 chairs for nursery',
      institutionId: 'school',
      institutionLabel: 'School',
      categoryId: 'furniture',
      categoryLabel: 'Furniture',
      subcategoryLabel: 'Classroom Furniture',
      scopeTags: ['Nursery', 'Seating'],
      headline: 'Nursery Chairs & Classroom Seating',
      narrative: 'Found 20 nursery chair matches and planning guidance.',
    },
    productRecommendations: {
      status: 'ready',
      requestedQuantity: 20,
      requestedCapacity: null,
      placement: 'primary',
      matches: [
        {
          id: 101,
          name: 'Birch Nursery Chair',
          imageUrl: null,
          reason: 'Sized for preschool nursery classrooms',
          slug: 'birch-nursery-chair',
          price: 1850,
        },
      ],
      related: [
        {
          id: 301,
          name: 'Modular Nursery Table',
          imageUrl: null,
          reason: 'Optional table pairing for 4 chairs',
          slug: 'modular-nursery-table',
          price: 6200,
        },
      ],
      totalMatches: 2,
      hasMore: true,
      continuationToken: 'tok-1',
    },
    planningSolutions: [
      {
        cardSlug: 'early-years-room-plan',
        targetUrl: '/furniture',
        title: 'Nursery Classroom Layout Package',
        summary: 'Complete ergonomic layout for 20-30 students.',
        inclusions: ['Space plan'],
        categorySlug: 'furniture',
        whyRelevant: 'Supports nursery classroom sizing',
        score: 88,
      },
    ],
    curatedSolutions: [
      {
        cardSlug: 'turnkey-nursery-bundle',
        targetUrl: '/campus-furniture-design',
        title: 'Turnkey Early Years Furniture Suite',
        summary: 'Chairs, tables, and storage cubbies bundled.',
        inclusions: ['Rounded safety corners', 'Non-toxic finish'],
        categorySlug: 'furniture',
        whyRelevant: 'Alternative turnkey setup package',
        score: 84,
      },
    ],
    verticalPages: [
      {
        title: 'Furniture Guide',
        targetUrl: '/campus-furniture-design',
        summary: 'Explore classroom furniture.',
      },
    ],
    complementaryInfra: [
      {
        cardSlug: 'soft-play-zone',
        targetUrl: '/sports-infra',
        title: 'Indoor Play & Activity Area',
        badge: 'Optional Extra',
        categorySlug: 'sports-infra',
        description: 'Complementary cushioned activity zone.',
      },
    ],
    caseStudies: [],
    ...overrides,
  };
}

function LocationSearchProbe() {
  const loc = useLocation();
  return <div data-testid="current-url">{loc.pathname + loc.search}</div>;
}

function renderFindSolutions(initialEntry: string | { pathname: string; search?: string; state?: unknown } = '/find-solutions') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <SiteContentProvider>
        <WishlistProvider>
          <MemoryRouter initialEntries={[initialEntry]}>
            <LocationSearchProbe />
            <Routes>
              <Route path="/find-solutions" element={<FindSolutions />} />
            </Routes>
          </MemoryRouter>
        </WishlistProvider>
      </SiteContentProvider>
    </QueryClientProvider>,
  );
}

describe('FindSolutions conversational search', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    vi.spyOn(api, 'get').mockResolvedValue({ data: [] } as never);
    vi.spyOn(authSession, 'isUserLoggedIn').mockReturnValue(false);
    vi.spyOn(authSession, 'getUserToken').mockReturnValue(null);
    vi.spyOn(authSession, 'getUserSession').mockReturnValue(null);
  });

  it('shows empty state without firing a search request and launches conversational search on starter click', async () => {
    vi.mocked(finderApi.findSolutions).mockResolvedValueOnce(buildReply());

    renderFindSolutions('/find-solutions');

    expect(
      screen.getByRole('heading', { name: 'Start a product or campus setup search' }),
    ).toBeInTheDocument();
    expect(finderApi.findSolutions).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: '20 chairs for nursery' }));

    await waitFor(() => {
      expect(finderApi.findSolutions).toHaveBeenCalledWith(
        expect.objectContaining({ site: 'main', query: '20 chairs for nursery' }),
        expect.any(AbortSignal),
      );
    });
    expect(screen.getByText('Birch Nursery Chair')).toBeInTheDocument();
    expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute(
      'content',
      'noindex, nofollow',
    );
  });

  it('handles error + retry and conversational follow-up superseding quantity out of URLs', async () => {
    vi.mocked(finderApi.findSolutions)
      .mockRejectedValueOnce(new Error('Network down'))
      .mockResolvedValueOnce(buildReply())
      .mockResolvedValueOnce(
        buildReply({
          traceId: 'trace-nursery-2',
          clarification: undefined,
          followUps: ['Add cushion pads'],
          requirementSummary: {
            intentSummary: '30 wooden chairs for nursery',
            institutionId: 'school',
            institutionLabel: 'School',
            categoryId: 'furniture',
            categoryLabel: 'Furniture',
            scopeTags: ['Wooden', '30 Units'],
            headline: '30 Wooden Nursery Chairs',
            narrative: 'Updated to 30 wooden chairs for your nursery.',
          },
          productRecommendations: {
            status: 'ready',
            requestedQuantity: 30,
            requestedCapacity: null,
            placement: 'primary',
            matches: [
              {
                id: 101,
                name: 'Birch Nursery Chair',
                imageUrl: null,
                reason: 'Solid beechwood construction for 30 units',
                slug: 'birch-nursery-chair',
                price: 1850,
              },
            ],
            related: [],
            totalMatches: 1,
            hasMore: false,
          },
        }),
      );

    renderFindSolutions({
      pathname: '/find-solutions',
      search: '?institution=school&category=furniture',
      state: {
        finderInitialSearch: {
          query: '20 chairs for nursery',
          institution: 'school',
          category: 'furniture',
        },
      },
    });

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/unable to load search results/i);
    });

    fireEvent.click(screen.getByRole('button', { name: 'Retry search' }));

    await waitFor(() => {
      expect(screen.getByLabelText('Quantity for Birch Nursery Chair')).toHaveValue(20);
    });

    const followUpInput = screen.getByLabelText(/Continue refining/i);
    fireEvent.change(followUpInput, { target: { value: 'make that 30, wooden only' } });
    fireEvent.click(screen.getByRole('button', { name: 'Update results' }));

    await waitFor(() => {
      expect(finderApi.findSolutions).toHaveBeenLastCalledWith(
        {
          site: 'main',
          query: 'make that 30, wooden only',
          previousQueries: ['20 chairs for nursery'],
          institution: 'school',
          category: 'furniture',
        },
        expect.any(AbortSignal),
      );
    });

    expect(screen.getByLabelText('Quantity for Birch Nursery Chair')).toHaveValue(30);
    expect(screen.getByText('Updated to 30 wooden chairs for your nursery.')).toBeInTheDocument();
    expect(screen.getByTestId('current-url').textContent).not.toContain('wooden');
    expect(screen.getByTestId('current-url').textContent).not.toContain('previousQueries');
  });

  it('cancels stale in-flight requests and supports Load more products, Start over, and Wishlist prompt', async () => {
    let abortFirstSignal: AbortSignal | undefined;
    let resolveFirst!: (val: FinderReply) => void;
    const firstPromise = new Promise<FinderReply>((resolve) => {
      resolveFirst = resolve;
    });

    vi.mocked(finderApi.findSolutions)
      .mockImplementationOnce((_q, signal) => {
        abortFirstSignal = signal;
        return firstPromise;
      })
      .mockResolvedValueOnce(buildReply());

    const nextPage: ProductRecommendationsDto = {
      status: 'ready',
      requestedQuantity: 20,
      requestedCapacity: null,
      placement: 'primary',
      matches: [
        {
          id: 102,
          name: 'Beechwood Stackable Chair',
          imageUrl: null,
          reason: 'Stackable beechwood frame',
          slug: 'beechwood-stackable-chair',
          price: 2100,
        },
      ],
      related: [],
      totalMatches: 2,
      hasMore: false,
    };
    vi.mocked(finderApi.loadMoreProducts).mockResolvedValueOnce(nextPage);

    renderFindSolutions('/find-solutions?q=initial+slow+search');
    expect(screen.getByRole('status')).toHaveTextContent(/Searching SchoolMart/i);

    const topInput = screen.getByLabelText('Describe what you need');
    fireEvent.change(topInput, { target: { value: '20 chairs for nursery' } });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    expect(abortFirstSignal?.aborted).toBe(true);

    // Resolve stale first request cleanly - should be ignored
    resolveFirst(
      buildReply({
        requirementSummary: {
          intentSummary: 'stale',
          institutionId: 'all',
          institutionLabel: 'All',
          categoryId: 'all',
          categoryLabel: 'All',
          scopeTags: [],
          headline: 'STALE_HEADLINE_SHOULD_NOT_SHOW',
        },
      }),
    );

    await waitFor(() => {
      expect(screen.getByText('Birch Nursery Chair')).toBeInTheDocument();
    });
    expect(screen.queryByText('STALE_HEADLINE_SHOULD_NOT_SHOW')).not.toBeInTheDocument();

    // Load more products batch
    fireEvent.click(screen.getByRole('button', { name: /Load 1 more product/i }));
    await waitFor(() => {
      expect(finderApi.loadMoreProducts).toHaveBeenCalledWith(
        'main',
        'tok-1',
        1,
        expect.any(AbortSignal),
      );
    });
    expect(screen.getByText('Beechwood Stackable Chair')).toBeInTheDocument();

    // Wishlist while logged out opens LoginPromptModal without losing results
    fireEvent.click(screen.getByRole('button', { name: 'Save Birch Nursery Chair to wishlist' }));
    expect(screen.getByRole('dialog')).toHaveTextContent(/Login to save items/i);
    fireEvent.click(screen.getByRole('button', { name: 'Close login prompt' }));
    expect(screen.getByText('Beechwood Stackable Chair')).toBeInTheDocument();

    // Start over resets cleanly to idle empty state
    fireEvent.click(screen.getByRole('button', { name: /Start over/i }));
    expect(
      screen.getByRole('heading', { name: 'Start a product or campus setup search' }),
    ).toBeInTheDocument();
    expect(screen.getByTestId('current-url').textContent).toBe('/find-solutions');
  });

  it('adds selected product + scope to quote basket and submits quote inquiry when logged in', async () => {
    vi.spyOn(authSession, 'isUserLoggedIn').mockReturnValue(true);
    vi.spyOn(authSession, 'getUserToken').mockReturnValue('user-tok');
    vi.spyOn(authSession, 'getUserSession').mockReturnValue({
      id: 7,
      name: 'Anita Rao',
      email: 'anita@school.edu.in',
      phone: '9876543210',
      institution: 'Lotus Public School',
      role: 'user',
    } as never);
    vi.mocked(finderApi.findSolutions).mockResolvedValueOnce(buildReply());
    const postSpy = vi.spyOn(api, 'post').mockResolvedValueOnce({ data: { id: 1 } } as never);

    renderFindSolutions('/find-solutions?q=20+chairs+for+nursery');

    await waitFor(() => {
      expect(screen.getByText('Birch Nursery Chair')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Add to quote: Birch Nursery Chair' }));
    fireEvent.click(screen.getByRole('button', { name: /Add Nursery Classroom Layout Package to quote/i }));

    expect(screen.getByText('Products in your quote (1)')).toBeInTheDocument();
    expect(screen.getByText('Selected planning & scope (1)')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Submit quote request' }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith(
        '/inquiries',
        expect.objectContaining({
          name: 'Anita Rao',
          email: 'anita@school.edu.in',
          phone: '9876543210',
          institutionName: 'Lotus Public School',
          metadata: expect.objectContaining({
            site: 'main',
            selectedProducts: [{ productId: 101, quantity: 20 }],
            selectedSolutions: ['early-years-room-plan'],
          }),
        }),
      );
    });
    expect(screen.getByText(/REFERENCE CODE: CM-TRACE-/)).toBeInTheDocument();
  });

  it('disables actions while refining and ignores a stale load-more response', async () => {
    let resolveRefined!: (value: FinderReply) => void;
    const refinedPromise = new Promise<FinderReply>((resolve) => {
      resolveRefined = resolve;
    });
    let resolveLoadMore!: (value: ProductRecommendationsDto) => void;
    const loadMorePromise = new Promise<ProductRecommendationsDto>((resolve) => {
      resolveLoadMore = resolve;
    });

    vi.mocked(finderApi.findSolutions)
      .mockResolvedValueOnce(buildReply())
      .mockImplementationOnce(() => refinedPromise);
    vi.mocked(finderApi.loadMoreProducts).mockImplementationOnce(() => loadMorePromise);

    renderFindSolutions('/find-solutions?q=20+chairs+for+nursery');

    await waitFor(() => {
      expect(screen.getByText('Birch Nursery Chair')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Load 1 more product/i }));
    await waitFor(() => {
      expect(finderApi.loadMoreProducts).toHaveBeenCalledTimes(1);
    });

    fireEvent.change(screen.getByLabelText(/Continue refining/i), {
      target: { value: 'make that wooden only' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Update results' }));

    await waitFor(() => {
      expect(finderApi.findSolutions).toHaveBeenCalledTimes(2);
    });
    expect(screen.getByRole('button', { name: 'Search' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));
    expect(finderApi.findSolutions).toHaveBeenCalledTimes(2);

    resolveRefined(
      buildReply({
        traceId: 'trace-refined-1',
        productRecommendations: {
          status: 'ready',
          requestedQuantity: 30,
          requestedCapacity: null,
          placement: 'primary',
          matches: [
            {
              id: 777,
              name: 'Refined Wooden Chair',
              imageUrl: null,
              reason: 'Refined wooden nursery chair',
              slug: 'refined-wooden-chair',
              price: 2200,
            },
          ],
          related: [],
          totalMatches: 1,
          hasMore: false,
        },
      }),
    );

    await waitFor(() => {
      expect(screen.getByText('Refined Wooden Chair')).toBeInTheDocument();
    });

    await act(async () => {
      resolveLoadMore({
        status: 'ready',
        requestedQuantity: 20,
        requestedCapacity: null,
        placement: 'primary',
        matches: [
          {
            id: 102,
            name: 'Stale Load More Chair',
            imageUrl: null,
            reason: 'Should not appear after refinement',
            slug: 'stale-load-more-chair',
            price: 2000,
          },
        ],
        related: [],
        totalMatches: 2,
        hasMore: false,
      });
      await Promise.resolve();
    });

    expect(screen.queryByText('Stale Load More Chair')).not.toBeInTheDocument();
    expect(screen.getByText('Refined Wooden Chair')).toBeInTheDocument();
  });

  it('disables retry while refining and ignores a stale catalog retry response', async () => {
    let resolveRetry!: (value: FinderReply) => void;
    const retryPromise = new Promise<FinderReply>((resolve) => {
      resolveRetry = resolve;
    });
    let resolveRefined!: (value: FinderReply) => void;
    const refinedPromise = new Promise<FinderReply>((resolve) => {
      resolveRefined = resolve;
    });

    vi.mocked(finderApi.findSolutions)
      .mockResolvedValueOnce(
        buildReply({
          traceId: 'trace-unavailable-1',
          productRecommendations: {
            status: 'unavailable',
            requestedQuantity: 20,
            requestedCapacity: null,
            placement: 'primary',
            matches: [],
            related: [],
            totalMatches: 0,
            hasMore: false,
          },
        }),
      )
      .mockImplementationOnce(() => retryPromise)
      .mockImplementationOnce(() => refinedPromise);

    renderFindSolutions('/find-solutions?q=20+chairs+for+nursery');

    await waitFor(() => {
      expect(screen.getByText(/temporarily unavailable/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Retry product search' }));
    await waitFor(() => {
      expect(finderApi.findSolutions).toHaveBeenCalledTimes(2);
    });

    fireEvent.change(screen.getByLabelText(/Continue refining/i), {
      target: { value: 'make that wooden only' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Update results' }));

    await waitFor(() => {
      expect(finderApi.findSolutions).toHaveBeenCalledTimes(3);
    });
    expect(screen.getByRole('button', { name: 'Search' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Retry product search' })).toBeDisabled();

    resolveRefined(
      buildReply({
        traceId: 'trace-refined-2',
        productRecommendations: {
          status: 'ready',
          requestedQuantity: 30,
          requestedCapacity: null,
          placement: 'primary',
          matches: [
            {
              id: 778,
              name: 'Refined Catalog Chair',
              imageUrl: null,
              reason: 'Refined catalog match',
              slug: 'refined-catalog-chair',
              price: 2300,
            },
          ],
          related: [],
          totalMatches: 1,
          hasMore: false,
        },
      }),
    );

    await waitFor(() => {
      expect(screen.getByText('Refined Catalog Chair')).toBeInTheDocument();
    });

    await act(async () => {
      resolveRetry(
        buildReply({
          traceId: 'trace-stale-retry',
          productRecommendations: {
            status: 'ready',
            requestedQuantity: 20,
            requestedCapacity: null,
            placement: 'primary',
            matches: [
              {
                id: 555,
                name: 'Stale Retry Product',
                imageUrl: null,
                reason: 'Should not overwrite refined results',
                slug: 'stale-retry-product',
                price: 1500,
              },
            ],
            related: [],
            totalMatches: 1,
            hasMore: false,
          },
        }),
      );
      await Promise.resolve();
    });

    expect(screen.queryByText('Stale Retry Product')).not.toBeInTheDocument();
    expect(screen.getByText('Refined Catalog Chair')).toBeInTheDocument();
  });

  it('ignores a deferred follow-up response that resolves after a newer search', async () => {
    let resolveStale!: (value: FinderReply) => void;
    const stalePromise = new Promise<FinderReply>((resolve) => {
      resolveStale = resolve;
    });

    vi.mocked(finderApi.findSolutions)
      .mockResolvedValueOnce(buildReply())
      .mockImplementationOnce(() => stalePromise)
      .mockResolvedValueOnce(
        buildReply({
          traceId: 'trace-newer-search',
          productRecommendations: {
            status: 'ready',
            requestedQuantity: null,
            requestedCapacity: null,
            placement: 'primary',
            matches: [
              {
                id: 888,
                name: 'Newer Search Chair',
                imageUrl: null,
                reason: 'From the newer search',
                slug: 'newer-search-chair',
                price: 1900,
              },
            ],
            related: [],
            totalMatches: 1,
            hasMore: false,
          },
        }),
      );

    renderFindSolutions('/find-solutions?q=20+chairs+for+nursery');

    await waitFor(() => {
      expect(screen.getByText('Birch Nursery Chair')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Continue refining/i), {
      target: { value: 'stale refine' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Update results' }));
    await waitFor(() => {
      expect(finderApi.findSolutions).toHaveBeenCalledTimes(2);
    });

    fireEvent.click(screen.getByRole('button', { name: /Start over/i }));
    fireEvent.change(screen.getByLabelText('Describe what you need'), {
      target: { value: 'newer search' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    await waitFor(() => {
      expect(screen.getByText('Newer Search Chair')).toBeInTheDocument();
    });

    await act(async () => {
      resolveStale(
        buildReply({
          traceId: 'trace-stale-follow-up',
          productRecommendations: {
            status: 'ready',
            requestedQuantity: 30,
            requestedCapacity: null,
            placement: 'primary',
            matches: [
              {
                id: 999,
                name: 'Stale Follow Up Chair',
                imageUrl: null,
                reason: 'Should not overwrite newer search',
                slug: 'stale-follow-up-chair',
                price: 2100,
              },
            ],
            related: [],
            totalMatches: 1,
            hasMore: false,
          },
        }),
      );
      await Promise.resolve();
    });

    expect(screen.queryByText('Stale Follow Up Chair')).not.toBeInTheDocument();
    expect(screen.getByText('Newer Search Chair')).toBeInTheDocument();
  });

  it('shows alternatives separately when direct matches are empty and avoids a false zero for clarification', async () => {
    vi.mocked(finderApi.findSolutions)
      .mockResolvedValueOnce(
        buildReply({
          clarification: undefined,
          productRecommendations: {
            status: 'ready',
            requestedQuantity: null,
            requestedCapacity: null,
            placement: 'primary',
            matches: [],
            related: [
              {
                id: 501,
                name: 'Glossy Seminar Table',
                imageUrl: null,
                reason: 'Alternative work surface. Table sized for seminar desks.',
                slug: 'glossy-seminar-table',
                price: 8400,
              },
            ],
            totalMatches: 0,
            hasMore: false,
          },
        }),
      )
      .mockResolvedValueOnce(
        buildReply({
          traceId: 'trace-clarification',
          clarification: 'Which room or subject is this seating for?',
          productRecommendations: {
            status: 'ready',
            requestedQuantity: null,
            requestedCapacity: null,
            placement: 'primary',
            matches: [],
            related: [],
            totalMatches: 0,
            hasMore: false,
          },
        }),
      );

    const { unmount } = renderFindSolutions('/find-solutions?q=standing+desks');

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Alternative products' })).toBeInTheDocument();
    });
    expect(
      screen.getByText('Alternative work surface. Table sized for seminar desks.'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Optional related products & extras')).not.toBeInTheDocument();
    expect(screen.getByText('No direct catalog items matched this exact specification.')).toBeInTheDocument();

    unmount();

    renderFindSolutions('/find-solutions?q=chairs');

    await waitFor(() => {
      expect(screen.getByText('Which room or subject is this seating for?')).toBeInTheDocument();
    });
    expect(screen.getByText('Product matching is waiting for a clarifying answer.')).toBeInTheDocument();
    expect(screen.queryByText(/0 direct matches/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/No direct catalog items matched/i)).not.toBeInTheDocument();
  });

  it('completes initial entry search under React StrictMode without hanging in loading state', async () => {
    vi.mocked(finderApi.findSolutions)
      .mockImplementationOnce((_q, signal) => {
        return new Promise((_resolve, reject) => {
          signal?.addEventListener('abort', () => reject(new Error('Aborted')));
        });
      })
      .mockResolvedValueOnce(buildReply());

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: 0 } },
    });

    render(
      <StrictMode>
        <QueryClientProvider client={queryClient}>
          <SiteContentProvider>
            <WishlistProvider>
              <MemoryRouter initialEntries={['/find-solutions?q=20+chairs+for+nursery']}>
                <Routes>
                  <Route path="/find-solutions" element={<FindSolutions />} />
                </Routes>
              </MemoryRouter>
            </WishlistProvider>
          </SiteContentProvider>
        </QueryClientProvider>
      </StrictMode>,
    );

    await waitFor(() => {
      expect(screen.getByText('Birch Nursery Chair')).toBeInTheDocument();
    });
  });
});
