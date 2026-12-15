import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CompleteSetupPage } from './CompleteSetupPage';
import { EXAMPLE_SETUP_PACKAGES } from './completeSetupFixtures.test-helper';
import { completeSetupConfig } from './completeSetupConfig';

vi.mock('@/api/client', () => ({
  default: {
    get: vi.fn().mockResolvedValue({ data: { pageData: {}, publishedPaths: [] } }),
  },
}));

function renderWithProviders(ui: ReactNode, initialEntry = '/complete-setup') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[initialEntry]}>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe('CompleteSetupPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders assessment-to-handover stages, before/after showcase, and interactive stage navigation', () => {
    renderWithProviders(<CompleteSetupPage />);

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /From Empty Shell to Launch-Ready Kindergarten/i,
      })
    ).toBeInTheDocument();

    expect(screen.getByText(/Stage 01 of 08/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /01 Site Assessment/i })).toHaveAttribute(
      'aria-pressed',
      'true'
    );

    fireEvent.click(screen.getByRole('button', { name: /08 Final Handover/i }));
    expect(screen.getByText(/Stage 08 of 08/i)).toBeInTheDocument();
    expect(
      screen.getAllByRole('heading', { level: 3, name: 'Final Handover' }).length
    ).toBeGreaterThanOrEqual(1);

    expect(screen.getByRole('heading', { level: 3, name: 'Bare Shell to Wondergarten Studio' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /empty classroom/i })).toBeInTheDocument();
  });

  it('passes /kindergarten-planner?package=<slug> only when planner is published and falls back to consultation otherwise', () => {
    const config = completeSetupConfig({ packagesSection: { packages: EXAMPLE_SETUP_PACKAGES } });

    const { rerender } = renderWithProviders(
      <CompleteSetupPage value={config} publishedPaths={new Set(['/complete-setup'])} />
    );

    const linksWithoutPlanner = screen
      .getAllByRole('link')
      .map((el) => el.getAttribute('href') || '');
    expect(linksWithoutPlanner.some((href) => href.includes('/kindergarten-planner'))).toBe(false);
    expect(linksWithoutPlanner.some((href) => href.includes('/request-quote?'))).toBe(true);

    rerender(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <MemoryRouter initialEntries={['/complete-setup']}>
          <CompleteSetupPage
            value={config}
            publishedPaths={new Set(['/complete-setup', '/kindergarten-planner'])}
          />
        </MemoryRouter>
      </QueryClientProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: /Select Signature Kindergarten Wing/i }));

    const handoffLinks = screen
      .getAllByRole('link')
      .map((el) => el.getAttribute('href') || '');
    expect(handoffLinks).toContain('/kindergarten-planner?package=signature-wing-setup');
    expect(handoffLinks.some((href) => href.includes('/p/'))).toBe(false);
  });

  it('handles incomplete packages, missing photos, and empty state without crashing', () => {
    const base = completeSetupConfig(undefined);
    const configWithIncomplete = {
      ...base,
      transformations: {
        ...base.transformations,
        items: [
          {
            ...base.transformations.items[0],
            beforeImage: '',
            afterImage: '',
          },
        ],
      },
      packagesSection: {
        ...base.packagesSection,
        packages: [
          {
            id: 'pkg-incomplete',
            slug: '',
            badge: 'Draft Tier',
            title: 'Custom Pilot Room',
            tagline: '',
            summary: '',
            recommendedFor: '',
            highlights: [],
            comparisonValues: { 'crit-spatial': 'Basic 2D outline' },
            tone: 'lavender' as const,
            ctaLabel: '',
            visible: true,
          },
          base.packagesSection.packages[0],
        ],
      },
    };

    const { container } = renderWithProviders(
      <CompleteSetupPage
        value={configWithIncomplete}
        publishedPaths={new Set(['/complete-setup', '/kindergarten-planner'])}
      />
    );

    expect(screen.getAllByText('Details incomplete').length).toBeGreaterThan(0);
    expect(screen.getByText(/Planner handoff requires a public package slug/i)).toBeInTheDocument();

    const comparisonTable = screen.getByRole('table', {
      name: /Side-by-Side Scope Comparison/i,
    });
    expect(within(comparisonTable).getAllByText('To be confirmed').length).toBeGreaterThan(0);
    expect(container.querySelectorAll('.wg-before-after img')).toHaveLength(0);
    expect(container.querySelectorAll('.wg-before-after [role="img"]')).toHaveLength(2);

    const badHrefLinks = screen
      .getAllByRole('link')
      .filter((el) => (el.getAttribute('href') || '').includes('package='));
    expect(
      badHrefLinks.every((el) =>
        (el.getAttribute('href') || '').includes('package=foundation-room-setup')
      )
    ).toBe(true);
  });

  it('renders preview notice and pauses outbound navigation when isPreview is true', () => {
    renderWithProviders(
      <CompleteSetupPage
        isPreview
        publishedPaths={new Set(['/complete-setup', '/kindergarten-planner'])}
      />
    );

    expect(screen.getByRole('status')).toHaveTextContent(/Preview mode/i);
    const links = screen.getAllByRole('link').map((el) => el.getAttribute('href') || '');
    expect(links.some((href) => href.includes('/kindergarten-planner'))).toBe(false);
  });
});

it('preserves configured closing action and hides it in preview', () => {
  const value = completeSetupConfig({ closingCta: { primaryCta: { label: 'Custom', href: '/learning-spaces', visible: true }, secondaryCta: { label: 'Hidden', href: '/furniture', visible: false } } });
  const { unmount } = renderWithProviders(<CompleteSetupPage value={value} publishedPaths={new Set(['/learning-spaces', '/furniture'])} />);
  expect(screen.getByRole('link', { name: 'Custom' })).toHaveAttribute('href', '/learning-spaces');
  expect(screen.queryByRole('link', { name: 'Hidden' })).toBeNull();
  unmount();
  renderWithProviders(<CompleteSetupPage value={value} isPreview publishedPaths={new Set(['/learning-spaces'])} />);
  expect(screen.queryByRole('link', { name: 'Custom' })).toBeNull();
});

it('does not send ambiguous package slugs to the planner', () => {
  const pkg = EXAMPLE_SETUP_PACKAGES[0];
  const value = completeSetupConfig({ packagesSection: { packages: [pkg, { ...pkg, id: 'other' }] } });
  const { container } = renderWithProviders(<CompleteSetupPage value={value} publishedPaths={new Set(['/kindergarten-planner'])} />);
  expect(container.querySelector('a[href*="package="]')).toBeNull();
});
