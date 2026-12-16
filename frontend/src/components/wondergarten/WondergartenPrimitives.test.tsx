import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import {
  ActionButton,
  BeforeAfterShowcase,
  BrochureList,
  CircleLinkCta,
  CtaBanner,
  DetailDialog,
  FeatureCard,
  MediaCard,
  QuoteCarousel,
  StepSequence,
  ToneIconBadge,
  WONDERGARTEN_ICON_MAP,
  WondergartenEmptyState,
  WondergartenErrorState,
  WondergartenLink,
  WondergartenLoadingState,
  WondergartenMedia,
  WondergartenShell,
  type WgIconKey,
} from './index';

function renderWithRouter(ui: ReactElement, initialEntry = '/wondergarten/design') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <WondergartenShell>{ui}</WondergartenShell>
    </MemoryRouter>
  );
}

describe('WondergartenActions (links, buttons, circle CTAs, banners)', () => {
  it('WondergartenLink enforces safeHref, routing semantics, new-tab attrs, and visible gating', () => {
    const { container, rerender } = renderWithRouter(
      <>
        <WondergartenLink href="javascript:alert(1)">Bad JS</WondergartenLink>
        <WondergartenLink href="data:text/html,<script>alert(1)</script>">Bad Data</WondergartenLink>
        <WondergartenLink href="vbscript:msgbox(1)">Bad VBS</WondergartenLink>
        <WondergartenLink href="//evil.example/phish">Protocol Relative</WondergartenLink>
        <WondergartenLink href="">Empty</WondergartenLink>
        <WondergartenLink href={null}>Null</WondergartenLink>
        <WondergartenLink href="/furniture" visible={false}>
          Hidden Link
        </WondergartenLink>
        <WondergartenLink href="/furniture">Internal Link</WondergartenLink>
        <WondergartenLink href="#zones">Anchor Link</WondergartenLink>
        <WondergartenLink href="https://example.com/guide">External Link</WondergartenLink>
        <WondergartenLink href="/brochure" openInNewTab>
          Internal New Tab
        </WondergartenLink>
        <WondergartenLink href="/brochure-blank" target="_blank">
          Target Blank Internal
        </WondergartenLink>
        <WondergartenLink href="javascript:alert(2)" fallbackHref="/safe-fallback">
          Safe Fallback
        </WondergartenLink>
      </>
    );

    expect(screen.queryByText('Bad JS')).not.toBeInTheDocument();
    expect(screen.queryByText('Bad Data')).not.toBeInTheDocument();
    expect(screen.queryByText('Bad VBS')).not.toBeInTheDocument();
    expect(screen.queryByText('Protocol Relative')).not.toBeInTheDocument();
    expect(screen.queryByText('Empty')).not.toBeInTheDocument();
    expect(screen.queryByText('Null')).not.toBeInTheDocument();
    expect(screen.queryByText('Hidden Link')).not.toBeInTheDocument();

    const internal = screen.getByRole('link', { name: 'Internal Link' });
    expect(internal).toHaveAttribute('href', '/furniture');
    expect(internal).not.toHaveAttribute('target', '_blank');

    const anchor = screen.getByRole('link', { name: 'Anchor Link' });
    expect(anchor).toHaveAttribute('href', '#zones');
    expect(anchor).not.toHaveAttribute('target', '_blank');

    const external = screen.getByRole('link', { name: 'External Link' });
    expect(external).toHaveAttribute('href', 'https://example.com/guide');
    expect(external).toHaveAttribute('target', '_blank');
    expect(external.getAttribute('rel')).toContain('noopener');
    expect(external.getAttribute('rel')).toContain('noreferrer');

    const internalNewTab = screen.getByRole('link', { name: 'Internal New Tab' });
    expect(internalNewTab).toHaveAttribute('href', '/brochure');
    expect(internalNewTab).toHaveAttribute('target', '_blank');
    expect(internalNewTab.getAttribute('rel')).toContain('noopener');
    expect(internalNewTab.getAttribute('rel')).toContain('noreferrer');

    const targetBlankInternal = screen.getByRole('link', { name: 'Target Blank Internal' });
    expect(targetBlankInternal).toHaveAttribute('href', '/brochure-blank');
    expect(targetBlankInternal).toHaveAttribute('target', '_blank');
    expect(targetBlankInternal.getAttribute('rel')).toContain('noopener');
    expect(targetBlankInternal.getAttribute('rel')).toContain('noreferrer');

    expect(screen.getByRole('link', { name: 'Safe Fallback' })).toHaveAttribute(
      'href',
      '/safe-fallback'
    );

    const anchors = Array.from(container.querySelectorAll('a'));
    for (const el of anchors) {
      expect((el.getAttribute('href') || '').toLowerCase()).not.toMatch(/^(javascript|data|vbscript):/);
    }

    rerender(
      <MemoryRouter>
        <WondergartenShell>
          <WondergartenLink href="mailto:hello@schoolmart.in">Email Us</WondergartenLink>
        </WondergartenShell>
      </MemoryRouter>
    );
    const mailLink = screen.getByRole('link', { name: 'Email Us' });
    expect(mailLink).toHaveAttribute('href', 'mailto:hello@schoolmart.in');
    expect(mailLink).not.toHaveAttribute('target', '_blank');
  });

  it('ActionButton handles variants, sizes, disabled links, unsafe hrefs, icons, and keyboard clicks', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();

    renderWithRouter(
      <>
        <ActionButton variant="yellow" size="lg" onClick={handleClick} icon={<span data-testid="btn-icon">*</span>} iconPosition="end">
          Explore Solutions
        </ActionButton>
        <ActionButton variant="navy" size="sm" href="/contact-us">
          Contact Us
        </ActionButton>
        <ActionButton variant="outline" href="/furniture" disabled>
          Disabled Link
        </ActionButton>
        <ActionButton variant="ghost" href="javascript:alert(1)">
          Unsafe Fallback Button
        </ActionButton>
        <ActionButton variant="icon-circle" aria-label="Next item" onClick={handleClick}>
          &gt;
        </ActionButton>
        <ActionButton visible={false} onClick={handleClick}>
          Hidden Button
        </ActionButton>
      </>
    );

    const exploreBtn = screen.getByRole('button', { name: 'Explore Solutions' });
    expect(exploreBtn).toHaveClass('wg-btn', 'wg-btn--yellow', 'wg-btn--lg');
    expect(exploreBtn).toHaveAttribute('type', 'button');
    const iconWrapper = screen.getByTestId('btn-icon').closest('[aria-hidden="true"]');
    expect(iconWrapper).toBeInTheDocument();

    exploreBtn.focus();
    await user.keyboard('{Enter}');
    expect(handleClick).toHaveBeenCalledTimes(1);

    const contactLink = screen.getByRole('link', { name: 'Contact Us' });
    expect(contactLink).toHaveClass('wg-btn', 'wg-btn--navy', 'wg-btn--sm');
    expect(contactLink).toHaveAttribute('href', '/contact-us');

    const disabledBtn = screen.getByRole('button', { name: 'Disabled Link' });
    expect(disabledBtn).toBeDisabled();
    expect(disabledBtn).toHaveClass('wg-btn', 'wg-btn--outline');

    const unsafeFallbackBtn = screen.getByRole('button', { name: 'Unsafe Fallback Button' });
    expect(unsafeFallbackBtn).toHaveClass('wg-btn', 'wg-btn--ghost');
    expect(unsafeFallbackBtn).not.toHaveAttribute('href');

    const iconCircleBtn = screen.getByRole('button', { name: 'Next item' });
    expect(iconCircleBtn).toHaveClass('wg-btn--icon-circle');

    expect(screen.queryByText('Hidden Button')).not.toBeInTheDocument();
  });

  it('CircleLinkCta supports safe links, button clicks, and visible gating', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();

    renderWithRouter(
      <>
        <CircleLinkCta label="View All Products" href="/furniture" />
        <CircleLinkCta label="Open Zones" onClick={handleClick} />
        <CircleLinkCta label="Hidden CTA" href="/hidden" visible={false} />
        <CircleLinkCta label="Unsafe CTA" href="javascript:alert(1)" />
      </>
    );

    const linkCta = screen.getByRole('link', { name: 'View All Products' });
    expect(linkCta).toHaveClass('wg-circle-cta');
    expect(linkCta).toHaveAttribute('href', '/furniture');
    const ring = linkCta.querySelector('.wg-circle-cta-ring');
    expect(ring).toHaveAttribute('aria-hidden', 'true');

    const buttonCta = screen.getByRole('button', { name: 'Open Zones' });
    expect(buttonCta).toHaveClass('wg-circle-cta');
    await user.click(buttonCta);
    expect(handleClick).toHaveBeenCalledTimes(1);

    expect(screen.queryByText('Hidden CTA')).not.toBeInTheDocument();
    expect(screen.queryByText('Unsafe CTA')).not.toBeInTheDocument();
  });

  it('CtaBanner renders navy-hill and card variants, visibility gating, and sanitized CTAs', async () => {
    const user = userEvent.setup();
    const secondaryClick = vi.fn();

    const { rerender } = renderWithRouter(
      <CtaBanner
        title="Build a happier kindergarten"
        subtitle="Get a tailored consultation for your school."
        primaryAction={{ label: 'Request a Quote', href: '/request-quote' }}
        secondaryAction={{ label: 'Book Callback', onClick: secondaryClick }}
        image="/images/kindergarten/cta-chair.jpg"
        imageAlt="Child-sized beechwood chair"
      />
    );

    expect(screen.getByRole('heading', { level: 2, name: 'Build a happier kindergarten' })).toBeInTheDocument();
    expect(screen.getByText('Get a tailored consultation for your school.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Request a Quote' })).toHaveAttribute('href', '/request-quote');
    await user.click(screen.getByRole('button', { name: 'Book Callback' }));
    expect(secondaryClick).toHaveBeenCalledTimes(1);
    expect(screen.getByAltText('Child-sized beechwood chair')).toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <WondergartenShell>
          <CtaBanner
            variant="card"
            title="Plan your preschool rooms"
            primaryAction={{ label: 'Hidden Primary', href: '/a', visible: false }}
            secondaryAction={{ label: 'Bad Secondary', href: 'javascript:alert(1)' }}
          />
        </WondergartenShell>
      </MemoryRouter>
    );

    expect(document.querySelector('.wg-cta-banner--card')).toBeInTheDocument();
    expect(screen.queryByText('Hidden Primary')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Bad Secondary' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Bad Secondary' })).not.toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <WondergartenShell>
          <CtaBanner
            title="No inert banner actions"
            primaryAction={{ label: 'Empty Href Action', href: '' }}
            secondaryAction={{ label: 'Inert No Handler' }}
          />
        </WondergartenShell>
      </MemoryRouter>
    );
    expect(screen.queryByText('Empty Href Action')).not.toBeInTheDocument();
    expect(screen.queryByText('Inert No Handler')).not.toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <WondergartenShell>
          <CtaBanner
            title="Whitespace image navy-hill"
            image="   "
            imageAlt="Should not render"
          />
          <CtaBanner
            variant="card"
            title="Whitespace image card"
            image={'  \t\n  '}
            imageAlt="Should not render card"
          />
        </WondergartenShell>
      </MemoryRouter>
    );
    expect(document.querySelector('.wg-cta-banner-wave--single')).toBeInTheDocument();
    expect(document.querySelector('.wg-cta-banner--card-single')).toBeInTheDocument();
    expect(document.querySelector('.wg-cta-banner-visual')).not.toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <WondergartenShell>
          <CtaBanner
            id="closing-banner-test"
            headingId="closing-heading-test"
            eyebrow="Turnkey Support"
            eyebrowIcon={<span data-testid="banner-eyebrow-icon">*</span>}
            title="Need a Full-Campus Furniture Package with Multi-Zone Planning?"
            subtitle={'   '}
            primaryAction={{
              label: 'Explore Full Packages',
              href: 'https://schoolmart.in/request-quote',
              openInNewTab: true,
              size: 'lg',
            }}
            secondaryAction={{
              label: 'Disabled Action',
              onClick: vi.fn(),
              disabled: true,
            }}
            image="/images/kindergarten/cta-chair.jpg"
            imageAlt="Chair"
            mediaAspect="auto"
          />
          <CtaBanner visible={false} title="Hidden Banner" />
        </WondergartenShell>
      </MemoryRouter>
    );
    expect(screen.getByText('Turnkey Support')).toBeInTheDocument();
    expect(screen.getByTestId('banner-eyebrow-icon')).toBeInTheDocument();
    expect(document.getElementById('closing-heading-test')).toHaveTextContent(
      'Need a Full-Campus Furniture Package with Multi-Zone Planning?'
    );
    expect(document.querySelector('.wg-cta-banner-copy')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Disabled Action' })).toBeDisabled();
    expect(document.querySelector('.wg-media-frame--auto')).toBeInTheDocument();
    expect(screen.queryByText('Hidden Banner')).not.toBeInTheDocument();
  });
});

describe('WondergartenMedia and ToneIconBadge', () => {
  it('covers all WgIconKey entries and falls back safely for unknown keys', () => {
    const expectedKeys: WgIconKey[] = [
      'architecture',
      'environment',
      'furniture',
      'resources',
      'tech',
      'play',
      'safety',
      'setup',
      'creative',
      'reading',
      'discovery',
      'plan',
      'design',
      'install',
      'curriculum',
      'age',
      'award',
      'check',
    ];

    for (const key of expectedKeys) {
      expect(WONDERGARTEN_ICON_MAP[key]).toBeDefined();
    }

    const { container } = renderWithRouter(
      <>
        <ToneIconBadge icon="safety" tone="mint" size="lg" shape="pill" />
        <ToneIconBadge icon={'unknown-icon-key' as WgIconKey} tone="sun" size="sm" />
        <ToneIconBadge icon={'constructor' as WgIconKey} tone="lavender" />
        <ToneIconBadge icon={'toString' as WgIconKey} tone="sky" />
        <ToneIconBadge icon={'valueOf' as WgIconKey} tone="surface" />
        <ToneIconBadge icon={<span data-testid="custom-badge-glyph">SG</span>} tone="navy" />
      </>
    );

    const badges = container.querySelectorAll('.wg-tone-badge');
    expect(badges).toHaveLength(6);
    expect(badges[0]).toHaveClass('wg-tone-badge--mint', 'wg-icon-badge--lg', 'wg-icon-badge--pill');
    expect(badges[1]).toHaveClass('wg-tone-badge--sun', 'wg-icon-badge--sm', 'wg-icon-badge--circle');
    expect(badges[5]).toHaveClass('wg-tone-badge--navy');

    const svgs = container.querySelectorAll('.wg-tone-badge svg');
    expect(svgs).toHaveLength(5);
    for (const svg of Array.from(svgs)) {
      expect(svg).toHaveAttribute('aria-hidden', 'true');
    }
    expect(screen.getByTestId('custom-badge-glyph').closest('[aria-hidden="true"]')).toBeInTheDocument();
  });

  it('WondergartenMedia wraps MediaImage for svg, decorative, priority, and broken/empty placeholders', () => {
    const { container, rerender } = renderWithRouter(
      <>
        <WondergartenMedia
          src="/images/kindergarten/product-soft-play.svg"
          alt="Soft play climbing arch"
          frame="blob"
          aspect="hero-blob"
          priority
        />
        <WondergartenMedia
          src="/images/kindergarten/zone-reading.jpg"
          alt="Decorative texture"
          decorative
          frame="arch"
          aspect="landscape"
        />
        <WondergartenMedia
          src={null}
          alt="Missing classroom photo"
          frame="circle"
          aspect="square"
        />
        <WondergartenMedia
          src="/images/kindergarten/testimonial-founder.jpg"
          alt="Circle default aspect"
          frame="circle"
        />
      </>
    );

    const svgImg = screen.getByAltText('Soft play climbing arch');
    expect(svgImg).toHaveClass('wg-media-frame-img--svg');
    expect(svgImg).toHaveAttribute('loading', 'eager');
    expect(svgImg).toHaveAttribute('fetchpriority', 'high');
    expect(svgImg.closest('.wg-media-frame')).toHaveClass(
      'wg-media-frame--blob',
      'wg-media-frame--hero-blob'
    );

    const decorativeImg = container.querySelector('img[src="/images/kindergarten/zone-reading.jpg"]');
    expect(decorativeImg).toHaveAttribute('alt', '');
    expect(decorativeImg).toHaveAttribute('loading', 'lazy');
    expect(decorativeImg?.closest('.wg-media-frame')).toHaveClass(
      'wg-media-frame--arch',
      'wg-media-frame--landscape'
    );

    const missingPlaceholder = screen.getByRole('img', { name: 'Missing classroom photo' });
    expect(missingPlaceholder).toBeInTheDocument();
    expect(missingPlaceholder.closest('.wg-media-frame')).toHaveClass(
      'wg-media-frame--circle',
      'wg-media-frame--square'
    );

    const defaultCircleImg = screen.getByAltText('Circle default aspect');
    const defaultCircleFrame = defaultCircleImg.closest('.wg-media-frame');
    expect(defaultCircleFrame).toHaveClass('wg-media-frame--circle', 'wg-media-frame--square');
    expect(defaultCircleFrame).not.toHaveClass('wg-media-frame--card');

    rerender(
      <MemoryRouter>
        <WondergartenShell>
          <WondergartenMedia
            src="/uploads/does-not-exist.jpg"
            alt="Broken classroom photo"
            frame="plain"
            aspect="portrait"
          />
        </WondergartenShell>
      </MemoryRouter>
    );

    const brokenImg = screen.getByAltText('Broken classroom photo');
    fireEvent.error(brokenImg);
    expect(screen.getByRole('img', { name: 'Broken classroom photo' })).toBeInTheDocument();
  });
});

describe('WondergartenCards and Showcases', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('FeatureCard supports tile, elevated, arched zone cards, and semantic interactive wrappers', async () => {
    const user = userEvent.setup();
    const onCardClick = vi.fn();

    renderWithRouter(
      <>
        <FeatureCard
          variant="tile"
          title="Ergonomic Child Scale"
          description="Rounded edges and low heights."
          icon="safety"
          tone="mint"
        />
        <FeatureCard
          variant="elevated"
          title="Modular Furniture"
          description="Reconfigure in minutes."
          icon="furniture"
          tone="sun"
          href="/furniture"
        />
        <FeatureCard
          variant="arched"
          title="Active Play"
          icon="play"
          tone="sky"
          image="/images/kindergarten/zone-active-play.jpg"
          imageAlt="Active play climbing area"
          onClick={onCardClick}
        />
        <FeatureCard visible={false} title="Hidden Feature" />
      </>
    );

    expect(screen.queryByText('Hidden Feature')).not.toBeInTheDocument();

    const staticTile = screen.getByRole('heading', { level: 3, name: 'Ergonomic Child Scale' }).closest('article');
    expect(staticTile).toHaveClass('wg-feature-tile');

    const linkTile = screen.getByRole('link', { name: /Modular Furniture/i });
    expect(linkTile).toHaveClass('wg-feature-tile', 'wg-feature-tile--elevated', 'wg-feature-tile--interactive');
    expect(linkTile).toHaveAttribute('href', '/furniture');

    const zoneButton = screen.getByRole('button', { name: /Active Play/i });
    expect(zoneButton).toHaveClass('wg-zone-card');
    const notchPath = zoneButton.querySelector('.wg-zone-arch-notch path');
    expect(notchPath).toBeInTheDocument();
    expect(notchPath).toHaveAttribute('fill', 'var(--wg-surface, #ffffff)');
    const zoneBadge = zoneButton.querySelector('.wg-zone-card-badge');
    expect(zoneBadge).toBeInTheDocument();
    expect(zoneBadge).toHaveClass('wg-tone-badge--sky');
    expect(screen.getByAltText('Active play climbing area')).toBeInTheDocument();

    await user.click(zoneButton);
    expect(onCardClick).toHaveBeenCalledTimes(1);
  });

  it('MediaCard supports category, project, product (INR price), age-group, and space variants', async () => {
    const user = userEvent.setup();
    const handleCategory = vi.fn();

    renderWithRouter(
      <>
        <MediaCard
          variant="category"
          title="Tables & Chairs"
          image="/images/kindergarten/product-tables-chairs.jpg"
          active
          ariaExpanded
          ariaControls="live-shelf"
          onClick={handleCategory}
        />
        <MediaCard
          variant="project"
          title="Little Explorers"
          location="Bengaluru"
          image="/images/kindergarten/project-little-explorers.jpg"
          href="/projects/little-explorers"
        />
        <MediaCard
          variant="product"
          title="Birchwood Activity Table"
          badge="Best Seller"
          price={12500}
          image="/images/kindergarten/product-tables-chairs.jpg"
          href="/product/birchwood-activity-table"
        />
        <MediaCard
          variant="product"
          title="Free Sample Kit"
          price={0}
          image="/images/kindergarten/product-storage.jpg"
        />
        <MediaCard
          variant="space"
          title="Story Corner"
          code="RM-04"
          badge="Quiet Zone"
          summary="Cushioned reading amphitheater."
        />
        <MediaCard variant="age-group" title="Hidden Age Group" visible={false} />
      </>
    );

    const categoryBtn = screen.getByRole('button', { name: /Tables & Chairs/i });
    expect(categoryBtn).toHaveClass('wg-card', 'wg-card--category', 'wg-card--active');
    expect(categoryBtn).toHaveAttribute('aria-expanded', 'true');
    expect(categoryBtn).toHaveAttribute('aria-controls', 'live-shelf');
    await user.click(categoryBtn);
    expect(handleCategory).toHaveBeenCalledTimes(1);

    const projectLink = screen.getByRole('link', { name: /Little Explorers/i });
    expect(projectLink).toHaveClass('wg-card', 'wg-card--project');
    expect(within(projectLink).getByText('Bengaluru')).toBeInTheDocument();

    const productLink = screen.getByRole('link', { name: /Birchwood Activity Table/i });
    expect(productLink).toHaveTextContent('12,500');
    expect(productLink).toHaveTextContent('Best Seller');

    const freeCard = screen.getByRole('heading', { level: 3, name: 'Free Sample Kit' }).closest('article');
    expect(freeCard).toBeInTheDocument();
    expect(freeCard).not.toHaveTextContent('₹');

    expect(screen.getByText('RM-04')).toBeInTheDocument();
    expect(screen.getByText('Quiet Zone')).toBeInTheDocument();
    expect(screen.getByText('Cushioned reading amphitheater.')).toBeInTheDocument();
    expect(screen.queryByText('Hidden Age Group')).not.toBeInTheDocument();
  });

  it('BeforeAfterShowcase renders split and interactive toggle modes with visible gating', async () => {
    const user = userEvent.setup();

    const { rerender } = renderWithRouter(
      <BeforeAfterShowcase
        beforeLabel="Before Fit-Out"
        afterLabel="After Fit-Out"
        beforeImage="/images/kindergarten/before.jpg"
        beforeAlt="Empty bare room"
        afterImage="/images/kindergarten/after.jpg"
        afterAlt="Finished Montessori classroom"
        caption="Transformed in 18 days."
        mode="split"
      />
    );

    expect(screen.getByText('Before Fit-Out')).toBeInTheDocument();
    expect(screen.getByText('After Fit-Out')).toBeInTheDocument();
    expect(screen.getByAltText('Empty bare room')).toBeInTheDocument();
    expect(screen.getByAltText('Finished Montessori classroom')).toBeInTheDocument();
    expect(screen.getByText('Transformed in 18 days.')).toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <WondergartenShell>
          <BeforeAfterShowcase
            beforeImage="/images/kindergarten/before.jpg"
            beforeAlt="Bare floor"
            afterImage="/images/kindergarten/after.jpg"
            afterAlt="Styled learning room"
            mode="toggle"
          />
        </WondergartenShell>
      </MemoryRouter>
    );

    const beforeBtn = screen.getByRole('button', { name: 'Before' });
    const afterBtn = screen.getByRole('button', { name: 'After' });
    expect(beforeBtn).toHaveAttribute('aria-pressed', 'true');
    expect(afterBtn).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByAltText('Bare floor')).toBeInTheDocument();

    await user.click(afterBtn);
    expect(beforeBtn).toHaveAttribute('aria-pressed', 'false');
    expect(afterBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByAltText('Styled learning room')).toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <WondergartenShell>
          <BeforeAfterShowcase visible={false} beforeImage="/images/a.jpg" afterImage="/images/b.jpg" />
        </WondergartenShell>
      </MemoryRouter>
    );
    expect(screen.queryByRole('figure')).not.toBeInTheDocument();
  });

  it('StepSequence filters visible steps, renders all 3 variants as <ol>, and triggers onStepClick', async () => {
    const user = userEvent.setup();
    const onStepClick = vi.fn();
    const steps = [
      { id: 'plan', label: 'Plan', description: 'Floor mapping', tone: 'plan' as const },
      { id: 'hidden', label: 'Hidden Step', tone: 'design' as const, visible: false },
      { id: 'design', label: 'Design', description: '3D room views', tone: 'design' as const },
      { id: 'install', label: 'Install', description: 'White-glove setup', tone: 'install' as const },
    ];

    const { rerender } = renderWithRouter(
      <StepSequence
        steps={steps}
        variant="horizontal-badges"
        ariaLabel="Turnkey steps"
        onStepClick={onStepClick}
      />
    );

    const list = screen.getByRole('list', { name: 'Turnkey steps' });
    expect(list.tagName).toBe('OL');
    expect(within(list).getAllByRole('listitem')).toHaveLength(3);
    expect(screen.queryByText('Hidden Step')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Design' }));
    expect(onStepClick).toHaveBeenCalledWith(expect.objectContaining({ id: 'design' }), 1);

    rerender(
      <MemoryRouter>
        <WondergartenShell>
          <StepSequence steps={steps} variant="horizontal-pills" />
        </WondergartenShell>
      </MemoryRouter>
    );
    expect(document.querySelector('ol.wg-step-pills')).toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <WondergartenShell>
          <StepSequence steps={steps} variant="numbered-grid" />
        </WondergartenShell>
      </MemoryRouter>
    );
    const numberedList = document.querySelector('ol.wg-step-list--numbered') as HTMLElement;
    expect(numberedList).toBeInTheDocument();
    expect(within(numberedList).getByText('01')).toBeInTheDocument();
    expect(within(numberedList).getByText('Floor mapping')).toBeInTheDocument();
  });

  it('QuoteCarousel cycles visible testimonials and renders avatar or initials fallback', async () => {
    const user = userEvent.setup();
    renderWithRouter(
      <QuoteCarousel
        ariaLabel="School leader stories"
        items={[
          {
            id: 'q1',
            quote: 'Warm, durable classrooms.',
            author: 'Priya Sharma',
            role: 'Founder',
            avatar: '/images/kindergarten/testimonial-founder.jpg',
            initials: 'PS',
          },
          {
            id: 'q-hidden',
            quote: 'Should not appear',
            author: 'Hidden Author',
            initials: 'HA',
            visible: false,
          },
          {
            id: 'q2',
            quote: 'Delivered right on time.',
            author: 'Raghavendra Nair',
            role: 'Director',
            initials: 'RN',
          },
        ]}
      />
    );

    const region = screen.getByRole('region', { name: 'School leader stories' });
    expect(region).toHaveAttribute('aria-roledescription', 'carousel');
    expect(region.querySelector('[aria-live="polite"]')).toBeInTheDocument();
    expect(screen.getByText(/Warm, durable classrooms/i)).toBeInTheDocument();
    expect(screen.getByAltText('Portrait of Priya Sharma')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Next testimonial' }));
    expect(screen.getByText(/Delivered right on time/i)).toBeInTheDocument();
    expect(screen.getByText('RN')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Previous testimonial' }));
    expect(screen.getByText(/Warm, durable classrooms/i)).toBeInTheDocument();
    expect(screen.queryByText(/Should not appear/i)).not.toBeInTheDocument();

    renderWithRouter(
      <QuoteCarousel
        items={[
          {
            id: 'single',
            quote: 'Single item carousel.',
            author: 'Single Author',
            initials: 'SA',
          },
        ]}
      />
    );
    const prevBtns = screen.getAllByRole('button', { name: 'Previous testimonial' });
    const nextBtns = screen.getAllByRole('button', { name: 'Next testimonial' });
    expect(prevBtns[1]).toBeDisabled();
    expect(nextBtns[1]).toBeDisabled();
  });

  it('DetailDialog calls showModal, supports Escape/cancel, backdrop outside click, and close button', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onPrimary = vi.fn();

    const origShowModal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal');
    const origClose = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'close');
    const origClosedBy = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'closedBy');

    const showModalSpy = vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    });
    const closeSpy = vi.fn(function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    });

    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
      configurable: true,
      writable: true,
      value: showModalSpy,
    });
    Object.defineProperty(HTMLDialogElement.prototype, 'close', {
      configurable: true,
      writable: true,
      value: closeSpy,
    });

    try {
      const { container, rerender } = renderWithRouter(
        <DetailDialog
          open
          onClose={onClose}
          badge="Learning Zone"
          title="Reading Corner"
          description="Quiet cozy acoustic nooks."
          bullets={['Front-facing book displays', 'Soft floor cushions']}
          primaryAction={{ label: 'Explore Matching Products', onClick: onPrimary }}
          secondaryAction={{ label: 'Browse Catalogue', href: '/furniture' }}
        />
      );

      const dialog = container.querySelector('dialog.wg-dialog') as HTMLDialogElement;
      expect(dialog).toBeInTheDocument();
      expect(showModalSpy).toHaveBeenCalledTimes(1);
      expect(dialog).toHaveAttribute('open');
      expect(dialog).toHaveAttribute('aria-labelledby');
      expect(screen.getByRole('heading', { name: 'Reading Corner' })).toBeInTheDocument();
      expect(screen.getByText('Front-facing book displays')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Explore Matching Products' }));
      expect(onPrimary).toHaveBeenCalledTimes(1);
      expect(screen.getByRole('link', { name: 'Browse Catalogue' })).toHaveAttribute('href', '/furniture');

      const closeBtn = screen.getByRole('button', { name: 'Close details' });
      await user.click(closeBtn);
      expect(onClose).toHaveBeenCalledTimes(1);

      fireEvent(dialog, new Event('cancel', { cancelable: true }));
      expect(onClose).toHaveBeenCalledTimes(2);

      vi.spyOn(dialog, 'getBoundingClientRect').mockReturnValue({
        left: 100,
        right: 500,
        top: 100,
        bottom: 400,
        width: 400,
        height: 300,
        x: 100,
        y: 100,
        toJSON: () => ({}),
      });

      // Click inside does NOT close
      fireEvent(dialog, new MouseEvent('pointerdown', { bubbles: true, clientX: 250, clientY: 200 }));
      fireEvent(dialog, new MouseEvent('pointerup', { bubbles: true, clientX: 250, clientY: 200 }));
      expect(onClose).toHaveBeenCalledTimes(2);

      // Drag starting inside and releasing outside does NOT close
      fireEvent(dialog, new MouseEvent('pointerdown', { bubbles: true, clientX: 250, clientY: 200 }));
      fireEvent(dialog, new MouseEvent('pointerup', { bubbles: true, clientX: 20, clientY: 20 }));
      expect(onClose).toHaveBeenCalledTimes(2);

      // Click outside DOES close when native closedBy is absent
      fireEvent(dialog, new MouseEvent('pointerdown', { bubbles: true, clientX: 20, clientY: 20 }));
      fireEvent(dialog, new MouseEvent('pointerup', { bubbles: true, clientX: 20, clientY: 20 }));
      expect(onClose).toHaveBeenCalledTimes(3);

      // When native closedBy is supported, pointerup outside must NOT double-call onClose
      Object.defineProperty(HTMLDialogElement.prototype, 'closedBy', {
        configurable: true,
        writable: true,
        value: 'any',
      });
      fireEvent(dialog, new MouseEvent('pointerdown', { bubbles: true, clientX: 20, clientY: 20 }));
      fireEvent(dialog, new MouseEvent('pointerup', { bubbles: true, clientX: 20, clientY: 20 }));
      expect(onClose).toHaveBeenCalledTimes(3);

      rerender(
        <MemoryRouter>
          <WondergartenShell>
            <DetailDialog
              open
              onClose={onClose}
              title="Unsafe Secondary Check"
              description="Only safe links allowed."
              secondaryAction={{ label: 'Bad Secondary Link', href: 'javascript:alert(1)' }}
            />
          </WondergartenShell>
        </MemoryRouter>
      );
      expect(screen.queryByRole('link', { name: 'Bad Secondary Link' })).not.toBeInTheDocument();

      rerender(
        <MemoryRouter>
          <WondergartenShell>
            <DetailDialog
              open={false}
              onClose={onClose}
              title="Reading Corner"
              description="Quiet cozy acoustic nooks."
            />
          </WondergartenShell>
        </MemoryRouter>
      );
      expect(closeSpy).toHaveBeenCalled();
    } finally {
      if (origShowModal) {
        Object.defineProperty(HTMLDialogElement.prototype, 'showModal', origShowModal);
      } else {
        delete (HTMLDialogElement.prototype as { showModal?: unknown }).showModal;
      }
      if (origClose) {
        Object.defineProperty(HTMLDialogElement.prototype, 'close', origClose);
      } else {
        delete (HTMLDialogElement.prototype as { close?: unknown }).close;
      }
      if (origClosedBy) {
        Object.defineProperty(HTMLDialogElement.prototype, 'closedBy', origClosedBy);
      } else {
        delete (HTMLDialogElement.prototype as { closedBy?: unknown }).closedBy;
      }
    }
  });

  it('BrochureList gates downloads behind login, hides fileUrl when logged out, and attaches token only to /uploads/', async () => {
    const user = userEvent.setup();
    const brochures = [
      {
        id: 'upload-pdf',
        title: '2026 Kindergarten Catalogue',
        fileUrl: '/uploads/documents/kindergarten-2026.pdf',
      },
      {
        id: 'external-pdf',
        title: 'Safety Finish Guide',
        fileUrl: 'https://cdn.example.com/safety-guide.pdf',
      },
      {
        id: 'hidden-pdf',
        title: 'Draft Catalogue',
        fileUrl: '/uploads/documents/draft.pdf',
        visible: false,
      },
      {
        id: 'unsafe-pdf',
        title: 'Unsafe JS Brochure',
        fileUrl: 'javascript:alert(1)',
      },
      {
        id: 'hash-pdf',
        title: 'Hash Brochure',
        fileUrl: '#local',
      },
    ];

    const { unmount } = renderWithRouter(<BrochureList brochures={brochures} />);

    expect(screen.getByText('2026 Kindergarten Catalogue')).toBeInTheDocument();
    expect(screen.getByText('Safety Finish Guide')).toBeInTheDocument();
    expect(screen.queryByText('Draft Catalogue')).not.toBeInTheDocument();
    expect(screen.queryByText('Unsafe JS Brochure')).not.toBeInTheDocument();
    expect(screen.queryByText('Hash Brochure')).not.toBeInTheDocument();
    expect(document.body.innerHTML).not.toContain('kindergarten-2026.pdf');

    const downloadBtn = screen.getByRole('button', { name: /Download 2026 Kindergarten Catalogue/i });
    expect(downloadBtn).toHaveAttribute('aria-expanded', 'false');

    await user.click(downloadBtn);
    expect(downloadBtn).toHaveAttribute('aria-expanded', 'true');
    const banner = screen.getByRole('status');
    expect(banner).toHaveAttribute('aria-live', 'polite');
    expect(within(banner).getByRole('link', { name: 'Log in' })).toHaveAttribute(
      'href',
      '/login?redirect=%2Fwondergarten%2Fdesign'
    );
    expect(within(banner).getByRole('link', { name: 'Sign up' })).toHaveAttribute(
      'href',
      '/registration?redirect=%2Fwondergarten%2Fdesign'
    );

    await user.click(screen.getByRole('button', { name: 'Close login prompt' }));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    unmount();

    localStorage.setItem('cm_token', 'buyer-jwt-123');
    localStorage.setItem(
      'cm_user',
      JSON.stringify({ id: 7, name: 'Buyer', email: 'buyer@school.edu', role: 'user' })
    );

    renderWithRouter(<BrochureList brochures={brochures} />);

    const uploadLink = screen.getByRole('link', { name: /Download 2026 Kindergarten Catalogue/i });
    expect(uploadLink.getAttribute('href')).toContain('/uploads/documents/kindergarten-2026.pdf');
    expect(uploadLink.getAttribute('href')).toContain('token=buyer-jwt-123');

    const externalLink = screen.getByRole('link', { name: /Download Safety Finish Guide/i });
    expect(externalLink).toHaveAttribute('href', 'https://cdn.example.com/safety-guide.pdf');
    expect(externalLink.getAttribute('href')).not.toContain('token=');
  });
});

describe('WondergartenStates (loading, error, empty)', () => {
  it('WondergartenLoadingState renders status outside aria-busy/aria-hidden skeleton grid', () => {
    const { container, rerender } = renderWithRouter(
      <WondergartenLoadingState count={3} variant="cards" statusLabel="Loading furniture items." />
    );

    const status = screen.getByRole('status');
    expect(status).toHaveClass('wg-visually-hidden');
    expect(status).toHaveTextContent('Loading furniture items.');

    const grid = container.querySelector('.wg-skeleton-grid') as HTMLElement;
    expect(grid).toHaveAttribute('aria-busy', 'true');
    expect(grid).toHaveAttribute('aria-hidden', 'true');
    expect(grid.contains(status)).toBe(false);
    expect(grid.querySelectorAll('.wg-skeleton-card')).toHaveLength(3);

    rerender(
      <MemoryRouter>
        <WondergartenShell>
          <WondergartenLoadingState count={2} variant="lines" />
        </WondergartenShell>
      </MemoryRouter>
    );

    expect(container.querySelectorAll('.wg-skeleton-line')).toHaveLength(2);
  });

  it('WondergartenErrorState renders role="alert" with retry and safe fallback actions', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();

    renderWithRouter(
      <WondergartenErrorState
        title="Unable to load products"
        message="Please refresh or visit the catalogue."
        onRetry={onRetry}
        retryLabel="Retry Now"
        fallbackAction={{ label: 'Browse Furniture', href: '/furniture' }}
      />
    );

    const alert = screen.getByRole('alert');
    expect(alert).toHaveClass('wg-state-box', 'wg-state-error');
    expect(within(alert).getByText('Unable to load products')).toBeInTheDocument();
    expect(within(alert).getByText('Please refresh or visit the catalogue.')).toBeInTheDocument();
    expect(alert.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');

    await user.click(screen.getByRole('button', { name: 'Retry Now' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('link', { name: 'Browse Furniture' })).toHaveAttribute('href', '/furniture');
  });

  it('WondergartenEmptyState renders icon, copy, and interactive actions', async () => {
    const user = userEvent.setup();
    const onPrimary = vi.fn();

    renderWithRouter(
      <WondergartenEmptyState
        icon="furniture"
        title="No matching furniture found"
        description="Try resetting filters or request a custom quote."
        primaryAction={{ label: 'Reset Filters', onClick: onPrimary }}
        secondaryAction={{ label: 'Request Quote', href: '/request-quote' }}
      />
    );

    expect(screen.getByText('No matching furniture found')).toBeInTheDocument();
    expect(screen.getByText('Try resetting filters or request a custom quote.')).toBeInTheDocument();
    expect(document.querySelector('.wg-state-box .wg-tone-badge')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Reset Filters' }));
    expect(onPrimary).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('link', { name: 'Request Quote' })).toHaveAttribute('href', '/request-quote');

    renderWithRouter(
      <WondergartenEmptyState
        title="Empty without valid actions"
        primaryAction={{ label: 'Empty Href Button', href: '' }}
        secondaryAction={{ label: 'Unsafe Href Button', href: 'javascript:alert(1)' }}
      />
    );
    expect(screen.getByText('Empty without valid actions')).toBeInTheDocument();
    expect(screen.queryByText('Empty Href Button')).not.toBeInTheDocument();
    expect(screen.queryByText('Unsafe Href Button')).not.toBeInTheDocument();

    renderWithRouter(
      <WondergartenEmptyState
        title="Empty with undefined href and no handler"
        primaryAction={{ label: 'Inert State Button' }}
      />
    );
    expect(screen.queryByText('Inert State Button')).not.toBeInTheDocument();
  });

  it('wondergarten.css provides all Task 2 scoped CSS modifiers and navy-safe StepSequence tokens', async () => {
    const user = userEvent.setup();
    const nodeFsSpecifier: string = 'node:fs';
    const nodePathSpecifier: string = 'node:path';
    const nodeProcessSpecifier: string = 'node:process';
    const fs = (await import(/* @vite-ignore */ nodeFsSpecifier)) as {
      existsSync: (file: string) => boolean;
      readFileSync: (file: string, encoding: 'utf8') => string;
    };
    const path = (await import(/* @vite-ignore */ nodePathSpecifier)) as {
      resolve: (...segments: string[]) => string;
    };
    const proc = (await import(/* @vite-ignore */ nodeProcessSpecifier)) as {
      cwd: () => string;
    };
    const cssPath = [
      path.resolve(proc.cwd(), 'src/components/wondergarten/wondergarten.css'),
      path.resolve(proc.cwd(), 'frontend/src/components/wondergarten/wondergarten.css'),
    ].find((candidate) => fs.existsSync(candidate));
    expect(cssPath).toBeDefined();
    const css = fs.readFileSync(cssPath!, 'utf8');

    for (const modifier of [
      '.wg-btn--sm',
      '.wg-btn--lg',
      '.wg-media-frame--square',
      '.wg-media-frame--landscape',
      '.wg-media-frame--portrait',
      '.wg-media-frame--auto',
      '.wg-media-frame--plain',
      '.wg-media-frame-img--svg',
      '.wg-feature-tile--interactive',
      '.wg-step-list--numbered',
      '.wg-step-pills',
      '.wg-before-after-tabs',
      '.wg-zone-arch-notch',
    ]) {
      expect(css).toContain(modifier);
    }

    // Verify StepSequence uses surface contrast variables and resets light pill/card text tokens without overriding focus ring
    expect(css).toMatch(/\.wg-step-btn\s*\{[^}]*color:\s*var\(--wg-heading-color,\s*var\(--wg-ink\)\)/);
    expect(css).toMatch(/\.wg-step-label\s*\{[^}]*color:\s*var\(--wg-heading-color,\s*var\(--wg-ink\)\)/);
    expect(css).toMatch(/\.wg-step-desc\s*\{[^}]*color:\s*var\(--wg-copy-color,\s*var\(--wg-ink-body\)\)/);
    expect(css).toMatch(/\.wg-step-connector\s*\{[^}]*color:\s*var\(--wg-muted-color,\s*var\(--wg-ink-muted\)\)/);

    const stepResetMatch = css.match(
      /:where\(\[data-site="wondergarten"\],\s*\.wg-shell,\s*\.kg-page\)\s*\.wg-step-pill,\s*\n:where\(\[data-site="wondergarten"\],\s*\.wg-shell,\s*\.kg-page\)\s*\.wg-step-numbered-card\s*\{([^}]*)\}/
    );
    expect(stepResetMatch).not.toBeNull();
    const stepResetBody = stepResetMatch![1];
    expect(stepResetBody).toContain('--wg-heading-color: var(--wg-ink)');
    expect(stepResetBody).toContain('--wg-copy-color: var(--wg-ink-body)');
    expect(stepResetBody).toContain('--wg-muted-color: var(--wg-ink-muted)');
    expect(stepResetBody).not.toContain('--wg-surface-focus-ring');
    expect(css).not.toMatch(/\.wg-surface--navy\s+\.wg-step-/);
    expect(css).not.toMatch(/\.wg-section--navy\s+\.wg-step-/);

    const cardResetMatch = css.match(
      /:where\(\[data-site="wondergarten"\],\s*\.wg-shell,\s*\.kg-page\)\s*\.wg-card,\s*\n:where\(\[data-site="wondergarten"\],\s*\.wg-shell,\s*\.kg-page\)\s*\.wg-feature-tile,\s*\n:where\(\[data-site="wondergarten"\],\s*\.wg-shell,\s*\.kg-page\)\s*\.wg-zone-card\s*\{([^}]*)\}/
    );
    expect(cardResetMatch).not.toBeNull();
    expect(cardResetMatch![1]).toContain('--wg-inner-focus-ring: var(--wg-focus-ring)');
    expect(cardResetMatch![1]).not.toContain('--wg-surface-focus-ring');

    const onNavyStepClick = vi.fn();
    render(
      <MemoryRouter>
        <WondergartenShell surface="navy">
          <StepSequence
            variant="horizontal-badges"
            steps={[
              { id: 'plan', label: 'Plan', tone: 'plan' },
              { id: 'design', label: 'Design', tone: 'design' },
            ]}
            onStepClick={onNavyStepClick}
          />
          <StepSequence
            variant="horizontal-pills"
            steps={[{ id: 'p1', label: 'Explore', tone: 'sky' }]}
            onStepClick={onNavyStepClick}
          />
          <StepSequence
            variant="numbered-grid"
            steps={[{ id: 'n1', label: 'Setup', description: 'Turnkey fit-out' }]}
            onStepClick={onNavyStepClick}
          />
        </WondergartenShell>
      </MemoryRouter>
    );
    expect(document.querySelector('.wg-surface--navy .wg-step-list')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Explore/i }));
    await user.click(screen.getByRole('button', { name: /Setup/i }));
    expect(onNavyStepClick).toHaveBeenCalledTimes(2);
  });
});
