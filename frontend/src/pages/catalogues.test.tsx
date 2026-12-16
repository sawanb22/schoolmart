import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { server } from '@/test/msw/server';
import Catalogues from './catalogues';

function renderWithProviders(ui: React.ReactElement, initialEntry = '/') {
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
      <MemoryRouter initialEntries={[initialEntry]}>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe('Catalogues Page (v2 Summary Shape)', () => {
  const mockCataloguesV2 = {
    page: {
      id: 6,
      slug: 'catalogues',
      title: 'Catalogues & Case Studies',
      template: 'catalogues',
      contentModel: 'structured',
      version: 1,
      updatedAt: '2026-11-21T00:00:00.000Z',
    },
    settings: {
      heroTitle: 'Product Catalogues & Spec Sheets',
      heroSubtitle: 'Download verified brochures and technical equipment guidelines.',
      caseStudiesTitle: 'Featured Institutional Case Studies',
      caseStudiesSubtitle: 'Proven infrastructure execution across accredited campuses.',
    },
    collections: {
      cards: [
        {
          id: 601,
          slug: 'stem-lab-catalogue',
          title: 'STEM & Robotics Lab Catalogue',
          summary: 'Complete equipment specs and bill of materials.',
          imageUrl: '/uploads/stem-cat.jpg',
          data: {
            downloadLink: '/uploads/catalogues/stem-catalogue.pdf',
          },
        },
        {
          id: 602,
          slug: 'vocational-workshop-brochure',
          title: 'Vocational Workshop Brochure',
          summary: 'Industrial carpentry and electronics training equipment.',
          imageUrl: '/uploads/vocational.jpg',
          data: {
            downloadLink: '/uploads/catalogues/vocational.pdf',
          },
        },
      ],
      caseStudies: [
        {
          id: 701,
          slug: 'heritage-school-lab-transformation',
          title: 'Heritage School Lab Transformation',
          summary: 'Turnkey rollout of 3 composite robotics studios in 30 days.',
          imageUrl: '/uploads/case-heritage.jpg',
          data: {
            category: 'Turnkey Lab Setup',
            active: true,
          },
        },
      ],
    },
    categories: [],
  };

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    server.use(
      http.get('/api/pages/catalogues', ({ request }) => {
        const url = new URL(request.url);
        if (url.searchParams.get('v') === '2') {
          return HttpResponse.json(mockCataloguesV2);
        }
        return HttpResponse.json({ error: 'Legacy requested' }, { status: 400 });
      })
    );
  });

  it('renders catalogue cards and case studies from v2 summary shape', async () => {
    renderWithProviders(<Catalogues />);

    await waitFor(() => {
      expect(screen.getByText('Product Catalogues & Spec Sheets')).toBeInTheDocument();
    });

    // Cards
    expect(screen.getByText('STEM & Robotics Lab Catalogue')).toBeInTheDocument();
    expect(screen.getByText('Vocational Workshop Brochure')).toBeInTheDocument();

    // Case studies
    expect(screen.getByText('Featured Institutional Case Studies')).toBeInTheDocument();
    expect(screen.getByText('Heritage School Lab Transformation')).toBeInTheDocument();
    expect(screen.getByText('Turnkey Lab Setup')).toBeInTheDocument();
  });

  it('does not expose PDF links to logged-out visitors', async () => {
    renderWithProviders(<Catalogues />);

    await waitFor(() => {
      expect(screen.getAllByRole('link', { name: /Log in to download/i })).toHaveLength(2);
    });

    for (const link of screen.getAllByRole('link', { name: /Log in to download/i })) {
      expect(link).toHaveAttribute('href', '/login?redirect=/catalogues');
    }
    expect(screen.queryByRole('link', { name: /Download PDF/i })).not.toBeInTheDocument();
    expect(document.body.innerHTML).not.toContain('stem-catalogue.pdf');
    expect(document.body.innerHTML).not.toContain('vocational.pdf');
  });

  it('preserves a selected brochure through login without exposing the PDF', async () => {
    renderWithProviders(<Catalogues />, '/catalogues?brochure=vocational-workshop-brochure');
    const selected = await screen.findByText('Selected brochure');
    const card = selected.closest('div.group')!;
    expect(card.textContent).toContain('Vocational Workshop Brochure');
    expect(card.querySelector('a')?.getAttribute('href')).toBe('/login?redirect=%2Fcatalogues%3Fbrochure%3Dvocational-workshop-brochure');
    expect(document.body.innerHTML).not.toContain('vocational.pdf');
  });

  it('highlights the selected catalogue after login without downloading automatically', async () => {
    localStorage.setItem('cm_token', 'token-123');
    localStorage.setItem('cm_user', JSON.stringify({ id: 1, name: 'Test User', role: 'user' }));
    renderWithProviders(<Catalogues />, '/catalogues?brochure=vocational-workshop-brochure');
    const selected = await screen.findByText('Selected brochure');
    expect(selected.closest('div.group')?.querySelector('a')?.textContent).toContain('Download PDF');
  });

  it('reports an unavailable brochure', async () => {
    renderWithProviders(<Catalogues />, '/catalogues?brochure=999');
    expect(await screen.findByText(/selected brochure is currently unavailable/i)).toBeInTheDocument();
  });

  it('shows the PDF download links to logged-in users', async () => {
    localStorage.setItem('cm_token', 'token-123');
    localStorage.setItem('cm_user', JSON.stringify({ id: 1, name: 'Test User', email: 'user@example.com', role: 'user' }));

    renderWithProviders(<Catalogues />);

    await waitFor(() => {
      expect(screen.getAllByRole('link', { name: /Download PDF/i })).toHaveLength(2);
    });
    expect(screen.getAllByRole('link', { name: /Download PDF/i })[0].getAttribute('href')).toContain('stem-catalogue.pdf');
    expect(screen.getAllByRole('link', { name: /Download PDF/i })[0].getAttribute('href')).toContain('token=token-123');
    expect(screen.queryByRole('link', { name: /Log in to download/i })).not.toBeInTheDocument();
  });

  it('encourages registration and preserves a selected brochure through sign-up', async () => {
    renderWithProviders(<Catalogues />, '/catalogues?brochure=vocational-workshop-brochure');

    expect(await screen.findByText('Unlock every SchoolMart catalogue')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Create free account' })).toHaveAttribute(
      'href',
      '/registration?redirect=%2Fcatalogues%3Fbrochure%3Dvocational-workshop-brochure'
    );
    expect(screen.getByRole('link', { name: /^Log in$/ })).toHaveAttribute(
      'href',
      '/login?redirect=%2Fcatalogues%3Fbrochure%3Dvocational-workshop-brochure'
    );
  });

  it('offers a request action instead of a broken link when a catalogue has no PDF', async () => {
    server.use(
      http.get('/api/pages/catalogues', () =>
        HttpResponse.json({
          ...mockCataloguesV2,
          collections: {
            ...mockCataloguesV2.collections,
            cards: [
              {
                ...mockCataloguesV2.collections.cards[0],
                data: { downloadLink: '' },
              },
            ],
          },
        })
      )
    );

    localStorage.setItem('cm_token', 'token-123');
    localStorage.setItem('cm_user', JSON.stringify({ id: 1, name: 'Test User', role: 'user' }));

    renderWithProviders(<Catalogues />);

    expect(await screen.findByRole('button', { name: /Request Catalogue/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Download PDF/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Log in to download/i })).not.toBeInTheDocument();
  });
});
