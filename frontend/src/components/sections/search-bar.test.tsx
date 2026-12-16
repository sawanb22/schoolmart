import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SiteContentProvider } from '@/contexts/SiteContentContext';
import SearchBar, { resolveSearchRoute } from './search-bar';

vi.mock('gsap', () => ({
  default: {
    context: (cb: () => void) => {
      cb();
      return { revert: () => {} };
    },
    timeline: () => {
      const chain = {
        fromTo: () => chain,
      };
      return chain;
    },
  },
}));

function LocationInspector() {
  const location = useLocation();
  return (
    <div>
      <div data-testid="dest-pathname">{location.pathname}</div>
      <div data-testid="dest-search">{location.search}</div>
      <div data-testid="dest-state">{JSON.stringify(location.state || null)}</div>
    </div>
  );
}

function renderSearchBar() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <SiteContentProvider>
        <MemoryRouter initialEntries={['/']}>
          <Routes>
            <Route path="/" element={<SearchBar />} />
            <Route path="/find-solutions" element={<LocationInspector />} />
          </Routes>
        </MemoryRouter>
      </SiteContentProvider>
    </QueryClientProvider>,
  );
}

describe('Schoolmart SearchBar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('submits a natural-language query directly without forcing dropdowns and keeps message out of URL', () => {
    renderSearchBar();

    const input = screen.getByLabelText(/describe what you need/i);
    fireEvent.change(input, { target: { value: '20 chairs for nursery' } });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    expect(screen.getByTestId('dest-pathname').textContent).toBe('/find-solutions');
    expect(screen.getByTestId('dest-search').textContent).toBe('');
    expect(JSON.parse(screen.getByTestId('dest-state').textContent || 'null')).toEqual({
      finderInitialSearch: {
        query: '20 chairs for nursery',
      },
    });
  });

  it('preserves selected institution and category filters in URL while keeping query in memory state', () => {
    renderSearchBar();

    fireEvent.click(screen.getByTitle('Select Your Institution Type'));
    fireEvent.click(screen.getByRole('button', { name: 'Engineering Colleges' }));

    fireEvent.click(screen.getByTitle('Select a Service or Solution Category'));
    fireEvent.click(screen.getByRole('button', { name: /Furniture & Interiors/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Classroom Furniture' }));

    const input = screen.getByLabelText(/describe what you need/i);
    fireEvent.change(input, { target: { value: '30 ergonomic desks' } });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    expect(screen.getByTestId('dest-pathname').textContent).toBe('/find-solutions');
    const params = new URLSearchParams(screen.getByTestId('dest-search').textContent || '');
    expect(params.get('q')).toBeNull();
    expect(params.get('institution')).toBe('Engineering Colleges');
    expect(params.get('category')).toBe('furniture');
    expect(params.get('subcategory')).toBe('Classroom Furniture');
    expect(JSON.parse(screen.getByTestId('dest-state').textContent || 'null')).toEqual({
      finderInitialSearch: {
        query: '30 ergonomic desks',
        institution: 'Engineering Colleges',
        category: 'furniture',
        subcategory: 'Classroom Furniture',
      },
    });
  });

  it('shows accessible validation feedback only when both query and filters are empty', () => {
    renderSearchBar();

    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Please describe what you need or choose a filter');
    expect(screen.getByLabelText(/describe what you need/i)).toHaveAttribute('aria-invalid', 'true');
  });

  it('closes popovers on Escape and preserves resolveSearchRoute helper', () => {
    renderSearchBar();

    const trigger = screen.getByTitle('Select Your Institution Type');
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    expect(resolveSearchRoute('shop', 'nursery chair')).toEqual({
      type: 'navigate',
      targetRoute: '/shop?search=nursery%20chair',
    });
  });
});
