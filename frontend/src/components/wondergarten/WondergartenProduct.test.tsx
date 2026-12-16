// @vitest-environment jsdom
// @vitest-environment-options {"url":"https://schoolmart.in/product/birch-chair?source=wondergarten"}
import { afterEach, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Suspense } from 'react';
import api from '@/api/client';
import { mainSiteLink, recordVisit } from '@/lib/enquiry-attribution';
import { setUserSession } from '@/lib/auth-session';
import ProductDetail from '@/pages/product-detail';

vi.mock('@/contexts/WishlistContext', () => ({ useWishlist: () => ({ isInWishlist: () => false }) }));
vi.mock('@/components/login-prompt-modal', () => ({ default: () => null }));

afterEach(() => { vi.restoreAllMocks(); sessionStorage.clear(); localStorage.clear(); });

it('takes a Wondergarten shopper through the shared product route and sends the selected colour once', async () => {
  const origin = new URL('https://wondergarten.schoolmart.in/furniture?utm_source=school&name=Private');
  const target = new URL(mainSiteLink('/product/birch-chair', origin));
  expect(target.origin).toBe('https://schoolmart.in');
  expect(target.href).not.toContain('Private');
  expect(recordVisit(target)).toBe('');
  setUserSession('mock', { id: 7, name: 'Buyer', role: 'user', email: 'buyer@example.org' });
  vi.spyOn(api, 'get').mockResolvedValue({ data: { id: 52, name: 'Birch Chair', slug: 'birch-chair', price: 750,
    active: true, specifications: JSON.stringify({ colors: ['Blue', 'Mint'] }) } });
  const post = vi.spyOn(api, 'post').mockResolvedValue({ data: { success: true } });
  render(<QueryClientProvider client={new QueryClient()}>
    <MemoryRouter initialEntries={[target.pathname + target.search]}>
      <Suspense fallback={null}><Routes><Route path="/product/:slug" element={<ProductDetail />} /></Routes></Suspense>
    </MemoryRouter>
  </QueryClientProvider>);
  fireEvent.click(await screen.findByRole('radio', { name: 'Mint' }, { timeout: 10000 }));
  expect(document.querySelector('link[rel="canonical"]')).toHaveAttribute('href', 'https://schoolmart.in/product/birch-chair');
  expect(screen.getByRole('button', { name: 'Add to Wishlist' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /Enquire Now/i }));
  for (const [label, value] of [[/Your full name/i, 'Buyer'], [/Email address/i, 'buyer@example.org'],
    [/Phone number/i, '9876543210'], [/Project or enquiry details/i, 'Twenty chairs please']] as const) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  }
  fireEvent.click(screen.getByLabelText(/I agree to Schoolmart/i));
  fireEvent.click(screen.getByRole('button', { name: /Send quote request/i }));
  await waitFor(() => expect(post).toHaveBeenCalledTimes(1));
  expect(post).toHaveBeenCalledWith('/inquiries', expect.objectContaining({
    message: expect.stringContaining('Selected product: Birch Chair (52)\nColour: Mint'),
    attribution: expect.objectContaining({ site: 'wondergarten', page: '/furniture', action: 'quote' }),
  }));
  expect(location.href).toBe('https://schoolmart.in/product/birch-chair?source=wondergarten');
}, 20000);
