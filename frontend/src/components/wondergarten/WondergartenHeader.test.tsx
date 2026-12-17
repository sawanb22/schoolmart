import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { resolveMediaUrl } from '@/lib/media-url';
import { resolveSite, type SiteContext } from '@/lib/site-routing';
import { WondergartenShell } from './WondergartenLayout';
import { WondergartenHeader } from './WondergartenHeader';

function LocationReadout() {
  const location = useLocation();
  return (
    <>
      <div data-testid="router-location">{`${location.pathname}${location.search}${location.hash}`}</div>
      <div data-testid="router-state">{JSON.stringify(location.state ?? null)}</div>
    </>
  );
}

function renderHeader(
  ui: ReactElement,
  {
    initialEntries = ['/'],
    basename,
  }: { initialEntries?: string[]; basename?: string } = {}
) {
  const wrap = (node: ReactElement) => (
    <MemoryRouter initialEntries={initialEntries} basename={basename}>
      <WondergartenShell>
        {node}
        <Routes>
          <Route path="*" element={<LocationReadout />} />
        </Routes>
      </WondergartenShell>
    </MemoryRouter>
  );
  const result = render(wrap(ui));
  return {
    ...result,
    rerenderHeader: (nextUi: ReactElement) => result.rerender(wrap(nextUi)),
  };
}

function dispatchPointer(el: Element, eventName: 'pointerover' | 'pointerout', pointerType: string) {
  const evt = new MouseEvent(eventName, { bubbles: true, cancelable: true });
  Object.defineProperty(evt, 'pointerType', { value: pointerType });
  fireEvent(el, evt);
}

function setHoverMatchMedia(matchesHover: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: query.includes('hover: hover') ? matchesHover : false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}

describe('WondergartenHeader', () => {
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    setHoverMatchMedia(false);
  });

  afterEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: originalMatchMedia,
    });
    vi.restoreAllMocks();
  });

  it('renders semantic landmarks, wireframe nav groups, search, CTA, and zero app-menu ARIA or <details>', () => {
    const siteContext = resolveSite('wondergarten.localhost', 'http:', '5173', '/');
    const { container } = renderHeader(<WondergartenHeader siteContext={siteContext} />);

    const header = container.querySelector('header.wg-header[data-wg-header]');
    expect(header).toBeInTheDocument();
    expect(header?.closest('.wg-shell')).toBeInTheDocument();
    expect(header?.querySelector('.wg-header-bar > .wg-container')).toBeInTheDocument();

    const nav = screen.getByRole('navigation', { name: 'Primary' });
    expect(nav).toHaveAttribute('aria-label', 'Primary');
    expect(nav.getAttribute('aria-label')?.toLowerCase()).not.toContain('navigation');

    expect(header?.querySelector('[role="menubar"]')).toBeNull();
    expect(header?.querySelector('[role="menu"]')).toBeNull();
    expect(header?.querySelector('[role="menuitem"]')).toBeNull();
    expect(header?.querySelector('[aria-haspopup="menu"]')).toBeNull();
    expect(header?.querySelector('details, summary')).toBeNull();

    const logoLink = screen.getByRole('link', { name: 'Wondergarten home' });
    expect(logoLink).toHaveAttribute('href', '/');
    expect(logoLink).toHaveAttribute('aria-current', 'page');
    const cloverSvg = logoLink.querySelector('svg');
    expect(cloverSvg).toBeInTheDocument();
    expect(cloverSvg).toHaveAttribute('aria-hidden', 'true');

    for (const groupName of ['Design & Planning', 'Learning Spaces', 'Furniture', 'More']) {
      const trigger = screen.getByRole('button', { name: groupName });
      expect(trigger).toHaveAttribute('type', 'button');
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      const panelId = trigger.getAttribute('aria-controls');
      expect(panelId).toBeTruthy();
      const nextEl = trigger.nextElementSibling as HTMLElement | null;
      expect(nextEl).toBeTruthy();
      expect(nextEl?.id).toBe(panelId);
      expect(nextEl?.hasAttribute('hidden')).toBe(true);
      expect(nextEl).not.toHaveAttribute('aria-labelledby');
    }

    expect(screen.getByRole('button', { name: 'Search' })).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('link', { name: 'Get a Quote' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open menu' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('resolves destinations across wondergarten.localhost, wondergarten.schoolmart.in, /preview/wondergarten, and main origin without opening shared links in a new tab', async () => {
    const user = userEvent.setup();

    const localWgCtx = resolveSite('wondergarten.localhost', 'http:', '5173', '/design-planning');
    const { rerenderHeader } = renderHeader(<WondergartenHeader siteContext={localWgCtx} />, {
      initialEntries: ['/design-planning'],
    });

    expect(screen.getByRole('link', { name: 'A Schoolmart brand' })).toHaveAttribute('href', 'http://localhost:5173/');
    const quoteLocal = screen.getByRole('link', { name: 'Get a Quote' });
    expect(quoteLocal).toHaveAttribute('href', 'http://localhost:5173/request-quote');
    expect(quoteLocal).not.toHaveAttribute('target', '_blank');

    await user.click(screen.getByRole('button', { name: 'Design & Planning' }));
    const designOverview = screen.getByRole('link', { name: /Design & Planning overview/i });
    expect(designOverview).toHaveAttribute('href', '/design-planning');
    expect(designOverview).toHaveAttribute('aria-current', 'page');
    expect(designOverview).not.toHaveAttribute('target', '_blank');

    const prodWgCtx = resolveSite('wondergarten.schoolmart.in', 'https:', '', '/');
    rerenderHeader(<WondergartenHeader siteContext={prodWgCtx} />);
    expect(screen.getByRole('link', { name: 'A Schoolmart brand' })).toHaveAttribute('href', 'https://schoolmart.in/');
    const quoteProd = screen.getByRole('link', { name: 'Get a Quote' });
    expect(quoteProd).toHaveAttribute('href', 'https://schoolmart.in/request-quote');
    expect(quoteProd).not.toHaveAttribute('target', '_blank');

    await user.click(screen.getByRole('button', { name: 'Furniture' }));
    const tablesLink = screen.getByRole('link', { name: /Tables & Chairs/i });
    expect(tablesLink).toHaveAttribute(
      'href',
      '/furniture?category=kindergarten-tables-chairs'
    );
    expect(tablesLink).not.toHaveAttribute('target', '_blank');

    const previewCtx = resolveSite(
      'schoolmart-demo.vercel.app',
      'https:',
      '',
      '/preview/wondergarten/design-planning'
    );
    rerenderHeader(<WondergartenHeader siteContext={previewCtx} />);
    const quotePreview = screen.getByRole('link', { name: 'Get a Quote' });
    expect(quotePreview).toHaveAttribute('href', 'https://schoolmart-demo.vercel.app/request-quote');
    expect(quotePreview).not.toHaveAttribute('target', '_blank');

    await user.click(screen.getByRole('button', { name: 'Learning Spaces' }));
    const wonderRoomLink = screen.getByRole('link', { name: /Wonder Room/i });
    expect(wonderRoomLink).toHaveAttribute('href', '/learning-spaces/wonder-room');

    const mainCtx: SiteContext = resolveSite('localhost', 'http:', '5173', '/');
    rerenderHeader(<WondergartenHeader siteContext={mainCtx} />);
    const mainLogo = screen.getByRole('link', { name: 'Wondergarten home' });
    expect(mainLogo).toHaveAttribute('href', 'http://wondergarten.localhost:5173/');
    expect(mainLogo).not.toHaveAttribute('aria-current', 'page');
  });

  it('applies CMS overrides, falls back on broken logo media, strips /p/ and unpublished routes, and renders zero-item groups as direct links', async () => {
    const user = userEvent.setup();
    const wgCtx = resolveSite('wondergarten.localhost', 'http:', '5173', '/design-planning');
    const publishedPaths = new Set(['/design-planning', '/furniture']);

    renderHeader(
      <WondergartenHeader
        siteContext={wgCtx}
        publishedPaths={publishedPaths}
        pageData={{
          wondergartenHeader: {
            brandTitle: 'Wonder Studio',
            brandLogo: { src: '/uploads/broken-logo.svg', alt: 'Wonder Studio Logo' },
            cta: { label: 'Book Visit', href: '/contact-us', visible: true },
            primaryItems: [
              {
                id: 'direct-design',
                label: 'Design Studio',
                href: '/design-planning',
                items: [{ label: 'Draft Room', href: '/learning-spaces/draft-room' }],
              },
              {
                id: 'draft-only',
                label: 'Hidden Drafts',
                href: '/learning-spaces/wonder-room',
                items: [{ label: 'Old Legacy', href: '/p/legacy-page' }],
              },
              {
                id: 'shared-mix',
                label: 'Resources & Store',
                items: [
                  { label: 'Furniture Store', href: '/furniture' },
                  { label: 'Legacy Item', href: '/p/old-item' },
                  { label: 'XSS Item', href: 'javascript:alert(1)' },
                  { label: 'Hidden Item', href: '/catalogues', visible: false },
                  { label: 'External Partner', href: 'https://partner.example.org/guide' },
                ],
              },
            ],
          },
        }}
      />,
      { initialEntries: ['/design-planning'] }
    );

    const logoLink = screen.getByRole('link', { name: 'Wonder Studio home' });
    const img = logoLink.querySelector('img') as HTMLImageElement | null;
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute('src', resolveMediaUrl('/uploads/broken-logo.svg'));
    fireEvent.error(img!);
    expect(logoLink.querySelector('svg')).toBeInTheDocument();
    expect(logoLink).toHaveTextContent('Wonder Studio');

    // Direct group link when all sub-items were unpublished
    const directDesignLink = screen.getByRole('link', { name: 'Design Studio' });
    expect(directDesignLink).toHaveAttribute('href', '/design-planning');
    expect(directDesignLink).toHaveAttribute('aria-current', 'page');

    // Group with only unpublished/legacy destinations is omitted
    expect(screen.queryByRole('button', { name: 'Hidden Drafts' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Hidden Drafts' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Resources & Store' }));
    expect(screen.getByRole('link', { name: 'Furniture Store' })).toHaveAttribute(
      'href',
      '/furniture'
    );
    const partnerLink = screen.getByRole('link', { name: 'External Partner' });
    expect(partnerLink).toHaveAttribute('target', '_blank');
    expect(partnerLink.getAttribute('rel')).toContain('noopener');
    expect(screen.queryByText('Legacy Item')).not.toBeInTheDocument();
    expect(screen.queryByText('XSS Item')).not.toBeInTheDocument();
    expect(screen.queryByText('Hidden Item')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Book Visit' })).toHaveAttribute(
      'href',
      'http://localhost:5173/contact-us'
    );
  });

  it('supports keyboard Tab order, Escape focus restoration from mega menu, outside click close, and blur close', async () => {
    const user = userEvent.setup();
    const wgCtx = resolveSite('wondergarten.localhost', 'http:', '5173', '/');

    renderHeader(
      <>
        <WondergartenHeader siteContext={wgCtx} />
        <main>
          <button type="button">Outside Target</button>
        </main>
      </>
    );

    const designTrigger = screen.getByRole('button', { name: 'Design & Planning' });
    designTrigger.focus();
    await user.keyboard('{Enter}');
    expect(designTrigger).toHaveAttribute('aria-expanded', 'true');

    const panel = document.getElementById(designTrigger.getAttribute('aria-controls')!)!;
    expect(panel.hasAttribute('hidden')).toBe(false);

    // Tab into panel link then press Escape -> closes panel and focuses trigger button
    await user.tab();
    expect(panel.contains(document.activeElement)).toBe(true);
    await user.keyboard('{Escape}');
    expect(designTrigger).toHaveAttribute('aria-expanded', 'false');
    expect(panel.hasAttribute('hidden')).toBe(true);
    expect(document.activeElement).toBe(designTrigger);

    await user.keyboard('{ArrowDown}');
    await waitFor(() => expect(panel.querySelector('a[href]')).toHaveFocus());
    await user.keyboard('{Escape}');
    expect(designTrigger).toHaveFocus();

    // Re-open, then move focus outside <li> -> closes panel
    await user.keyboard(' ');
    expect(designTrigger).toHaveAttribute('aria-expanded', 'true');
    const learningSpacesTrigger = screen.getByRole('button', { name: 'Learning Spaces' });
    fireEvent.blur(designTrigger.closest('li')!, { relatedTarget: learningSpacesTrigger });
    expect(designTrigger).toHaveAttribute('aria-expanded', 'false');

    // Re-open, then click outside <header> -> closes panel
    await user.click(designTrigger);
    expect(designTrigger).toHaveAttribute('aria-expanded', 'true');
    await user.click(screen.getByRole('button', { name: 'Outside Target' }));
    expect(designTrigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('gates hover preview behind (hover: hover) non-touch pointers and does not close on touch pointer interactions', async () => {
    const wgCtx = resolveSite('wondergarten.localhost', 'http:', '5173', '/');

    // Desktop hover-capable pointer
    setHoverMatchMedia(true);
    const { unmount } = renderHeader(<WondergartenHeader siteContext={wgCtx} />);

    const designTrigger = screen.getByRole('button', { name: 'Design & Planning' });
    const designItem = designTrigger.closest('li')!;

    // Touch pointerenter does NOT open hover preview
    dispatchPointer(designItem, 'pointerover', 'touch');
    expect(designTrigger).toHaveAttribute('aria-expanded', 'false');

    // Mouse pointerenter opens hover preview; pointerleave closes it
    dispatchPointer(designItem, 'pointerover', 'mouse');
    expect(designTrigger).toHaveAttribute('aria-expanded', 'true');
    dispatchPointer(designItem, 'pointerout', 'mouse');
    expect(designTrigger).toHaveAttribute('aria-expanded', 'false');

    // Clicking while hover-previewed pins open so pointerleave does not close it
    dispatchPointer(designItem, 'pointerover', 'mouse');
    expect(designTrigger).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(designTrigger);
    expect(designTrigger).toHaveAttribute('aria-expanded', 'true');
    dispatchPointer(designItem, 'pointerout', 'mouse');
    expect(designTrigger).toHaveAttribute('aria-expanded', 'true');

    // Second click closes pinned menu
    fireEvent.click(designTrigger);
    expect(designTrigger).toHaveAttribute('aria-expanded', 'false');
    unmount();

    // Non-hover touch device
    setHoverMatchMedia(false);
    renderHeader(<WondergartenHeader siteContext={wgCtx} />);
    const spacesTrigger = screen.getByRole('button', { name: 'Learning Spaces' });
    const spacesItem = spacesTrigger.closest('li')!;
    dispatchPointer(spacesItem, 'pointerover', 'mouse');
    expect(spacesTrigger).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(spacesTrigger);
    expect(spacesTrigger).toHaveAttribute('aria-expanded', 'true');
    dispatchPointer(spacesItem, 'pointerout', 'touch');
    expect(spacesTrigger).toHaveAttribute('aria-expanded', 'true');
  });

  it('expands <search>, filters live suggestions, restores focus on Escape, and submits query via onSearchSubmit or router/location', async () => {
    const user = userEvent.setup();
    const onSearchSubmit = vi.fn();
    const wgCtx = resolveSite('wondergarten.localhost', 'http:', '5173', '/');

    const { rerenderHeader } = renderHeader(
      <WondergartenHeader siteContext={wgCtx} onSearchSubmit={onSearchSubmit} />
    );

    const searchToggle = screen.getByRole('button', { name: 'Search' });
    const searchRegion = searchToggle.closest('search');
    expect(searchRegion).toBeInTheDocument();
    expect(searchRegion).toHaveAttribute('aria-label', 'Search site');

    await user.click(searchToggle);
    expect(searchToggle).toHaveAttribute('aria-expanded', 'true');

    const searchInput = screen.getByRole('searchbox', { name: /Search Wondergarten/i });
    expect(document.activeElement).toBe(searchInput);

    await user.type(searchInput, 'wonder');
    expect(screen.getByRole('link', { name: /Wonder Room/i })).toBeInTheDocument();

    // Escape inside search closes panel and focuses toggle
    await user.keyboard('{Escape}');
    expect(searchToggle).toHaveAttribute('aria-expanded', 'false');
    expect(document.activeElement).toBe(searchToggle);

    await user.click(searchToggle);
    const blurInput = screen.getByRole('searchbox', { name: /Search Wondergarten/i });
    fireEvent.blur(blurInput, { relatedTarget: null });
    expect(searchToggle).toHaveAttribute('aria-expanded', 'false');

    // Re-open and submit query
    await user.click(searchToggle);
    const reopenedInput = screen.getByRole('searchbox', { name: /Search Wondergarten/i });
    await user.clear(reopenedInput);
    await user.type(reopenedInput, 'birch chair');
    await user.keyboard('{Enter}');

    expect(onSearchSubmit).toHaveBeenCalledWith(
      'birch chair',
      '/find-solutions'
    );
    expect(searchToggle).toHaveAttribute('aria-expanded', 'false');

    // Without onSearchSubmit and with a Wondergarten route target, uses React Router navigate
    rerenderHeader(
      <WondergartenHeader
        siteContext={wgCtx}
        pageData={{
          wondergartenHeader: {
            searchTargetPath: '/design-planning?tab=catalogue',
            searchPlaceholder: 'Search planning...',
            cta: { label: 'Get a Quote', href: '/request-quote', visible: true },
          },
        }}
      />
    );
    await user.click(screen.getByRole('button', { name: 'Search' }));
    const customInput = screen.getByPlaceholderText('Search planning...');
    await user.clear(customInput);
    await user.type(customInput, 'sensory pod');
    await user.click(screen.getByRole('button', { name: 'Go' }));
    expect(screen.getByTestId('router-location')).toHaveTextContent('/design-planning?tab=catalogue');
    expect(JSON.parse(screen.getByTestId('router-state').textContent || '{}')).toEqual({
      finderInitialSearch: { query: 'sensory pod' },
    });

    // Without onSearchSubmit, default /find-solutions stays inside Wondergarten React Router
    rerenderHeader(<WondergartenHeader siteContext={wgCtx} />);
    await user.click(screen.getByRole('button', { name: 'Search' }));
    const wgSearchInput = screen.getByPlaceholderText('Search spaces, furniture, planning...');
    await user.clear(wgSearchInput);
    await user.type(wgSearchInput, 'wooden table');
    await user.click(screen.getByRole('button', { name: 'Go' }));
    expect(screen.getByTestId('router-location')).toHaveTextContent('/find-solutions');
    expect(screen.getByTestId('router-location')).not.toHaveTextContent('wooden');
    expect(JSON.parse(screen.getByTestId('router-state').textContent || '{}')).toEqual({
      finderInitialSearch: { query: 'wooden table' },
    });

    // Without onSearchSubmit and with a shared anchor target (/catalogues), invokes location.assign
    const assignMock = vi.fn();
    const originalLocation = window.location;
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...originalLocation, assign: assignMock },
    });
    try {
      rerenderHeader(
        <WondergartenHeader
          siteContext={wgCtx}
          pageData={{
            wondergartenHeader: {
              searchTargetPath: '/catalogues',
              searchPlaceholder: 'Search catalogues...',
              cta: { label: 'Get a Quote', href: '/request-quote', visible: true },
            },
          }}
        />
      );
      await user.click(screen.getByRole('button', { name: 'Search' }));
      const anchorInput = screen.getByPlaceholderText('Search catalogues...');
      await user.clear(anchorInput);
      await user.type(anchorInput, 'wooden table');
      await user.click(screen.getByRole('button', { name: 'Go' }));
      expect(assignMock).toHaveBeenCalledWith('http://localhost:5173/catalogues');
    } finally {
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: originalLocation,
      });
    }
  });

  it('opens modal <dialog> mobile drawer safely in jsdom and with showModal(), toggles accordions, and returns focus on Escape/close/backdrop', async () => {
    const user = userEvent.setup();
    const wgCtx = resolveSite('wondergarten.localhost', 'http:', '5173', '/');

    const { container } = renderHeader(<WondergartenHeader siteContext={wgCtx} />);

    const dialog = container.querySelector('dialog.wg-nav-drawer') as HTMLDialogElement;
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveAttribute('aria-label', 'Site menu');
    expect(dialog.closest('header')).toBeInTheDocument();
    expect(dialog.closest('.wg-shell')).toBeInTheDocument();

    const showModalSpy = vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    });
    const closeSpy = vi.fn(function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    });
    Object.defineProperty(dialog, 'showModal', { value: showModalSpy, configurable: true });
    Object.defineProperty(dialog, 'close', { value: closeSpy, configurable: true });

    const openBtn = screen.getByRole('button', { name: 'Open menu' });
    await user.click(openBtn);

    expect(showModalSpy).toHaveBeenCalledTimes(1);
    expect(openBtn).toHaveAttribute('aria-expanded', 'true');
    const closeBtn = within(dialog).getByRole('button', { name: 'Close menu' });
    expect(document.activeElement).toBe(closeBtn);
    expect(dialog.querySelector('details, summary')).toBeNull();

    // Expand accordion group inside mobile drawer
    const spacesAccordion = within(dialog).getByRole('button', { name: 'Learning Spaces' });
    expect(spacesAccordion).toHaveAttribute('aria-expanded', 'false');
    await user.click(spacesAccordion);
    expect(spacesAccordion).toHaveAttribute('aria-expanded', 'true');
    expect(within(dialog).getByRole('link', { name: /Wonder Room/i })).toBeInTheDocument();
    expect(within(dialog).getByRole('link', { name: 'Get a Quote' })).toBeInTheDocument();

    // Cancel event (Escape) closes drawer cleanly and restores focus to Open menu
    fireEvent(dialog, new Event('cancel', { cancelable: true }));
    await waitFor(() => {
      expect(openBtn).toHaveAttribute('aria-expanded', 'false');
    });
    expect(closeSpy).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(openBtn);

    // Re-open and dismiss via backdrop click outside sheet
    await user.click(openBtn);
    expect(openBtn).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(dialog);
    await waitFor(() => {
      expect(openBtn).toHaveAttribute('aria-expanded', 'false');
    });
    expect(document.activeElement).toBe(openBtn);

    // Also works when HTMLDialogElement lacks showModal/close completely (raw jsdom)
    Reflect.deleteProperty(dialog, 'showModal');
    Reflect.deleteProperty(dialog, 'close');
    await user.click(openBtn);
    expect(dialog).toHaveAttribute('open');
    await user.click(within(dialog).getByRole('button', { name: 'Close menu' }));
    await waitFor(() => {
      expect(dialog).not.toHaveAttribute('open');
    });
    expect(document.activeElement).toBe(openBtn);
  });

  it('renders >120-character brand, group, and sub-link titles without truncation or crash', async () => {
    const user = userEvent.setup();
    const longTitle =
      'EarlyChildhoodSpatialArchitectureBiophilicSensoryPlayEnvironmentsAndCustomBirchwoodClassroomSolutionsStudioForPreschoolsAndKindergartens';
    expect(longTitle.length).toBeGreaterThan(120);

    const wgCtx = resolveSite('wondergarten.localhost', 'http:', '5173', '/');
    renderHeader(
      <WondergartenHeader
        siteContext={wgCtx}
        pageData={{
          wondergartenHeader: {
            brandTitle: longTitle,
            primaryItems: [
              {
                id: 'long-group',
                label: longTitle,
                href: '/design-planning',
                description: longTitle,
                items: [{ label: longTitle, href: '/design-planning#zones', description: longTitle }],
              },
            ],
            cta: { label: 'Get a Quote', href: '/request-quote', visible: true },
          },
        }}
      />
    );

    expect(screen.getByRole('link', { name: `${longTitle} home` })).toHaveTextContent(longTitle);
    const longTrigger = screen.getByRole('button', { name: longTitle });
    await user.click(longTrigger);
    const matchingLinks = screen.getAllByRole('link', { name: new RegExp(longTitle) });
    expect(matchingLinks.length).toBe(3);
    expect(matchingLinks[1]).toHaveTextContent(`${longTitle} overview`);
    expect(matchingLinks[2]).toHaveTextContent(longTitle);
  });

  it('hides search & CTA when disabled, merges WG-03 wondergartenNavigation, closes overlays on link click, and renders safely without Router', async () => {
    const user = userEvent.setup();
    const wgCtx = resolveSite('wondergarten.localhost', 'http:', '5173', '/');

    const { unmount } = renderHeader(
      <WondergartenHeader
        siteContext={wgCtx}
        pageData={{
          wondergartenHeader: {
            searchEnabled: false,
            cta: { label: 'Get a Quote', href: '/request-quote', visible: false },
          },
          wondergartenNavigation: [{ label: 'Open House Day', href: '/open-house' }],
        }}
      />
    );

    expect(screen.queryByRole('button', { name: 'Search' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Get a Quote' })).not.toBeInTheDocument();

    const moreTrigger = screen.getByRole('button', { name: 'More' });
    await user.click(moreTrigger);
    const openHouseLink = screen.getByRole('link', { name: 'Open House Day' });
    expect(openHouseLink).toHaveAttribute('href', '/open-house');

    // Clicking a mega menu link closes the mega menu
    await user.click(openHouseLink);
    expect(moreTrigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByTestId('router-location')).toHaveTextContent('/open-house');

    // Mobile drawer search + accordion link click closes drawer
    const openMenuBtn = screen.getByRole('button', { name: 'Open menu' });
    await user.click(openMenuBtn);
    const dialog = screen.getByRole('dialog', { name: 'Site menu' });
    const moreAccordion = within(dialog).getByRole('button', { name: 'More' });
    await user.click(moreAccordion);
    await user.click(within(dialog).getByRole('link', { name: 'About Us' }));
    await waitFor(() => {
      expect(openMenuBtn).toHaveAttribute('aria-expanded', 'false');
    });
    expect(screen.getByTestId('router-location')).toHaveTextContent('/about-us');

    unmount();

    // Standalone render without MemoryRouter must not crash and prefixes preview basename cleanly
    const { unmount: unmountRouterless } = render(
      <WondergartenShell>
        <WondergartenHeader siteContext={wgCtx} />
      </WondergartenShell>
    );
    expect(screen.getByRole('link', { name: 'Wondergarten home' })).toHaveAttribute('href', '/');
    unmountRouterless();

    const previewCtx = resolveSite(
      'schoolmart-demo.vercel.app',
      'https:',
      '',
      '/preview/wondergarten/design-planning'
    );
    render(
      <WondergartenShell>
        <WondergartenHeader siteContext={previewCtx} />
      </WondergartenShell>
    );
    expect(screen.getByRole('link', { name: 'Wondergarten home' })).toHaveAttribute(
      'href',
      '/preview/wondergarten/'
    );
    await user.click(screen.getByRole('button', { name: 'Learning Spaces' }));
    expect(screen.getByRole('link', { name: /Wonder Room/i })).toHaveAttribute(
      'href',
      '/preview/wondergarten/learning-spaces/wonder-room'
    );
    expect(screen.getByRole('link', { name: 'Get a Quote' })).toHaveAttribute(
      'href',
      'https://schoolmart-demo.vercel.app/request-quote'
    );
  });

  it('prefixes <Link> hrefs in MemoryRouter basename="/preview/wondergarten" while escaping basename for Get a Quote', async () => {
    const user = userEvent.setup();
    const previewCtx = resolveSite(
      'schoolmart-demo.vercel.app',
      'https:',
      '',
      '/preview/wondergarten/design-planning'
    );

    renderHeader(<WondergartenHeader siteContext={previewCtx} />, {
      initialEntries: ['/preview/wondergarten/design-planning'],
      basename: '/preview/wondergarten',
    });

    const homeLink = screen.getByRole('link', { name: 'Wondergarten home' });
    expect(homeLink).toHaveAttribute('href', '/preview/wondergarten');

    await user.click(screen.getByRole('button', { name: 'Learning Spaces' }));
    expect(screen.getByRole('link', { name: /Wonder Room/i })).toHaveAttribute(
      'href',
      '/preview/wondergarten/learning-spaces/wonder-room'
    );
    expect(screen.getByRole('link', { name: 'Get a Quote' })).toHaveAttribute(
      'href',
      'https://schoolmart-demo.vercel.app/request-quote'
    );
  });

  it('keeps drawer open when dragging pointer from inside sheet to <dialog>, auto-closes at >=1024px without focusing hidden button, and blocks external searchTargetPath redirect', async () => {
    const user = userEvent.setup();
    const onSearchSubmit = vi.fn();
    const listeners = new Set<(e: MediaQueryListEvent) => void>();
    let desktopMatches = false;

    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: (query: string) => ({
        matches: query.includes('min-width: 1024px') ? desktopMatches : false,
        media: query,
        onchange: null,
        addListener: (cb: (e: MediaQueryListEvent) => void) => listeners.add(cb),
        removeListener: (cb: (e: MediaQueryListEvent) => void) => listeners.delete(cb),
        addEventListener: (_type: string, cb: (e: MediaQueryListEvent) => void) => listeners.add(cb),
        removeEventListener: (_type: string, cb: (e: MediaQueryListEvent) => void) =>
          listeners.delete(cb),
        dispatchEvent: () => false,
      }),
    });

    const wgCtx = resolveSite('wondergarten.localhost', 'http:', '5173', '/');
    const { container } = renderHeader(
      <WondergartenHeader
        siteContext={wgCtx}
        onSearchSubmit={onSearchSubmit}
        pageData={{
          wondergartenHeader: {
            searchTargetPath: 'https://evil.example.com/steal',
            searchPlaceholder: 'Search...',
            cta: { label: 'Get a Quote', href: '/request-quote', visible: true },
          },
        }}
      />
    );

    const openBtn = screen.getByRole('button', { name: 'Open menu' });
    await user.click(openBtn);
    expect(openBtn).toHaveAttribute('aria-expanded', 'true');

    const dialog = container.querySelector('dialog.wg-nav-drawer') as HTMLDialogElement;
    const sheet = dialog.querySelector('.wg-nav-drawer-sheet') as HTMLElement;
    expect(sheet).toBeInTheDocument();

    // Pointer starts inside sheet and ends on backdrop <dialog> -> drawer stays open
    fireEvent.pointerDown(sheet);
    fireEvent.pointerUp(dialog);
    fireEvent.click(dialog);
    expect(openBtn).toHaveAttribute('aria-expanded', 'true');

    // Viewport transitions >= 1024px -> drawer closes cleanly WITHOUT focusing hidden Open menu button
    desktopMatches = true;
    act(() => {
      for (const cb of Array.from(listeners)) {
        cb({ matches: true, media: '(min-width: 1024px)' } as MediaQueryListEvent);
      }
    });
    await waitFor(() => {
      expect(openBtn).toHaveAttribute('aria-expanded', 'false');
    });
    expect(document.activeElement).not.toBe(openBtn);

    // Search submission with tampered external searchTargetPath falls back to Wondergarten /find-solutions
    await user.click(screen.getByRole('button', { name: 'Search' }));
    const searchInput = screen.getByRole('searchbox', { name: /Search Wondergarten/i });
    await user.type(searchInput, 'chair');
    await user.keyboard('{Enter}');
    expect(onSearchSubmit).toHaveBeenCalledWith(
      'chair',
      '/find-solutions'
    );
  });

  it('submits search through router state under /preview/wondergarten basename without leaking query into the URL', async () => {
    const user = userEvent.setup();
    const previewCtx = resolveSite(
      'schoolmart-demo.vercel.app',
      'https:',
      '',
      '/preview/wondergarten/design-planning'
    );

    renderHeader(<WondergartenHeader siteContext={previewCtx} />, {
      initialEntries: ['/preview/wondergarten/design-planning'],
      basename: '/preview/wondergarten',
    });

    await user.click(screen.getByRole('button', { name: 'Search' }));
    const searchInput = screen.getByRole('searchbox', { name: /Search Wondergarten/i });
    await user.type(searchInput, 'sensory blocks');
    await user.keyboard('{Enter}');

    expect(screen.getByTestId('router-location')).toHaveTextContent('/find-solutions');
    expect(screen.getByTestId('router-location')).not.toHaveTextContent('sensory');
    expect(JSON.parse(screen.getByTestId('router-state').textContent || '{}')).toEqual({
      finderInitialSearch: { query: 'sensory blocks' },
    });
  });
});
