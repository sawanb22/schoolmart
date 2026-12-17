import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { server } from '@/test/msw/server';
import { SiteContentProvider } from '@/contexts/SiteContentContext';
import { WishlistProvider } from '@/contexts/WishlistContext';
import type { FinderReply, ProductRecommendationsDto } from '@/api/finder';
import { isCustomPageKey, isSharedPath, isWondergartenPath } from '@/lib/site-paths';
import { WondergartenAccount } from './WondergartenAccount';
import { WondergartenHeader } from './WondergartenHeader';
import { WondergartenSearchPage } from './WondergartenSearchPage';

function deferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const finderApiMocks = vi.hoisted(() => ({
  findSolutions: vi.fn(),
  loadMoreProducts: vi.fn(),
}));

vi.mock('@/api/finder', async () => {
  const actual = await vi.importActual<typeof import('@/api/finder')>('@/api/finder');
  return {
    ...actual,
    findSolutions: finderApiMocks.findSolutions,
    loadMoreProducts: finderApiMocks.loadMoreProducts,
  };
});

function createReply(overrides: Partial<FinderReply> = {}): FinderReply {
  return {
    site: 'wondergarten',
    success: true,
    traceId: 'trace-wg-1',
    executionTimeMs: 42,
    unmatchedFallback: false,
    provider: 'deterministic',
    confidenceScore: 0.9,
    requirementSummary: {
      intentSummary: '20 nursery chairs for preschool classroom seating.',
      institutionId: 'preschool',
      institutionLabel: 'Early Years & Kindergarten',
      categoryId: 'furniture',
      categoryLabel: 'Furniture',
      subcategoryLabel: 'Tables & Chairs',
      scopeTags: ['Nursery (3-4 Years)'],
      headline: 'Child-height seating for nursery classrooms',
      narrative: 'Curated birchwood nursery chairs matched to early-years posture.',
      userTags: ['20 chairs', 'Nursery'],
    },
    curatedSolutions: [
      {
        cardSlug: 'wonder-room-concept',
        targetUrl: '/learning-spaces/wonder-room',
        title: 'Wonder Room Seating Layout',
        summary: 'Balanced circle-time and group activity zoning.',
        inclusions: ['Rounded birch chairs', 'Low activity tables'],
        badge: 'Learning Space',
        categorySlug: 'learning-spaces',
        whyRelevant: 'Supports flexible nursery group seating.',
        score: 0.92,
      },
    ],
    complementaryInfra: [
      {
        cardSlug: 'play-zone-area',
        targetUrl: '/play-solutions',
        title: 'Play Solutions',
        description: 'Soft movement and balance setups beside classroom tables.',
        categorySlug: 'play-solutions',
      },
    ],
    caseStudies: [
      {
        title: 'Little Explorers Campus',
        slug: 'little-explorers',
        badge: 'COMPLETED PROJECT',
        description: 'Preschool furniture installation.',
      },
    ],
    productRecommendations: {
      status: 'ready',
      requestedQuantity: 20,
      requestedCapacity: null,
      placement: 'primary',
      matches: [
        {
          id: 101,
          name: 'Birchwood Nursery Chair',
          imageUrl: '/images/wondergarten/chair-101.jpg',
          reason: 'Matches nursery height and lightweight stacking requirement.',
          slug: 'birchwood-nursery-chair',
          price: 2450,
        },
        {
          id: 102,
          name: 'Cloud Back Preschool Chair',
          imageUrl: null,
          reason: 'Rounded hardwood corners designed for 3-4 year learners.',
          slug: 'cloud-back-preschool-chair',
          price: 2790,
        },
      ],
      related: [
        {
          id: 201,
          name: 'Low Activity Craft Table',
          imageUrl: null,
          reason: 'Pairs naturally with nursery seating.',
          slug: 'low-activity-craft-table',
          price: 8900,
        },
      ],
      totalMatches: 4,
      hasMore: true,
      continuationToken: 'tok-chairs-1',
    },
    planningSolutions: [
      {
        cardSlug: 'plan-ergonomics',
        targetUrl: '/design-planning',
        title: 'Preschool Ergonomics Guide',
        summary: 'Seat height charts by age group.',
        inclusions: ['Toddler-to-UKG sizing'],
        categorySlug: 'design-planning',
        whyRelevant: 'Helps verify nursery chair height.',
        score: 0.88,
      },
    ],
    verticalPages: [
      {
        title: 'Design & Planning',
        targetUrl: '/design-planning',
        summary: 'Duplicate url already in planningSolutions',
      },
      {
        title: 'Complete Setup',
        targetUrl: '/complete-setup',
        summary: 'Turnkey installation workflow.',
      },
      {
        title: 'Legacy Unsafe Link',
        targetUrl: '/p/legacy-secret',
        summary: 'Should be stripped',
      },
    ],
    followUps: ['Make that 30, wooden only', 'Add matching tables'],
    ...overrides,
  };
}

function LocationMonitor() {
  const location = useLocation();
  return <div data-testid="wg-location">{`${location.pathname}${location.search}${location.hash}`}</div>;
}

function renderSearchPage(
  ui: ReactElement,
  { initialEntries = ['/find-solutions'], basename }: { initialEntries?: string[]; basename?: string } = {}
) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <SiteContentProvider>
        <WishlistProvider>
          <MemoryRouter initialEntries={initialEntries} basename={basename}>
            <WondergartenAccount>
              {ui}
              <Routes>
                <Route path="*" element={<LocationMonitor />} />
              </Routes>
            </WondergartenAccount>
          </MemoryRouter>
        </WishlistProvider>
      </SiteContentProvider>
    </QueryClientProvider>
  );
}

describe('WondergartenSearchPage & routing reservation', () => {
  beforeEach(() => {
    finderApiMocks.findSolutions.mockReset();
    finderApiMocks.loadMoreProducts.mockReset();
    localStorage.clear();
    sessionStorage.clear();
    if (!HTMLDialogElement.prototype.showModal) {
      HTMLDialogElement.prototype.showModal = function showModal() {
        this.setAttribute('open', '');
      };
    }
    if (!HTMLDialogElement.prototype.close) {
      HTMLDialogElement.prototype.close = function close() {
        this.removeAttribute('open');
      };
    }
    server.use(
      http.get('*/api/content', () => HttpResponse.json({})),
      http.get('*/api/pages/wondergarten/navigation', () =>
        HttpResponse.json({
          pageData: {},
          publishedPaths: [
            '/',
            '/design-planning',
            '/learning-spaces',
            '/learning-spaces/wonder-room',
            '/furniture',
            '/play-solutions',
            '/complete-setup',
            '/kindergarten-planner',
            '/contact',
            '/projects',
          ],
        })
      ),
      http.get('*/api/wishlist', () => HttpResponse.json([]))
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('reserves /find-solutions on Wondergarten without shared main-site redirection', () => {
    expect(isSharedPath('/find-solutions')).toBe(false);
    expect(isCustomPageKey('find-solutions')).toBe(false);
    expect(isWondergartenPath('/find-solutions')).toBe(true);
  });

  it('renders empty state with quick links, starter prompts, noindex, and hides unpublished paths', () => {
    const { container } = renderSearchPage(
      <WondergartenSearchPage
        publishedPaths={new Set(['/', '/furniture', '/kindergarten-planner', '/contact'])}
      />
    );

    expect(container.querySelector('main')).toBeNull();
    expect(document.head.querySelector('meta[name="robots"][content="noindex, nofollow"]')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: /Find Spaces & Furniture/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Furniture Catalogue/i })).toHaveAttribute('href', '/furniture');
    expect(screen.getAllByRole('link', { name: /Kindergarten Planner/i })[0]).toHaveAttribute(
      'href',
      '/kindergarten-planner'
    );
    expect(screen.queryByRole('link', { name: /Learning Spaces/i })).not.toBeInTheDocument();
    expect(finderApiMocks.findSolutions).not.toHaveBeenCalled();
  });

  it('handles multi-turn search ("20 chairs for nursery" -> "make that 30, wooden only"), supersedes count, separates extras, sanitizes links, and keeps refinements out of URL', async () => {
    const user = userEvent.setup();
    finderApiMocks.findSolutions
      .mockResolvedValueOnce(createReply())
      .mockResolvedValueOnce(
        createReply({
          traceId: 'trace-wg-2',
          requirementSummary: {
            intentSummary: '30 solid wooden nursery chairs.',
            institutionId: 'preschool',
            institutionLabel: 'Early Years & Kindergarten',
            categoryId: 'furniture',
            categoryLabel: 'Furniture',
            scopeTags: ['Wooden only', 'Nursery (3-4 Years)'],
            headline: '30 Wooden Nursery Chairs',
            narrative: 'Updated to 30 wooden nursery chairs in natural beech and birch finishes.',
          },
          productRecommendations: {
            status: 'ready',
            requestedQuantity: 30,
            requestedCapacity: null,
            placement: 'primary',
            matches: [
              {
                id: 301,
                name: 'Solid Beech Nursery Chair',
                imageUrl: null,
                reason: '100% solid wooden construction matching your updated count of 30.',
                slug: 'solid-beech-nursery-chair',
                price: 2950,
              },
            ],
            related: [
              {
                id: 302,
                name: 'Wooden Stacking Trolley',
                imageUrl: null,
                reason: 'Optional storage for 30 chairs.',
                slug: 'wooden-stacking-trolley',
                price: null,
              },
            ],
            totalMatches: 1,
            hasMore: false,
          },
        })
      );

    renderSearchPage(<WondergartenSearchPage />, {
      initialEntries: ['/preview/wondergarten/find-solutions?q=20%20chairs%20for%20nursery'],
      basename: '/preview/wondergarten',
    });

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Child-height seating for nursery classrooms' })).toBeInTheDocument();
    });

    expect(finderApiMocks.findSolutions).toHaveBeenCalledWith(
      { site: 'wondergarten', query: '20 chairs for nursery' },
      expect.any(AbortSignal)
    );
    expect(screen.getByText('20')).toBeInTheDocument();
    expect(screen.getByText('Birchwood Nursery Chair')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Save Birchwood Nursery Chair to wishlist/i })).toBeInTheDocument();

    // Direct matches and optional extras live in separate sections
    const directSection = screen.getByRole('region', { name: 'Direct matches' });
    const extrasSection = screen.getByRole('region', { name: 'Optional extras & complementary items' });
    expect(within(directSection).getByText('Birchwood Nursery Chair')).toBeInTheDocument();
    expect(within(directSection).queryByText('Low Activity Craft Table')).not.toBeInTheDocument();
    expect(within(extrasSection).getByText('Low Activity Craft Table')).toBeInTheDocument();

    // Deduplicates verticalPages already shown in planningSolutions & strips /p/ links
    const planningSection = screen.getByRole('region', { name: 'Relevant planning guides & pages' });
    expect(within(planningSection).getAllByRole('link', { name: /Preschool Ergonomics Guide|Design & Planning/i })).toHaveLength(1);
    expect(within(planningSection).getByRole('link', { name: /Complete Setup/i })).toHaveAttribute(
      'href',
      '/preview/wondergarten/complete-setup'
    );
    expect(screen.queryByText('Legacy Unsafe Link')).not.toBeInTheDocument();

    // Local project link uses /projects/:slug (not /case-studies or /p/)
    expect(screen.getByRole('link', { name: /Little Explorers Campus/i })).toHaveAttribute(
      'href',
      '/preview/wondergarten/projects/little-explorers'
    );

    // Refine conversationally via follow-up input
    const refineInput = screen.getByLabelText(/Refine your current results/i);
    await user.type(refineInput, 'make that 30, wooden only');
    await user.click(screen.getByRole('button', { name: 'Update search' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: '30 Wooden Nursery Chairs' })).toBeInTheDocument();
    });

    expect(finderApiMocks.findSolutions).toHaveBeenLastCalledWith(
      {
        site: 'wondergarten',
        query: 'make that 30, wooden only',
        previousQueries: ['20 chairs for nursery'],
      },
      expect.any(AbortSignal)
    );
    // Count supersedes 20 -> 30 and old match disappears
    expect(screen.getByText('30')).toBeInTheDocument();
    expect(screen.queryByText('Birchwood Nursery Chair')).not.toBeInTheDocument();
    expect(screen.getByText('Solid Beech Nursery Chair')).toBeInTheDocument();
    // Legacy q was consumed and replaced without leaking the query into the URL
    expect(screen.getByTestId('wg-location').textContent).toBe('/find-solutions');
    expect(screen.getAllByRole('link', { name: /Complete Setup/i })[0]).toHaveAttribute(
      'href',
      '/preview/wondergarten/complete-setup'
    );
    expect(screen.getByLabelText(/Describe what your kindergarten needs/i)).toHaveValue(
      '20 chairs for nursery'
    );
    // Follow-up message was NOT written into the URL
    expect(screen.getByTestId('wg-location').textContent).not.toContain('wooden%20only');
    expect(screen.getByTestId('wg-location').textContent).not.toContain('previousQueries');
  });

  it('consumes legacy q once, preserves filters while replacing the URL under preview basename', async () => {
    finderApiMocks.findSolutions.mockResolvedValue(createReply());

    renderSearchPage(<WondergartenSearchPage />, {
      initialEntries: [
        '/preview/wondergarten/find-solutions?q=20%20chairs&institution=preschool&category=furniture&subcategory=seating',
      ],
      basename: '/preview/wondergarten',
    });

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Child-height seating for nursery classrooms' })).toBeInTheDocument();
    });

    expect(finderApiMocks.findSolutions).toHaveBeenCalledTimes(1);
    expect(finderApiMocks.findSolutions).toHaveBeenCalledWith(
      {
        site: 'wondergarten',
        query: '20 chairs',
        institution: 'preschool',
        category: 'furniture',
        subcategory: 'seating',
      },
      expect.any(AbortSignal)
    );
    expect(screen.getByTestId('wg-location').textContent).toBe(
      '/find-solutions?institution=preschool&category=furniture&subcategory=seating'
    );
    expect(screen.getAllByRole('link', { name: /Complete Setup/i })[0]).toHaveAttribute(
      'href',
      '/preview/wondergarten/complete-setup'
    );
    expect(screen.getByLabelText(/Describe what your kindergarten needs/i)).toHaveValue('20 chairs');
  });

  it('navigates from the header via router state under preview basename and consumes the query into the input', async () => {
    const user = userEvent.setup();
    finderApiMocks.findSolutions.mockResolvedValue(createReply());

    renderSearchPage(
      <>
        <WondergartenHeader
          siteContext={{
            site: 'wondergarten',
            mainOrigin: 'https://schoolmart-demo.vercel.app',
            basename: '/preview/wondergarten',
          }}
        />
        <Routes>
          <Route path="/find-solutions" element={<WondergartenSearchPage />} />
        </Routes>
      </>,
      {
        initialEntries: ['/preview/wondergarten/design-planning'],
        basename: '/preview/wondergarten',
      }
    );

    await user.click(screen.getByRole('button', { name: 'Search' }));
    const searchInput = screen.getByRole('searchbox', { name: /Search Wondergarten/i });
    await user.type(searchInput, 'sensory blocks');
    await user.keyboard('{Enter}');

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Child-height seating for nursery classrooms' })).toBeInTheDocument();
    });

    expect(screen.getByTestId('wg-location').textContent).toBe('/find-solutions');
    expect(screen.getAllByRole('link', { name: /Complete Setup/i })[0]).toHaveAttribute(
      'href',
      '/preview/wondergarten/complete-setup'
    );
    expect(screen.getByLabelText(/Describe what your kindergarten needs/i)).toHaveValue('sensory blocks');
    expect(finderApiMocks.findSolutions).toHaveBeenCalledWith(
      { site: 'wondergarten', query: 'sensory blocks' },
      expect.any(AbortSignal)
    );
  });

  it('shows clarification once without zero-match claims and separates alternatives with reasons from extras', async () => {
    finderApiMocks.findSolutions.mockResolvedValue(
      createReply({
        clarification: 'Which age group is this seating intended for?',
        productRecommendations: {
          status: 'ready',
          requestedQuantity: 20,
          requestedCapacity: null,
          placement: 'primary',
          matches: [],
          related: [
            {
              id: 201,
              name: 'Low Activity Craft Table',
              imageUrl: null,
              reason: 'Pairs naturally with nursery seating.',
              slug: 'low-activity-craft-table',
              price: 8900,
            },
          ],
          totalMatches: 0,
          hasMore: false,
        },
        followUps: [],
      })
    );

    renderSearchPage(<WondergartenSearchPage />, {
      initialEntries: ['/find-solutions?q=chairs'],
    });

    await waitFor(() => {
      expect(screen.getByText('Which age group is this seating intended for?')).toBeInTheDocument();
    });

    expect(screen.getAllByText('Which age group is this seating intended for?')).toHaveLength(1);
    expect(screen.queryByText(/0 direct matches/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/No direct catalogue items matched/i)).not.toBeInTheDocument();

    const alternatives = screen.getByRole('region', { name: /Alternatives to explore/i });
    const extras = screen.getByRole('region', { name: /Optional extras & complementary items/i });
    expect(within(alternatives).getByText('Wonder Room Seating Layout')).toBeInTheDocument();
    expect(
      within(alternatives).getByText('Supports flexible nursery group seating.')
    ).toBeInTheDocument();
    expect(within(alternatives).queryByText('Low Activity Craft Table')).not.toBeInTheDocument();
    expect(within(extras).getByText('Low Activity Craft Table')).toBeInTheDocument();
    expect(within(extras).getByText('Pairs naturally with nursery seating.')).toBeInTheDocument();
  });

  it('ignores delayed stale search responses after a newer request supersedes them', async () => {
    const user = userEvent.setup();
    const first = deferred<FinderReply>();
    const second = deferred<FinderReply>();
    let firstSignal!: AbortSignal;

    finderApiMocks.findSolutions
      .mockImplementationOnce((_query, signal: AbortSignal) => {
        firstSignal = signal;
        return first.promise;
      })
      .mockImplementationOnce(() => second.promise);

    renderSearchPage(<WondergartenSearchPage />);
    const searchInput = screen.getByLabelText(/Describe what your kindergarten needs/i);
    await user.type(searchInput, 'first request');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(firstSignal.aborted).toBe(false);

    await user.clear(searchInput);
    await user.type(searchInput, 'second request');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(firstSignal.aborted).toBe(true);

    await act(async () => {
      second.resolve(
        createReply({
          requirementSummary: {
            ...createReply().requirementSummary,
            headline: 'Second request headline',
          },
        })
      );
    });
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Second request headline' })).toBeInTheDocument();
    });

    await act(async () => {
      first.resolve(
        createReply({
          requirementSummary: {
            ...createReply().requirementSummary,
            headline: 'First request headline',
          },
        })
      );
    });
    expect(screen.getByRole('heading', { name: 'Second request headline' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'First request headline' })).not.toBeInTheDocument();
  });

  it('disables load-more while refining, aborts it, and ignores its delayed batch and errors', async () => {
    const user = userEvent.setup();
    const loadMore = deferred<ProductRecommendationsDto>();
    let loadMoreSignal!: AbortSignal;
    const refinement = deferred<FinderReply>();

    finderApiMocks.findSolutions
      .mockResolvedValueOnce(createReply())
      .mockImplementationOnce(() => refinement.promise);
    finderApiMocks.loadMoreProducts.mockImplementationOnce(
      (_site, _token, _offset, signal: AbortSignal) => {
        loadMoreSignal = signal;
        return loadMore.promise;
      }
    );

    renderSearchPage(<WondergartenSearchPage />, {
      initialEntries: ['/find-solutions?q=nursery%20chairs'],
    });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Load more matches/i })).toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: /Load more matches/i }));
    expect(loadMoreSignal.aborted).toBe(false);

    const refineInput = screen.getByLabelText(/Refine your current results/i);
    await user.type(refineInput, 'make that 30');
    await user.click(screen.getByRole('button', { name: 'Update search' }));

    expect(loadMoreSignal.aborted).toBe(true);
    const loadMoreButtonDuringRefine = screen.getByRole('button', { name: /Load more matches/i });
    expect(loadMoreButtonDuringRefine).toBeDisabled();
    await user.click(loadMoreButtonDuringRefine);
    expect(finderApiMocks.loadMoreProducts).toHaveBeenCalledTimes(1);

    await act(async () => {
      refinement.resolve(
        createReply({
          requirementSummary: {
            ...createReply().requirementSummary,
            headline: 'Fresh refined headline',
          },
          productRecommendations: {
            status: 'ready',
            requestedQuantity: 30,
            requestedCapacity: null,
            placement: 'primary',
            matches: [
              {
                id: 999,
                name: 'Fresh Refined Chair',
                imageUrl: null,
                reason: 'Fresh result after refinement.',
                slug: 'fresh-refined-chair',
                price: 3000,
              },
            ],
            related: [],
            totalMatches: 1,
            hasMore: false,
          },
        })
      );
    });
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Fresh refined headline' })).toBeInTheDocument();
    });

    await act(async () => {
      loadMore.resolve({
        status: 'ready',
        requestedQuantity: 20,
        requestedCapacity: null,
        placement: 'primary',
        matches: [
          {
            id: 888,
            name: 'Stale Delayed Chair',
            imageUrl: null,
            reason: 'Should be ignored.',
            slug: 'stale-delayed-chair',
            price: 1000,
          },
        ],
        related: [],
        totalMatches: 4,
        hasMore: false,
      });
    });
    expect(screen.queryByText('Stale Delayed Chair')).not.toBeInTheDocument();
    expect(screen.getByText('Fresh Refined Chair')).toBeInTheDocument();
  });

  it('disables catalogue retry while refining, aborts stale retry work, and ignores delayed retry responses', async () => {
    const user = userEvent.setup();
    const retryDeferred = deferred<FinderReply>();
    const refinement = deferred<FinderReply>();
    let retrySignal!: AbortSignal;

    finderApiMocks.findSolutions
      .mockResolvedValueOnce(
        createReply({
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
        })
      )
      .mockImplementationOnce((_query, signal: AbortSignal) => {
        retrySignal = signal;
        return retryDeferred.promise;
      })
      .mockImplementationOnce(() => refinement.promise);

    renderSearchPage(<WondergartenSearchPage />, {
      initialEntries: ['/find-solutions?q=chairs'],
    });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Retry product search/i })).toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: /Retry product search/i }));
    expect(retrySignal.aborted).toBe(false);
    expect(screen.getByRole('button', { name: /Retrying/i })).toBeDisabled();

    const refineInput = screen.getByLabelText(/Refine your current results/i);
    await user.type(refineInput, 'wooden only');
    await user.click(screen.getByRole('button', { name: 'Update search' }));

    expect(retrySignal.aborted).toBe(true);
    expect(screen.getByRole('button', { name: /Retry product search/i })).toBeDisabled();

    await act(async () => {
      refinement.resolve(
        createReply({
          requirementSummary: {
            ...createReply().requirementSummary,
            headline: 'Refined after unavailable',
          },
          productRecommendations: {
            status: 'ready',
            requestedQuantity: 20,
            requestedCapacity: null,
            placement: 'primary',
            matches: [
              {
                id: 777,
                name: 'Fresh Refined Chair',
                imageUrl: null,
                reason: 'Fresh result after refinement.',
                slug: 'fresh-refined-chair',
                price: 3000,
              },
            ],
            related: [],
            totalMatches: 1,
            hasMore: false,
          },
        })
      );
    });
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Refined after unavailable' })).toBeInTheDocument();
    });

    await act(async () => {
      retryDeferred.resolve(
        createReply({
          requirementSummary: {
            ...createReply().requirementSummary,
            headline: 'Stale retry headline',
          },
          productRecommendations: {
            status: 'ready',
            requestedQuantity: 20,
            requestedCapacity: null,
            placement: 'primary',
            matches: [
              {
                id: 555,
                name: 'Stale Retry Chair',
                imageUrl: null,
                reason: 'Should be ignored.',
                slug: 'stale-retry-chair',
                price: 1000,
              },
            ],
            related: [],
            totalMatches: 1,
            hasMore: false,
          },
        })
      );
    });
    expect(screen.queryByRole('heading', { name: 'Stale retry headline' })).not.toBeInTheDocument();
    expect(screen.queryByText('Stale Retry Chair')).not.toBeInTheDocument();
    expect(screen.getByText('Fresh Refined Chair')).toBeInTheDocument();
  });

  it('loads more direct matches via loadMoreProducts and handles expired tokens cleanly', async () => {
    const user = userEvent.setup();
    finderApiMocks.findSolutions.mockResolvedValue(createReply());

    const nextBatch: ProductRecommendationsDto = {
      status: 'ready',
      requestedQuantity: 20,
      requestedCapacity: null,
      placement: 'primary',
      matches: [
        {
          id: 103,
          name: 'Rounded Maple Nursery Chair',
          imageUrl: null,
          reason: 'Stackable maple chair for early learners.',
          slug: 'rounded-maple-nursery-chair',
          price: 2600,
        },
      ],
      related: [],
      totalMatches: 4,
      hasMore: true,
      continuationToken: 'tok-chairs-2',
    };
    finderApiMocks.loadMoreProducts
      .mockResolvedValueOnce(nextBatch)
      .mockRejectedValueOnce({ response: { status: 410 } });

    renderSearchPage(<WondergartenSearchPage />, {
      initialEntries: ['/find-solutions?q=nursery%20chairs'],
    });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Load more matches/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Load more matches/i }));
    await waitFor(() => {
      expect(screen.getByText('Rounded Maple Nursery Chair')).toBeInTheDocument();
    });
    expect(finderApiMocks.loadMoreProducts).toHaveBeenCalledWith(
      'wondergarten',
      'tok-chairs-1',
      2,
      expect.any(AbortSignal)
    );

    await user.click(screen.getByRole('button', { name: /Load more matches/i }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/expired/i);
    });
    expect(screen.getByRole('button', { name: 'Run search again' })).toBeInTheDocument();
  });

  it('distinguishes unavailable catalogue service from zero matches and retries cleanly', async () => {
    const user = userEvent.setup();
    finderApiMocks.findSolutions
      .mockResolvedValueOnce(
        createReply({
          clarification: 'Which age group is this seating intended for?',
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
        })
      )
      .mockResolvedValueOnce(createReply());

    renderSearchPage(<WondergartenSearchPage />, {
      initialEntries: ['/find-solutions?q=chairs'],
    });

    await waitFor(() => {
      expect(screen.getByText('Catalogue lookup is temporarily unavailable')).toBeInTheDocument();
    });
    expect(screen.getByText('Which age group is this seating intended for?')).toBeInTheDocument();
    expect(screen.queryByText('0 direct matches')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Retry product search/i }));
    await waitFor(() => {
      expect(screen.getByText('Birchwood Nursery Chair')).toBeInTheDocument();
    });
  });

  it('aborts stale requests, recovers from API errors, supports start over, and opens wishlist account login dialog', async () => {
    const user = userEvent.setup();
    let rejectFirst!: (err: unknown) => void;
    let firstSignal!: AbortSignal;

    finderApiMocks.findSolutions
      .mockImplementationOnce((_query, signal: AbortSignal) => {
        firstSignal = signal;
        return new Promise((_resolve, reject) => {
          rejectFirst = reject;
        });
      })
      .mockRejectedValueOnce(new Error('Network offline'))
      .mockResolvedValueOnce(createReply());

    renderSearchPage(<WondergartenSearchPage />);

    const searchInput = screen.getByLabelText(/Describe what your kindergarten needs/i);
    await user.type(searchInput, 'old query');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(firstSignal.aborted).toBe(false);

    // Submitting a newer search cancels the stale in-flight request
    await user.clear(searchInput);
    await user.type(searchInput, 'birch chairs');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(firstSignal.aborted).toBe(true);
    act(() => {
      rejectFirst(new DOMException('Aborted', 'AbortError'));
    });

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Unable to complete your search right now/i);
    });

    // Retry succeeds
    await user.click(screen.getByRole('button', { name: 'Retry Search' }));
    await waitFor(() => {
      expect(screen.getByText('Birchwood Nursery Chair')).toBeInTheDocument();
    });

    // ProductHeart opens account login dialog when unauthenticated
    await user.click(screen.getByRole('button', { name: /Save Birchwood Nursery Chair to wishlist/i }));
    expect(screen.getByRole('dialog', { name: 'Wondergarten account' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Close account dialog' }));

    // Start over clears results and focuses search box
    await user.click(screen.getByRole('button', { name: /Start over/i }));
    expect(screen.queryByText('Birchwood Nursery Chair')).not.toBeInTheDocument();
    expect(searchInput).toHaveValue('');
    expect(searchInput).toHaveFocus();
  });
});
