import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import MainHeader from '../header';

let mockLogo = '';
let mockNavContent: unknown = undefined;

vi.mock('@/contexts/SiteContentContext', () => ({
  useSiteContent: () => ({
    content: { home_hero: { headerLogo: mockLogo }, header_navigation: mockNavContent },
    loading: false,
  }),
}));

vi.mock('@/lib/auth-session', () => ({
  isAdminSession: () => false,
}));

afterEach(() => {
  mockLogo = '';
  mockNavContent = undefined;
  vi.unstubAllGlobals();
});

describe('MainHeader', () => {
  it('uses the CMS logo and restores the bundled logo if the image fails', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    mockLogo = '/images/custom-logo.png';
    render(<MemoryRouter><MainHeader /></MemoryRouter>);
    const logo = screen.getByAltText('SchoolMart');
    expect(logo).toHaveAttribute('src', mockLogo);
    fireEvent.error(logo);
    expect(logo).toHaveAttribute('src', '/logo.png');
  });

  it('renders responsive enlarged SchoolMart logo and default desktop/mobile navigation', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    render(
      <MemoryRouter initialEntries={['/']}>
        <MainHeader />
      </MemoryRouter>
    );

    const logo = screen.getByAltText('SchoolMart');
    expect(logo).toHaveAttribute('src', '/logo.png');
    expect(logo.parentElement?.className).toContain('h-12');
    expect(logo.parentElement?.className).toContain('md:h-[60px]');
    expect(logo.parentElement?.className).toContain('lg:h-[64px]');

    expect(screen.getByRole('navigation', { name: 'Primary navigation' })).toBeInTheDocument();
    const toggle = screen.getByRole('button', { name: 'Toggle menu' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('navigation', { name: 'Mobile navigation' })).toBeInTheDocument();
  });

  it('respects CMS-configured header_navigation items', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    mockNavContent = [
      { label: 'Custom Home', href: '/' },
      { label: 'Catalogues', href: '/catalogues' },
    ];
    render(
      <MemoryRouter initialEntries={['/catalogues']}>
        <MainHeader />
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: 'Custom Home' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Catalogues' })).toHaveAttribute('href', '/catalogues');
    expect(screen.queryByRole('link', { name: 'GUIDES' })).not.toBeInTheDocument();
  });
});
