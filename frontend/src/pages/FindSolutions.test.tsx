import { StrictMode } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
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
