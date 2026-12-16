import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  WONDERGARTEN_BREAKPOINTS,
  WONDERGARTEN_COLORS,
  WONDERGARTEN_SURFACES,
  WONDERGARTEN_TONES,
  WONDERGARTEN_TYPOGRAPHY,
} from './tokens';
import {
  ResponsiveGrid,
  SectionBand,
  SectionHeading,
  SplitLayout,
  WondergartenShell,
} from './WondergartenLayout';
import {
  extractRuleBlocks,
  extractRuleSelectors,
  splitTopLevelSelectors,
} from './cssTestHelpers';

const NODE_FS_SPECIFIER: string = 'node:fs';
const NODE_PATH_SPECIFIER: string = 'node:path';
const NODE_PROCESS_SPECIFIER: string = 'node:process';

describe('Wondergarten design tokens', () => {
  it('exports the approved palette, tones, surfaces, breakpoints, and typography', () => {
    expect(WONDERGARTEN_COLORS).toEqual({
      canvas: '#fbfbf9',
      surface: '#ffffff',
      surfaceWarm: '#f6f4ee',
      surfaceStudio: '#f6f6f4',
      ink: '#1a2b49',
      inkBody: '#525f75',
      inkMuted: '#5a667a',
      sun: '#f6cf46',
      sunHover: '#ecc12e',
      sky: '#dceaf7',
      skySoft: '#e6f1fb',
      mint: '#d4ebe0',
      lavender: '#e6eaf0',
      focusRing: '#0057a8',
      danger: '#b91c1c',
    });

    expect(WONDERGARTEN_TONES).toEqual(['sun', 'sky', 'mint', 'lavender', 'navy', 'surface']);
    expect(WONDERGARTEN_SURFACES).toEqual(['canvas', 'warm', 'sky', 'navy', 'white']);
    expect(WONDERGARTEN_BREAKPOINTS).toEqual({
      mobile: 360,
      tablet: 768,
      desktop: 1440,
    });
    expect(WONDERGARTEN_TYPOGRAPHY.bodyFont).toContain('Plus Jakarta Sans');
    expect(WONDERGARTEN_TYPOGRAPHY.headingFont).toContain('Poppins');
  });
});

describe('WondergartenShell', () => {
  it('sets data-site="wondergarten", surface class, custom tag, and optional skip link', () => {
    const { container, rerender } = render(
      <WondergartenShell as="article" id="wg-root" surface="warm" skipTargetId="wg-main" className="custom-shell">
        <div id="wg-main">Content</div>
      </WondergartenShell>
    );

    const shell = container.querySelector('article#wg-root.wg-shell.wg-surface--warm.custom-shell');
    expect(shell).toBeInTheDocument();
    expect(shell).toHaveAttribute('data-site', 'wondergarten');

    const skipLink = screen.getByRole('link', { name: 'Skip to main content' });
    expect(skipLink).toHaveAttribute('href', '#wg-main');
    expect(skipLink).toHaveClass('wg-visually-hidden');

    rerender(
      <WondergartenShell>
        <div>Default</div>
      </WondergartenShell>
    );

    const defaultShell = container.querySelector('div.wg-shell.wg-surface--canvas');
    expect(defaultShell).toBeInTheDocument();
    expect(defaultShell).toHaveAttribute('data-site', 'wondergarten');
    expect(screen.queryByRole('link', { name: 'Skip to main content' })).not.toBeInTheDocument();
  });
});

describe('SectionBand', () => {
  it('returns null when visible is false', () => {
    const { container } = render(
      <SectionBand visible={false} id="hidden-band">
        <p>Hidden copy</p>
      </SectionBand>
    );

    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByText('Hidden copy')).not.toBeInTheDocument();
  });

  it('renders semantic section with surface, spacing, decorative backdrop, and ariaLabelledBy', () => {
    const { container, rerender } = render(
      <SectionBand
        id="zones"
        surface="sky"
        spacing="compact"
        decorativeShape="sky-cloud"
        ariaLabelledBy="zones-heading"
        className="extra-band"
      >
        <h2 id="zones-heading">Zones</h2>
      </SectionBand>
    );

    const section = container.querySelector('section#zones');
    expect(section).toBeInTheDocument();
    expect(section).toHaveAttribute('aria-labelledby', 'zones-heading');
    expect(section).toHaveClass('wg-section', 'wg-section--sky', 'wg-section--compact', 'extra-band');
    expect(section?.querySelector('.wg-container')).toBeInTheDocument();

    const cloudBackdrop = section?.querySelector('.wg-cloud-backdrop');
    expect(cloudBackdrop).toBeInTheDocument();
    expect(cloudBackdrop).toHaveAttribute('aria-hidden', 'true');

    rerender(
      <SectionBand surface="navy" spacing="hero" decorativeShape="warm-glow">
        <p>Hero band</p>
      </SectionBand>
    );

    const glowSection = container.querySelector('section.wg-section--navy.wg-section--hero');
    expect(glowSection).toBeInTheDocument();
    const glowBackdrop = glowSection?.querySelector('.wg-glow-backdrop');
    expect(glowBackdrop).toBeInTheDocument();
    expect(glowBackdrop).toHaveAttribute('aria-hidden', 'true');
  });
});

describe('SectionHeading', () => {
  it('renders exact heading tag, eyebrow with line, accentWord with dot, subtitle, alignment, and action', () => {
    const { container, rerender } = render(
      <SectionHeading
        as="h1"
        id="hero-title"
        eyebrow="Early Learning"
        showEyebrowLine
        title="Play. Learn."
        accentWord="Grow"
        subtitle="Thoughtful preschool environments."
        align="center"
        action={<button type="button">Explore</button>}
        className="hero-heading"
      />
    );

    const wrapper = container.querySelector('.wg-section-heading.wg-section-heading--center.hero-heading');
    expect(wrapper).toBeInTheDocument();

    const eyebrow = wrapper?.querySelector('.wg-eyebrow');
    expect(eyebrow).toHaveTextContent('Early Learning');
    const eyebrowLine = eyebrow?.querySelector('.wg-eyebrow-line');
    expect(eyebrowLine).toBeInTheDocument();
    expect(eyebrowLine).toHaveAttribute('aria-hidden', 'true');

    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1).toHaveAttribute('id', 'hero-title');
    expect(h1).toHaveTextContent('Play. Learn. Grow.');
    expect(h1.querySelector('.wg-accent-dot')).toHaveTextContent('.');
    expect(screen.getByText('Thoughtful preschool environments.')).toHaveClass('wg-section-copy');
    expect(screen.getByRole('button', { name: 'Explore' })).toBeInTheDocument();

    rerender(
      <SectionHeading
        as="h3"
        title="Play. Learn. Grow"
        accentWord="Grow"
        align="start"
      />
    );

    const h3 = screen.getByRole('heading', { level: 3 });
    expect(h3).toHaveTextContent('Play. Learn. Grow.');
    expect(h3.textContent?.match(/Grow/g)).toHaveLength(1);
    expect(h3.querySelector('.wg-accent-dot')).toBeInTheDocument();
    expect(container.querySelector('.wg-section-heading--start')).toBeInTheDocument();
    expect(container.querySelector('.wg-eyebrow')).not.toBeInTheDocument();
  });

  it('does not duplicate accentWord or emit double dots when title or accentWord ends with punctuation', () => {
    const { rerender } = render(
      <SectionHeading title="Play. Learn. Grow." accentWord="Grow" />
    );

    const h2 = screen.getByRole('heading', { level: 2 });
    expect(h2).toHaveTextContent('Play. Learn. Grow.');
    expect(h2.textContent?.match(/Grow/g)).toHaveLength(1);
    expect(h2.textContent).not.toContain('..');
    expect(h2.querySelector('.wg-accent-dot')).toHaveTextContent('.');

    rerender(<SectionHeading title="Play. Learn." accentWord="Grow." />);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Play. Learn. Grow.');
    expect(screen.getByRole('heading', { level: 2 }).textContent).not.toContain('..');

    rerender(<SectionHeading title="Play. Learn. Grow." accentWord="Grow." />);
    const finalHeading = screen.getByRole('heading', { level: 2 });
    expect(finalHeading).toHaveTextContent('Play. Learn. Grow.');
    expect(finalHeading.textContent?.match(/Grow/g)).toHaveLength(1);
    expect(finalHeading.textContent).not.toContain('..');
  });
});

describe('SplitLayout and ResponsiveGrid', () => {
  it('applies SplitLayout ratio, reverseOnDesktop, and min-w-0 columns cleanly', () => {
    const { container } = render(
      <SplitLayout
        intro={<div>Intro panel</div>}
        ratio="hero"
        reverseOnDesktop
        className="custom-split"
      >
        <div>Main panel</div>
      </SplitLayout>
    );

    const wrap = container.querySelector('.wg-split-wrap');
    expect(wrap).toBeInTheDocument();

    const split = wrap?.querySelector('.wg-split.wg-split--hero.wg-split--reverse.custom-split');
    expect(split).toBeInTheDocument();

    const cols = split?.querySelectorAll('.wg-split-col');
    expect(cols).toHaveLength(2);
    expect(cols?.[0]).toHaveClass('wg-split-col--intro', 'min-w-0');
    expect(cols?.[1]).toHaveClass('wg-split-col--main', 'min-w-0');
    expect(screen.getByText('Intro panel')).toBeInTheDocument();
    expect(screen.getByText('Main panel')).toBeInTheDocument();
  });

  it('applies ResponsiveGrid columns, gap, and minItemWidth cleanly', () => {
    const { container, rerender } = render(
      <ResponsiveGrid columns={7} gap="lg" className="rooms-grid">
        <div>Room 1</div>
      </ResponsiveGrid>
    );

    const wrap = container.querySelector('.wg-grid-wrap');
    expect(wrap).toBeInTheDocument();
    const grid = wrap?.querySelector('.wg-grid.wg-grid--cols-7.wg-grid--gap-lg.rooms-grid');
    expect(grid).toBeInTheDocument();

    rerender(
      <ResponsiveGrid columns="auto" minItemWidth="260px" gap="sm">
        <div>Item</div>
      </ResponsiveGrid>
    );

    const autoGrid = container.querySelector('.wg-grid.wg-grid--cols-auto.wg-grid--gap-sm') as HTMLElement | null;
    expect(autoGrid).toBeInTheDocument();
    expect(autoGrid?.style.getPropertyValue('--wg-grid-min')).toBe('260px');
  });
});

describe('wondergarten.css isolation and accessibility rules', () => {
  it('scopes every selector strictly and includes container queries, focus-visible, reduced-motion, and forced-colors', async () => {
    const fs = (await import(/* @vite-ignore */ NODE_FS_SPECIFIER)) as {
      existsSync: (file: string) => boolean;
      readFileSync: (file: string, encoding: 'utf8') => string;
    };
    const path = (await import(/* @vite-ignore */ NODE_PATH_SPECIFIER)) as {
      resolve: (...segments: string[]) => string;
    };
    const proc = (await import(/* @vite-ignore */ NODE_PROCESS_SPECIFIER)) as {
      cwd: () => string;
    };
    const candidates = [
      path.resolve(proc.cwd(), 'src/components/wondergarten/wondergarten.css'),
      path.resolve(proc.cwd(), 'frontend/src/components/wondergarten/wondergarten.css'),
    ];
    const cssPath = candidates.find((candidate) => fs.existsSync(candidate));
    expect(cssPath).toBeDefined();
    const css = fs.readFileSync(cssPath!, 'utf8');
    const selectors = extractRuleSelectors(css);

    expect(selectors.length).toBeGreaterThan(20);

    for (const selectorGroup of selectors) {
      const individualSelectors = splitTopLevelSelectors(selectorGroup);
      for (const sel of individualSelectors) {
        expect(sel).toMatch(/^:where\(\[data-site="wondergarten"\],\s*\.wg-shell,\s*\.kg-page\)/);
      }
    }

    // Explicitly ensure zero unscoped global selectors or @font-face blocks anywhere
    expect(css).not.toMatch(/(?:^|\n|\})\s*:root\b/);
    expect(css).not.toMatch(/(?:^|\n|\})\s*body\b/);
    expect(css).not.toMatch(/(?:^|\n|\})\s*html\b/);
    expect(css).not.toMatch(/(?:^|\n|\})\s*\*\s*\{/);
    expect(css).not.toMatch(/@font-face\b/i);

    expect(css).toContain('@container');
    expect(css).toContain('container-type: inline-size');
    expect(css).toContain(':focus-visible');
    expect(css).toContain('prefers-reduced-motion: no-preference');
    expect(css).toContain('forced-colors: active');
    expect(css).toContain('--wg-ink-muted: #5a667a');
    expect(css).toContain('overflow-x: clip');
    expect(css).toContain('min-inline-size: 0');

    // Verify Task 2 primitive base classes exist in stylesheet
    for (const className of [
      '.wg-btn',
      '.wg-btn--yellow',
      '.wg-btn--navy',
      '.wg-btn--outline',
      '.wg-btn--ghost',
      '.wg-btn--icon-circle',
      '.wg-circle-cta',
      '.wg-card',
      '.wg-feature-tile',
      '.wg-zone-card',
      '.wg-media-frame',
      '.wg-tone-badge',
      '.wg-step-btn',
      '.wg-before-after',
      '.wg-quote-card',
      '.wg-cta-banner',
      '.wg-dialog',
      '.wg-state-box',
      '.wg-skeleton',
      '.wg-brochures',
    ]) {
      expect(css).toContain(className);
    }
  });

  it('flips SplitLayout tracks when reversed and resets navy surface tokens on light surfaces and interactive controls', async () => {
    const fs = (await import(/* @vite-ignore */ NODE_FS_SPECIFIER)) as {
      existsSync: (file: string) => boolean;
      readFileSync: (file: string, encoding: 'utf8') => string;
    };
    const path = (await import(/* @vite-ignore */ NODE_PATH_SPECIFIER)) as {
      resolve: (...segments: string[]) => string;
    };
    const proc = (await import(/* @vite-ignore */ NODE_PROCESS_SPECIFIER)) as {
      cwd: () => string;
    };
    const cssPath = [
      path.resolve(proc.cwd(), 'src/components/wondergarten/wondergarten.css'),
      path.resolve(proc.cwd(), 'frontend/src/components/wondergarten/wondergarten.css'),
    ].find((candidate) => fs.existsSync(candidate));
    expect(cssPath).toBeDefined();

    const css = fs.readFileSync(cssPath!, 'utf8');
    const rules = extractRuleBlocks(css);
    const findRuleBody = (selectorToken: string) =>
      rules
        .filter((rule) => rule.selector.includes(selectorToken))
        .map((rule) => rule.body)
        .join('\n');

    // 1. Reversed SplitLayout flips track widths with low-specificity :where(.wg-split--reverse)
    expect(css).toContain('.wg-split--sidebar-wide:where(.wg-split--reverse)');
    expect(findRuleBody('.wg-split--sidebar-wide:where(.wg-split--reverse)')).toContain(
      'minmax(0, 1fr) minmax(230px, 0.35fr)'
    );
    expect(css).toContain('.wg-split--hero:where(.wg-split--reverse)');
    expect(findRuleBody('.wg-split--hero:where(.wg-split--reverse)')).toContain(
      'minmax(0, 1.12fr) minmax(0, 0.88fr)'
    );

    // 2. Light surfaces and light containers reset navy surface custom properties
    for (const lightSelector of [
      '.wg-surface--canvas',
      '.wg-section--canvas',
      '.wg-surface--warm',
      '.wg-section--warm',
      '.wg-surface--sky',
      '.wg-section--sky',
      '.wg-surface--white',
      '.wg-section--white',
      '.wg-dialog',
      '.wg-state-box',
      '.wg-brochures',
    ]) {
      const body = findRuleBody(lightSelector);
      expect(body).toContain('--wg-heading-color: var(--wg-ink)');
      expect(body).toContain('--wg-copy-color: var(--wg-ink-body)');
      expect(body).toContain('--wg-muted-color: var(--wg-ink-muted)');
    }

    // 3. Navy surfaces provide light ghost/circle CTA/focus vars and controls consume them
    for (const navySelector of [
      '.wg-surface--navy',
      '.wg-section--navy',
      '.wg-cta-banner-hill',
      '.kg-cta-navy-hill',
    ]) {
      const body = findRuleBody(navySelector);
      expect(body).toContain('--wg-ghost-color: #ffffff');
      expect(body).toContain('--wg-circle-ring-border:');
      expect(body).toContain('--wg-circle-ring-hover-bg:');
      expect(body).toContain('--wg-circle-ring-hover-ink:');
      expect(body).toContain('--wg-surface-focus-ring: var(--wg-sun)');
    }

    const ghostBody = findRuleBody('.wg-btn--ghost');
    expect(ghostBody).toContain('color: var(--wg-ghost-color');
    expect(ghostBody).toContain('var(--wg-ghost-hover');

    const circleRingBody = findRuleBody('.wg-circle-cta-ring');
    expect(circleRingBody).toContain('var(--wg-circle-ring-border');
    expect(circleRingBody).toContain('var(--wg-circle-ring-hover-bg');
    expect(circleRingBody).toContain('var(--wg-circle-ring-hover-ink');

    // 4. Deferred T1/T2 polish rules: skip-link :focus, Poppins weight 700, brochure wrapping, forced-colors disabled & skeleton-line
    expect(css).toContain('.wg-skip-link:focus');
    expect(findRuleBody('.wg-section-title--h1')).toContain('font-weight: 700');
    expect(findRuleBody('.wg-cta-banner-title')).toContain('font-weight: 700');
    expect(findRuleBody('.wg-cta-banner-hill')).not.toContain('border-radius: 0 56% 0 0 / 0 92% 0 0');
    expect(css).toContain('--wg-shadow-sun: 0 2px 6px');
    expect(findRuleBody('.wg-brochure-btn')).toContain('overflow-wrap: anywhere');

    const forcedColorsSection = css.slice(css.indexOf('@media (forced-colors: active)'));
    expect(forcedColorsSection).toContain('.wg-cta-banner--navy-hill');
    expect(forcedColorsSection).toContain('.wg-btn:disabled');
    expect(forcedColorsSection).toContain('GrayText');
    expect(forcedColorsSection).toContain('.wg-skeleton-line');
  });
});
