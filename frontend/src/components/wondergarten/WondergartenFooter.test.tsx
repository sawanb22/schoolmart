import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import api from '@/api/client';
import * as brochureModule from '@/lib/brochure-handoff';
import type { SiteContext } from '@/lib/site-routing';
import { WondergartenFooter } from './WondergartenFooter';

const wgProdSiteContext: SiteContext = {
  site: 'wondergarten',
  mainOrigin: 'https://schoolmart.in',
  basename: '',
};

const wgLocalSiteContext: SiteContext = {
  site: 'wondergarten',
  mainOrigin: 'http://localhost:5173',
  basename: '',
};

function renderWithRouter(ui: ReactElement, initialEntries = ['/design-planning']) {
  return render(<MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>);
}

afterEach(() => {
  window.history.replaceState({}, '', '/');
  vi.restoreAllMocks();
});

describe('WondergartenFooter', () => {
  it('renders inside a contentinfo footer landmark on navy surface and makes no duplicate navigation API calls', () => {
    const getSpy = vi.spyOn(api, 'get');
    const { container } = renderWithRouter(
      <div className="wg-shell" data-site="wondergarten">
        <WondergartenFooter
          pageData={{
            wondergartenHeader: {
              brandTitle: 'Wonder Studio',
            },
          }}
          publishedPaths={new Set(['/', '/design-planning'])}
          siteContext={wgProdSiteContext}
        />
      </div>
    );

    const footer = screen.getByRole('contentinfo');
    expect(footer).toHaveAttribute('data-wg-footer', 'true');
    expect(footer).toHaveClass('wg-surface--navy', 'wg-footer');
    expect(getSpy).not.toHaveBeenCalled();

    expect(screen.getByRole('link', { name: 'Wonder Studio footer home' })).toHaveAttribute(
      'href',
      '/'
    );
    expect(screen.getByRole('link', { name: 'Visit Schoolmart.in' })).toHaveAttribute(
      'href',
      'https://schoolmart.in/'
    );
    expect(screen.getByRole('navigation', { name: 'Footer' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Legal' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Design & Planning' })).toBeInTheDocument();

    // Every interactive link has a non-empty accessible name
    const links = Array.from(container.querySelectorAll('footer a'));
    expect(links.length).toBeGreaterThan(5);
    for (const link of links) {
      const name = (link.getAttribute('aria-label') || link.textContent || '').trim();
      expect(name.length).toBeGreaterThan(0);
    }
  });

  it('gracefully handles missing or empty footer groups without rendering empty navigation regions', () => {
    renderWithRouter(
      <div className="wg-shell" data-site="wondergarten">
        <WondergartenFooter
          pageData={{
            wondergartenFooter: {
              contacts: [
                {
                  id: 'mail',
                  label: 'Email',
                  value: 'earlyyears@schoolmart.in',
                  href: 'mailto:earlyyears@schoolmart.in',
                },
                {
                  id: 'studio',
                  label: 'Design Desk',
                  value: 'Bengaluru Studio, Mon–Sat',
                },
              ],
              schoolmartReturnLink: { label: 'Schoolmart Portal', href: '/' },
              legalLinks: [{ label: 'Privacy Policy', href: '/privacy-policy' }],
            },
          }}
          publishedPaths={new Set(['/'])}
          siteContext={wgLocalSiteContext}
        />
      </div>
    );

    expect(screen.queryByRole('navigation', { name: 'Footer' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Schoolmart Portal' })).toHaveAttribute(
      'href',
      'http://localhost:5173/'
    );
    expect(screen.getByRole('link', { name: 'earlyyears@schoolmart.in' })).toHaveAttribute(
      'href',
      'mailto:earlyyears@schoolmart.in'
    );
    expect(screen.getByText('Bengaluru Studio, Mon–Sat')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute(
      'href',
      'http://localhost:5173/privacy-policy'
    );
  });

  it('routes /login, protected brochures via brochureHandoffUrl, legal pages, and enquiry attribution onto mainOrigin', () => {
    window.history.replaceState({}, '', '/learning-spaces/wonder-room');
    const handoffSpy = vi.spyOn(brochureModule, 'brochureHandoffUrl');

    renderWithRouter(
      <div className="wg-shell" data-site="wondergarten">
        <WondergartenFooter
          pageData={{
            wondergartenFooter: {
              groups: [
                {
                  id: 'portal',
                  label: 'Portal & Brochures',
                  items: [
                    { label: 'School Login', href: '/login' },
                    { label: 'Early Learning Brochure', href: '/catalogues?brochure=early-learning' },
                    { label: 'Book a Visit', href: '/contact-us' },
                  ],
                },
              ],
              contacts: [],
              schoolmartReturnLink: { label: 'Return to Schoolmart', href: 'https://schoolmart.in/' },
              legalLinks: [{ label: 'Terms of Use', href: '/terms-of-use' }],
            },
          }}
          publishedPaths={new Set(['/', '/learning-spaces/wonder-room'])}
          siteContext={wgLocalSiteContext}
        />
      </div>,
      ['/learning-spaces/wonder-room']
    );

    expect(screen.getByRole('link', { name: 'School Login' })).toHaveAttribute(
      'href',
      'http://localhost:5173/login'
    );
    expect(handoffSpy).toHaveBeenCalledWith('early-learning');
    expect(screen.getByRole('link', { name: 'Early Learning Brochure' })).toHaveAttribute(
      'href',
      'http://localhost:5173/catalogues?brochure=early-learning'
    );
    expect(screen.getByRole('link', { name: 'Return to Schoolmart' })).toHaveAttribute(
      'href',
      'http://localhost:5173/'
    );
    expect(screen.getByRole('link', { name: 'Terms of Use' })).toHaveAttribute(
      'href',
      'http://localhost:5173/terms-of-use'
    );

    const footerNav = screen.getByRole('navigation', { name: 'Footer' });
    expect(within(footerNav).getByRole('link', { name: 'Book a Visit' })).toHaveAttribute(
      'href',
      'http://localhost:5173/contact-us'
    );
  });

  it('reuses custom brand logo and falls back cleanly on image error without crashing routerless renders', () => {
    const { container } = render(
      <div className="wg-shell" data-site="wondergarten">
        <WondergartenFooter
          pageData={{
            wondergartenHeader: {
              brandTitle: 'Wonder Kids',
              brandLogo: { src: '/images/custom-logo.png', alt: 'Wonder Kids mark' },
            },
          }}
          publishedPaths={new Set(['/', '/design-planning'])}
          siteContext={{
            site: 'wondergarten',
            mainOrigin: 'https://schoolmart-preview.vercel.app',
            basename: '/preview/wondergarten',
          }}
        />
      </div>
    );

    const logo = screen.getByRole('img', { name: 'Wonder Kids mark' });
    expect(logo).toHaveClass('wg-footer-brand-logo');
    fireEvent.error(logo);

    expect(container.querySelector('.wg-footer-brand-mark')).toBeInTheDocument();
    expect(screen.getByText('Wonder Kids')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Design & Planning' })).toHaveAttribute(
      'href',
      '/preview/wondergarten/design-planning'
    );
  });
});
