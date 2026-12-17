import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { safeCaseStudyPath, safeFinderHref, safeProductPath } from '../finder-links';
import { FinderProductRecommendations } from '../FinderProductRecommendations';
import {
  FinderAlternativeSolutions,
  FinderPlanningOptions,
  FinderRelatedPages,
} from '../FinderPlanningResults';
import { FinderConversationPanel } from '../FinderConversationPanel';
import type { FinderReply, ProductRecommendationsDto } from '@/api/finder';

describe('finder-links sanitizer', () => {
  it('blocks unsafe schemes, /admin, and /p/ URLs while keeping valid internal and https paths', () => {
    expect(safeFinderHref('javascript:alert(1)')).toBeUndefined();
    expect(safeFinderHref('data:text/html,<script>')).toBeUndefined();
    expect(safeFinderHref('//evil.example.com/phish')).toBeUndefined();
    expect(safeFinderHref('/p/old-slug')).toBeUndefined();
    expect(safeFinderHref('/admin/pages/home')).toBeUndefined();
    expect(safeFinderHref('/furniture/nursery-chairs')).toBe('/furniture/nursery-chairs');
    expect(safeFinderHref('https://schoolmart.in/labs')).toBe('https://schoolmart.in/labs');

    expect(safeProductPath('nursery-birch-chair', { refQuantity: 30 })).toBe(
      '/product/nursery-birch-chair?ref_qty=30',
    );
    expect(safeProductPath('../bad-slug')).toBeUndefined();
    expect(safeCaseStudyPath('oakridge-preschool')).toBe('/case-studies/oakridge-preschool');
  });
});

describe('FinderProductRecommendations', () => {
  const baseRecommendations: ProductRecommendationsDto = {
    status: 'ready',
    requestedQuantity: 30,
    requestedCapacity: null,
    placement: 'primary',
    matches: [
      {
        id: 101,
        name: 'Wooden Nursery Chair - 26cm',
        imageUrl: null,
        reason: 'Matches wooden nursery chair specification',
        slug: 'wooden-nursery-chair-26cm',
        price: 2450,
      },
    ],
    related: [
      {
        id: 202,
        name: 'Round Activity Table',
        imageUrl: null,
        reason: 'Pairs with 4 nursery chairs',
        slug: 'round-activity-table',
        price: 8900,
      },
    ],
    totalMatches: 15,
    hasMore: true,
    continuationToken: 'tok-page-2',
  };

  it('renders direct matches with reasons, separated optional related items, save state, and batch pagination', () => {
    const onToggleSave = vi.fn();
    const onToggleSelect = vi.fn();
    const onLoadMore = vi.fn();

    render(
      <MemoryRouter>
        <FinderProductRecommendations
          recommendations={baseRecommendations}
          quantities={{ 101: '30', 202: '1' }}
          selectedIds={new Set()}
          savedIds={new Set([101])}
          onQuantityChange={vi.fn()}
          onToggleSelect={onToggleSelect}
          onToggleSave={onToggleSave}
          isRetryingCatalog={false}
          onRetryCatalog={vi.fn()}
          expansionStatus="idle"
          onLoadMore={onLoadMore}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText('Matches wooden nursery chair specification')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Wooden Nursery Chair - 26cm' })).toHaveAttribute(
      'href',
      '/product/wooden-nursery-chair-26cm?ref_qty=30',
    );
    expect(screen.getByRole('heading', { name: /Optional related products/i })).toBeInTheDocument();
    expect(screen.getByText('Showing 1 of 15 direct matches')).toBeInTheDocument();

    const saveBtn = screen.getByRole('button', {
      name: 'Remove Wooden Nursery Chair - 26cm from saved items',
    });
    expect(saveBtn).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(saveBtn);
    expect(onToggleSave).toHaveBeenCalledWith(baseRecommendations.matches[0], 30);

    const loadMoreBtn = screen.getByRole('button', { name: /Load 12 more products/i });
    fireEvent.click(loadMoreBtn);
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it('never renders unavailable catalog service as zero matches', () => {
    const onRetryCatalog = vi.fn();
    render(
      <MemoryRouter>
        <FinderProductRecommendations
          recommendations={{
            status: 'unavailable',
            requestedQuantity: 20,
            requestedCapacity: null,
            placement: 'primary',
            matches: [],
            related: [],
            totalMatches: 0,
            hasMore: false,
          }}
          quantities={{}}
          selectedIds={new Set()}
          onQuantityChange={vi.fn()}
          onToggleSelect={vi.fn()}
          isRetryingCatalog={false}
          onRetryCatalog={onRetryCatalog}
          expansionStatus="idle"
          onLoadMore={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText(/temporarily unavailable/i)).toBeInTheDocument();
    expect(screen.queryByText(/0 direct matches/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/No direct catalog items matched/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Retry product search' }));
    expect(onRetryCatalog).toHaveBeenCalledTimes(1);
  });
});

describe('FinderProductRecommendations states', () => {
  const baseProps = {
    quantities: {},
    selectedIds: new Set<number>(),
    onQuantityChange: vi.fn(),
    onToggleSelect: vi.fn(),
    isRetryingCatalog: false,
    onRetryCatalog: vi.fn(),
    expansionStatus: 'idle' as const,
    onLoadMore: vi.fn(),
  };

  it('renders alternatives separately with their reasons when direct matches are empty', () => {
    render(
      <MemoryRouter>
        <FinderProductRecommendations
          {...baseProps}
          recommendations={{
            status: 'ready',
            requestedQuantity: 10,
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
          }}
        />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'Alternative products' })).toBeInTheDocument();
    expect(screen.getByText('Alternative work surface. Table sized for seminar desks.')).toBeInTheDocument();
    expect(screen.queryByText('Optional related products & extras')).not.toBeInTheDocument();
    expect(screen.getByText('No direct catalog items matched this exact specification.')).toBeInTheDocument();
  });

  it('does not render a false zero when waiting on clarification', () => {
    render(
      <MemoryRouter>
        <FinderProductRecommendations
          {...baseProps}
          clarification="Which age group is this seating intended for?"
          recommendations={{
            status: 'ready',
            requestedQuantity: 20,
            requestedCapacity: null,
            placement: 'primary',
            matches: [],
            related: [],
            totalMatches: 0,
            hasMore: false,
          }}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText('Product matching is waiting for a clarifying answer.')).toBeInTheDocument();
    expect(screen.queryByText(/0 direct matches/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/No direct catalog items matched/i)).not.toBeInTheDocument();
  });

  it('disables load-more and retry actions while refining', () => {
    render(
      <MemoryRouter>
        <FinderProductRecommendations
          {...baseProps}
          isRefining
          recommendations={{
            status: 'unavailable',
            requestedQuantity: 20,
            requestedCapacity: null,
            placement: 'primary',
            matches: [],
            related: [],
            totalMatches: 0,
            hasMore: false,
          }}
        />
      </MemoryRouter>,
    );
    expect(screen.getByRole('button', { name: 'Retry product search' })).toBeDisabled();

    render(
      <MemoryRouter>
        <FinderProductRecommendations
          {...baseProps}
          isRefining
          recommendations={{
            status: 'ready',
            requestedQuantity: 20,
            requestedCapacity: null,
            placement: 'primary',
            matches: [
              {
                id: 101,
                name: 'Wooden Nursery Chair - 26cm',
                imageUrl: null,
                reason: 'Matches wooden nursery chair specification',
                slug: 'wooden-nursery-chair-26cm',
                price: 2450,
              },
            ],
            related: [],
            totalMatches: 15,
            hasMore: true,
            continuationToken: 'tok-page-2',
          }}
        />
      </MemoryRouter>,
    );
    expect(screen.getByRole('button', { name: /Load 12 more products/i })).toBeDisabled();
  });
});

describe('FinderPlanningResults & FinderConversationPanel', () => {
  it('filters out unsafe and /p/ URLs while rendering alternatives and planning links', () => {
    render(
      <MemoryRouter>
        <FinderPlanningOptions
          options={[
            {
              cardSlug: 'nursery-room',
              targetUrl: '/learning-spaces/nursery-room',
              title: 'Nursery Room Setup',
              summary: 'Full room layout.',
              inclusions: [],
              categorySlug: 'furniture',
              whyRelevant: 'Fits nursery setup',
              score: 90,
            },
          ]}
          selectedSlugs={new Set()}
          onToggleScope={vi.fn()}
        />
        <FinderAlternativeSolutions
          solutions={[
            {
              cardSlug: 'unsafe-pkg',
              targetUrl: '/p/legacy-pkg',
              title: 'Safe Card Safe Link Check',
              summary: 'Alternative package',
              inclusions: ['Furniture', 'Storage'],
              categorySlug: 'furniture',
              whyRelevant: 'Turnkey bundle',
              score: 80,
            },
          ]}
          categoryLabel="Furniture"
          selectedSlugs={new Set()}
          onToggleScope={vi.fn()}
        />
        <FinderRelatedPages
          pages={[
            { title: 'Good Guide', targetUrl: '/furniture', summary: 'Catalog hub' },
            { title: 'Legacy Prefix Guide', targetUrl: '/p/bad-guide', summary: 'Blocked' },
            { title: 'XSS Link', targetUrl: 'javascript:alert(1)', summary: 'Blocked' },
          ]}
        />
      </MemoryRouter>,
    );

    expect(screen.getByRole('link', { name: /Open planning page/i })).toHaveAttribute(
      'href',
      '/learning-spaces/nursery-room',
    );
    expect(screen.getByRole('link', { name: /Good Guide/i })).toHaveAttribute('href', '/furniture');
    expect(screen.queryByText('Legacy Prefix Guide')).not.toBeInTheDocument();
    expect(screen.queryByText('XSS Link')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Explore solution/i })).not.toBeInTheDocument();
  });

  it('renders clarification prompt, suggested follow-up chips, in-memory turns, and start over', () => {
    const onPickFollowUp = vi.fn();
    const onStartOver = vi.fn();
    const mockReply: FinderReply = {
      site: 'main',
      success: true,
      traceId: 'trace-1',
      executionTimeMs: 12,
      unmatchedFallback: false,
      provider: 'local',
      confidenceScore: 0.9,
      clarification: 'Would you prefer stackable or fixed-frame nursery chairs?',
      followUps: ['Wooden only', 'Stackable chairs'],
      requirementSummary: {
        intentSummary: '20 chairs for nursery',
        institutionId: 'school',
        institutionLabel: 'School',
        categoryId: 'furniture',
        categoryLabel: 'Furniture',
        scopeTags: ['Nursery'],
        headline: 'Nursery Seating Options',
        narrative: 'Showing nursery seating matches for 20 chairs.',
      },
      curatedSolutions: [],
      complementaryInfra: [],
      caseStudies: [],
      planningSolutions: [],
      verticalPages: [],
      productRecommendations: {
        status: 'ready',
        requestedQuantity: 20,
        requestedCapacity: null,
        placement: 'primary',
        matches: [],
        related: [],
        totalMatches: 0,
        hasMore: false,
      },
    };

    render(
      <FinderConversationPanel
        reply={mockReply}
        turns={[{ id: '1', query: '20 chairs for nursery', requestedQuantity: 20 }]}
        followUpText=""
        onFollowUpChange={vi.fn()}
        onFollowUpSubmit={vi.fn((e) => e.preventDefault())}
        onPickFollowUp={onPickFollowUp}
        onStartOver={onStartOver}
        isRefining={false}
      />,
    );

    expect(
      screen.getByText('Would you prefer stackable or fixed-frame nursery chairs?'),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Wooden only' }));
    expect(onPickFollowUp).toHaveBeenCalledWith('Wooden only');

    fireEvent.click(screen.getByRole('button', { name: /Start over/i }));
    expect(onStartOver).toHaveBeenCalledTimes(1);
  });
});
