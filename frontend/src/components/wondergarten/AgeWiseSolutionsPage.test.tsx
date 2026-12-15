import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import api from '@/api/client';
import { AgeWiseEditor } from '@/admin/components/wondergarten/AgeWiseEditor';
import type { CatalogueProduct } from '@/hooks/useWondergartenCatalogue';
import { AgeWiseSolutionsPage } from './AgeWiseSolutionsPage';
import {
  APPROVED_AGE_RANGES,
  ageWiseConfig,
  isApprovedAgeLabel,
} from './ageWiseConfig';
import { extractRuleSelectors, splitTopLevelSelectors } from './cssTestHelpers';

const NODE_FS_SPECIFIER: string = 'node:fs';
const NODE_PATH_SPECIFIER: string = 'node:path';
const NODE_PROCESS_SPECIFIER: string = 'node:process';

vi.mock('@/api/client', () => ({
  default: {
    get: vi.fn().mockResolvedValue({ data: { products: [], pageData: {}, publishedPaths: [] } }),
  },
}));

function renderWithProviders(ui: ReactNode, initialEntry = '/age-wise-solutions') {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[initialEntry]}>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

const mockProducts: CatalogueProduct[] = [
  {
    id: 301,
    slug: 'birch-lkg-group-table',
    name: 'Birch LKG Collaborative Table',
    price: 16500,
    imageUrl: '/images/wondergarten/home/transform-after.jpg',
    active: true,
    specifications: '4-seater curved classroom table',
    category: { name: 'Tables & Chairs', slug: 'kindergarten-tables-chairs' },
  },
  {
    id: 302,
    slug: 'inactive-sensory-kit',
    name: 'Retired Sensory Kit',
    price: 5400,
    imageUrl: '/images/wondergarten/home/room-sensorial.jpg',
    active: false,
    specifications: 'Discontinued sample',
    category: { name: 'Sensory Play', slug: 'sensory-play' },
  },
];

beforeEach(() => {
  vi.clearAllMocks();
});

it('uses only approved stage IDs and age labels while stripping /p/ URLs', () => {
  const defaulted = ageWiseConfig(undefined);
  expect(defaulted.stages.map((s) => s.id)).toEqual(['toddler', 'nursery', 'lkg', 'ukg']);
  expect(defaulted.stages.map((s) => s.ageRange)).toEqual([
    APPROVED_AGE_RANGES.toddler,
    APPROVED_AGE_RANGES.nursery,
    APPROVED_AGE_RANGES.lkg,
    APPROVED_AGE_RANGES.ukg,
  ]);
  expect(isApprovedAgeLabel('2–3 Years')).toBe(true);
  expect(isApprovedAgeLabel('5-6 Years')).toBe(true);
  expect(isApprovedAgeLabel('0–1 Years')).toBe(false);
  expect(isApprovedAgeLabel('8–10 Years')).toBe(false);

  const sanitized = ageWiseConfig({
    hero: {
      primaryCta: { label: 'Legacy link', href: '/p/old-slug' },
      secondaryCta: { label: 'Planner', href: '/kindergarten-planner' },
    },
    stages: [
      { id: 'infant', title: 'Infant', ageRange: '0–1 Years' },
      { id: 'toddler', title: 'Toddler / Playgroup', ageRange: '2–3 Years' },
      { id: 'nursery', title: 'Nursery', ageRange: '3–4 Years' },
      { id: 'lkg', title: 'LKG', ageRange: '4–5 Years' },
      { id: 'ukg', title: 'UKG', ageRange: '5–6 Years' },
    ],
    closingCta: {
      primaryCta: { label: 'Bad CTA', href: '/p/consult' },
    },
  });

  expect(sanitized.stages).toHaveLength(4);
  expect(sanitized.stages.some((stage) => stage.title === 'Infant')).toBe(false);
  expect(sanitized.hero.primaryCta.href).toBe('');
  expect(sanitized.hero.secondaryCta.href).toBe('/kindergarten-planner');
  expect(sanitized.closingCta.primaryCta.href).toBe('');
});

it('supports deep-linked hash tabs, keyboard arrow navigation, reused collections, and enquiry handoff without /p/ URLs', () => {
  const onPlanRedirect = vi.fn();
  renderWithProviders(
    <AgeWiseSolutionsPage
      value={undefined}
      publishedPaths={
        new Set([
          '/age-wise-solutions',
          '/learning-spaces',
          '/learning-spaces/wonder-room',
          '/learning-spaces/maker-space',
          '/learning-spaces/discovery-room',
          '/furniture',
          '/learning-resources',
          '/kindergarten-planner',
          '/request-quote',
        ])
      }
      productsOverride={mockProducts}
      onPlanRedirect={onPlanRedirect}
    />,
    '/age-wise-solutions#lkg'
  );

  const lkgTab = screen.getByRole('tab', { name: /LKG\s*4–5 Years/i });
  expect(lkgTab).toHaveAttribute('aria-selected', 'true');
  expect(screen.getByRole('heading', { level: 3, name: 'LKG' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Wonder Room' })).toHaveAttribute(
    'href',
    '/learning-spaces/wonder-room'
  );
  expect(screen.getByRole('link', { name: 'Maker Space' })).toHaveAttribute(
    'href',
    '/learning-spaces/maker-space'
  );
  expect(screen.getByRole('link', { name: 'Tables & Chairs' })).toHaveAttribute(
    'href',
    '/furniture?category=kindergarten-tables-chairs'
  );
  expect(screen.getByRole('link', { name: 'Montessori Materials' })).toHaveAttribute(
    'href',
    '/learning-resources#group-montessori'
  );

  // Keyboard ArrowRight switches LKG -> UKG and moves focus
  lkgTab.focus();
  fireEvent.keyDown(lkgTab, { key: 'ArrowRight' });
  const ukgTab = screen.getByRole('tab', { name: /UKG\s*5–6 Years/i });
  expect(ukgTab).toHaveAttribute('aria-selected', 'true');
  expect(document.activeElement).toBe(ukgTab);
  expect(screen.getByRole('link', { name: 'Discovery Room' })).toHaveAttribute(
    'href',
    '/learning-spaces/discovery-room'
  );
  expect(screen.getByRole('link', { name: 'STEM & Discovery Kits' })).toBeInTheDocument();

  // Keyboard Home returns to Toddler / Playgroup
  fireEvent.keyDown(ukgTab, { key: 'Home' });
  const toddlerTab = screen.getByRole('tab', { name: /Toddler \/ Playgroup\s*2–3 Years/i });
  expect(toddlerTab).toHaveAttribute('aria-selected', 'true');
  expect(document.activeElement).toBe(toddlerTab);

  // Keyboard End jumps back to UKG and tests quote handoff
  fireEvent.keyDown(toddlerTab, { key: 'End' });
  expect(ukgTab).toHaveAttribute('aria-selected', 'true');
  fireEvent.click(screen.getByRole('button', { name: 'Plan UKG Room' }));
  expect(onPlanRedirect).toHaveBeenCalledTimes(1);
  expect(onPlanRedirect.mock.calls[0]?.[0]).toContain('/request-quote?');
  expect(onPlanRedirect.mock.calls[0]?.[0]).toContain('UKG');

  // Verify zero legacy /p/ URLs rendered anywhere on the page
  const allLinks = screen.getAllByRole('link');
  for (const link of allLinks) {
    expect(link.getAttribute('href') || '').not.toMatch(/^\/p(?:[/?#]|$)/i);
  }
});

it('handles API product lookup retries, missing/inactive references, and empty collections gracefully', async () => {
  let productsAttempt = 0;
  const mockedGet = vi.mocked(api.get);
  mockedGet.mockImplementation(async (url: string) => {
    if (url === '/products') {
      productsAttempt += 1;
      if (productsAttempt === 1) {
        throw new Error('Network down');
      }
      return { data: { products: mockProducts } };
    }
    return { data: {} };
  });

  const customConfig = ageWiseConfig(undefined);
  customConfig.stages[0] = {
    ...customConfig.stages[0],
    rooms: [{ id: 'r-bad', roomKey: 'unknown-room-key', note: '', visible: true }],
    furniture: [
      {
        id: 'f-live',
        categorySlug: 'kindergarten-tables-chairs',
        productSlug: 'birch-lkg-group-table',
        fallbackLabel: 'LKG Table',
        note: '',
        visible: true,
      },
      {
        id: 'f-missing',
        categorySlug: 'chairs',
        productSlug: 'inactive-sensory-kit',
        fallbackLabel: 'Discontinued Chair Kit',
        note: '',
        visible: true,
      },
    ],
    resources: [{ id: 'res-bad', groupKey: 'nonexistent-group', productSlug: '', fallbackLabel: 'Old Resource Pack', note: '', visible: true }],
  };

  renderWithProviders(
    <AgeWiseSolutionsPage
      value={customConfig}
      publishedPaths={new Set(['/age-wise-solutions', '/furniture', '/learning-spaces', '/learning-resources'])}
    />
  );

  // Error banner appears on initial rejected /products request; retrying loads active product URL
  const retryButton = await screen.findByRole('button', { name: 'Try Again' });
  fireEvent.click(retryButton);

  await waitFor(() => {
    expect(screen.getByRole('link', { name: 'Birch LKG Collaborative Table' })).toHaveAttribute(
      'href',
      expect.stringMatching(/\/product\/birch-lkg-group-table$/)
    );
  });

  expect(mockedGet).toHaveBeenCalledWith('/products', expect.objectContaining({
    params: { site: 'wondergarten', resourceSlugs: 'birch-lkg-group-table,inactive-sensory-kit', limit: 25 },
  }));

  // Missing room, inactive product slug, and unknown resource group render accessible missing notices
  const missingCards = document.querySelectorAll('[data-ref-status="missing"]');
  expect(missingCards.length).toBe(3);
  expect(screen.getByText('Discontinued Chair Kit')).toBeInTheDocument();
  expect(screen.getByText('Old Resource Pack')).toBeInTheDocument();

  // Explicit empty collections render friendly shared empty states
  const emptyCollectionsConfig = ageWiseConfig(undefined);
  emptyCollectionsConfig.stages[0] = {
    ...emptyCollectionsConfig.stages[0],
    rooms: [],
    furniture: [],
    resources: [],
  };

  renderWithProviders(<AgeWiseSolutionsPage value={emptyCollectionsConfig} />);
  expect(screen.getByText('No learning rooms linked for Toddler / Playgroup yet')).toBeInTheDocument();
  expect(screen.getByText('No furniture items linked for Toddler / Playgroup yet')).toBeInTheDocument();
  expect(screen.getByText('No learning resource groups linked for Toddler / Playgroup yet')).toBeInTheDocument();

  // Explicit empty stages array renders empty explorer & disabled CTA
  renderWithProviders(
    <AgeWiseSolutionsPage value={{ stages: [], hero: { heroImage: {} } }} />
  );
  expect(screen.getByText('No age-wise stages are published yet')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Plan age-wise classroom' })).toBeDisabled();
});

it('edits copy, stage visibility, and approved age guidance in AgeWiseEditor and previews saved state', () => {
  const onChange = vi.fn();
  const initial = ageWiseConfig(undefined);
  const sharedClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  const { rerender, unmount } = render(
    <QueryClientProvider client={sharedClient}>
      <MemoryRouter>
        <AgeWiseEditor value={initial} onChange={onChange} />
      </MemoryRouter>
    </QueryClientProvider>
  );

  fireEvent.change(screen.getByLabelText('Page heading'), {
    target: { value: 'Developmental Classrooms by Age' },
  });
  const afterTitle = onChange.mock.calls[0][0];
  rerender(
    <QueryClientProvider client={sharedClient}>
      <MemoryRouter>
        <AgeWiseEditor value={afterTitle} onChange={onChange} />
      </MemoryRouter>
    </QueryClientProvider>
  );

  // Toggle visibility of Toddler / Playgroup off
  fireEvent.click(screen.getByLabelText('Show Toddler / Playgroup (2–3 Years) section'));
  const saved = JSON.parse(JSON.stringify(onChange.mock.calls[1][0]));
  unmount();

  renderWithProviders(
    <AgeWiseSolutionsPage
      isPreview
      value={saved}
      publishedPaths={new Set(['/furniture', '/learning-spaces', '/learning-resources'])}
    />
  );

  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
    'Developmental Classrooms by Age'
  );
  expect(screen.queryByRole('tab', { name: /Toddler \/ Playgroup/i })).toBeNull();
  expect(screen.getAllByRole('tab')).toHaveLength(3);
  expect(screen.getByRole('button', { name: 'Plan Nursery Room' })).toBeDisabled();
});

it('keeps all rules in ageWise.css strictly scoped under .wg-age-page', async () => {
  const [{ readFileSync }, pathMod, processMod] = await Promise.all([
    import(/* @vite-ignore */ NODE_FS_SPECIFIER) as Promise<{
      readFileSync: (filePath: string, encoding: 'utf8') => string;
    }>,
    import(/* @vite-ignore */ NODE_PATH_SPECIFIER) as Promise<{
      resolve: (...segments: string[]) => string;
    }>,
    import(/* @vite-ignore */ NODE_PROCESS_SPECIFIER) as Promise<{
      default?: { cwd: () => string };
      cwd?: () => string;
    }>,
  ]);
  const cwd = processMod.cwd ? processMod.cwd() : processMod.default!.cwd();
  const cssText = readFileSync(
    pathMod.resolve(cwd, 'src/components/wondergarten/ageWise.css'),
    'utf8'
  );
  const selectors = extractRuleSelectors(cssText);
  expect(selectors.length).toBeGreaterThan(0);

  for (const group of selectors) {
    for (const selector of splitTopLevelSelectors(group)) {
      const normalized = selector.trim();
      expect(
        normalized.startsWith('.wg-age-page') ||
          normalized.startsWith(':where([data-site=\'wondergarten\'], .wg-shell).wg-age-page') ||
          normalized.startsWith(':where([data-site="wondergarten"], .wg-shell).wg-age-page')
      ).toBe(true);
    }
  }
});

it('honours a custom closing destination and suppresses it in editor preview', () => {
  const value = ageWiseConfig(undefined);
  value.closingCta.primaryCta = { label: 'See our spaces', href: '/learning-spaces', visible: true };
  const props = { value, publishedPaths: new Set(['/learning-spaces']) };
  const { unmount } = renderWithProviders(<AgeWiseSolutionsPage {...props} />);
  expect(screen.getByRole('link', { name: 'See our spaces' })).toHaveAttribute('href', '/learning-spaces');
  unmount();
  renderWithProviders(<AgeWiseSolutionsPage {...props} isPreview />);
  expect(screen.queryByRole('link', { name: 'See our spaces' })).toBeNull();
});
