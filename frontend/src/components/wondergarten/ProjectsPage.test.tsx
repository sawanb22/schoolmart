import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { ProjectsEditor } from '@/admin/components/wondergarten/ProjectsEditor';
import { fetchSiteContent } from '@/contexts/SiteContentContext';
import { ProjectsPage } from './ProjectsPage';
import { projectsConfig } from './projectsConfig';

vi.mock('@/contexts/SiteContentContext', () => ({
  fetchSiteContent: vi.fn(),
}));

vi.mock('@/hooks/useWondergartenNavigation', () => ({
  useWondergartenNavigation: () => ({
    publishedPaths: new Set(['/', '/projects', '/design-planning', '/request-quote']),
    isLoading: false,
    isError: false,
    pageData: {},
  }),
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

beforeEach(() => {
  vi.clearAllMocks();
});

it('loads published records via useWondergartenProjects, filters categories, handles missing photos, and links cleanly to /projects/:slug', async () => {
  vi.mocked(fetchSiteContent).mockResolvedValue({
    home_sidebar: JSON.stringify({
      completedProjects: [
        {
          label: 'Sunrise Kindergarten Wing',
          category: 'Early Years Rooms',
          description: 'Acoustic timber shelving and low seating for nursery rooms.',
          images: ['/images/wondergarten/home/room-wonder.jpg'],
          active: true,
        },
        {
          label: 'Courtyard Sensory Trail',
          category: 'Outdoor Play',
          description: 'Natural timber movement path and shaded sand exploration.',
          images: [],
          active: true,
        },
        {
          label: 'Archived Inactive Campus',
          category: 'Early Years Rooms',
          description: 'Should remain hidden because active is false.',
          images: [],
          active: false,
        },
      ],
    }),
  });

  const onConsultRedirect = vi.fn();
  const { container } = renderWithProviders(
    <ProjectsPage value={{ caseStudies: [
      { slug: 'sunrise-kindergarten-wing', published: true },
      { slug: 'courtyard-sensory-trail', published: true },
    ] }} onConsultRedirect={onConsultRedirect} />
  );

  expect(await screen.findByText('Sunrise Kindergarten Wing')).toBeInTheDocument();
  expect(screen.getByText('Courtyard Sensory Trail')).toBeInTheDocument();
  expect(screen.queryByText('Archived Inactive Campus')).toBeNull();

  // Missing photo project shows explicit editorial placeholder instead of collapsing
  expect(screen.getByText('Project photo unavailable')).toBeInTheDocument();

  // Case study links point to clean /projects/:slug routes while /completed-projects stays owned by Schoolmart
  const detailLinks = screen.getAllByRole('link', { name: /View Case Study/i });
  expect(detailLinks[0]).toHaveAttribute('href', '/projects/sunrise-kindergarten-wing');
  expect(detailLinks[1]).toHaveAttribute('href', '/projects/courtyard-sensory-trail');

  container.querySelectorAll('a').forEach((anchor) => {
    const href = anchor.getAttribute('href') || '';
    expect(href).not.toContain('/p/');
    expect(href).not.toContain('/completed-projects');
  });

  // Category filter narrows visible cards cleanly
  fireEvent.click(screen.getByRole('button', { name: 'Outdoor Play' }));
  expect(screen.queryByText('Sunrise Kindergarten Wing')).toBeNull();
  expect(screen.getByText('Courtyard Sensory Trail')).toBeInTheDocument();
  expect(screen.getByText('Showing 1 of 2 projects')).toBeInTheDocument();

  // Consultation handoff preserves gallery context
  fireEvent.click(screen.getByRole('button', { name: /Discuss Your Campus Brief/i }));
  expect(onConsultRedirect).toHaveBeenCalledTimes(1);
  const handoffUrl = onConsultRedirect.mock.calls[0][0] as string;
  expect(handoffUrl).toContain('/request-quote?');
  expect(handoffUrl).toContain('ref_sol=Wondergarten+Project+Consultation');
});

it('shows clean empty state when published projects are hidden or absent', async () => {
  vi.mocked(fetchSiteContent).mockResolvedValue({
    home_sidebar: {
      hideCompletedProjects: true,
      completedProjects: [{ label: 'Hidden Project', active: true }],
    },
  });

  renderWithProviders(<ProjectsPage />);
  expect(
    await screen.findByText('No published projects available yet')
  ).toBeInTheDocument();
});

it('edits gallery config and case study fields in ProjectsEditor, rejects /p/ URLs, and previews safely', async () => {
  vi.mocked(fetchSiteContent).mockResolvedValue({ home_sidebar: { completedProjects: [] } });
  const onChange = vi.fn();
  const initial = projectsConfig(undefined);

  const { rerender, unmount } = render(
    <MemoryRouter>
      <ProjectsEditor value={initial} onChange={onChange} />
    </MemoryRouter>
  );

  fireEvent.change(screen.getByLabelText('Page heading'), {
    target: { value: 'Approved Early-Years Portfolio' },
  });
  const afterTitle = onChange.mock.calls.at(-1)?.[0];
  rerender(
    <MemoryRouter>
      <ProjectsEditor value={afterTitle} onChange={onChange} />
    </MemoryRouter>
  );

  // Reject /p/ URL in hero CTA link
  fireEvent.change(screen.getByLabelText('Destination URL'), {
    target: { value: '/p/legacy-quote' },
  });
  const afterBadHref = onChange.mock.calls.at(-1)?.[0];
  rerender(
    <MemoryRouter>
      <ProjectsEditor value={afterBadHref} onChange={onChange} />
    </MemoryRouter>
  );
  expect(screen.getByText(/Legacy \/p\/ URLs are not permitted/i)).toBeInTheDocument();

  // Fix URL cleanly and add one approved case study
  fireEvent.change(screen.getByLabelText('Destination URL'), {
    target: { value: '/request-quote' },
  });
  const afterFixedHref = onChange.mock.calls.at(-1)?.[0];
  rerender(
    <MemoryRouter>
      <ProjectsEditor value={afterFixedHref} onChange={onChange} />
    </MemoryRouter>
  );

  fireEvent.click(screen.getByRole('button', { name: /Add Case Study/i }));
  const afterAdd = onChange.mock.calls.at(-1)?.[0];
  rerender(
    <MemoryRouter>
      <ProjectsEditor value={afterAdd} onChange={onChange} />
    </MemoryRouter>
  );

  fireEvent.change(screen.getByLabelText(/Project title/i), {
    target: { value: 'Birchwood Nursery Studio' },
  });
  const saved = onChange.mock.calls.at(-1)?.[0];

  unmount();
  renderWithProviders(<ProjectsPage value={saved} isPreview />);

  expect(
    await screen.findByRole('heading', { level: 1, name: 'Approved Early-Years Portfolio' })
  ).toBeInTheDocument();
  expect(screen.getByText('Birchwood Nursery Studio')).toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent(/Preview mode active/i);
  expect(screen.getByRole('button', { name: /Discuss Your Campus Brief/i })).toBeDisabled();
});
