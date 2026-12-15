import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { server } from '@/test/msw/server';
import { SiteContentProvider } from '@/contexts/SiteContentContext';
import { LearningResourcesEditor } from '@/admin/components/wondergarten/LearningResourcesEditor';
import { LearningResourcesPage } from './LearningResourcesPage';
import {
  DEFAULT_LEARNING_RESOURCES_CONFIG,
  learningResourcesConfig,
  resolveInventoryReferences,
  resolveProductRefUrl,
} from './learningResourcesConfig';
import {
  extractRuleSelectors,
  splitTopLevelSelectors,
} from './cssTestHelpers';

const NODE_FS_SPECIFIER: string = 'node:fs';
const NODE_PATH_SPECIFIER: string = 'node:path';
const NODE_PROCESS_SPECIFIER: string = 'node:process';

function renderWithProviders(ui: ReactElement, initialEntry = '/learning-resources') {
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
        <MemoryRouter initialEntries={[initialEntry]}>{ui}</MemoryRouter>
      </SiteContentProvider>
    </QueryClientProvider>
  );
}

async function readFrontendFile(relPathFromSrc: string): Promise<string> {
  const fs = (await import(/* @vite-ignore */ NODE_FS_SPECIFIER)) as {
    existsSync: (file: string) => boolean;
    readFileSync: (file: string, encoding: 'utf8') => string;
  };
  const path = (await import(/* @vite-ignore */ NODE_PATH_SPECIFIER)) as {
    resolve: (...segments: string[]) => string;
  };
  const proc = (await import(/* @vite-ignore */ NODE_PROCESS_SPECIFIER)) as {
    cwd: () => string;
  };

  const candidates = [
    path.resolve(proc.cwd(), 'src', relPathFromSrc),
    path.resolve(proc.cwd(), 'frontend/src', relPathFromSrc),
  ];
  const targetPath = candidates.find((candidate) => fs.existsSync(candidate));
  expect(targetPath, `Expected file for ${relPathFromSrc}`).toBeDefined();
  return fs.readFileSync(targetPath!, 'utf8');
}

describe('Wondergarten Learning Resources (#13)', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    server.use(
      http.get('*/api/auth/me', () => HttpResponse.json({ user: null })),
      http.get('*/api/content', () => HttpResponse.json({})),
      http.get('*/api/pages/wondergarten/navigation', () =>
        HttpResponse.json({
          pageData: {},
          publishedPaths: ['/', '/learning-resources', '/furniture', '/design-planning'],
        })
      ),
      http.get('*/api/products', () =>
        HttpResponse.json({
          products: [
            {
              id: 101,
              slug: 'montessori-pink-tower',
              name: 'Montessori Pink Tower Set',
              price: 4250,
              imageUrl: '/images/wondergarten/home/room-wonder.jpg',
              active: true,
              specifications: JSON.stringify({
                code: 'WG-LR-101',
                ageGroup: '2.5–6 Years',
                material: 'Beechwood',
              }),
              category: { name: 'Montessori Materials', slug: 'montessori-materials' },
            },
            {
              id: 102,
              slug: 'inactive-legacy-kit',
              name: 'Retired Sensory Box',
              price: 2900,
              active: false,
              category: { name: 'Sensory', slug: 'sensory' },
            },
          ],
          total: 2,
          page: 1,
          totalPages: 1,
        })
      )
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('normalizes defaults, rejects /p/ URLs, and respects explicit empty arrays', () => {
    const defaults = learningResourcesConfig(undefined);
    expect(defaults.groups.map((group) => group.key)).toEqual([
      'montessori',
      'stem',
      'sensory',
      'activity',
    ]);
    expect(defaults.groups.every((group) => group.media.src.startsWith('/images/wondergarten/home/'))).toBe(true);
    expect(defaults.groups.every((group) => group.outcomes.length >= 3)).toBe(true);

    const sanitized = learningResourcesConfig({
      hero: {
        primaryCta: { label: 'Legacy', href: '/p/old-page', visible: true },
      },
      groups: [],
      downloadableSection: {
        items: [
          { id: 'bad', title: 'Bad Link', fileUrl: '/p/legacy-doc', visible: true },
          { id: 'good', title: 'Montessori Readiness PDF', brochureSlug: 'readiness', visible: true },
        ],
      },
    });
    expect(sanitized.hero.primaryCta.href).toBe('');
    expect(sanitized.groups).toEqual([]);
    expect(sanitized.downloadableSection.items[0].brochureSlug).toBe('');
    expect(sanitized.downloadableSection.items[1].brochureSlug).toBe('readiness');
    expect(resolveProductRefUrl('bad slug!')).toBeNull();
  });

  it('groups Montessori, STEM, sensory, and activity materials with outcomes and resolves linked vs missing products', async () => {
    const customConfig = {
      ...DEFAULT_LEARNING_RESOURCES_CONFIG,
      groups: DEFAULT_LEARNING_RESOURCES_CONFIG.groups.map((group) => {
        if (group.key === 'montessori') {
          return {
            ...group,
            productRefs: [
              {
                id: 'ref-active',
                slug: 'montessori-pink-tower',
                fallbackLabel: 'Montessori Pink Tower Set',
                note: 'Core visual size discrimination block',
                visible: true,
              },
              {
                id: 'ref-missing',
                slug: 'retired-sandpaper-cards',
                fallbackLabel: 'Sandpaper Letter Tiles',
                visible: true,
              },
              {
                id: 'ref-inactive',
                slug: 'inactive-legacy-kit',
                fallbackLabel: 'Retired Sensory Box',
                visible: true,
              },
            ],
          };
        }
        return group;
      }),
      downloadableSection: {
        ...DEFAULT_LEARNING_RESOURCES_CONFIG.downloadableSection,
        items: [
          {
            id: 'dl-1',
            title: '2026 Early Learning Materials Guide',
            brochureSlug: 'early-learning-materials-guide',
            visible: true,
          },
        ],
      },
    };

    renderWithProviders(<LearningResourcesPage value={customConfig} />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Hands-On Learning Resources for Early Curiosity.'
    );
    expect(screen.getByRole('link', { name: 'Explore Material Groups' })).toHaveAttribute(
      'href',
      '#learning-resources-content'
    );
    expect(screen.getByRole('link', { name: 'Download Resource Guides' })).toHaveAttribute(
      'href',
      '#downloadable-resources'
    );
    expect(screen.getByRole('heading', { level: 3, name: 'Montessori Materials' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'STEM & Discovery Kits' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Sensory & Tactile Tools' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Activity & Expressive Sets' })).toBeInTheDocument();

    const montessoriSection = document.getElementById('group-montessori')!;
    expect(within(montessoriSection).getByText('Intended learning outcomes')).toBeInTheDocument();

    // Active product loads cleanly with clean /product/<slug> URL (never /p/)
    await waitFor(() => {
      expect(within(montessoriSection).getByText('Montessori Pink Tower Set')).toBeInTheDocument();
    });
    const productLink = within(montessoriSection).getByRole('link', {
      name: 'Montessori Pink Tower Set',
    });
    expect(productLink.getAttribute('href')).toContain('/product/montessori-pink-tower');
    expect(productLink.getAttribute('href')).not.toContain('/p/');

    // Missing & inactive products render explicit graceful fallback states without crashing or fake prices
    const missingCards = montessoriSection.querySelectorAll('[data-product-status="missing"]');
    expect(missingCards).toHaveLength(2);
    expect(within(montessoriSection).getByText('Sandpaper Letter Tiles')).toBeInTheDocument();
    expect(within(montessoriSection).getByText('Retired Sensory Box')).toBeInTheDocument();
    expect(within(montessoriSection).queryAllByText('Product currently unavailable')).toHaveLength(2);

    // Downloadable resources render strictly in their separate section
    const downloadsSection = document.getElementById('downloadable-resources')!;
    expect(downloadsSection).toBeInTheDocument();
    expect(montessoriSection.contains(downloadsSection)).toBe(false);
    expect(
      within(downloadsSection).getByText('2026 Early Learning Materials Guide')
    ).toBeInTheDocument();

    expect(within(downloadsSection).getByRole('link')).toHaveAttribute('href', expect.stringContaining('/catalogues?brochure=early-learning-materials-guide'));

    // Keyboard tab navigation switches focus and filters to STEM group cleanly
    const allTab = screen.getByRole('tab', { name: /All materials/i });
    allTab.focus();
    fireEvent.keyDown(allTab, { key: 'ArrowRight' }); // Montessori tab
    fireEvent.keyDown(screen.getByRole('tab', { name: /Montessori Materials/i }), {
      key: 'ArrowRight',
    }); // STEM tab
    expect(screen.getByRole('tab', { name: /STEM & Discovery Kits/i })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    expect(
      screen.queryByRole('heading', { level: 3, name: 'Montessori Materials' })
    ).toBeNull();
    expect(
      screen.getByRole('heading', { level: 3, name: 'STEM & Discovery Kits' })
    ).toBeInTheDocument();
  });

  it('handles inventory API error with retry and handles empty visible groups', async () => {
    let fail = true;
    server.use(
      http.get('*/api/products', () => {
        if (fail) {
          return HttpResponse.json({ error: 'Upstream unavailable' }, { status: 503 });
        }
        return HttpResponse.json({
          products: [
            {
              id: 201,
              slug: 'stem-balance-scale',
              name: 'Wooden Balance Scale Kit',
              price: 0,
              active: true,
              category: { name: 'STEM Kits', slug: 'stem-kits' },
            },
          ],
          total: 1,
          page: 1,
          totalPages: 1,
        });
      })
    );

    const stemLinkedConfig = {
      ...DEFAULT_LEARNING_RESOURCES_CONFIG,
      groups: [
        {
          ...DEFAULT_LEARNING_RESOURCES_CONFIG.groups[1],
          productRefs: [{ id: 'ref-stem-1', slug: 'stem-balance-scale', visible: true }],
        },
      ],
    };

    const { rerender } = renderWithProviders(<LearningResourcesPage value={stemLinkedConfig} />);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Unable to verify linked inventory right now.'
      );
    });

    fail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Try Again' }));
    await waitFor(() => {
      expect(screen.getByText('Wooden Balance Scale Kit')).toBeInTheDocument();
      expect(screen.getByText('Quote on request')).toBeInTheDocument();
    });

    // Empty groups state
    rerender(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <SiteContentProvider>
          <MemoryRouter>
            <LearningResourcesPage value={{ groups: [] }} publishedPaths={new Set()} />
          </MemoryRouter>
        </SiteContentProvider>
      </QueryClientProvider>
    );
    expect(
      screen.getByText(DEFAULT_LEARNING_RESOURCES_CONFIG.emptyGroupsMessage)
    ).toBeInTheDocument();

    expect(screen.queryByRole('link', { name: 'Browse Furniture Catalogue' })).toBeNull();

    // Pure resolver sanity check for invalid slug
    const resolved = resolveInventoryReferences(
      [{ id: 'r1', slug: 'INVALID SLUG', fallbackLabel: 'Broken Ref', visible: true }],
      []
    );
    expect(resolved[0].status).toBe('missing');
    expect(resolved[0].href).toBeNull();
  });

  it('edits copy, toggles group visibility, links inventory, and previews saved state in LearningResourcesEditor', () => {
    const onChange = vi.fn();
    const initial = learningResourcesConfig(undefined);

    const { rerender } = renderWithProviders(
      <LearningResourcesEditor value={initial} onChange={onChange} />
    );

    fireEvent.change(screen.getByLabelText('Page heading'), {
      target: { value: 'Updated Learning Materials' },
    });
    const afterTitle = onChange.mock.calls[0][0];
    rerender(
      <QueryClientProvider client={new QueryClient()}>
        <SiteContentProvider>
          <MemoryRouter>
            <LearningResourcesEditor value={afterTitle} onChange={onChange} />
          </MemoryRouter>
        </SiteContentProvider>
      </QueryClientProvider>
    );

    fireEvent.click(screen.getByLabelText('Show Sensory & Tactile Tools section'));
    const saved = JSON.parse(JSON.stringify(onChange.mock.calls[1][0]));

    renderWithProviders(<LearningResourcesPage isPreview value={saved} />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Updated Learning Materials'
    );
    expect(screen.queryByRole('heading', { level: 3, name: 'Sensory & Tactile Tools' })).toBeNull();
  });

  it('keeps learning-resources.css strictly scoped under Wondergarten selectors', async () => {
    const lrCss = await readFrontendFile('components/wondergarten/learning-resources.css');
    expect(lrCss).toMatch(/@import\s+['"]\.\/wondergarten\.css['"];/);
    expect(lrCss).not.toMatch(/(?:^|\n|\})\s*:root\b/);
    expect(lrCss).not.toMatch(/(?:^|\n|\})\s*body\b/);
    expect(lrCss).not.toMatch(/(?:^|\n|\})\s*html\b/);
    expect(lrCss).not.toMatch(/(?:^|\n|\})\s*\*\s*\{/);
    expect(lrCss).not.toMatch(/@font-face\b/i);

    const selectors = extractRuleSelectors(lrCss);
    expect(selectors.length).toBeGreaterThan(20);
    for (const group of selectors) {
      for (const sel of splitTopLevelSelectors(group)) {
        expect(sel).toMatch(/\.wg-lr-page\b/);
      }
    }
  });
});
