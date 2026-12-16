/**
 * @vitest-environment jsdom
 * @vitest-environment-options {"url":"https://schoolmart-demo.vercel.app/preview/wondergarten/learning-resources"}
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import type { ReactNode } from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import api from '@/api/client';
import { useWondergartenProduct, type CatalogueProduct } from '@/hooks/useWondergartenCatalogue';
import { enquiryPayload, type EnquiryInput } from '@/lib/wondergarten-enquiry';
import { resolveWgProductDetail } from './productDetailConfig';

vi.mock('@/api/client', () => ({ default: { get: vi.fn() } }));

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return createElement(QueryClientProvider, { client }, children);
}

const product: CatalogueProduct = {
  id: 42,
  slug: 'birch-activity-table',
  name: 'Birch Activity Table',
  price: 12500,
  active: true,
};

const enquiry: EnquiryInput = {
  name: 'Anita Rao',
  email: 'Anita.Rao@Example.org',
  phone: '+91 98765 43210',
  institutionName: 'Little Oaks',
  message: 'Please share a quote for two classrooms.',
  consent: true,
};

const originalLocation = window.location;

async function withLocation(href: string, run: () => Promise<void>) {
  const url = new URL(href);
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: {
      href: url.href,
      origin: url.origin,
      protocol: url.protocol,
      host: url.host,
      hostname: url.hostname,
      port: url.port,
      pathname: url.pathname,
      search: url.search,
      hash: url.hash,
    },
  });
  try {
    await run();
  } finally {
    Object.defineProperty(window, 'location', { configurable: true, value: originalLocation });
  }
}

describe('Wondergarten product detail enquiry integration', () => {
  beforeEach(() => {
    vi.mocked(api.get).mockReset();
  });

  it.each([
    [
      'preview',
      'https://schoolmart-demo.vercel.app/preview/wondergarten/learning-resources',
      'https://schoolmart-demo.vercel.app/product/birch-activity-table',
    ],
    [
      'production',
      'https://wondergarten.schoolmart.in/product/birch-activity-table',
      'https://schoolmart.in/product/birch-activity-table',
    ],
  ])(
    'keeps the %s canonical destination on Schoolmart and preserves the selected product in the enquiry payload',
    async (_context, pageUrl, expectedCanonical) => {
      await withLocation(pageUrl, async () => {
        vi.mocked(api.get).mockResolvedValueOnce({ data: product });
        const { result } = renderHook(() => useWondergartenProduct('birch-activity-table'), { wrapper });
        await waitFor(() => expect(result.current.isSuccess).toBe(true));

        const detail = resolveWgProductDetail(result.current.data);
        expect(detail).not.toBeNull();
        if (!detail) throw new Error('Expected product detail');

        expect(detail.canonicalUrl).toBe(expectedCanonical);
        expect(new URL(detail.canonicalUrl).pathname).toBe('/product/birch-activity-table');
        expect(detail.canonicalUrl).not.toContain('/preview/wondergarten');
        expect(detail.canonicalUrl).not.toContain('/p/');

        const payload = enquiryPayload(enquiry, detail.enquiryOptions);
        expect(payload.message.split('\n')).toEqual([
          'Wondergarten quote',
          'Selected product: Birch Activity Table (42)',
          'Please share a quote for two classrooms.',
        ]);
      });
    }
  );

  const unavailable: ReadonlyArray<[string, () => void]> = [
    [
      'an inactive product',
      () => {
        vi.mocked(api.get).mockResolvedValueOnce({ data: { ...product, active: false } });
      },
    ],
    [
      'a product whose slug does not match',
      () => {
        vi.mocked(api.get).mockResolvedValueOnce({ data: { ...product, slug: 'oak-chair' } });
      },
    ],
    [
      'a removed product',
      () => {
        vi.mocked(api.get).mockRejectedValueOnce({ response: { status: 404 } });
      },
    ],
    [
      'an active record with a blank name',
      () => {
        vi.mocked(api.get).mockResolvedValueOnce({ data: { ...product, name: '   ' } });
      },
    ],
  ];

  it.each(unavailable)('cannot produce an enquiry selection for %s', async (_label, arrange) => {
    arrange();
    const { result } = renderHook(() => useWondergartenProduct('birch-activity-table'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const detail = resolveWgProductDetail(result.current.data);
    expect(detail).toBeNull();

    const payload = enquiryPayload(enquiry, detail?.enquiryOptions ?? { intent: 'quote' });
    expect(payload.message.split('\n')).toEqual([
      'Wondergarten quote',
      'Please share a quote for two classrooms.',
    ]);
    expect(payload.message).not.toContain('Selected product:');
  });
});
