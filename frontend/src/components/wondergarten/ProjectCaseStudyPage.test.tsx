import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { ProjectCaseStudyEditor } from '@/admin/components/wondergarten/ProjectsEditor';
import { fetchSiteContent } from '@/contexts/SiteContentContext';
import { ProjectCaseStudyPage } from './ProjectCaseStudyPage';
import { normalizeCaseStudyRecord } from './projectsConfig';

vi.mock('@/contexts/SiteContentContext', () => ({
  fetchSiteContent: vi.fn(),
}));

vi.mock('@/hooks/useWondergartenNavigation', () => ({
  useWondergartenNavigation: () => ({
    publishedPaths: new Set(['/', '/projects', '/request-quote']),
    isLoading: false,
    isError: false,
    pageData: {},
  }),
}));

function renderCaseStudyRoute(initialEntry: string, ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/projects/:slug" element={ui} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

it('supports direct refresh on /projects/:slug, displays approved public details, navigates gallery via keyboard, and hands off consultation with project context', async () => {
  vi.mocked(fetchSiteContent).mockResolvedValue({
    home_sidebar: JSON.stringify({
      completedProjects: [
        {
          label: 'Maplewood Learning Wing',
          category: 'Turnkey Preschool',
          description: 'Complete fit-out of three nursery classrooms.',
          images: [
            '/images/wondergarten/home/room-wonder.jpg',
            '/images/wondergarten/home/room-story.jpg',
          ],
          active: true,
        },
        {
          label: 'Companion Campus',
          category: 'Sensory Lab',
          description: 'Tactile exploration corner.',
          images: [],
          active: true,
        },
      ],
    }),
  });

  const cmsData = {
    caseStudies: [
      {
        id: 'maplewood',
        slug: 'maplewood-learning-wing',
        title: 'Maplewood Learning Wing',
        category: 'Turnkey Preschool',
        schoolName: 'Maplewood Early Years Centre',
        location: 'Hyderabad',
        brief: 'Create three sunlit early-years studios with calm reading alcoves.',
        concept: 'Warm Scandinavian birch joinery paired with open play circulation.',
        scopeOfWork: ['Acoustic wall panels', 'Front-facing reading shelves'],
        heroImage: {
          src: '/images/wondergarten/home/room-wonder.jpg',
          alt: 'Maplewood Learning Wing main studio view',
        },
        gallery: [
          {
            id: 'g-1',
            src: '/images/wondergarten/home/room-wonder.jpg',
            alt: 'Main birch studio view',
            zoneTag: 'Wonder Zone',
            caption: 'Open studio seating with reachable storage.',
          },
          {
            id: 'g-2',
            src: '/images/wondergarten/home/room-story.jpg',
            alt: 'Reading nook corner',
            zoneTag: 'Story Nook',
            caption: 'Curved reading alcove in warm natural daylight.',
          },
        ],
        published: true,
      },
    ],
  };

  const onConsultRedirect = vi.fn();
  renderCaseStudyRoute(
    '/projects/maplewood-learning-wing',
    <ProjectCaseStudyPage value={cmsData} onConsultRedirect={onConsultRedirect} />
  );

  expect(
    await screen.findByRole('heading', { level: 1, name: 'Maplewood Learning Wing' })
  ).toBeInTheDocument();
  expect(screen.getByText('Maplewood Early Years Centre')).toBeInTheDocument();
  expect(screen.getByText('Hyderabad')).toBeInTheDocument();
  expect(
    screen.getByText('Create three sunlit early-years studios with calm reading alcoves.')
  ).toBeInTheDocument();
  expect(
    screen.getByText('Warm Scandinavian birch joinery paired with open play circulation.')
  ).toBeInTheDocument();
  expect(screen.getByText('Acoustic wall panels')).toBeInTheDocument();

  // Keyboard navigation across gallery thumbnails
  const firstThumb = screen.getByRole('button', { name: /View photo 1/i });
  fireEvent.keyDown(firstThumb, { key: 'ArrowRight' });
  expect(screen.getByText('2 / 2')).toBeInTheDocument();

  // Open and close lightbox via Escape
  const expand = screen.getByRole('button', { name: /Expand project photo/i });
  fireEvent.click(expand);
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  const close = screen.getByRole('button', { name: 'Close lightbox' });
  expect(close).toHaveFocus();
  fireEvent.keyDown(window, { key: 'Tab' });
  expect(screen.getByRole('button', { name: 'Previous lightbox photo' })).toHaveFocus();
  fireEvent.keyDown(window, { key: 'Tab', shiftKey: true });
  expect(close).toHaveFocus();
  fireEvent.keyDown(window, { key: 'Escape' });
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(expand).toHaveFocus();

  // Consultation handoff carries project title & location
  fireEvent.click(screen.getAllByRole('button', { name: /Plan a Similar Campus/i })[0]);
  expect(onConsultRedirect).toHaveBeenCalledTimes(1);
  const handoffUrl = onConsultRedirect.mock.calls[0][0] as string;
  expect(handoffUrl).toContain('/request-quote?');
  expect(handoffUrl).toContain('ref_sol=Maplewood+Learning+Wing+%28Hyderabad%29');
  expect(handoffUrl).toContain('ref_intent=Project+case+study+enquiry');
  expect(handoffUrl).not.toContain('/p/');
});

it('handles unpublished projects, missing photos, broken image load, and blank confidential school details cleanly', async () => {
  vi.mocked(fetchSiteContent).mockResolvedValue({
    home_sidebar: JSON.stringify({
      completedProjects: [
        {
          label: 'Confidential Campus',
          category: 'Early Years',
          description: 'Published record without uploaded photographs or public school name.',
          images: [],
          active: true,
        },
        {
          label: 'Withheld Project',
          category: 'Early Years',
          description: 'Unpublished in CMS.',
          images: [],
          active: true,
        },
      ],
    }),
  });

  const cmsData = {
    caseStudies: [
      {
        slug: 'confidential-campus', published: true,
      },
      {
        id: 'withheld',
        slug: 'withheld-project',
        title: 'Withheld Project',
        published: false,
      },
    ],
  };

  // Case A: Confidential campus with zero photos and no schoolName/location
  const { unmount } = renderCaseStudyRoute(
    '/projects/confidential-campus',
    <ProjectCaseStudyPage value={cmsData} />
  );

  expect(
    await screen.findByRole('heading', { level: 1, name: 'Confidential Campus' })
  ).toBeInTheDocument();
  expect(screen.queryByText('School')).toBeNull();
  expect(screen.queryByText('Location')).toBeNull();
  expect(screen.getByText('Hero photo pending')).toBeInTheDocument();
  expect(screen.getByText('Project photography pending')).toBeInTheDocument();

  // Case B: Unpublished project slug returns unavailable state with link to /projects
  unmount();
  renderCaseStudyRoute(
    '/projects/withheld-project',
    <ProjectCaseStudyPage value={cmsData} />
  );
  expect(
    await screen.findByRole('heading', { level: 1, name: 'Project Case Study Not Published' })
  ).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Browse Published Projects' })).toHaveAttribute(
    'href',
    '/projects'
  );
});

it('handles broken image load errors gracefully and supports ProjectCaseStudyEditor preview round-trip', async () => {
  vi.mocked(fetchSiteContent).mockResolvedValue({ home_sidebar: { completedProjects: [] } });
  const initial = normalizeCaseStudyRecord({
    title: 'Garden Studio',
    slug: 'garden-studio',
    location: 'Kochi',
    brief: 'Original brief copy.',
    heroImage: { src: '/images/wondergarten/broken-missing.jpg', alt: 'Garden view' },
  });

  const onChange = vi.fn();
  const { rerender, unmount } = render(
    <MemoryRouter>
      <ProjectCaseStudyEditor value={initial} onChange={onChange} />
    </MemoryRouter>
  );

  fireEvent.change(screen.getByLabelText('Client brief'), {
    target: { value: 'Updated Montessori garden brief.' },
  });
  const saved = onChange.mock.calls.at(-1)?.[0];
  rerender(
    <MemoryRouter>
      <ProjectCaseStudyEditor value={saved} onChange={onChange} />
    </MemoryRouter>
  );
  unmount();

  const { container } = renderCaseStudyRoute(
    '/projects/garden-studio',
    <ProjectCaseStudyPage caseStudyValue={saved} isPreview />
  );

  expect(
    await screen.findByRole('heading', { level: 1, name: 'Garden Studio' })
  ).toBeInTheDocument();
  expect(screen.getByText('Updated Montessori garden brief.')).toBeInTheDocument();

  // Trigger image load failure on hero image and confirm fallback renders
  const img = container.querySelector('img');
  expect(img).not.toBeNull();
  fireEvent.error(img!);
  expect(screen.getByText('Hero photo pending')).toBeInTheDocument();
});
