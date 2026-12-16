import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { server } from '@/test/msw/server';
import Guides from './guides';

function renderGuides(initialEntry = '/guides') {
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
      <MemoryRouter initialEntries={[initialEntry]}>
        <Guides />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

const mockGuidesV2 = {
  page: {
    id: 9,
    slug: 'guides',
    title: 'Institutional Knowledge & Architectural Guides Hub',
    template: 'guides',
    contentModel: 'structured',
    version: 1,
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
  settings: {
    heroEyebrow: 'Knowledge Repository',
    heroTitle: 'Strategic Guides & Educational Blueprints',
    heroSubtitle: 'Browse practical planning guides for school leaders and facility teams.',
    section1Title: 'Downloadable Planning Guides',
    ctaTitle: 'Need a tailored planning pack for your campus?',
    ctaSubtitle: 'Talk to our advisory team.',
    ctaButtonLabel: 'Request an Advisory Session',
    ctaHref: '/contact-us',
    seoTitle: 'Institutional Knowledge & Architectural Guides Hub | SchoolMart',
    seoDescription: 'Browse SchoolMart planning guides and download sample PDFs.',
  },
  collections: {
    cards: [
      {
        id: 801,
        slug: 'school-launch-planning-guide',
        title: 'School Launch & Campus Planning Guide (Sample)',
        summary: 'Sample planning guide with an eight-phase launch roadmap.',
        imageUrl: '/images/hero_architecture.webp',
        badge: 'Sample Guide',
        data: {
          category: 'Planning',
          downloadLink: '/uploads/documents/schoolmart-school-launch-planning-guide-sample.pdf',
        },
      },
      {
        id: 802,
        slug: 'stem-lab-safety-layout-guide',
        title: 'STEM Lab Safety & Layout Checklist (Sample)',
        summary: 'Sample checklist for science coordinators and lab technicians.',
        imageUrl: '/images/card_physics_lab.webp',
        badge: 'Sample Guide',
        data: {
          category: 'STEM & Labs',
          downloadLink: '/uploads/documents/schoolmart-stem-lab-safety-layout-guide-sample.pdf',
        },
      },
      {
        id: 803,
        slug: 'smart-classroom-readiness-guide',
        title: 'Smart Classroom Readiness Guide (Sample)',
        summary: 'Sample pre-installation checklist covering power, network and displays.',
        imageUrl: '/images/discovery-pod.webp',
        badge: 'Sample Guide',
        data: {
          category: 'Smart Classrooms',
          downloadLink: '/uploads/documents/schoolmart-smart-classroom-readiness-guide-sample.pdf',
        },
      },
    ],
  },
  categories: [],
};

describe('Guides Page', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    document.head.querySelectorAll('link[rel="canonical"], meta[name="description"]').forEach((el) => el.remove());
    server.use(
      http.get('/api/pages/guides', ({ request }) => {
        const url = new URL(request.url);
        if (url.searchParams.get('v') === '2') {
          return HttpResponse.json(mockGuidesV2);
        }
        return HttpResponse.json({ error: 'Legacy requested' }, { status: 400 });
      })
    );
  });

  it('lets anonymous visitors browse guide descriptions without exposing PDF URLs', async () => {
    renderGuides();

    expect(await screen.findByRole('heading', { name: 'Strategic Guides & Educational Blueprints' })).toBeInTheDocument();
    expect(screen.getByText('School Launch & Campus Planning Guide (Sample)')).toBeInTheDocument();
    expect(screen.getByText('Sample checklist for science coordinators and lab technicians.')).toBeInTheDocument();
    expect(screen.getByText('Smart Classroom Readiness Guide (Sample)')).toBeInTheDocument();
    expect(screen.getAllByText('Sample Guide')).toHaveLength(3);

    const loginLinks = screen.getAllByRole('link', { name: /Log in to download/i });
    expect(loginLinks).toHaveLength(3);
    expect(loginLinks[0]).toHaveAttribute(
      'href',
      '/login?redirect=%2Fguides%3Fguide%3Dschool-launch-planning-guide'
    );
    expect(screen.queryByRole('link', { name: /Download PDF/i })).not.toBeInTheDocument();
    expect(document.body.innerHTML).not.toContain('.pdf');
    expect(document.body.innerHTML).not.toContain('/uploads/documents/');
  });

  it('encourages registration with clear CTAs preserving the current selection', async () => {
    renderGuides('/guides?guide=stem-lab-safety-layout-guide');

    expect(await screen.findByText('Selected guide')).toBeInTheDocument();
    expect(screen.getByText('Unlock every planning guide')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Create free account' })).toHaveAttribute(
      'href',
      '/registration?redirect=%2Fguides%3Fguide%3Dstem-lab-safety-layout-guide'
    );
    expect(screen.getByRole('link', { name: /^Log in$/ })).toHaveAttribute(
      'href',
      '/login?redirect=%2Fguides%3Fguide%3Dstem-lab-safety-layout-guide'
    );
  });

  it('preserves the selected guide through login without exposing the PDF', async () => {
    renderGuides('/guides?guide=stem-lab-safety-layout-guide');

    const selected = await screen.findByText('Selected guide');
    const card = selected.closest('div.group')!;
    expect(card.textContent).toContain('STEM Lab Safety & Layout Checklist (Sample)');
    expect(card.querySelector('a')?.getAttribute('href')).toBe(
      '/login?redirect=%2Fguides%3Fguide%3Dstem-lab-safety-layout-guide'
    );
    expect(card.textContent).toContain('New to SchoolMart? Create a free account');
    expect(card.querySelectorAll('a')[1]?.getAttribute('href')).toBe(
      '/registration?redirect=%2Fguides%3Fguide%3Dstem-lab-safety-layout-guide'
    );
    expect(document.body.innerHTML).not.toContain('.pdf');
  });

  it('highlights the selected guide after login without auto-downloading', async () => {
    localStorage.setItem('cm_token', 'token-123');
    localStorage.setItem('cm_user', JSON.stringify({ id: 1, name: 'Test User', role: 'user' }));

    renderGuides('/guides?guide=stem-lab-safety-layout-guide');

    const selected = await screen.findByText('Selected guide');
    const card = selected.closest('div.group')!;
    const link = card.querySelector('a');
    expect(link?.textContent).toContain('Download PDF');
    expect(link?.getAttribute('href')).toContain('schoolmart-stem-lab-safety-layout-guide-sample.pdf');
    expect(link?.getAttribute('href')).toContain('token=token-123');
    expect(screen.queryByRole('link', { name: /Log in to download/i })).not.toBeInTheDocument();
    expect(screen.queryByText('Unlock every planning guide')).not.toBeInTheDocument();
  });

  it('reports an unavailable selected guide', async () => {
    renderGuides('/guides?guide=999');

    expect(await screen.findByText(/selected guide is currently unavailable/i)).toBeInTheDocument();
  });

  it('shows a request action instead of a broken download link when a guide has no file', async () => {
    server.use(
      http.get('/api/pages/guides', () =>
        HttpResponse.json({
          ...mockGuidesV2,
          collections: {
            cards: [
              {
                ...mockGuidesV2.collections.cards[0],
                data: { category: 'Planning', downloadLink: '' },
              },
            ],
          },
        })
      )
    );

    localStorage.setItem('cm_token', 'token-123');
    localStorage.setItem('cm_user', JSON.stringify({ id: 1, name: 'Test User', role: 'user' }));

    renderGuides();

    expect(await screen.findByRole('button', { name: /Request this guide/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Download PDF/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Log in to download/i })).not.toBeInTheDocument();
  });

  it('keeps clean canonical SEO metadata and never emits /p/ URLs', async () => {
    renderGuides('/guides?guide=school-launch-planning-guide');

    expect(await screen.findByText('School Launch & Campus Planning Guide (Sample)')).toBeInTheDocument();
    await waitFor(() => {
      expect(document.head.querySelector('link[rel="canonical"]')).toHaveAttribute(
        'href',
        'https://schoolmart.in/guides'
      );
      const descriptions = Array.from(document.head.querySelectorAll('meta[name="description"]'))
        .map((meta) => meta.getAttribute('content') || '');
      expect(descriptions.some((description) => description.includes('SchoolMart'))).toBe(true);
    });
    expect(document.body.innerHTML).not.toContain('/p/');
  });
});
