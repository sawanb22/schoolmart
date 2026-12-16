import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { server } from '@/test/msw/server';
import { SiteContentProvider } from '@/contexts/SiteContentContext';
import NewEnvironments from './new-environments';
import NewEnvironmentsDetail from './new-environments-detail';
import {
  MAX_ENVIRONMENT_CARD_SUMMARY_LENGTH,
  pickEnvironmentCardSummary,
  resolveEnvironmentCardLink,
  resolveEnvironmentCards,
} from './new-environments.utils';

function renderWithProviders(ui: React.ReactElement, initialEntries: string[] = ['/new-environments']) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <SiteContentProvider>
        <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
      </SiteContentProvider>
    </QueryClientProvider>
  );
}

describe('new-environments helpers', () => {
  it('prefers explicit CMS summary fields over long description without mutating input', () => {
    const longDescription =
      '<p>This comprehensive learning hub integrates modular acoustic panels, adaptive lighting, tactile activity tables, and teacher storage systems across multi-zone wings.</p>';
    const card = {
      title: 'Discovery Pod',
      shortDescription: 'Compact tactile STEM studio for hands-on group inquiry.',
      description: longDescription,
    };

    const result = pickEnvironmentCardSummary(card);
    expect(result).toBe('Compact tactile STEM studio for hands-on group inquiry.');
    expect(card.description).toBe(longDescription);
  });

  it('strips rich text markup and condenses long descriptions at a clean word boundary', () => {
    const longHtml =
      '<p>Our <strong>flagship environment</strong> blends natural timber furniture, flexible acoustic partitions, sensory corners, and daylight reading nooks designed to support collaborative projects, quiet focus, and active play across every age group throughout the school day.</p>';

    const summary = pickEnvironmentCardSummary({ description: longHtml });
    expect(summary).not.toContain('<');
    expect(summary.length).toBeLessThanOrEqual(MAX_ENVIRONMENT_CARD_SUMMARY_LENGTH);
    expect(summary.endsWith('...')).toBe(true);
  });

  it('resolves href overrides cleanly without /p/ prefixes and falls back to /new-environments/:slug', () => {
    expect(resolveEnvironmentCardLink({ href: '/furniture' }, 'Wondergarten Room')).toEqual({
      href: '/furniture',
      isExternal: false,
    });
    expect(resolveEnvironmentCardLink({ href: '/p/labs' }, 'Discovery Pod')).toEqual({
      href: '/articles/labs',
      isExternal: false,
    });
    expect(resolveEnvironmentCardLink({ href: '/p/sensory-bay' }, 'Sensory Bay')).toEqual({
      href: '/sensory-bay',
      isExternal: false,
    });
    expect(resolveEnvironmentCardLink({ slug: 'sensory-alcove' }, 'Sensory Alcove')).toEqual({
      href: '/new-environments/sensory-alcove',
      isExternal: false,
    });
    expect(resolveEnvironmentCardLink({}, 'Art & Craft Room')).toEqual({
      href: '/new-environments/art-craft-room',
      isExternal: false,
    });
  });

  it('filters hidden cards and handles missing metadata gracefully', () => {
    const resolved = resolveEnvironmentCards([
      { title: 'Hidden Zone', description: 'Should not appear', active: false },
      { title: '', description: '' },
    ]);

    expect(resolved).toHaveLength(1);
    expect(resolved[0].title).toBe('Learning Space');
    expect(resolved[0].summary).toBe('');
    expect(resolved[0].image).toBe('');
    expect(resolved[0].ctaLabel).toBe('Explore space');
  });
});

describe('NewEnvironments Page & Detail Integration', () => {
  const veryLongDescription =
    '<p>This flagship modular learning studio transforms conventional classrooms into dynamic multi-sensory zones featuring acoustic ceiling baffles, mobile collaborative workbenches, circadian daylighting, integrated maker storage walls, and ergonomic student seating engineered for daily project-based learning across primary and middle school cohorts.</p>';

  const mockHubV2 = {
    page: {
      id: 9,
      slug: 'new-environments',
      title: 'New Learning Environments',
      template: 'new-environments',
      contentModel: 'structured',
      version: 1,
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
    settings: {
      heroTitle: 'Future-Ready Learning Environments',
      heroSubtitle: 'Modular spaces built for active inquiry, creativity, and student wellbeing.',
      section1Title: 'Specialized Learning Spaces',
    },
    collections: {
      cards: [
        {
          id: 901,
          slug: 'maker-studio',
          title: 'Maker Studio',
          summary: veryLongDescription,
          imageUrl: '/uploads/maker-studio.jpg',
          categories: ['STEM'],
          data: {},
        },
        {
          id: 902,
          slug: 'reading-sanctuary',
          title: 'Reading Sanctuary',
          summary:
            '<p>This long detailed specification covers full library acoustics, custom millwork heights, fire-retardant finishes, and quiet lounge configurations for fifty students.</p>',
          imageUrl: '/uploads/reading.jpg',
          categories: ['Literacy'],
          data: {
            shortDescription: 'Quiet daylight-lit reading nook built for focused storytime.',
          },
        },
        {
          id: 903,
          slug: 'sensory-bay',
          title: 'Sensory Bay',
          summary: '',
          imageUrl: '',
          href: '/furniture',
          categories: [],
          data: {},
        },
      ],
    },
    categories: [],
  };

  beforeEach(() => {
    server.use(
      http.get('/api/pages/new-environments', ({ request }) => {
        const url = new URL(request.url);
        if (url.searchParams.get('v') === '2') {
          return HttpResponse.json(mockHubV2);
        }
        return HttpResponse.json({ error: 'Legacy requested' }, { status: 400 });
      }),
      http.get('/api/pages/new-environments/items/maker-studio', () => {
        return HttpResponse.json({
          hub: { slug: 'new-environments', title: 'New Learning Environments' },
          item: {
            id: 901,
            slug: 'maker-studio',
            title: 'Maker Studio',
            summary: veryLongDescription,
            imageUrl: '/uploads/maker-studio.jpg',
            categories: ['STEM'],
            data: {},
            detail: {},
          },
        });
      })
    );
  });

  it('renders scannable cards with CMS summary preference, clean HTML stripping, and SEO', async () => {
    renderWithProviders(<NewEnvironments />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Future-Ready Learning Environments' })).toBeInTheDocument();
    });

    const makerLink = screen.getByRole('link', { name: 'Maker Studio' });
    expect(makerLink).toHaveAttribute('href', '/new-environments/maker-studio');

    const makerArticle = makerLink.closest('article');
    expect(makerArticle).not.toBeNull();
    const summaryText = makerArticle?.querySelector('.env-card-summary')?.textContent || '';
    expect(summaryText.length).toBeLessThanOrEqual(MAX_ENVIRONMENT_CARD_SUMMARY_LENGTH);
    expect(summaryText.endsWith('...')).toBe(true);
    expect(summaryText).not.toContain('<p>');

    expect(
      screen.getByText('Quiet daylight-lit reading nook built for focused storytime.')
    ).toBeInTheDocument();

    const sensoryLink = screen.getByRole('link', { name: 'Sensory Bay' });
    expect(sensoryLink).toHaveAttribute('href', '/furniture');
    expect(screen.getByRole('img', { name: 'Sensory Bay' })).toBeInTheDocument();

    expect(document.title).toContain('Future-Ready Learning Environments');
  });

  it('shows a graceful empty state when all CMS cards are hidden', async () => {
    server.use(
      http.get('/api/pages/new-environments', () => {
        return HttpResponse.json({
          ...mockHubV2,
          collections: {
            cards: [
              {
                id: 999,
                slug: 'hidden-room',
                title: 'Hidden Room',
                summary: 'Temporarily hidden environment.',
                data: { active: false },
              },
            ],
          },
        });
      })
    );

    renderWithProviders(<NewEnvironments />);

    await waitFor(() => {
      expect(
        screen.getByText('Learning environment details are currently being updated.')
      ).toBeInTheDocument();
    });
  });

  it('preserves the full untruncated description on the environment detail page', async () => {
    renderWithProviders(
      <Routes>
        <Route path="/new-environments/:spaceSlug" element={<NewEnvironmentsDetail />} />
      </Routes>,
      ['/new-environments/maker-studio']
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Maker Studio' })).toBeInTheDocument();
    });

    expect(
      screen.getByText(/engineered for daily project-based learning across primary and middle school cohorts/i)
    ).toBeInTheDocument();
  });
});

it('renders CMS closing content and paginates environments', async () => {
  Element.prototype.scrollIntoView = () => {};
  server.use(http.get('/api/pages/new-environments', () => HttpResponse.json({
    page: { id: 9, slug: 'new-environments', title: 'Environments', template: 'new-environments', contentModel: 'structured', version: 1 },
    settings: { heroTitle: 'Spaces', quoteText: 'CMS quote', quoteLabel: 'CMS author', ctaTitle: 'CMS invitation', ctaButtonLabel: 'Get started' },
    collections: { cards: Array.from({ length: 13 }, (_, i) => ({ id: i, slug: `space-${i + 1}`, title: `Space ${i + 1}`, data: {} })) }, categories: [],
  })));
  renderWithProviders(<NewEnvironments />);
  await screen.findByRole('link', { name: 'Space 1' });
  expect(screen.getByText(/CMS quote/)).toBeInTheDocument();
  expect(screen.getByText('CMS author')).toBeInTheDocument();
  expect(screen.getByText('CMS invitation')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Get started/ })).toHaveAttribute('href', '/contact-us#contact-form');
  expect(screen.getByRole('link', { name: 'Space 12' })).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Space 13' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Page 2' }));
  await waitFor(() => expect(screen.getByRole('link', { name: 'Space 13' })).toBeInTheDocument());
  expect(screen.queryByRole('link', { name: 'Space 1' })).not.toBeInTheDocument();
});

it('hides CMS quote and CTA when their visibility flags are set', async () => {
  server.use(http.get('/api/pages/new-environments', () => HttpResponse.json({
    page: { id: 9, slug: 'new-environments', title: 'Environments', template: 'new-environments', contentModel: 'structured', version: 1 },
    settings: { heroTitle: 'Hidden closing test', quoteText: 'Hidden quote', ctaButtonLabel: 'Hidden action', hideQuote: true, hideCta: true },
    collections: { cards: [] }, categories: [],
  })));
  renderWithProviders(<NewEnvironments />);
  await screen.findByRole('heading', { name: 'Hidden closing test' });
  expect(screen.queryByText(/Hidden quote/)).not.toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /Hidden action/ })).not.toBeInTheDocument();
});
