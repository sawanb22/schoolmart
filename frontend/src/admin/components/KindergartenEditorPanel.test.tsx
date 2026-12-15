import React, { useState } from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor, within, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { server } from '@/test/msw/server';
import {
  DEFAULT_KINDERGARTEN_CONFIG,
  resolveKindergartenConfig,
  type KindergartenLayoutConfig,
} from '@/components/cms/kindergarten-config';
import KindergartenEditorPanel from './KindergartenEditorPanel';
import UnifiedPageEditor from './UnifiedPageEditor';

interface MockCategory {
  id: number;
  name: string;
  slug: string;
  page: string;
  _count?: { products: number };
}

const DEFAULT_FURNITURE_CATEGORIES: MockCategory[] = [
  {
    id: 1,
    name: 'Kindergarten Tables & Chairs',
    slug: 'kindergarten-tables-chairs',
    page: 'furniture',
    _count: { products: 2 },
  },
  {
    id: 2,
    name: 'Kindergarten Storage',
    slug: 'kindergarten-storage',
    page: 'furniture',
    _count: { products: 3 },
  },
  {
    id: 3,
    name: 'Kindergarten Reading Nooks',
    slug: 'kindergarten-reading-nooks',
    page: 'furniture',
    _count: { products: 1 },
  },
  {
    id: 4,
    name: 'Kindergarten Soft Play',
    slug: 'kindergarten-soft-play',
    page: 'furniture',
    _count: { products: 0 },
  },
  {
    id: 5,
    name: 'Classroom Desks',
    slug: 'classroom-desks',
    page: 'furniture',
    _count: { products: 5 },
  },
];

function renderWithRouter(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
    },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

function ControlledKindergartenEditor({
  initialPageData = {},
  onChangeSpy,
}: {
  initialPageData?: Record<string, unknown>;
  onChangeSpy: (next: KindergartenLayoutConfig) => void;
}) {
  const [pageData, setPageData] = useState<Record<string, unknown>>(initialPageData);

  return (
    <KindergartenEditorPanel
      pageData={pageData}
      onChange={(nextLayout) => {
        onChangeSpy(nextLayout);
        setPageData((prev) => ({ ...prev, kindergartenLayout: nextLayout }));
      }}
    />
  );
}

async function waitForCategoriesLoaded() {
  await waitFor(
    () => {
      expect(screen.getByText('2 products')).toBeInTheDocument();
    },
    { timeout: 5000 }
  );
}

describe('KindergartenEditorPanel', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(window, 'alert').mockImplementation(() => {});
  });

  it('fetches GET /api/products/categories?page=furniture on mount and renders category options + live product counts for the 4 showcase cards', async () => {
    let capturedPageParam: string | null = null;

    server.use(
      http.get('*/api/products/categories', ({ request }) => {
        const url = new URL(request.url);
        capturedPageParam = url.searchParams.get('page');
        return HttpResponse.json(DEFAULT_FURNITURE_CATEGORIES);
      })
    );

    renderWithRouter(<KindergartenEditorPanel pageData={{}} onChange={vi.fn()} />);

    await waitForCategoriesLoaded();

    expect(capturedPageParam).toBe('furniture');
    expect(screen.getByText('3 products')).toBeInTheDocument();
    expect(screen.getByText('1 product')).toBeInTheDocument();
    expect(screen.getByText('0 products')).toBeInTheDocument();

    const productsSection = screen
      .getByText('2. Product Categories & PDF Brochures')
      .closest('details') as HTMLElement;
    const categorySelects = within(productsSection).getAllByLabelText(
      /Linked DB Category/i
    ) as HTMLSelectElement[];
    expect(categorySelects).toHaveLength(4);
    expect(categorySelects[0].value).toBe('kindergarten-tables-chairs');
    expect(within(categorySelects[0]).getByRole('option', { name: /Classroom Desks/i })).toBeInTheDocument();

    const manageLink = screen.getByText('Manage Products').closest('a');
    expect(manageLink).toHaveAttribute('href', '/admin/products');
  }, 25000);

  it('keeps an existing unseeded categorySlug option selected instead of wiping config', async () => {
    server.use(
      http.get('*/api/products/categories', () => HttpResponse.json(DEFAULT_FURNITURE_CATEGORIES))
    );

    renderWithRouter(
      <KindergartenEditorPanel
        pageData={{
          kindergartenLayout: {
            productsSection: {
              categories: [
                {
                  id: 'custom-unseeded',
                  title: 'Custom Activity Kits',
                  image: '/images/kindergarten/product-soft-play.svg',
                  categorySlug: 'unseeded-activity-kits',
                },
              ],
            },
          },
        }}
        onChange={vi.fn()}
      />
    );

    const productsSection = screen
      .getByText('2. Product Categories & PDF Brochures')
      .closest('details') as HTMLElement;

    await waitFor(
      () => {
        const select = within(productsSection).getByLabelText(
          /Linked DB Category/i
        ) as HTMLSelectElement;
        expect(select.value).toBe('unseeded-activity-kits');
        expect(
          within(select).getByRole('option', { name: /unseeded-activity-kits/i })
        ).toBeInTheDocument();
      },
      { timeout: 5000 }
    );
  });

  it('calls onChange with updated KindergartenLayoutConfig preserving all other sections when changing category select or Hero headline', async () => {
    const onChangeSpy = vi.fn<(next: KindergartenLayoutConfig) => void>();

    server.use(
      http.get('*/api/products/categories', () => HttpResponse.json(DEFAULT_FURNITURE_CATEGORIES))
    );

    renderWithRouter(<ControlledKindergartenEditor onChangeSpy={onChangeSpy} />);

    await waitForCategoriesLoaded();

    const productsSection = screen
      .getByText('2. Product Categories & PDF Brochures')
      .closest('details') as HTMLElement;
    const heroSection = screen.getByText('1. Hero & Top CTA').closest('details') as HTMLElement;

    const categorySelects = within(productsSection).getAllByLabelText(/Linked DB Category/i);
    fireEvent.change(categorySelects[0], { target: { value: 'classroom-desks' } });

    expect(onChangeSpy).toHaveBeenCalled();
    const afterCategorySelect = onChangeSpy.mock.calls.at(-1)?.[0];
    expect(afterCategorySelect).toBeDefined();
    expect(afterCategorySelect?.productsSection.categories[0].categorySlug).toBe('classroom-desks');
    expect(afterCategorySelect?.hero).toEqual(DEFAULT_KINDERGARTEN_CONFIG.hero);
    expect(afterCategorySelect?.projectsSection).toEqual(DEFAULT_KINDERGARTEN_CONFIG.projectsSection);
    expect(afterCategorySelect?.zonesSection).toEqual(DEFAULT_KINDERGARTEN_CONFIG.zonesSection);
    expect(afterCategorySelect?.processSection).toEqual(DEFAULT_KINDERGARTEN_CONFIG.processSection);
    expect(afterCategorySelect?.testimonialsSection).toEqual(
      DEFAULT_KINDERGARTEN_CONFIG.testimonialsSection
    );
    expect(afterCategorySelect?.bottomCta).toEqual(DEFAULT_KINDERGARTEN_CONFIG.bottomCta);

    const headlineInput = within(heroSection).getByLabelText(/Headline Line 1/i);
    fireEvent.change(headlineInput, { target: { value: 'Explore. Imagine.' } });

    const afterHeroEdit = onChangeSpy.mock.calls.at(-1)?.[0];
    expect(afterHeroEdit?.hero.headlineLine1).toBe('Explore. Imagine.');
    expect(afterHeroEdit?.productsSection.categories[0].categorySlug).toBe('classroom-desks');
    expect(afterHeroEdit?.bottomCta).toEqual(DEFAULT_KINDERGARTEN_CONFIG.bottomCta);
  });

  it('triggers a fresh GET /api/products/categories?page=furniture request and updates counts when clicking Refresh Live Products', async () => {
    let requestCount = 0;

    server.use(
      http.get('*/api/products/categories', () => {
        requestCount += 1;
        if (requestCount === 1) {
          return HttpResponse.json(DEFAULT_FURNITURE_CATEGORIES);
        }
        return HttpResponse.json(
          DEFAULT_FURNITURE_CATEGORIES.map((cat) =>
            cat.slug === 'kindergarten-tables-chairs'
              ? { ...cat, _count: { products: 9 } }
              : cat
          )
        );
      })
    );

    renderWithRouter(<KindergartenEditorPanel pageData={{}} onChange={vi.fn()} />);

    await waitForCategoriesLoaded();
    expect(requestCount).toBe(1);

    fireEvent.click(screen.getByRole('button', { name: /Refresh Live Products/i }));

    await waitFor(
      () => {
        expect(screen.getByText('9 products')).toBeInTheDocument();
      },
      { timeout: 5000 }
    );
    expect(requestCount).toBe(2);
  });

  it('adds a PDF brochure, posts upload to /api/pages/upload-document, and saves the returned URL into productsSection.brochures', async () => {
    const onChangeSpy = vi.fn<(next: KindergartenLayoutConfig) => void>();
    let uploadedBodyText = '';
    let uploadContentType = '';

    server.use(
      http.get('*/api/products/categories', () => HttpResponse.json(DEFAULT_FURNITURE_CATEGORIES)),
      http.post('*/api/pages/upload-document', async ({ request }) => {
        uploadContentType = request.headers.get('content-type') || '';
        uploadedBodyText = await request.text();
        return HttpResponse.json(
          {
            url: '/uploads/documents/kg-catalogue-2026.pdf',
            filename: 'kg-catalogue-2026.pdf',
            originalName: 'kg-catalogue-2026.pdf',
          },
          { status: 201 }
        );
      })
    );

    renderWithRouter(<ControlledKindergartenEditor onChangeSpy={onChangeSpy} />);

    await waitForCategoriesLoaded();

    const productsSection = screen
      .getByText('2. Product Categories & PDF Brochures')
      .closest('details') as HTMLElement;

    fireEvent.click(within(productsSection).getByRole('button', { name: /Add Brochure/i }));

    const titleInput = within(productsSection).getByLabelText(/Brochure Title/i);
    fireEvent.change(titleInput, { target: { value: '2026 Early Years Catalogue' } });

    const fileInput = within(productsSection).getByLabelText(/Upload PDF file/i) as HTMLInputElement;
    const pdfFile = new File(['%PDF-1.4 mock content'], 'kg-catalogue-2026.pdf', {
      type: 'application/pdf',
    });
    fireEvent.change(fileInput, { target: { files: [pdfFile] } });

    await waitFor(
      () => {
        const latest = onChangeSpy.mock.calls.at(-1)?.[0];
        expect(latest?.productsSection.brochures).toHaveLength(1);
        expect(latest?.productsSection.brochures[0].fileUrl).toBe(
          '/uploads/documents/kg-catalogue-2026.pdf'
        );
      },
      { timeout: 5000 }
    );

    expect(uploadContentType).toContain('multipart/form-data');
    expect(uploadedBodyText).toContain('name="file"');
    expect(uploadedBodyText).toContain('application/pdf');
    const latest = onChangeSpy.mock.calls.at(-1)?.[0];
    expect(latest?.productsSection.brochures[0].title).toBe('2026 Early Years Catalogue');
    expect(latest?.productsSection.brochures[0].id.trim().length).toBeGreaterThan(0);

    const resolved = resolveKindergartenConfig({ kindergartenLayout: latest });
    expect(resolved.productsSection.brochures).toEqual([
      {
        id: latest!.productsSection.brochures[0].id,
        title: '2026 Early Years Catalogue',
        fileUrl: '/uploads/documents/kg-catalogue-2026.pdf',
      },
    ]);
  }, 45000);

  it('calls onChange with DEFAULT_KINDERGARTEN_CONFIG when clicking Reset to Default Design', async () => {
    const onChangeSpy = vi.fn<(next: KindergartenLayoutConfig) => void>();

    server.use(
      http.get('*/api/products/categories', () => HttpResponse.json(DEFAULT_FURNITURE_CATEGORIES))
    );

    renderWithRouter(
      <ControlledKindergartenEditor
        initialPageData={{
          kindergartenLayout: {
            hero: {
              eyebrow: 'Custom Eyebrow',
              headlineLine1: 'Custom Line 1',
            },
            bottomCta: {
              buttonLabel: 'Custom CTA',
            },
          },
        }}
        onChangeSpy={onChangeSpy}
      />
    );

    await waitFor(
      () => {
        expect(screen.getByDisplayValue('Custom Eyebrow')).toBeInTheDocument();
      },
      { timeout: 5000 }
    );

    fireEvent.click(screen.getByRole('button', { name: /Reset to Default Design/i }));

    expect(onChangeSpy).toHaveBeenCalledTimes(1);
    expect(onChangeSpy.mock.calls[0][0]).toEqual(DEFAULT_KINDERGARTEN_CONFIG);
    expect(screen.getByDisplayValue(DEFAULT_KINDERGARTEN_CONFIG.hero.eyebrow)).toBeInTheDocument();
  });

  it(
    'wires into UnifiedPageEditor for kindergarten-design without legacy articleLayout/studioSections clutter and keeps classic article pages intact',
    async () => {
      const capturedPayloads: Array<Record<string, unknown>> = [];

      const kgPage = {
        id: 99,
        slug: 'kindergarten-design',
        title: 'Kindergarten Design',
        template: 'article',
        contentModel: 'document',
        version: 2,
        published: true,
        pageData: JSON.stringify({
          heroTitle: 'KINDERGARTEN DESIGN',
        }),
      };

      server.use(
        http.get('*/api/pages', () => HttpResponse.json([kgPage])),
        http.get('*/api/content', () => HttpResponse.json({})),
        http.get('*/api/products/categories', () =>
          HttpResponse.json(DEFAULT_FURNITURE_CATEGORIES)
        ),
        http.put('*/api/pages/99', async ({ request }) => {
          const body = (await request.json()) as Record<string, unknown>;
          capturedPayloads.push(body);
          return HttpResponse.json({
            ...kgPage,
            title: body.title,
            pageData: body.pageData,
          });
        })
      );

      const { unmount } = renderWithRouter(
        <UnifiedPageEditor page={kgPage} isStandalone={true} />
      );

      const refresh = (await screen.findByText('Refresh Live Products', {}, { timeout: 5000 })).closest('button');
      expect(refresh).toBeVisible();
      expect(refresh).toHaveAccessibleName(/Refresh Live Products/i);

      expect(screen.getByText('🎨 Kindergarten Sections')).toBeInTheDocument();
      expect(screen.queryByLabelText(/Article design/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/Hero, Article Body & Bottom CTA/i)).not.toBeInTheDocument();

      const heroSection = screen.getByText('1. Hero & Top CTA').closest('details') as HTMLElement;
      const accentInput = within(heroSection).getByLabelText(/Highlighted Word/i);
      fireEvent.change(accentInput, { target: { value: 'Shine' } });

      fireEvent.click(screen.getByText('Save Page Changes').closest('button') as HTMLButtonElement);

      await waitFor(
        () => {
          expect(capturedPayloads).toHaveLength(1);
        },
        { timeout: 5000 }
      );

      const capturedPutPayload = capturedPayloads[0];
      expect(capturedPutPayload.template).toBe('article');
      const savedPageData = JSON.parse(String(capturedPutPayload.pageData));
      expect(savedPageData.kindergartenLayout.hero.headlineAccentWord).toBe('Shine');

      unmount();

      const regularArticlePage = {
        id: 100,
        slug: 'how-it-works',
        title: 'How It Works',
        template: 'article',
        contentModel: 'document',
        version: 1,
        published: true,
        pageData: JSON.stringify({
          heroTitle: 'How SchoolMart Works',
          body: '<p>Step-by-step overview</p>',
        }),
      };

      server.use(http.get('*/api/pages', () => HttpResponse.json([regularArticlePage])));

      renderWithRouter(<UnifiedPageEditor page={regularArticlePage} isStandalone={true} />);

      await waitFor(
        () => {
          expect(screen.getByText(/Hero, Article Body & Bottom CTA/i)).toBeInTheDocument();
        },
        { timeout: 5000 }
      );
      expect(
        screen.queryByRole('button', { name: /Refresh Live Products/i })
      ).not.toBeInTheDocument();
      expect(screen.queryByLabelText(/Article design/i)).not.toBeInTheDocument();
    },
    60000
  );

  it(
    'supports adding/editing projects, zone highlights, process steps, testimonials, and bottom CTA with valid unique IDs',
    async () => {
      const onChangeSpy = vi.fn<(next: KindergartenLayoutConfig) => void>();

      server.use(
        http.get('*/api/products/categories', () =>
          HttpResponse.json(DEFAULT_FURNITURE_CATEGORIES)
        )
      );

      renderWithRouter(<ControlledKindergartenEditor onChangeSpy={onChangeSpy} />);

      await waitForCategoriesLoaded();

    const projectsSection = screen.getByText('3. Our Projects Showcase').closest('details') as HTMLElement;
    const zonesSection = screen.getByText('4. Learning Zones').closest('details') as HTMLElement;
    const processTestimonialsSection = screen
      .getByText('5. Process & Client Testimonials')
      .closest('details') as HTMLElement;
    const bottomCtaSection = screen.getByText('6. Bottom Consultation CTA').closest('details') as HTMLElement;

    // Add a project card and populate fields
    fireEvent.click(within(projectsSection).getByRole('button', { name: /Add Project/i }));
    const project5Card = within(projectsSection).getByText('Project #5').parentElement
      ?.parentElement as HTMLElement;
    fireEvent.change(within(project5Card).getByLabelText(/Project #5 Name/i), {
      target: { value: 'Maple Leaf Preschool' },
    });
    fireEvent.change(within(project5Card).getByLabelText(/Project #5 City/i), {
      target: { value: 'Kochi' },
    });
    fireEvent.change(within(project5Card).getByLabelText(/Project #5 Summary/i), {
      target: { value: 'Four sunlit learning rooms.' },
    });
    fireEvent.change(
      within(project5Card).getByPlaceholderText(/Paste an image\/video URL or upload a file/i),
      {
        target: { value: '/images/kindergarten/project-little-explorers.jpg' },
      }
    );

    // Update Zone #1 icon and highlights (newline-separated)
    const zone1Card = within(zonesSection).getByText('Zone #1').parentElement as HTMLElement;
    fireEvent.change(within(zone1Card).getByLabelText(/Zone #1 Icon/i), {
      target: { value: 'creative' },
    });
    fireEvent.change(within(zone1Card).getByLabelText(/Zone #1 Highlights/i), {
      target: { value: 'Soft climbing mats\nRounded birch cubbies' },
    });

    // Update Process Step #1 description
    const step1Card = within(processTestimonialsSection).getByText('Step #1')
      .parentElement as HTMLElement;
    fireEvent.change(within(step1Card).getByLabelText(/Step #1 Description/i), {
      target: { value: 'Room zoning and circulation mapping.' },
    });

    // Add a testimonial and populate fields
    fireEvent.click(
      within(processTestimonialsSection).getByRole('button', { name: /Add Testimonial/i })
    );
    const testimonial4Card = within(processTestimonialsSection).getByText('Testimonial #4')
      .parentElement?.parentElement as HTMLElement;
    fireEvent.change(within(testimonial4Card).getByLabelText(/Testimonial #4 Quote/i), {
      target: { value: 'Our teachers love the child-height shelves.' },
    });
    fireEvent.change(within(testimonial4Card).getByLabelText(/Testimonial #4 Author/i), {
      target: { value: 'Ms. Kavitha Rao' },
    });
    fireEvent.change(within(testimonial4Card).getByLabelText(/Testimonial #4 Role/i), {
      target: { value: 'Headmistress, Blossom Kids' },
    });

    // Update Bottom CTA title
    fireEvent.change(within(bottomCtaSection).getByLabelText(/Bottom CTA Title/i), {
      target: { value: 'Ready to design your preschool?' },
    });

    const latest = onChangeSpy.mock.calls.at(-1)?.[0];
    expect(latest).toBeDefined();

    const resolved = resolveKindergartenConfig({ kindergartenLayout: latest });
    expect(resolved.projectsSection.items).toHaveLength(5);
    expect(resolved.projectsSection.items[4]).toMatchObject({
      name: 'Maple Leaf Preschool',
      city: 'Kochi',
      summary: 'Four sunlit learning rooms.',
    });
    expect(resolved.projectsSection.items[4].id.trim().length).toBeGreaterThan(0);

    expect(resolved.zonesSection.items[0].icon).toBe('creative');
    expect(resolved.zonesSection.items[0].highlights).toEqual([
      'Soft climbing mats',
      'Rounded birch cubbies',
    ]);
    expect(resolved.processSection.steps[0].description).toBe(
      'Room zoning and circulation mapping.'
    );
    expect(resolved.testimonialsSection.items).toHaveLength(4);
    expect(resolved.testimonialsSection.items[3]).toMatchObject({
      quote: 'Our teachers love the child-height shelves.',
      author: 'Ms. Kavitha Rao',
    });
    expect(resolved.bottomCta.title).toBe('Ready to design your preschool?');
    },
    45000
  );

  it('does not crash when a brochure URL contains unescaped percent characters like 100%_off.pdf', async () => {
    const onChangeSpy = vi.fn<(next: KindergartenLayoutConfig) => void>();

    server.use(
      http.get('*/api/products/categories', () => HttpResponse.json(DEFAULT_FURNITURE_CATEGORIES))
    );

    renderWithRouter(<ControlledKindergartenEditor onChangeSpy={onChangeSpy} />);
    await waitForCategoriesLoaded();

    const productsSection = screen
      .getByText('2. Product Categories & PDF Brochures')
      .closest('details') as HTMLElement;

    fireEvent.click(within(productsSection).getByRole('button', { name: /Add Brochure/i }));
    const urlInput = within(productsSection).getByLabelText(/PDF Document URL/i);

    fireEvent.change(urlInput, {
      target: { value: 'https://example.com/100%_off.pdf' },
    });

    expect(within(productsSection).getByText('100%_off.pdf')).toBeInTheDocument();
  }, 30000);

  it('uses an empty categorySlug with a disabled placeholder option when adding a card with no loaded DB categories', async () => {
    const onChangeSpy = vi.fn<(next: KindergartenLayoutConfig) => void>();

    server.use(http.get('*/api/products/categories', () => HttpResponse.json([])));

    renderWithRouter(
      <ControlledKindergartenEditor
        initialPageData={{
          kindergartenLayout: {
            productsSection: {
              categories: [],
            },
          },
        }}
        onChangeSpy={onChangeSpy}
      />
    );

    const productsSection = screen
      .getByText('2. Product Categories & PDF Brochures')
      .closest('details') as HTMLElement;

    await waitFor(() => {
      expect(within(productsSection).queryByText('Loading...')).not.toBeInTheDocument();
    });

    fireEvent.click(within(productsSection).getByRole('button', { name: /Add Product Card/i }));

    const latest = onChangeSpy.mock.calls.at(-1)?.[0];
    expect(latest?.productsSection.categories).toHaveLength(1);
    expect(latest?.productsSection.categories[0].categorySlug).toBe('');

    const select = within(productsSection).getByLabelText(
      /Card #1 Linked DB Category/i
    ) as HTMLSelectElement;
    expect(select.value).toBe('');
    const placeholderOption = within(select).getByRole('option', {
      name: /-- Select a category --/i,
    }) as HTMLOptionElement;
    expect(placeholderOption).toBeDisabled();
    expect(placeholderOption.value).toBe('');
  });

  it('restricts brochure uploader accept attribute to .pdf and surfaces backend validation errors', async () => {
    server.use(
      http.get('*/api/products/categories', () => HttpResponse.json(DEFAULT_FURNITURE_CATEGORIES)),
      http.post('*/api/pages/upload-document', () =>
        HttpResponse.json({ error: 'Only PDF documents are permitted.' }, { status: 400 })
      )
    );

    renderWithRouter(<ControlledKindergartenEditor onChangeSpy={vi.fn()} />);
    await waitForCategoriesLoaded();

    const productsSection = screen
      .getByText('2. Product Categories & PDF Brochures')
      .closest('details') as HTMLElement;

    fireEvent.click(within(productsSection).getByRole('button', { name: /Add Brochure/i }));

    const fileInput = within(productsSection).getByLabelText(/Upload PDF file/i) as HTMLInputElement;
    expect(fileInput).toHaveAttribute('accept', '.pdf');

    const badFile = new File(['hello'], 'notes.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });
    fireEvent.change(fileInput, { target: { files: [badFile] } });

    await waitFor(() => {
      expect(within(productsSection).getByText('Only PDF documents are permitted.')).toBeInTheDocument();
    });
  });

  it('keeps the editor usable when the only pillar has an empty title', async () => {
    server.use(http.get('*/api/products/categories', () => HttpResponse.json(DEFAULT_FURNITURE_CATEGORIES)));
    renderWithRouter(<ControlledKindergartenEditor onChangeSpy={vi.fn()} initialPageData={{
      kindergartenLayout: { planningSection: { pillars: [{ title: '', summary: 'Draft' }] } },
    }} />);
    await waitForCategoriesLoaded();
    const title = screen.getByLabelText('Pillar #1 Title');
    fireEvent.change(title, { target: { value: 'Recovered' } });
    expect(title).toHaveValue('Recovered');
  });

  it('edits Section 7 Design & Planning Pillars, flags /p/ URLs, and toggles studio section visibility cleanly', async () => {
    const onChangeSpy = vi.fn<(next: KindergartenLayoutConfig) => void>();

    server.use(
      http.get('*/api/products/categories', () => HttpResponse.json(DEFAULT_FURNITURE_CATEGORIES))
    );

    renderWithRouter(<ControlledKindergartenEditor onChangeSpy={onChangeSpy} />);
    await waitForCategoriesLoaded();

    const planningEditorSection = screen
      .getByText('7. Design & Planning Pillars')
      .closest('details') as HTMLElement;

    const studioTitleInput = within(planningEditorSection).getByLabelText(/Studio Title/i);
    fireEvent.change(studioTitleInput, {
      target: { value: 'Architectural Planning Studio' },
    });

    const floorPlanHrefInput = within(planningEditorSection).getByLabelText(/Pillar #4 CTA Link/i);
    fireEvent.change(floorPlanHrefInput, { target: { value: '/p/old-plan' } });
    expect(
      within(planningEditorSection).getByText(/Legacy \/p\/ URLs are not permitted/i)
    ).toBeInTheDocument();

    fireEvent.change(floorPlanHrefInput, { target: { value: '/request-quote' } });

    const visibilityCheckbox = within(planningEditorSection).getByLabelText(
      /Show 7\. Design & Planning Pillars section/i
    );
    fireEvent.click(visibilityCheckbox);

    const latest = onChangeSpy.mock.calls.at(-1)?.[0];
    expect(latest?.planningSection.title).toBe('Architectural Planning Studio');
    expect(latest?.planningSection.pillars[3].ctaHref).toBe('/request-quote');
    expect(latest?.planningSection.visible).toBe(false);
  });
});
