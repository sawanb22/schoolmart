import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { server } from '@/test/msw/server';
import { SiteContentProvider } from '@/contexts/SiteContentContext';
import Header from '@/components/layout/header';
import Footer from '@/components/layout/footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageCardGridSkeleton } from '@/components/ui/page-skeleton';
import GenericPageRenderer from '@/components/cms/GenericPageRenderer';
import {
  ActionButton,
  BeforeAfterShowcase,
  DetailDialog,
  FeatureCard,
  MediaCard,
  QuoteCarousel,
  SectionBand,
  StepSequence,
  WondergartenLink,
  WondergartenMedia,
  WondergartenShell,
} from './index';
import {
  extractRuleBlocks,
  extractRuleSelectors,
  splitTopLevelSelectors,
} from './cssTestHelpers';

const NODE_FS_SPECIFIER: string = 'node:fs';
const NODE_PATH_SPECIFIER: string = 'node:path';
const NODE_PROCESS_SPECIFIER: string = 'node:process';

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
    },
  });
}

function renderWithAppProviders(ui: ReactElement, initialEntry = '/') {
  const queryClient = createTestQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <SiteContentProvider>
        <MemoryRouter initialEntries={[initialEntry]}>{ui}</MemoryRouter>
      </SiteContentProvider>
    </QueryClientProvider>
  );
}

async function readFrontendFile(relPathFromSrc: string): Promise<string> {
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
    path.resolve(proc.cwd(), 'src', relPathFromSrc),
    path.resolve(proc.cwd(), 'frontend/src', relPathFromSrc),
  ];
  const targetPath = candidates.find((candidate) => fs.existsSync(candidate));
  expect(targetPath, `Expected file for ${relPathFromSrc}`).toBeDefined();
  return fs.readFileSync(targetPath!, 'utf8');
}

describe('Schoolmart & Wondergarten Isolation Verification', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    server.use(http.get('*/api/content', () => HttpResponse.json({})));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('keeps Schoolmart UI, Header, Footer, and GenericPageRenderer routes isolated from Wondergarten shells and attributes', () => {
    server.use(http.get('*/api/pages/wondergarten/navigation', () => HttpResponse.json({
      pageData: {}, publishedPaths: ['/', '/design-planning'],
    })));
    const { container } = renderWithAppProviders(
      <>
        <div data-testid="schoolmart-root">
          <Header />
          <Card data-testid="schoolmart-card">
            <CardHeader>
              <CardTitle>Institutional Lab Setup</CardTitle>
            </CardHeader>
            <CardContent>
              <Button type="button">Request Lab Quote</Button>
            </CardContent>
          </Card>
          <GenericPageRenderer
            page={{
              id: 50,
              title: 'Smart Classrooms',
              slug: 'smart-classrooms',
              template: 'article',
            }}
            pageData={{
              heroTitle: 'Smart Classrooms',
              body: '<p>Interactive display ecosystems for colleges and K-12 campuses.</p>',
            }}
          />
          <Footer />
        </div>

        <div data-testid="wondergarten-root">
          <WondergartenShell as="section" surface="navy">
            <SectionBand surface="navy">
              <FeatureCard
                variant="tile"
                title="Early Learning Safety"
                description="Rounded edges across classrooms."
                href="/design-planning"
              />
              <MediaCard
                variant="project"
                title="Little Explorers"
                location="Bengaluru"
                image="/images/kindergarten/project-little-explorers.jpg"
                onClick={() => {}}
              />
            </SectionBand>
          </WondergartenShell>
          <GenericPageRenderer
            page={{
              id: 12,
              title: 'Kindergarten Design',
              slug: 'kindergarten-design',
              template: 'article',
            }}
          />
          <GenericPageRenderer
            site="wondergarten"
            page={{
              id: 13,
              title: 'Wonder Room',
              slug: 'wondergarten-wonder-room',
              template: 'article',
            }}
            pageData={{
              heroTitle: 'Wonder Room',
              body: '<p>Holistic early-years classroom environment.</p>',
            }}
          />
          <GenericPageRenderer
            site="wondergarten"
            page={{
              id: 14,
              title: 'Learning Resources',
              slug: 'wondergarten-page-learning-resources',
              template: 'grid',
            }}
            pageData={{
              heroTitle: 'Learning Resources',
              cards: [{ title: 'Sensory Kit', description: 'Tactile exploration kit.' }],
            }}
          />
        </div>
      </>
    );

    const schoolmartRoot = screen.getByTestId('schoolmart-root');
    expect(schoolmartRoot.querySelector('[data-site="wondergarten"]')).toBeNull();
    expect(schoolmartRoot.querySelector('.wg-shell')).toBeNull();
    expect(schoolmartRoot.querySelector('.kg-page')).toBeNull();

    const header = schoolmartRoot.querySelector('header');
    const footer = schoolmartRoot.querySelector('footer');
    const schoolmartCard = screen.getByTestId('schoolmart-card');
    const schoolmartBtn = screen.getByRole('button', { name: 'Request Lab Quote' });
    const schoolmartMain = schoolmartRoot.querySelector('main');

    for (const el of [header, footer, schoolmartCard, schoolmartBtn, schoolmartMain]) {
      expect(el).toBeInTheDocument();
      expect(el).not.toHaveAttribute('data-site', 'wondergarten');
      expect(el).not.toHaveClass('wg-shell');
      expect(el).not.toHaveClass('kg-page');
      expect(el?.closest('[data-site="wondergarten"], .wg-shell, .kg-page')).toBeNull();
    }

    const wondergartenRoot = screen.getByTestId('wondergarten-root');
    const wgShells = wondergartenRoot.querySelectorAll('[data-site="wondergarten"].wg-shell');
    expect(wgShells.length).toBeGreaterThanOrEqual(2);
    expect(wondergartenRoot.querySelector('article.kg-page[data-site="wondergarten"].wg-shell')).toBeInTheDocument();
    expect(wondergartenRoot.querySelectorAll('main')).toHaveLength(0);
    expect(container.querySelectorAll('main')).toHaveLength(1);

    const defaultSkeleton = renderWithAppProviders(<PageCardGridSkeleton cardCount={2} />);
    expect(defaultSkeleton.container.querySelector('main.animate-pulse')).toBeInTheDocument();

    const divSkeleton = renderWithAppProviders(<PageCardGridSkeleton cardCount={2} as="div" />);
    expect(divSkeleton.container.querySelector('div.animate-pulse')).toBeInTheDocument();
    expect(divSkeleton.container.querySelectorAll('main')).toHaveLength(0);
  });

  it('scopes wondergarten.css and kindergarten-page.css cleanly and keeps App.tsx free of synchronous Wondergarten imports', async () => {
    const [wgCss, kgCss, indexCss, appTsx] = await Promise.all([
      readFrontendFile('components/wondergarten/wondergarten.css'),
      readFrontendFile('components/cms/kindergarten-page.css'),
      readFrontendFile('index.css'),
      readFrontendFile('App.tsx'),
    ]);

    const wgSelectors = extractRuleSelectors(wgCss);
    expect(wgSelectors.length).toBeGreaterThan(20);
    for (const group of wgSelectors) {
      for (const sel of splitTopLevelSelectors(group)) {
        expect(sel).toMatch(/^:where\(\[data-site="wondergarten"\],\s*\.wg-shell,\s*\.kg-page\)/);
      }
    }

    expect(wgCss).not.toMatch(/(?:^|\n|\})\s*:root\b/);
    expect(wgCss).not.toMatch(/(?:^|\n|\})\s*body\b/);
    expect(wgCss).not.toMatch(/(?:^|\n|\})\s*html\b/);
    expect(wgCss).not.toMatch(/(?:^|\n|\})\s*\*\s*\{/);
    expect(wgCss).not.toMatch(/@font-face\b/i);

    expect(kgCss).toMatch(/@import\s+['"]\.\.\/wondergarten\/wondergarten\.css['"];/);
    expect(kgCss).not.toMatch(/@font-face\b/i);
    expect(kgCss).toContain('--kg-canvas: var(--wg-canvas)');
    expect(kgCss).toContain('--kg-ink: var(--wg-ink)');
    expect(kgCss).toContain('--kg-sun: var(--wg-sun)');

    const kgSelectors = extractRuleSelectors(kgCss);
    expect(kgSelectors.length).toBeGreaterThan(20);
    expect(kgSelectors[0]).toBe('.kg-page');
    for (const group of kgSelectors) {
      for (const sel of splitTopLevelSelectors(group)) {
        expect(sel).toMatch(/^\.kg-page\b/);
      }
    }

    // kindergarten-page.css must not override wondergarten.css's :focus-visible outline rule,
    // and wondergarten.css must apply the sun focus ring to .kg-cta-navy-hill.
    expect(kgSelectors.some((sel) => sel.includes(':focus-visible'))).toBe(false);
    expect(kgCss).not.toContain(':focus-visible');

    const sunFocusRule = extractRuleBlocks(wgCss).find((rule) =>
      rule.body.includes('--wg-surface-focus-ring: var(--wg-sun)')
    );
    expect(sunFocusRule).toBeDefined();
    expect(sunFocusRule!.selector).toContain('.kg-cta-navy-hill');

    expect(indexCss).not.toContain('wondergarten.css');
    expect(indexCss).not.toContain('kindergarten-page.css');

    // Preserve 170 KB entry bundle budget: App.tsx must only lazy-load WondergartenSiteLayout (no sync Wondergarten UI or KindergartenPage)
    expect(appTsx).not.toMatch(/import\s+[^'"]*\bfrom\s+['"]@\/components\/wondergarten/);
    expect(appTsx).not.toMatch(/^\s*import\s+['"]@\/components\/wondergarten/m);
    expect(appTsx).toMatch(/lazy\(\(\)\s*=>\s*import\(['"]@\/components\/wondergarten\/WondergartenSiteLayout['"]\)\)/);
    expect(appTsx).not.toMatch(/KindergartenPage/);
    expect(appTsx).not.toMatch(/wondergarten\.css/);
    expect(appTsx).toMatch(/lazy\(\(\)\s*=>\s*import\(['"]@\/components\/cms\/GenericPageRenderer['"]\)\)/);
  });

  it('extractRuleSelectors stops at semicolon-terminated statements and catches injected global or @font-face rules after @import', () => {
    const sampleAfterImport = `
      @charset "UTF-8";
      @import '../wondergarten/wondergarten.css';
      @import url("https://example.com/a;b.css");
      @import url(https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700);
      @layer tokens, components;
      .kg-page { color: #1a2b49; }
    `;
    expect(extractRuleSelectors(sampleAfterImport)).toEqual(['.kg-page']);

    const injectedGlobalAfterImport = `
      @import '../wondergarten/wondergarten.css';
      body { margin: 0; }
      .kg-page { color: #1a2b49; }
    `;
    expect(extractRuleSelectors(injectedGlobalAfterImport)).toEqual(['body', '.kg-page']);

    const injectedFontFaceAfterImport = `
      @import '../wondergarten/wondergarten.css';
      @font-face { font-family: "LeakedFont"; src: url("/leak.woff2"); }
      .kg-page { color: #1a2b49; }
    `;
    expect(extractRuleSelectors(injectedFontFaceAfterImport)).toEqual(['@font-face', '.kg-page']);
  });

  it('enforces deferred focus-ring, target=_blank rel, and circle media aspect fixes', async () => {
    const wgCss = await readFrontendFile('components/wondergarten/wondergarten.css');

    // Interactive cards (.wg-card, .wg-feature-tile, .wg-zone-card) must NOT override --wg-surface-focus-ring
    const surfaceFocusBlock = wgCss.match(
      /([\s\S]*?\{[^}]*--wg-surface-focus-ring:\s*var\(--wg-focus-ring\)[^}]*\})/
    );
    expect(surfaceFocusBlock).not.toBeNull();
    expect(surfaceFocusBlock![1]).not.toContain('.wg-card');
    expect(surfaceFocusBlock![1]).not.toContain('.wg-feature-tile');
    expect(surfaceFocusBlock![1]).not.toContain('.wg-zone-card');

    expect(wgCss).toContain('--wg-inner-focus-ring: var(--wg-focus-ring)');

    const { container } = renderWithAppProviders(
      <WondergartenShell surface="navy">
        <WondergartenLink href="/brochure" target="_blank">
          Open Brochure
        </WondergartenLink>
        <WondergartenMedia
          src="/images/kindergarten/testimonial-founder.jpg"
          alt="Founder portrait"
          frame="circle"
        />
      </WondergartenShell>
    );

    const blankLink = screen.getByRole('link', { name: 'Open Brochure' });
    expect(blankLink).toHaveAttribute('target', '_blank');
    expect(blankLink.getAttribute('rel')).toContain('noopener');
    expect(blankLink.getAttribute('rel')).toContain('noreferrer');

    const circleFrame = container.querySelector('.wg-media-frame--circle');
    expect(circleFrame).toBeInTheDocument();
    expect(circleFrame).not.toHaveClass('wg-media-frame--card');
    expect(circleFrame).toHaveClass('wg-media-frame--square');
  });

  it('ensures interactive Wondergarten primitives support keyboard navigation and non-empty accessible names', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    const onFeature = vi.fn();
    const onMedia = vi.fn();
    const onStep = vi.fn();
    const onCloseDialog = vi.fn();

    const { container } = renderWithAppProviders(
      <WondergartenShell>
        <ActionButton variant="yellow" onClick={onAction}>
          Explore Solutions
        </ActionButton>
        <FeatureCard
          variant="arched"
          title="Active Play"
          icon="play"
          tone="sky"
          image="/images/kindergarten/zone-active-play.jpg"
          onClick={onFeature}
        />
        <MediaCard
          variant="category"
          title="Tables & Chairs"
          image="/images/kindergarten/product-tables-chairs.jpg"
          onClick={onMedia}
        />
        <StepSequence
          steps={[
            { id: 'plan', label: 'Plan', tone: 'plan' },
            { id: 'design', label: 'Design', tone: 'design' },
          ]}
          onStepClick={onStep}
        />
        <BeforeAfterShowcase
          mode="toggle"
          beforeImage="/images/before.jpg"
          beforeAlt="Empty classroom"
          afterImage="/images/after.jpg"
          afterAlt="Completed classroom"
        />
        <QuoteCarousel
          items={[
            { id: 'q1', quote: 'Warm spaces.', author: 'Priya Sharma', initials: 'PS' },
            { id: 'q2', quote: 'Great durability.', author: 'Raghavendra Nair', initials: 'RN' },
          ]}
        />
        <DetailDialog
          open
          onClose={onCloseDialog}
          badge="Zone"
          title="Reading Nook"
          description="Acoustic story seating."
        />
      </WondergartenShell>
    );

    const interactiveEls = Array.from(
      container.querySelectorAll<HTMLElement>('.wg-shell button, .wg-shell a')
    );
    expect(interactiveEls.length).toBeGreaterThan(5);
    for (const el of interactiveEls) {
      const accessibleName = (el.getAttribute('aria-label') || el.textContent || '').trim();
      expect(accessibleName.length).toBeGreaterThan(0);
    }

    const actionBtn = screen.getByRole('button', { name: 'Explore Solutions' });
    actionBtn.focus();
    await user.keyboard('{Enter}');
    expect(onAction).toHaveBeenCalledTimes(1);

    const featureBtn = screen.getByRole('button', { name: /Active Play/i });
    featureBtn.focus();
    await user.keyboard(' ');
    expect(onFeature).toHaveBeenCalledTimes(1);

    const mediaBtn = screen.getByRole('button', { name: /Tables & Chairs/i });
    mediaBtn.focus();
    await user.keyboard('{Enter}');
    expect(onMedia).toHaveBeenCalledTimes(1);

    const designStepBtn = screen.getByRole('button', { name: 'Design' });
    designStepBtn.focus();
    await user.keyboard('{Enter}');
    expect(onStep).toHaveBeenCalledWith(expect.objectContaining({ id: 'design' }), 1);

    const afterTab = screen.getByRole('button', { name: 'After' });
    afterTab.focus();
    await user.keyboard('{Enter}');
    expect(afterTab).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByAltText('Completed classroom')).toBeInTheDocument();

    const nextQuoteBtn = screen.getByRole('button', { name: 'Next testimonial' });
    nextQuoteBtn.focus();
    await user.keyboard('{Enter}');
    expect(screen.getByText(/Great durability\./i)).toBeInTheDocument();

    const dialog = container.querySelector('dialog.wg-dialog') as HTMLDialogElement;
    fireEvent(dialog, new Event('cancel', { cancelable: true }));
    expect(onCloseDialog).toHaveBeenCalledTimes(1);
  });
});
