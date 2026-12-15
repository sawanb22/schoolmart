import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { server } from '@/test/msw/server';
import { ResourcesEditor } from '@/admin/components/wondergarten/ResourcesEditor';
import { ResourcesPage } from './ResourcesPage';
import {
  DEFAULT_RESOURCES_CONFIG,
  isCleanGuideHref,
  resolveDownloadAction,
  resolveGuideAction,
  resourcesConfig,
} from './resourcesConfig';
import { extractRuleSelectors, splitTopLevelSelectors } from './cssTestHelpers';

const NODE_FS_SPECIFIER: string = 'node:fs';
const NODE_PATH_SPECIFIER: string = 'node:path';
const NODE_PROCESS_SPECIFIER: string = 'node:process';

vi.mock('@/hooks/useHubLegacy', () => ({
  useHubLegacy: () => ({ data: { cards: [{ slug: 'planning-checklist' }, { slug: 'retired', active: false }] }, loading: false }),
}));

function renderWithProviders(ui: ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/resources']}>{ui}</MemoryRouter>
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

function signIn() {
  localStorage.setItem('cm_token', 'signed-in-token');
  localStorage.setItem(
    'cm_user',
    JSON.stringify({ id: 1, name: 'Test Planner', email: 'planner@example.com', role: 'customer' })
  );
}

const pageValue = {
  hero: {
    heading: {
      title: 'Resources & Guides for Early Years',
      subtitle: 'Planning guides, answers and brochures.',
    },
  },
  guides: {
    items: [
      {
        id: 'guide-planning',
        title: 'Classroom Planning Checklist',
        summary: 'A room-by-room checklist for directors.',
        audience: 'Directors & Owners',
        brochureSlug: 'planning-checklist',
        visible: true,
      },
      {
        id: 'guide-care',
        title: 'Care & Maintenance Notes',
        summary: 'Routine checks for operations teams.',
        audience: 'Operations',
        href: '/resources/care',
        visible: true,
      },
      {
        id: 'guide-missing',
        title: 'Missing Brochure Guide',
        summary: 'This guide has no valid destination.',
        audience: 'Teachers',
        brochureSlug: '../private-file',
        visible: true,
      },
    ],
  },
  faqs: {
    items: [
      {
        id: 'faq-account',
        question: 'Do I need an account to download a guide?',
        answer: 'Yes. Sign in on Schoolmart and return to the selected brochure.',
        visible: true,
      },
    ],
  },
  downloads: {
    items: [
      {
        id: 'download-planning',
        title: 'Planning Checklist Brochure',
        description: 'Room-by-room checks.',
        categoryTag: 'Planning',
        brochureSlug: 'planning-checklist',
        visible: true,
      },
      {
        id: 'download-missing',
        title: 'Missing Brochure',
        description: 'No catalogue card is published for this item.',
        categoryTag: 'Archive',
        brochureSlug: '/uploads/private.pdf',
        visible: true,
      },
    ],
  },
  closingCta: { visible: false },
};

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  server.use(
    http.get('*/api/pages/wondergarten/navigation', () =>
      HttpResponse.json({ pageData: {}, publishedPaths: [] })
    )
  );
});

afterEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vi.restoreAllMocks();
});

describe('Wondergarten Resources (#20)', () => {
  it('normalizes defaults, rejects direct file URLs and legacy links, and validates brochure slugs', () => {
    const defaults = resourcesConfig(undefined);
    expect(defaults.guides.items).toEqual([]);
    expect(defaults.faqs.items.length).toBeGreaterThan(0);
    expect(defaults.downloads.items).toEqual([]);
    expect(JSON.stringify(DEFAULT_RESOURCES_CONFIG)).not.toMatch(/uploads|\/p\/|tokens?=/i);

    const sanitized = resourcesConfig({
      hero: { primaryCta: { label: 'Legacy link', href: '/p/old-page', visible: true } },
      guides: {
        items: [
          {
            id: 'guide-bad',
            title: 'Bad guide',
            href: '/uploads/private.pdf',
            brochureSlug: '../secret',
            fileUrl: '/uploads/private.pdf',
            visible: true,
          },
        ],
      },
      faqs: {
        items: [
          {
            id: 'faq-safe',
            question: 'Where is the file?',
            answer: 'Files open from the catalogue.',
            fileUrl: '/uploads/private.pdf',
            token: 'secret-token',
            visible: true,
          },
        ],
      },
      downloads: {
        items: [
          {
            id: 'download-bad',
            title: 'Bad download',
            brochureSlug: '../secret',
            fileUrl: '/uploads/private.pdf',
            token: 'secret-token',
            visible: true,
          },
          {
            id: 'download-good',
            title: 'Good download',
            brochureSlug: 'planning-guide',
            visible: true,
          },
        ],
      },
    });

    expect(sanitized.hero.primaryCta.href).toBe('');
    expect(sanitized.guides.items[0].href).toBe('');
    expect(sanitized.guides.items[0].brochureSlug).toBe('');
    expect(sanitized.downloads.items[0].brochureSlug).toBe('');
    expect(sanitized.downloads.items[1].brochureSlug).toBe('planning-guide');

    const serialized = JSON.stringify(sanitized);
    expect(serialized).not.toContain('/uploads/');
    expect(serialized).not.toContain('secret-token');

    expect(isCleanGuideHref('/resources/care')).toBe(true);
    expect(isCleanGuideHref('#resource-faqs')).toBe(true);
    expect(isCleanGuideHref('/catalogues?token=secret')).toBe(false);
    expect(isCleanGuideHref('/p/legacy')).toBe(false);
    expect(isCleanGuideHref('/uploads/private.pdf')).toBe(false);
    expect(isCleanGuideHref('https://example.com/guide')).toBe(false);

    expect(resolveGuideAction(sanitized.guides.items[0])).toEqual({ kind: 'unavailable' });
    expect(resolveDownloadAction(sanitized.downloads.items[0])).toEqual({ kind: 'unavailable' });
    expect(resolveDownloadAction(sanitized.downloads.items[1])).toEqual({
      kind: 'handoff',
      slug: 'planning-guide',
    });
  });

  it('renders grouped guides, accessible FAQs and brochure handoffs while flagging missing brochures', () => {
    const config = resourcesConfig(pageValue);
    const { container } = renderWithProviders(
      <ResourcesPage value={config} publishedPaths={new Set(['/resources/care'])} />
    );

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Resources & Guides for Early Years'
    );

    const planningCard = screen
      .getByRole('heading', { level: 3, name: 'Classroom Planning Checklist' })
      .closest('article')!;
    expect(within(planningCard).getByText('Directors & Owners')).toBeInTheDocument();
    expect(within(planningCard).getByRole('link', { name: 'Log in to download' })).toHaveAttribute(
      'href',
      expect.stringContaining('/catalogues?brochure=planning-checklist')
    );

    const careCard = screen
      .getByRole('heading', { level: 3, name: 'Care & Maintenance Notes' })
      .closest('article')!;
    expect(within(careCard).getByRole('link', { name: 'Open guide' })).toHaveAttribute(
      'href',
      '/resources/care'
    );

    const missingGuide = screen
      .getByRole('heading', { level: 3, name: 'Missing Brochure Guide' })
      .closest('article')!;
    expect(within(missingGuide).queryByRole('link')).toBeNull();
    expect(within(missingGuide).getAllByText('Currently unavailable').length).toBeGreaterThan(0);

    const faqTrigger = screen.getByRole('button', {
      name: 'Do I need an account to download a guide?',
    });
    expect(faqTrigger).toHaveAttribute('aria-expanded', 'false');
    expect(
      screen.getByText('Yes. Sign in on Schoolmart and return to the selected brochure.')
    ).not.toBeVisible();
    fireEvent.click(faqTrigger);
    expect(faqTrigger).toHaveAttribute('aria-expanded', 'true');
    expect(
      screen.getByText('Yes. Sign in on Schoolmart and return to the selected brochure.')
    ).toBeVisible();

    expect(screen.getByText(/You are signed out/)).toBeInTheDocument();

    const downloadRow = screen.getByText('Planning Checklist Brochure').closest('li')!;
    expect(within(downloadRow).getByRole('link', { name: 'Log in to download' })).toHaveAttribute(
      'href',
      expect.stringContaining('/catalogues?brochure=planning-checklist')
    );

    const missingDownload = screen.getByText('Missing Brochure').closest('li')!;
    expect(within(missingDownload).queryByRole('link')).toBeNull();
    expect(within(missingDownload).getByRole('button', { name: 'Currently unavailable' })).toBeDisabled();

    for (const anchor of Array.from(container.querySelectorAll('a'))) {
      const href = anchor.getAttribute('href') || '';
      expect(href).not.toContain('/uploads/');
      expect(href).not.toMatch(/\.(?:pdf|docx?|zip)(?:[?#]|$)/i);
      expect(href).not.toContain('/p/');
      expect(href).not.toMatch(/token=/i);
    }
  });

  it('keeps the same main-site brochure handoff for signed-out and signed-in visitors', () => {
    const config = resourcesConfig(pageValue);

    const signedOut = renderWithProviders(
      <ResourcesPage value={config} publishedPaths={new Set()} />
    );
    const signedOutLinks = screen.getAllByRole('link', { name: 'Log in to download' });
    expect(signedOutLinks.length).toBeGreaterThan(0);
    for (const link of signedOutLinks) {
      const href = link.getAttribute('href') || '';
      expect(new URL(href).pathname).toBe('/catalogues');
      expect(new URL(href).searchParams.get('brochure')).toBe('planning-checklist');
      expect(href).not.toContain('signed-in-token');
    }
    signedOut.unmount();

    signIn();
    renderWithProviders(<ResourcesPage value={config} publishedPaths={new Set()} />);
    const signedInLinks = screen.getAllByRole('link', { name: 'Download guide' });
    expect(signedInLinks.length).toBeGreaterThan(0);
    for (const link of signedInLinks) {
      const href = link.getAttribute('href') || '';
      expect(new URL(href).pathname).toBe('/catalogues');
      expect(new URL(href).searchParams.get('brochure')).toBe('planning-checklist');
      expect(href).not.toContain('signed-in-token');
    }
    expect(screen.queryByText(/You are signed out/)).toBeNull();
  });

  it('disables handoff actions in preview without hiding the editable content', () => {
    const config = resourcesConfig(pageValue);
    const { container } = renderWithProviders(
      <ResourcesPage value={config} isPreview publishedPaths={new Set()} />
    );

    expect(screen.getByRole('heading', { level: 3, name: 'Classroom Planning Checklist' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Do I need an account to download a guide?' })).toBeInTheDocument();

    const previewButtons = screen.getAllByRole('button', { name: 'Preview only' });
    expect(previewButtons.length).toBeGreaterThan(0);
    for (const button of previewButtons) {
      expect(button).toBeDisabled();
    }
    expect(container.querySelector('a[href]:not(.wg-skip-link)')).toBeNull();
    expect(container.querySelector('a[href*="/catalogues?brochure"]')).toBeNull();
    expect(screen.queryByRole('link', { name: 'Download guide' })).toBeNull();
  });

  it('renders explicit empty states and keeps the page heading accessible when content is empty', () => {
    const empty = resourcesConfig({
      hero: { visible: false },
      guides: { items: [] },
      faqs: { items: [] },
      downloads: { items: [] },
      closingCta: { visible: false },
    });
    const { container } = renderWithProviders(
      <ResourcesPage value={empty} publishedPaths={new Set()} />
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Resources & Guides' })).toHaveClass('sr-only');
    expect(screen.getByText(DEFAULT_RESOURCES_CONFIG.guides.emptyMessage)).toBeInTheDocument();
    expect(screen.getByText(DEFAULT_RESOURCES_CONFIG.faqs.emptyMessage)).toBeInTheDocument();
    expect(screen.getByText(DEFAULT_RESOURCES_CONFIG.downloads.emptyMessage)).toBeInTheDocument();
    expect(container.querySelector('a[href*="/catalogues"]')).toBeNull();
    expect(screen.queryByText(DEFAULT_RESOURCES_CONFIG.downloads.signedOutNote)).toBeNull();
  });

  it('edits guides and FAQs, rejects invalid brochure slugs, and previews saved CMS state', () => {
    const onChange = vi.fn();
    const initial = resourcesConfig({ downloads: pageValue.downloads });

    const renderEditor = (value: typeof initial) =>
      renderWithProviders(<ResourcesEditor value={value} onChange={onChange} />);

    const first = renderEditor(initial);
    fireEvent.change(screen.getByLabelText('Page heading'), {
      target: { value: 'Updated Resources Library' },
    });
    const afterTitle = onChange.mock.calls[0][0];
    first.unmount();

    const second = renderEditor(afterTitle);
    fireEvent.click(screen.getByLabelText('Show Planning Guides section'));
    const afterHide = onChange.mock.calls[1][0];
    expect(afterHide.guides.visible).toBe(false);
    second.unmount();

    const third = renderEditor(afterHide);
    fireEvent.click(screen.getByRole('button', { name: 'Add FAQ' }));
    const afterAdd = onChange.mock.calls[2][0];
    expect(afterAdd.faqs.items).toHaveLength(initial.faqs.items.length + 1);
    third.unmount();

    const fourth = renderEditor(afterAdd);
    expect(
      screen.getAllByText('Published catalogue card slug. No PDF or /uploads URLs are stored here.')
        .length
    ).toBeGreaterThan(0);
    const slugInputs = screen.getAllByLabelText('Download brochure slug');
    fireEvent.change(slugInputs[0], { target: { value: 'Bad Slug!' } });
    const afterSlug = onChange.mock.calls[3][0];
    expect(afterSlug.downloads.items[0].brochureSlug).toBe('Bad Slug!');
    expect(resourcesConfig(afterSlug).downloads.items[0].brochureSlug).toBe('');
    fourth.unmount();
    const typing = renderEditor({ ...afterAdd, downloads: { ...afterAdd.downloads, items: [
      { ...afterAdd.downloads.items[0], brochureSlug: 'planning-' },
    ] } });
    expect(screen.getByLabelText('Download brochure slug')).toHaveValue('planning-');
    typing.unmount();

    const { unmount } = renderWithProviders(
      <ResourcesPage value={afterHide} publishedPaths={new Set()} />
    );
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Updated Resources Library'
    );
    expect(screen.queryByRole('heading', { level: 2, name: /Guides for Classroom/ })).toBeNull();
    unmount();
  });

  it('keeps resources.css strictly scoped under the resources page selector', async () => {
    const css = await readFrontendFile('components/wondergarten/resources.css');
    expect(css).toMatch(/@import\s+['"]\.\/wondergarten\.css['"];/);
    expect(css).not.toMatch(/(?:^|\n|\})\s*:root\b/);
    expect(css).not.toMatch(/(?:^|\n|\})\s*body\b/);
    expect(css).not.toMatch(/(?:^|\n|\})\s*html\b/);
    expect(css).not.toMatch(/(?:^|\n|\})\s*\*\s*\{/);
    expect(css).not.toMatch(/@font-face\b/i);

    const selectors = extractRuleSelectors(css);
    expect(selectors.length).toBeGreaterThan(20);
    for (const group of selectors) {
      for (const selector of splitTopLevelSelectors(group)) {
        expect(selector).toMatch(/\.wg-res-page\b/);
      }
    }
  });
});

it('withholds unlisted guides and missing or inactive catalogue references', () => {
  const value = resourcesConfig(pageValue);
  value.guides.items[0].brochureSlug = 'not-listed';
  value.downloads.items[0].brochureSlug = 'retired';
  const { container } = renderWithProviders(<ResourcesPage value={value} publishedPaths={new Set()} />);
  expect(container.querySelector('a[href*="brochure="]')).toBeNull();
  expect(container.querySelector('a[href="/resources/care"]')).toBeNull();
});
