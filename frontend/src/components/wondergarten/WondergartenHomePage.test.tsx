import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { server } from '@/test/msw/server';
import { SiteContentProvider } from '@/contexts/SiteContentContext';
import type { SiteContext } from '@/lib/site-routing';
import { WondergartenHomePage } from './WondergartenHomePage';

const TEST_SITE_CONTEXT: SiteContext = {
  site: 'wondergarten',
  mainOrigin: 'https://schoolmart.in',
  basename: '',
};

function renderHomePage(ui: ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return render(
    <QueryClientProvider client={client}>
      <SiteContentProvider>
        <MemoryRouter initialEntries={['/']}>{ui}</MemoryRouter>
      </SiteContentProvider>
    </QueryClientProvider>
  );
}

describe('WondergartenHomePage', () => {
  beforeEach(() => {
    server.use(
      http.get('*/api/pages/wondergarten/navigation', () =>
        HttpResponse.json({
          pageData: {},
          publishedPaths: ['/', '/design-planning', '/furniture', '/learning-spaces/wonder-room'],
        })
      ),
      http.get('*/api/content', () => HttpResponse.json({}))
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders all Wireframe Section D blocks with single H1, priority hero media, and zero /images/kindergarten or /p/ links', async () => {
    const { container } = renderHomePage(
      <WondergartenHomePage
        siteContext={TEST_SITE_CONTEXT}
        publishedPaths={new Set(['/', '/design-planning', '/furniture', '/learning-spaces/wonder-room'])}
      />
    );

    const h1 = screen.getByRole('heading', { level: 1, name: /Where Little Minds Find a World of/i });
    expect(h1).toBeInTheDocument();
    expect(container.querySelectorAll('h1')).toHaveLength(1);

    const heroImg = container.querySelector('.wg-home-hero-img') as HTMLImageElement | null;
    expect(heroImg).not.toBeNull();
    expect(heroImg?.getAttribute('fetchpriority')).toBe('high');
    expect(heroImg?.getAttribute('loading')).not.toBe('lazy');
    expect(heroImg?.getAttribute('src')).toBe('/images/wondergarten/home/hero-wonder-world.jpg');

    expect(screen.getByRole('heading', { level: 2, name: /Everything Your Kindergarten Needs/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /Spaces Designed to Inspire/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /Designed Around How Children Learn/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /Furniture Made for/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /Making Early Learning/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /Every Activity is an Opportunity to/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /From Empty Space to Extraordinary Learning Environment\s*\./i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /Eight Precision Steps From Assessment to Handover/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /Age-Wise Learning Solutions\s*\./i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /Our Projects/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /^Why Wondergarten\?$/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /Planning a New Kindergarten\?/i })).toBeInTheDocument();

    container.querySelectorAll('h2').forEach((heading) => {
      const text = heading.textContent || '';
      expect(text).not.toMatch(/Environment\.\s*Extraordinary/i);
      expect(text).not.toMatch(/Solutions\.\s*Age-Wise/i);
      expect(text).not.toMatch(/Wondergarten\?\s*Wondergarten/i);
    });

    expect(screen.getByRole('link', { name: /Explore Our Solutions/i })).toHaveAttribute('href', '/design-planning');
    expect(screen.getByRole('link', { name: /Explore Wonder Room/i })).toHaveAttribute('href', '/learning-spaces/wonder-room');
    expect(screen.getByRole('link', { name: /Browse Full Furniture Catalogue/i })).toHaveAttribute(
      'href',
      '/furniture'
    );
    expect(screen.getByRole('link', { name: /Get a Free Design Consultation/i })).toHaveAttribute(
      'href',
      expect.stringContaining('/request-quote')
    );

    container.querySelectorAll('img').forEach((img) => {
      expect(img.getAttribute('src') || '').not.toContain('/images/kindergarten/');
    });
    container.querySelectorAll('a').forEach((anchor) => {
      expect(anchor.getAttribute('href') || '').not.toMatch(/\/p\//);
    });
  });

  it('hides unpublished destinations until published and opens DetailDialog for unpublished room previews', async () => {
    const user = userEvent.setup();
    renderHomePage(
      <WondergartenHomePage
        siteContext={TEST_SITE_CONTEXT}
        publishedPaths={new Set(['/', '/design-planning'])}
        pageData={{
          wondergartenHome: {
            hero: {
              secondaryCta: { label: 'Kindergarten Planner', href: '/kindergarten-planner' },
            },
          },
        }}
      />
    );

    expect(screen.queryByRole('link', { name: 'Kindergarten Planner' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Explore Wonder Room' })).not.toBeInTheDocument();

    const storyRoomButton = screen.getByRole('button', { name: /Story Room/i });
    expect(storyRoomButton).toBeInTheDocument();
    await user.click(storyRoomButton);

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('heading', { name: 'Story Room' })).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Close details' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('honours homepage CTA tab preferences', () => {
    renderHomePage(<WondergartenHomePage siteContext={TEST_SITE_CONTEXT} publishedPaths={new Set(['/design-planning'])} pageData={{ wondergartenHome: { hero: {
      primaryCta: { href: '/design-planning', label: 'Open the studio', openInNewTab: true },
      secondaryCta: { href: '/request-quote', label: 'Ask a question', openInNewTab: false },
    } } }} />);
    expect(screen.getByRole('link', { name: 'Open the studio' })).toHaveAttribute('target', '_blank');
    expect(screen.getByRole('link', { name: 'Ask a question' })).not.toHaveAttribute('target');
  });

  it('toggles Before and After transformation view and uses live shared project records when supplied', async () => {
    const user = userEvent.setup();
    renderHomePage(
      <WondergartenHomePage
        siteContext={TEST_SITE_CONTEXT}
        publishedPaths={new Set(['/', '/design-planning'])}
        liveProjects={[
          {
            title: 'Oakwood Early Academy',
            slug: 'oakwood-early-academy',
            category: 'Bengaluru',
            description: 'Turnkey Montessori studio wing',
            images: ['/uploads/oakwood.jpg'],
            href: 'https://schoolmart.in/completed-projects/oakwood-early-academy',
          },
        ]}
      />
    );

    const afterToggle = screen.getByRole('button', { name: 'After' });
    await user.click(afterToggle);
    expect(afterToggle).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByAltText(/Illustrative classroom concept/i)).toBeInTheDocument();

    const liveProjectLink = screen.getByRole('link', { name: /Oakwood Early Academy/i });
    expect(liveProjectLink).not.toHaveAttribute('target');
    expect(liveProjectLink).toHaveAttribute(
      'href',
      'https://schoolmart.in/completed-projects/oakwood-early-academy'
    );

    const projectSection = document.getElementById('projects');
    expect(projectSection).not.toBeNull();
    const projectImages = Array.from(projectSection!.querySelectorAll('.wg-home-project-card img')).map(
      (img) => img.getAttribute('src')
    );
    expect(projectImages).toHaveLength(1);
    expect(new Set(projectImages).size).toBe(1);
  });

  it('respects section visibility toggles from CMS pageData', () => {
    renderHomePage(
      <WondergartenHomePage
        siteContext={TEST_SITE_CONTEXT}
        pageData={{
          wondergartenHome: {
            beforeAfter: { visible: false },
            setupProcess: { visible: false },
          },
        }}
      />
    );

    expect(screen.queryByRole('heading', { name: /From Empty Space to/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /Eight Precision Steps/i })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Why Wondergarten\?/i })).toBeInTheDocument();
  });
});
