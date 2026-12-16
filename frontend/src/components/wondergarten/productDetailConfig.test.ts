/**
 * @vitest-environment jsdom
 * @vitest-environment-options {"url":"https://wondergarten.schoolmart.in/product/birch-activity-table"}
 */
import { describe, expect, it } from 'vitest';
import {
  buildProductEnquiryOptions,
  parseProductColorOptions,
  resolveWgProductDetail,
  resolveWgProductSpecifications,
  type WgProductDetailRecord,
} from './productDetailConfig';

it('keeps long multiline product names within enquiry limits', () => {
  const options = buildProductEnquiryOptions({ id: 7, name: 'Blue\nChair ' + 'x'.repeat(250) });
  expect(options?.selection?.label).toBe('Blue Chair ' + 'x'.repeat(189));
});

const baseProduct: WgProductDetailRecord = {
  id: 42,
  slug: 'birch-activity-table',
  name: ' Birch Activity Table ',
  price: 12500,
  active: true,
  sku: 'WG-TBL-42',
  description: ' Solid birch classroom table. ',
  imageUrl: '/uploads/table-main.jpg',
  images: JSON.stringify([
    '/uploads/table-side.jpg',
    '/uploads/table-main.jpg',
    '',
    '/uploads/table-top.jpg',
  ]),
  specifications: JSON.stringify({
    productCode: 'WG-TBL-042',
    dimensions: '120 x 60 x 52 cm',
    materials: ['European Birch', 'Waterborne Finish'],
    ageGroups: ['3-4 Years', '4-5 Years'],
    colorOptions: [
      { name: 'Natural Birch', hex: '#E5C89B' },
      { name: 'Pastel Mint', hex: 'not-a-hex' },
      { name: 'Natural Birch', hex: '#000000' },
      'Sky Blue',
      { name: 'Bad Shade', hex: 'javascript:alert(1)' },
      { hex: '#ffffff' },
    ],
    searchObjective: 'Internal metadata',
  }),
  category: { name: ' Tables ', slug: ' kindergarten-tables-chairs ' },
};

describe('productDetailConfig', () => {
  it('transforms the existing product record into gallery and specification data', () => {
    const detail = resolveWgProductDetail(baseProduct);

    expect(detail).toEqual({
      id: 42,
      slug: 'birch-activity-table',
      name: 'Birch Activity Table',
      summary: 'Solid birch classroom table.',
      price: 12500,
      category: { name: 'Tables', slug: 'kindergarten-tables-chairs' },
      code: 'WG-TBL-042',
      dimensions: '120 x 60 x 52 cm',
      material: 'European Birch, Waterborne Finish',
      ageGroup: '3-4 Years, 4-5 Years',
      colorOptions: [
        { name: 'Natural Birch', hex: '#E5C89B' },
        { name: 'Pastel Mint' },
        { name: 'Sky Blue' },
        { name: 'Bad Shade' },
      ],
      primaryImage: { src: '/uploads/table-main.jpg', alt: 'Birch Activity Table' },
      gallery: [
        { src: '/uploads/table-main.jpg', alt: 'Birch Activity Table' },
        { src: '/uploads/table-side.jpg', alt: 'Birch Activity Table image 2' },
        { src: '/uploads/table-top.jpg', alt: 'Birch Activity Table image 3' },
      ],
      canonicalUrl: 'https://schoolmart.in/product/birch-activity-table',
      enquiryOptions: {
        intent: 'quote',
        selection: { kind: 'product', id: '42', label: 'Birch Activity Table' },
      },
    });
    expect(detail?.canonicalUrl).not.toContain('wondergarten');
    expect(detail?.canonicalUrl).not.toContain('/p/');
  });

  it('falls back to the product SKU when specifications have no product code', () => {
    const detail = resolveWgProductDetail({
      id: 8,
      slug: 'plain-chair',
      name: 'Plain Chair',
      price: 0,
      active: true,
      sku: ' WG-CH-8 ',
      specifications: null,
      category: null,
    });

    expect(detail?.code).toBe('WG-CH-8');
    expect(detail?.summary).toBe('');
    expect(detail?.colorOptions).toEqual([]);
    expect(detail?.primaryImage).toBeNull();
    expect(detail?.gallery).toEqual([]);
  });

  it('handles missing, malformed and legacy specifications without inventing fields', () => {
    for (const specifications of [undefined, null, '', 'Legacy free text', '{bad', '[]']) {
      expect(resolveWgProductSpecifications(specifications)).toEqual({ colorOptions: [] });
    }

    expect(
      resolveWgProductSpecifications(
        JSON.stringify({
          material: 'Solid Beechwood',
          ageGroup: '4-5 Years',
          searchObjective: 'Internal only',
        })
      )
    ).toEqual({
      material: 'Solid Beechwood',
      ageGroup: '4-5 Years',
      colorOptions: [],
    });
  });

  it('normalizes supported colour option shapes and rejects unsafe media sources', () => {
    expect(
      parseProductColorOptions(JSON.stringify({ colourOptions: 'Natural, Sky Blue, natural' }))
    ).toEqual([{ name: 'Natural' }, { name: 'Sky Blue' }]);

    expect(parseProductColorOptions(JSON.stringify({ colours: ['Mint', { name: 'Rose' }] }))).toEqual([
      { name: 'Mint' },
      { name: 'Rose' },
    ]);

    const detail = resolveWgProductDetail({
      id: 9,
      slug: 'safe-gallery-chair',
      name: 'Safe Gallery Chair',
      price: 5000,
      active: true,
      imageUrl: 'javascript:alert(1)',
      images: JSON.stringify([
        'data:text/html,<script>alert(1)</script>',
        '/uploads/chair.jpg',
        '/uploads/chair.jpg',
      ]),
      specifications: null,
    });

    expect(detail?.primaryImage).toEqual({ src: '/uploads/chair.jpg', alt: 'Safe Gallery Chair' });
    expect(detail?.gallery).toEqual([
      { src: '/uploads/chair.jpg', alt: 'Safe Gallery Chair' },
    ]);
  });

  it('returns null for unavailable or malformed products', () => {
    const unavailable = [
      null,
      undefined,
      { ...baseProduct, active: false },
      { ...baseProduct, id: 0 },
      { ...baseProduct, slug: '../admin' },
      { ...baseProduct, slug: '' },
      { ...baseProduct, name: '   ' },
    ];

    for (const product of unavailable) {
      expect(resolveWgProductDetail(product)).toBeNull();
    }
  });

  it('prepares selected product enquiry context using the shared enquiry contract', () => {
    expect(buildProductEnquiryOptions({ id: 42, name: ' Birch Activity Table ' })).toEqual({
      intent: 'quote',
      selection: { kind: 'product', id: '42', label: 'Birch Activity Table' },
    });
    expect(buildProductEnquiryOptions(null)).toBeNull();
    expect(buildProductEnquiryOptions({ id: 0, name: 'Invalid' })).toBeNull();
  });
});
