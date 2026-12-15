import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { PlaySolutionsEditor } from '@/admin/components/wondergarten/PlaySolutionsEditor';
import type { CatalogueProduct } from '@/hooks/useWondergartenCatalogue';
import type { WondergartenProject } from '@/hooks/useWondergartenProjects';
import { PlaySolutionsPage } from './PlaySolutionsPage';
import { filterProductsForPlayCategory, filterProjectsForPlayCategory, playSolutionsConfig } from './playSolutionsConfig';

vi.mock('@/api/client', () => ({
  default: {
    get: vi.fn().mockResolvedValue({ data: {} }),
  },
}));

function renderWithProviders(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

const mockProducts: CatalogueProduct[] = [
  {
    id: 101,
    slug: 'birch-indoor-climb-arch',
    name: 'Birch Indoor Climbing Arch',
    price: 24500,
    imageUrl: '/images/wondergarten/play-solutions/indoor-play.jpg',
    active: true,
    specifications: 'Indoor movement frame',
    category: { name: 'Indoor Play Equipment', slug: 'indoor-play' },
  },
  {
    id: 102,
    slug: 'sensory-lightbox-table',
    name: 'Sensory Sorting Lightbox Table',
    price: 18900,
    imageUrl: '/images/wondergarten/home/room-sensorial.jpg',
    active: true,
    specifications: 'Tactile & sensory learning station',
    category: { name: 'Sensory Play', slug: 'sensory-play' },
  },
];

const mockProjects: WondergartenProject[] = [
  {
    title: 'Sample Courtyard Play Yard',
    slug: 'sample-courtyard-play-yard',
    category: 'Outdoor Play',
    description: 'Natural timber courtyard zone referenced from published projects.',
    images: ['/images/wondergarten/play-solutions/outdoor-play.jpg'],
    href: 'https://schoolmart.in/completed-projects/sample-courtyard-play-yard',
  },
];

beforeEach(() => {
  vi.clearAllMocks();
});

it('keeps documented safety and age fields blank by default and transitions cleanly across categories with quote handoff', () => {
  const config = playSolutionsConfig(undefined);
  expect(config.categories.map((item) => item.id)).toEqual([
    'indoor',
    'outdoor',
    'sensory',
    'soft-play',
  ]);
  expect(config.categories.every((item) => !item.ageGuidance && !item.safetyInfo)).toBe(true);

  const onQuoteRedirect = vi.fn();
  renderWithProviders(
    <PlaySolutionsPage
      value={config}
      publishedPaths={new Set(['/furniture', '/completed-projects', '/request-quote'])}
      productsOverride={mockProducts}
      projectsOverride={mockProjects}
      onQuoteRedirect={onQuoteRedirect}
    />
  );

  // Initially Indoor Play is active and displays matching indoor product
  expect(screen.getByRole('tab', { name: /Indoor Play/ })).toHaveAttribute('aria-selected', 'true');
  expect(screen.getByText('Birch Indoor Climbing Arch')).toBeInTheDocument();
  expect(screen.queryByText('Sensory Sorting Lightbox Table')).toBeNull();

  // Switching to Sensory Play transitions panel + connected catalogue items
  fireEvent.click(screen.getByRole('tab', { name: /Sensory Play/ }));
  expect(screen.getByRole('tab', { name: /Sensory Play/ })).toHaveAttribute('aria-selected', 'true');
  expect(screen.getByText('Sensory Sorting Lightbox Table')).toBeInTheDocument();

  // Quote handoff preserves selected category (`Sensory Play`)
  fireEvent.click(screen.getByRole('button', { name: /Quote Sensory Play/ }));
  expect(onQuoteRedirect).toHaveBeenCalledTimes(1);
  const handoffUrl = onQuoteRedirect.mock.calls[0][0] as string;
  expect(handoffUrl).toContain('/request-quote?');
  expect(handoffUrl).toContain('ref_sol=Sensory+Play');
  expect(handoffUrl).toContain('ref_intent=Play+solution+enquiry');
  expect(handoffUrl).not.toContain('/p/');
});

it('edits CMS content in PlaySolutionsEditor, flags /p/ links, and previews saved changes with quote CTAs disabled', () => {
  const onChange = vi.fn();
  const initial = playSolutionsConfig(undefined);

  const { rerender, unmount } = render(
    <MemoryRouter>
      <PlaySolutionsEditor value={initial} onChange={onChange} />
    </MemoryRouter>
  );

  fireEvent.change(screen.getByLabelText('Page heading'), {
    target: { value: 'Campus Play Environments' },
  });
  const afterTitle = onChange.mock.calls.at(-1)?.[0];
  rerender(
    <MemoryRouter>
      <PlaySolutionsEditor value={afterTitle} onChange={onChange} />
    </MemoryRouter>
  );

  // Add approved safety note on first category and hide Outdoor Play
  const safetyInputs = screen.getAllByLabelText('Documented safety information');
  fireEvent.change(safetyInputs[0], {
    target: { value: 'Approved low-edge perimeter framing per project handover dossier.' },
  });
  const afterSafety = onChange.mock.calls.at(-1)?.[0];
  rerender(
    <MemoryRouter>
      <PlaySolutionsEditor value={afterSafety} onChange={onChange} />
    </MemoryRouter>
  );

  fireEvent.click(screen.getByLabelText('Show Outdoor Play section'));
  const afterHide = onChange.mock.calls.at(-1)?.[0];
  rerender(
    <MemoryRouter>
      <PlaySolutionsEditor value={afterHide} onChange={onChange} />
    </MemoryRouter>
  );

  // Reject legacy /p/ URL in product group field
  const groupUrlInputs = screen.getAllByLabelText('Product group URL');
  fireEvent.change(groupUrlInputs[0], { target: { value: '/p/legacy-play' } });
  const afterBadHref = onChange.mock.calls.at(-1)?.[0];
  rerender(
    <MemoryRouter>
      <PlaySolutionsEditor value={afterBadHref} onChange={onChange} />
    </MemoryRouter>
  );
  expect(screen.getByText(/Legacy \/p\/ URLs are not permitted/i)).toBeInTheDocument();

  // Render preview using saved state without /p/ edit (using afterHide)
  unmount();
  const saved = JSON.parse(JSON.stringify(afterHide));
  renderWithProviders(
    <PlaySolutionsPage isPreview value={saved} productsOverride={[]} projectsOverride={[]} />
  );

  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Campus Play Environments');
  expect(screen.queryByRole('tab', { name: /Outdoor Play/ })).toBeNull();
  expect(screen.getAllByRole('tab')).toHaveLength(3);
  expect(
    screen.getByText('Approved low-edge perimeter framing per project handover dossier.')
  ).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Quote Indoor Play/ })).toBeDisabled();
});

it('respects explicit empty categories, empty project/product lists, missing media, and unpublished links', () => {
  renderWithProviders(
    <PlaySolutionsPage
      isPreview={false}
      publishedPaths={new Set(['/request-quote'])}
      productsOverride={[]}
      projectsOverride={[]}
      value={{
        hero: { heroImage: {} },
        categories: [],
      }}
    />
  );

  expect(screen.queryByRole('img')).toBeNull();
  expect(screen.queryByRole('tab')).toBeNull();
  expect(screen.getByText(/No play categories are published yet/i)).toBeInTheDocument();
  expect(screen.getAllByRole('button', { name: /Request a quote/i }).every((btn) => (btn as HTMLButtonElement).disabled)).toBe(true);
});

it('hides unpublished product group links while displaying empty-list fallbacks when catalogue or projects are absent', () => {
  renderWithProviders(
    <PlaySolutionsPage
      isPreview={false}
      publishedPaths={new Set(['/request-quote'])}
      productsOverride={[]}
      projectsOverride={[]}
      value={{
        hero: { heroImage: {} },
        categories: [
          {
            id: 'indoor',
            title: 'Indoor Play',
            image: {},
            visible: true,
          },
        ],
      }}
    />
  );

  expect(screen.queryByRole('img')).toBeNull();
  expect(screen.getByText(/No Indoor Play products available yet/i)).toBeInTheDocument();
  expect(screen.getByText(/No matching play projects yet/i)).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /Explore Soft Play & Active Group/i })).toBeNull();
});

it('keeps unrelated projects and partial word matches out of play results', () => {
  const categories = playSolutionsConfig(undefined).categories;
  const soft = categories.find(item => item.id === 'soft-play');
  expect(filterProductsForPlayCategory([{ ...mockProducts[0], name: 'Math table', specifications: 'Material: wood' }], soft)).toEqual([]);
  expect(filterProjectsForPlayCategory(mockProjects, soft)).toEqual([]);
  expect(filterProjectsForPlayCategory(mockProjects, categories.find(item => item.id === 'outdoor'))).toHaveLength(1);
});
