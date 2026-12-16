import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, waitFor, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { server } from '@/test/msw/server';
import { DynamicPageRoute } from '@/App';
import KindergartenPage from './KindergartenPage';
import GenericPageRenderer, { type GenericPageData } from './GenericPageRenderer';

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

function renderWithProviders(
  ui: React.ReactElement,
  initialEntry = '/kindergarten-design'
) {
  const queryClient = createTestQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe('KindergartenPage', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('lets CSS respect reduced motion and announces one step after an instant scroll', () => {
    const { container } = renderWithProviders(<KindergartenPage />);
    expect(container.querySelector('#planning')).toBeNull();
    const track = container.querySelector<HTMLElement>('.kg-projects-track')!;
    track.scrollBy = vi.fn(({ left }: ScrollToOptions) => { track.scrollLeft += left ?? 0; }) as HTMLElement['scrollBy'];
    fireEvent.click(screen.getByRole('button', { name: 'Next project' }));
    expect(track.scrollBy).toHaveBeenCalledWith({ left: 320, behavior: 'auto' });
    expect(screen.getByText(/^Showing project 2 of /)).toBeInTheDocument();
  });

  it('renders all 7 bands inside article.kg-page with zero <main> elements and View All Products linking to /furniture', () => {
    const { container } = renderWithProviders(
      <KindergartenPage page={{ id: 12, title: 'Kindergarten Design', slug: 'kindergarten-design' }} />
    );

    const article = container.querySelector('article.kg-page');
    expect(article).toBeInTheDocument();
    expect(container.querySelectorAll('main')).toHaveLength(0);

    expect(screen.getByText(/Play\. Learn\./i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Play. Learn.');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Grow');
    expect(screen.getByText('Everything your Kindergarten needs')).toBeInTheDocument();
    expect(screen.getByText("Spaces we've brought to life")).toBeInTheDocument();
    expect(screen.getByText('Create spaces for every stage')).toBeInTheDocument();
    expect(screen.getByText('From ideas to inspiring spaces')).toBeInTheDocument();
    expect(screen.getByText('Trusted by 1000+ Schools')).toBeInTheDocument();
    expect(screen.getByText('Let’s build a happier kindergarten together!')).toBeInTheDocument();
    expect(document.querySelector('#contact.kg-cta-section .kg-cta-navy-hill')).toBeInTheDocument();
    expect(document.querySelector('#contact .wg-cta-banner--navy-hill')).not.toBeInTheDocument();

    const viewAllLink = screen.getByRole('link', { name: /View All Products/i });
    expect(viewAllLink).toHaveAttribute('href', '/furniture');
  });

  it('fetches GET /api/products?category=kindergarten-tables-chairs when clicking Tables & Chairs, renders exact 1-item result linking to /product/:slug, and toggles collapse on re-click', async () => {
    const user = userEvent.setup();
    let capturedCategory: string | null = null;
    let capturedLimit: string | null = null;

    server.use(
      http.get('/api/products', ({ request }) => {
        const url = new URL(request.url);
        capturedCategory = url.searchParams.get('category');
        capturedLimit = url.searchParams.get('limit');
        return HttpResponse.json({
          products: [
            {
              id: 101,
              name: 'Birchwood Round Activity Table',
              slug: 'birchwood-round-activity-table',
              price: 12500,
              imageUrl: '/images/kindergarten/product-tables-chairs.jpg',
              category: {
                id: 10,
                name: 'Kindergarten Tables & Chairs',
                slug: 'kindergarten-tables-chairs',
              },
            },
          ],
          total: 1,
          page: 1,
          limit: 48,
          totalPages: 1,
        });
      })
    );

    renderWithProviders(<KindergartenPage />);

    const tablesCard = screen.getByRole('button', { name: /Tables & Chairs/i });
    await user.click(tablesCard);

    await waitFor(() => {
      expect(screen.getByRole('link', { name: /Birchwood Round Activity Table/i })).toBeInTheDocument();
    });

    expect(capturedCategory).toBe('kindergarten-tables-chairs');
    expect(capturedLimit).toBe('48');

    const productLink = screen.getByRole('link', { name: /Birchwood Round Activity Table/i });
    expect(productLink).toHaveAttribute('href', '/product/birchwood-round-activity-table');
    expect(screen.getByText(/12,500/)).toBeInTheDocument();

    // Active category pill should have aria-pressed="true"
    const activePill = screen.getByRole('button', { name: 'Tables & Chairs', pressed: true });
    expect(activePill).toBeInTheDocument();

    // Clicking the active showcase card again collapses the shelf
    await user.click(tablesCard);
    expect(screen.queryByRole('link', { name: /Birchwood Round Activity Table/i })).not.toBeInTheDocument();
  });

  it('renders clean empty state with /furniture and /request-quote links on 0 products and switches cleanly to array payloads', async () => {
    const user = userEvent.setup();

    server.use(
      http.get('/api/products', ({ request }) => {
        const url = new URL(request.url);
        const category = url.searchParams.get('category');
        if (category === 'kindergarten-soft-play') {
          return HttpResponse.json({
            products: [],
            total: 0,
            page: 1,
            limit: 48,
            totalPages: 1,
          });
        }
        if (category === 'kindergarten-storage') {
          return HttpResponse.json([
            {
              id: 202,
              name: 'Birchwood 12-Bin Cubby Unit',
              slug: 'birchwood-12-bin-cubby-unit',
              price: 0,
              imageUrl: '/images/kindergarten/product-storage.jpg',
              category: { id: 11, name: 'Kindergarten Storage', slug: 'kindergarten-storage' },
            },
          ]);
        }
        return HttpResponse.json({ products: [], total: 0 });
      })
    );

    renderWithProviders(<KindergartenPage />);

    await user.click(screen.getByRole('button', { name: /Soft Play/i }));

    await waitFor(() => {
      expect(screen.getByText(/No products added in this category yet/i)).toBeInTheDocument();
    });

    expect(screen.getByRole('link', { name: /Browse Furniture/i })).toHaveAttribute('href', '/furniture');
    expect(screen.getByRole('link', { name: /Request a Quote/i })).toHaveAttribute('href', '/request-quote');

    // Switch via category filter pill inside the expanded shelf
    const storagePill = screen.getByRole('button', { name: 'Storage Solutions', pressed: false });
    await user.click(storagePill);

    await waitFor(() => {
      expect(screen.getByRole('link', { name: /Birchwood 12-Bin Cubby Unit/i })).toHaveAttribute(
        'href',
        '/product/birchwood-12-bin-cubby-unit'
      );
    });
  });

  it('fires a fresh GET /api/products request when Refresh Items is clicked', async () => {
    const user = userEvent.setup();
    let requestCount = 0;

    server.use(
      http.get('/api/products', () => {
        requestCount += 1;
        if (requestCount === 1) {
          return HttpResponse.json({
            products: [
              {
                id: 301,
                name: 'Cloud Activity Table',
                slug: 'cloud-activity-table',
                price: 9500,
                imageUrl: '/images/kindergarten/product-tables-chairs.jpg',
              },
            ],
            total: 1,
          });
        }
        return HttpResponse.json({
          products: [
            {
              id: 301,
              name: 'Cloud Activity Table',
              slug: 'cloud-activity-table',
              price: 9500,
              imageUrl: '/images/kindergarten/product-tables-chairs.jpg',
            },
            {
              id: 302,
              name: 'Stackable Beechwood Chair',
              slug: 'stackable-beechwood-chair',
              price: 3200,
              imageUrl: '/images/kindergarten/cta-chair.jpg',
            },
          ],
          total: 2,
        });
      })
    );

    renderWithProviders(<KindergartenPage />);

    await user.click(screen.getByRole('button', { name: /Tables & Chairs/i }));

    await waitFor(() => {
      expect(screen.getByText('Cloud Activity Table')).toBeInTheDocument();
    });
    expect(requestCount).toBe(1);

    await user.click(screen.getByRole('button', { name: /Refresh Items/i }));

    await waitFor(() => {
      expect(screen.getByText('Stackable Beechwood Chair')).toBeInTheDocument();
    });
    expect(requestCount).toBe(2);
  });

  it('shows Download button for brochures, reveals minimalist login banner on logged-out click, and serves protectedFileUrl when logged in', async () => {
    const user = userEvent.setup();
    const brochurePageData: GenericPageData = {
      kindergartenLayout: {
        productsSection: {
          brochures: [
            {
              id: 'cat-2026',
              title: '2026 Kindergarten Furniture Brochure',
              fileUrl: '/uploads/documents/kindergarten-2026.pdf',
            },
          ],
        },
      },
    };

    const { unmount } = renderWithProviders(
      <KindergartenPage pageData={brochurePageData} />,
      '/kindergarten-design'
    );

    expect(screen.getByText('2026 Kindergarten Furniture Brochure')).toBeInTheDocument();
    expect(document.getElementById('brochures')).toBeInTheDocument();
    expect(document.getElementById('products')?.contains(document.getElementById('brochures'))).toBe(
      false
    );
    const downloadBtn = screen.getByRole('button', {
      name: /Download 2026 Kindergarten Furniture Brochure/i,
    });
    expect(downloadBtn).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('link', { name: /^Log in$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Download/i })).not.toBeInTheDocument();
    expect(document.body.innerHTML).not.toContain('kindergarten-2026.pdf');

    await user.click(downloadBtn);

    expect(downloadBtn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(/Log in to download/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^Log in$/i })).toHaveAttribute(
      'href',
      '/login?redirect=%2Fkindergarten-design'
    );
    expect(screen.getByRole('link', { name: /^Sign up$/i })).toHaveAttribute(
      'href',
      '/registration?redirect=%2Fkindergarten-design'
    );

    await user.click(screen.getByRole('button', { name: /Close login prompt/i }));
    expect(screen.queryByRole('link', { name: /^Log in$/i })).not.toBeInTheDocument();

    unmount();

    localStorage.setItem('cm_token', 'user-jwt-token');
    localStorage.setItem(
      'cm_user',
      JSON.stringify({ id: 5, name: 'School Buyer', email: 'buyer@school.edu', role: 'user' })
    );

    renderWithProviders(<KindergartenPage pageData={brochurePageData} />, '/kindergarten-design');

    const downloadLink = screen.getByRole('link', {
      name: /Download 2026 Kindergarten Furniture Brochure/i,
    });
    expect(downloadLink.getAttribute('href')).toContain('/uploads/documents/kindergarten-2026.pdf');
    expect(downloadLink.getAttribute('href')).toContain('token=user-jwt-token');
    expect(downloadLink).toHaveAttribute('target', '_blank');
    expect(screen.queryByRole('link', { name: /^Log in$/i })).not.toBeInTheDocument();
  });

  it('renders products with missing or broken imageUrl cleanly without crashing', async () => {
    const user = userEvent.setup();

    server.use(
      http.get('/api/products', () => {
        return HttpResponse.json({
          products: [
            {
              id: 401,
              name: 'Missing Image Desk',
              slug: 'missing-image-desk',
              price: 4500,
              imageUrl: null,
            },
            {
              id: 402,
              name: 'Broken Image Shelf',
              slug: 'broken-image-shelf',
              price: 7800,
              imageUrl: '/uploads/does-not-exist.jpg',
            },
          ],
          total: 2,
        });
      })
    );

    renderWithProviders(<KindergartenPage />);

    await user.click(screen.getByRole('button', { name: /Tables & Chairs/i }));

    await waitFor(() => {
      expect(screen.getByRole('link', { name: /Missing Image Desk/i })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /Broken Image Shelf/i })).toBeInTheDocument();
    });

    const brokenImg = screen.getByAltText('Broken Image Shelf');
    fireEvent.error(brokenImg);

    await waitFor(() => {
      expect(screen.getByRole('img', { name: 'Broken Image Shelf' })).toBeInTheDocument();
    });
    expect(screen.getByRole('link', { name: /Broken Image Shelf/i })).toHaveAttribute(
      'href',
      '/product/broken-image-shelf'
    );
  });

  it('dispatches kindergarten-design via GenericPageRenderer, ignores legacy flat keys, and rejects unsafe javascript/data URLs', () => {
    const legacyPlusUnsafePageData = {
      articleLayout: 'illustrated',
      heroTitle: 'KINDERGARTEN DESIGN',
      heroSubtitle: 'Legacy flat subtitle that must be ignored',
      ctaTitle: 'Legacy CTA Title',
      kindergartenLayout: {
        hero: {
          ctaHref: 'javascript:alert(1)',
        },
        productsSection: {
          viewAllHref: 'data:text/html,<script>alert(1)</script>',
          brochures: [
            {
              id: 'unsafe-pdf',
              title: 'Unsafe Brochure',
              fileUrl: 'javascript:alert(2)',
            },
          ],
        },
        projectsSection: {
          ctaHref: 'javascript:void(0)',
        },
      },
    } as GenericPageData;

    const { container } = renderWithProviders(
      <GenericPageRenderer
        page={{ id: 9, title: 'Kindergarten Design', slug: 'kindergarten-design', template: 'article' }}
        pageData={legacyPlusUnsafePageData}
      />
    );

    expect(container.querySelector('article.kg-page')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Play. Learn.');
    expect(screen.queryByText('KINDERGARTEN DESIGN')).not.toBeInTheDocument();
    expect(screen.queryByText('Legacy CTA Title')).not.toBeInTheDocument();
    expect(screen.queryByText('Unsafe Brochure')).not.toBeInTheDocument();

    // Unsafe hrefs fall back to safe defaults rather than emitting javascript:/data: schemes
    const links = Array.from(container.querySelectorAll('a'));
    for (const anchor of links) {
      const href = anchor.getAttribute('href') || '';
      expect(href.toLowerCase()).not.toMatch(/^(javascript|data):/);
    }
    expect(screen.getByRole('link', { name: /View All Products/i })).toHaveAttribute('href', '/furniture');
  });

  it('opens Zone modal and activates matching product category, cycles testimonials, and shows admin edit link only to admins', async () => {
    const user = userEvent.setup();

    server.use(
      http.get('/api/products', ({ request }) => {
        const url = new URL(request.url);
        return HttpResponse.json({
          products: [
            {
              id: 501,
              name: 'Soft Play Foam Arch',
              slug: 'soft-play-foam-arch',
              price: 18500,
              imageUrl: '/images/kindergarten/product-soft-play.svg',
              category: { id: 13, name: 'Kindergarten Soft Play', slug: url.searchParams.get('category') || '' },
            },
          ],
          total: 1,
        });
      })
    );

    const { unmount } = renderWithProviders(
      <KindergartenPage page={{ id: 42, title: 'Kindergarten Design', slug: 'kindergarten-design' }} />
    );

    expect(screen.queryByRole('link', { name: /Edit Kindergarten Page/i })).not.toBeInTheDocument();

    // Cycle testimonial forward
    expect(screen.getByText(/Mrs\. Priya Sharma/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Next testimonial/i }));
    expect(screen.getByText(/Mr\. Raghavendra Nair/i)).toBeInTheDocument();

    // Open Active Play zone modal and jump to matching products shelf
    await user.click(screen.getByRole('button', { name: /Active Play/i }));
    expect(screen.getByText(/Gross-motor climbing frames/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Explore Matching Products/i }));

    await waitFor(() => {
      expect(screen.getByRole('link', { name: /Soft Play Foam Arch/i })).toBeInTheDocument();
    });

    unmount();

    // Admin session renders Edit Kindergarten Page link
    localStorage.setItem('cm_admin_token', 'admin-jwt');
    localStorage.setItem(
      'cm_admin_user',
      JSON.stringify({ id: 1, name: 'Admin', email: 'admin@schoolmart.in', role: 'admin' })
    );

    renderWithProviders(
      <KindergartenPage page={{ id: 42, title: 'Kindergarten Design', slug: 'kindergarten-design' }} />
    );

    expect(screen.getByRole('link', { name: /Edit Kindergarten Page/i })).toHaveAttribute(
      'href',
      '/admin/pages/42/edit'
    );
  });

  it('opens detail dialogs for unlinked projects and process steps, and resolves /kindergarten-design via DynamicPageRoute', async () => {
    const user = userEvent.setup();

    server.use(
      http.get('/api/pages/resolve', ({ request }) => {
        const url = new URL(request.url);
        if (url.searchParams.get('path') === '/kindergarten-design') {
          return HttpResponse.json({
            type: 'page',
            slug: 'kindergarten-design',
            template: 'article',
            contentModel: 'document',
            page: {
              id: 77,
              title: 'Kindergarten Design',
              slug: 'kindergarten-design',
              template: 'article',
              published: true,
              pageData: JSON.stringify({
                heroTitle: 'KINDERGARTEN DESIGN',
                kindergartenLayout: {
                  projectsSection: {
                    items: [
                      {
                        id: 'unlinked-campus',
                        name: 'Sunbeam Montessori',
                        city: 'Kochi',
                        image: '/images/kindergarten/project-little-explorers.jpg',
                        summary: 'Custom timber furniture and reading corners across 6 rooms.',
                      },
                    ],
                  },
                },
              }),
            },
          });
        }
        return new HttpResponse(null, { status: 404 });
      })
    );

    const queryClient = createTestQueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/kindergarten-design']}>
          <Routes>
            <Route path="/:slug" element={<DynamicPageRoute />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Play. Learn.');
    });

    // Unlinked project card opens <dialog> with summary
    await user.click(screen.getByRole('button', { name: /1 of 1: Sunbeam Montessori in Kochi/i }));
    expect(
      screen.getByText('Custom timber furniture and reading corners across 6 rooms.')
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Close details/i }));

    // Process step opens <dialog> with step description
    await user.click(screen.getByRole('button', { name: /^Design$/i }));
    expect(screen.getByText(/Our early-years specialists craft 2D\/3D zone layouts/i)).toBeInTheDocument();
  });

  it('preserves static /images/kindergarten/* URLs cleanly when VITE_API_URL points to a split-origin API', () => {
    vi.stubEnv('VITE_API_URL', 'https://api.schoolmart.in/api');
    vi.stubEnv('VITE_MEDIA_BASE_URL', '');

    const { container } = renderWithProviders(<KindergartenPage />);

    const imgs = Array.from(container.querySelectorAll('img'));
    const kgImgs = imgs.filter((img) => (img.getAttribute('src') || '').includes('/images/kindergarten/'));
    expect(kgImgs.length).toBeGreaterThanOrEqual(5);

    for (const img of kgImgs) {
      const src = img.getAttribute('src') || '';
      expect(src.startsWith('/images/kindergarten/')).toBe(true);
      expect(src).not.toContain('https://api.schoolmart.in');
    }
  });

  it('renders default projects as summary dialog buttons without broken /completed-projects/* links, while supporting custom admin href links', async () => {
    const user = userEvent.setup();
    const { container, unmount } = renderWithProviders(<KindergartenPage />);

    const projectLinks = Array.from(container.querySelectorAll('a.kg-project-card'));
    expect(projectLinks).toHaveLength(0);
    for (const anchor of Array.from(container.querySelectorAll('a'))) {
      expect(anchor.getAttribute('href') || '').not.toContain('/completed-projects/');
    }

    const firstProjectBtn = screen.getByRole('button', {
      name: /1 of 4: Little Explorers in Bengaluru/i,
    });
    await user.click(firstProjectBtn);
    expect(
      screen.getByText(/Turnkey 4,200 sq\. ft\. early years campus/i)
    ).toBeInTheDocument();

    unmount();

    const customProjectData: GenericPageData = {
      kindergartenLayout: {
        projectsSection: {
          items: [
            {
              id: 'custom-project',
              name: 'Custom Campus',
              city: 'Pune',
              image: '/images/kindergarten/project-little-explorers.jpg',
              href: '/completed-projects/custom',
              summary: 'Custom campus project.',
            },
          ],
        },
      },
    };
    renderWithProviders(<KindergartenPage pageData={customProjectData} />);
    const customLink = screen.getByRole('link', { name: /1 of 1: Custom Campus in Pune/i });
    expect(customLink).toHaveAttribute('href', '/completed-projects/custom');
  });

  it('appends JWT token only for /uploads/ brochures, preserves clean external https URLs, and omits # or mailto brochure URLs', () => {
    localStorage.setItem('cm_token', 'user-jwt-token');
    localStorage.setItem(
      'cm_user',
      JSON.stringify({ id: 5, name: 'School Buyer', email: 'buyer@school.edu', role: 'user' })
    );

    const brochurePageData: GenericPageData = {
      kindergartenLayout: {
        productsSection: {
          brochures: [
            {
              id: 'upload-pdf',
              title: 'Uploaded Protected PDF',
              fileUrl: '/uploads/documents/kindergarten-2026.pdf',
            },
            {
              id: 'external-pdf',
              title: 'External CDN Brochure',
              fileUrl: 'https://example.com/brochure.pdf',
            },
            {
              id: 'hash-brochure',
              title: 'Invalid Hash Brochure',
              fileUrl: '#section',
            },
            {
              id: 'mailto-brochure',
              title: 'Invalid Mailto Brochure',
              fileUrl: 'mailto:test@example.com',
            },
          ],
        },
      },
    };

    renderWithProviders(<KindergartenPage pageData={brochurePageData} />);

    expect(screen.getByText('Uploaded Protected PDF')).toBeInTheDocument();
    expect(screen.getByText('External CDN Brochure')).toBeInTheDocument();
    expect(screen.queryByText('Invalid Hash Brochure')).not.toBeInTheDocument();
    expect(screen.queryByText('Invalid Mailto Brochure')).not.toBeInTheDocument();

    const uploadItem = screen.getByText('Uploaded Protected PDF').closest('li') as HTMLElement;
    const uploadLink = within(uploadItem).getByRole('link', { name: /Download/i });
    expect(uploadLink.getAttribute('href')).toContain('/uploads/documents/kindergarten-2026.pdf');
    expect(uploadLink.getAttribute('href')).toContain('token=user-jwt-token');

    const externalItem = screen.getByText('External CDN Brochure').closest('li') as HTMLElement;
    const externalLink = within(externalItem).getByRole('link', { name: /Download/i });
    expect(externalLink).toHaveAttribute('href', 'https://example.com/brochure.pdf');
    expect(externalLink.getAttribute('href')).not.toContain('token=');
  });

  it('syncs dialogDetails state cleanly when native dialog close event fires', async () => {
    const user = userEvent.setup();
    const { container } = renderWithProviders(<KindergartenPage />);

    await user.click(screen.getByRole('button', { name: /^Design$/i }));
    expect(
      screen.getByText(/Our early-years specialists craft 2D\/3D zone layouts/i)
    ).toBeInTheDocument();

    const dialog = container.querySelector('dialog.kg-dialog') as HTMLDialogElement;
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveAttribute('open');

    fireEvent(dialog, new Event('close'));

    await waitFor(() => {
      expect(
        screen.queryByText(/Our early-years specialists craft 2D\/3D zone layouts/i)
      ).not.toBeInTheDocument();
    });
    expect(dialog).not.toHaveAttribute('open');
  });

  it('sets aria-controls only when product shelf is expanded and announces status in a dedicated visually-hidden live region', async () => {
    const user = userEvent.setup();
    let resolveFetch!: () => void;
    let shouldError = false;

    server.use(
      http.get('/api/products', async () => {
        if (shouldError) {
          return HttpResponse.json({ error: 'Server error' }, { status: 500 });
        }
        await new Promise<void>((resolve) => {
          resolveFetch = resolve;
        });
        return HttpResponse.json({
          products: [
            {
              id: 701,
              name: 'Montessori Reading Shelf',
              slug: 'montessori-reading-shelf',
              price: 14500,
              imageUrl: '/images/kindergarten/product-storage.jpg',
            },
          ],
          total: 1,
        });
      })
    );

    const { container } = renderWithProviders(<KindergartenPage />);

    const productsSection = container.querySelector('#products') as HTMLElement;
    const tablesCard = screen.getByRole('button', { name: /Tables & Chairs/i });

    expect(tablesCard).toHaveAttribute('aria-expanded', 'false');
    expect(tablesCard).not.toHaveAttribute('aria-controls');

    const statusRegion = within(productsSection).getByRole('status');
    expect(statusRegion).toHaveClass('kg-visually-hidden');
    expect(statusRegion).toHaveAttribute('aria-live', 'polite');
    expect(statusRegion).toHaveTextContent('');

    await user.click(tablesCard);

    expect(tablesCard).toHaveAttribute('aria-expanded', 'true');
    const shelfId = tablesCard.getAttribute('aria-controls');
    expect(shelfId).toBeTruthy();

    const shelf = document.getElementById(shelfId!);
    expect(shelf).toBeInTheDocument();
    expect(shelf).not.toHaveAttribute('aria-live');
    expect(statusRegion.textContent).toMatch(/Loading Tables & Chairs/i);

    resolveFetch();

    await waitFor(() => {
      expect(statusRegion.textContent).toMatch(/1 item/i);
    });
    expect(screen.getByRole('link', { name: /Montessori Reading Shelf/i })).toBeInTheDocument();

    shouldError = true;
    const productsGrid = productsSection.querySelector('.kg-products-grid') as HTMLElement;
    const storageCard = within(productsGrid).getByRole('button', { name: /Storage Solutions/i });
    await user.click(storageCard);

    await waitFor(() => {
      expect(statusRegion.textContent).toMatch(/Unable to load Storage Solutions/i);
    });
  });

  it('renders all 5 Section E.1 Design & Planning pillars with keyboard navigation, hash deep-linking, and clean empty/hidden states', async () => {
    const user = userEvent.setup();
    const { container, unmount } = renderWithProviders(
      <KindergartenPage showPlanning />,
      '/design-planning#floor-plans'
    );

    const planningSection = container.querySelector('#planning') as HTMLElement;
    expect(planningSection).toBeInTheDocument();
    for (const tab of within(planningSection).getAllByRole('tab')) {
      expect(document.getElementById(tab.getAttribute('aria-controls')!)).toHaveAttribute('aria-labelledby', tab.id);
    }
    expect(
      within(planningSection).getByRole('heading', {
        level: 2,
        name: /Kindergarten Design That Goes Beyond Interiors/i,
      })
    ).toBeInTheDocument();

    const floorPlansTab = within(planningSection).getByRole('tab', {
      name: /Floor Plans/i,
    });
    expect(floorPlansTab).toHaveAttribute('aria-selected', 'true');
    expect(
      within(planningSection).getByRole('img', {
        name: /Illustrative kindergarten floor plan/i,
      })
    ).toBeInTheDocument();

    // Keyboard navigation moves selection across tabs (ArrowRight -> 3D Visualisation, Home -> Design Philosophy)
    floorPlansTab.focus();
    await user.keyboard('{ArrowRight}');
    const threeDTab = within(planningSection).getByRole('tab', {
      name: /3D Visualisation/i,
    });
    expect(threeDTab).toHaveAttribute('aria-selected', 'true');
    expect(
      within(planningSection).getByRole('img', {
        name: /Isometric 3D classroom concept visualisation/i,
      })
    ).toBeInTheDocument();

    await user.keyboard('{Home}');
    const philosophyTab = within(planningSection).getByRole('tab', {
      name: /Design Philosophy/i,
    });
    expect(philosophyTab).toHaveAttribute('aria-selected', 'true');

    await user.click(within(planningSection).getByRole('tab', { name: /Curriculum Approaches/i }));
    expect(
      within(planningSection).getByText(/Montessori prepared-environment shelving/i)
    ).toBeInTheDocument();

    await user.click(within(planningSection).getByRole('tab', { name: /Classroom Layouts/i }));
    expect(
      within(planningSection).getByRole('img', {
        name: /Modular classroom activity zoning layout diagram/i,
      })
    ).toBeInTheDocument();

    unmount();

    // Empty pillars renders clean fallback CTA without broken links
    renderWithProviders(
      <KindergartenPage showPlanning
        pageData={{
          kindergartenLayout: {
            planningSection: {
              visible: true,
              pillars: [],
            },
          },
        }}
      />
    );
    expect(
      screen.getByText(/Design and planning modules are being updated/i)
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Book Planning Consultation/i })).toHaveAttribute(
      'href',
      '/request-quote'
    );
    expect(document.querySelector('#contact .wg-cta-banner--navy-hill')).toBeInTheDocument();
    expect(screen.getByText('Let’s build a happier kindergarten together!')).toBeInTheDocument();
  });
});
