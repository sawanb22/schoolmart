/**
 * @vitest-environment jsdom
 */
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ProductDetailView } from './ProductDetailView';
import { resolveWgProductDetail, type WgProductDetailData } from './productDetailConfig';

const richProduct: WgProductDetailData = resolveWgProductDetail({
  id: 101,
  slug: 'kindergarten-birch-chair',
  name: 'Kindergarten Birch Chair',
  price: 4850,
  active: true,
  sku: 'WG-CH-001',
  description: 'Rounded solid beechwood classroom chair sized for early learners.',
  imageUrl: '/images/wondergarten/chair-front.jpg',
  images: JSON.stringify([
    '/images/wondergarten/chair-side.jpg',
    '/images/wondergarten/chair-stack.jpg',
  ]),
  specifications: JSON.stringify({
    productCode: 'WG-CH-001',
    dimensions: '32 x 30 x 54 cm (Seat 28 cm)',
    materials: ['Solid Beechwood', 'Low-VOC Lacquer'],
    ageGroups: ['3-4 Years', '4-5 Years'],
    colorOptions: [
      { name: 'Natural Beech', hex: '#E3C391' },
      { name: 'Sky Blue', hex: '#DCEAF7' },
      { name: 'Pastel Mint' },
    ],
  }),
  category: { name: 'Classroom Chairs', slug: 'kindergarten-tables-chairs' },
})!;

function renderView(ui: React.ReactElement) {
  return render(<MemoryRouter>{ui}</MemoryRouter>);
}

describe('ProductDetailView', () => {
  it('renders available gallery images, code, specs, price, colour options, and sends real product.enquiryOptions once per click', async () => {
    const user = userEvent.setup();
    const onEnquire = vi.fn();

    renderView(<ProductDetailView product={richProduct} onEnquire={onEnquire} />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Kindergarten Birch Chair' })
    ).toBeInTheDocument();
    expect(screen.getByText('Classroom Chairs')).toBeInTheDocument();
    expect(screen.getByText('WG-CH-001')).toBeInTheDocument();
    expect(screen.getByText('₹4,850')).toBeInTheDocument();
    expect(
      screen.getByText('Rounded solid beechwood classroom chair sized for early learners.')
    ).toBeInTheDocument();

    expect(screen.getByText('32 x 30 x 54 cm (Seat 28 cm)')).toBeInTheDocument();
    expect(screen.getByText('Solid Beechwood, Low-VOC Lacquer')).toBeInTheDocument();
    expect(screen.getByText('3-4 Years, 4-5 Years')).toBeInTheDocument();

    // Gallery thumbnail switching via click and ArrowRight keyboard navigation
    const mainImg = screen.getByRole('img', { name: 'Kindergarten Birch Chair' });
    expect(mainImg).toHaveAttribute('src', expect.stringContaining('/images/wondergarten/chair-front.jpg'));
    expect(mainImg).toHaveAttribute('fetchpriority', 'high');

    const thumbButtons = screen.getAllByRole('button', { name: /View image \d+ of 3/i });
    expect(thumbButtons).toHaveLength(3);
    expect(thumbButtons[0]).toHaveAttribute('aria-pressed', 'true');

    await user.click(thumbButtons[1]);
    expect(thumbButtons[1]).toHaveAttribute('aria-pressed', 'true');
    expect(
      screen.getByRole('img', { name: 'Kindergarten Birch Chair image 2' })
    ).toHaveAttribute('src', expect.stringContaining('/images/wondergarten/chair-side.jpg'));

    fireEvent.keyDown(thumbButtons[1], { key: 'ArrowRight' });
    expect(thumbButtons[2]).toHaveAttribute('aria-pressed', 'true');
    expect(
      screen.getByRole('img', { name: 'Kindergarten Birch Chair image 3' })
    ).toHaveAttribute('src', expect.stringContaining('/images/wondergarten/chair-stack.jpg'));

    // Accessible radio colour selection
    const beechRadio = screen.getByRole('radio', { name: 'Natural Beech' });
    const mintRadio = screen.getByRole('radio', { name: 'Pastel Mint' });
    expect(beechRadio).toBeChecked();
    await user.click(mintRadio);
    expect(mintRadio).toBeChecked();
    expect(onEnquire).not.toHaveBeenCalled();

    // Enquiry CTA fires once per click with unmodified product.enquiryOptions
    const enquireBtn = screen.getByRole('button', { name: /Enquire Now/i });
    await user.click(enquireBtn);
    expect(onEnquire).toHaveBeenCalledTimes(1);
    expect(onEnquire).toHaveBeenLastCalledWith(richProduct.enquiryOptions);

    await user.click(enquireBtn);
    expect(onEnquire).toHaveBeenCalledTimes(2);
  });

  it('omits missing specifications, colour choices, price, and thumbnails without inventing info', () => {
    const minimalProduct = resolveWgProductDetail({
      id: 202,
      slug: 'open-storage-cubby',
      name: 'Open Storage Cubby',
      price: 0,
      active: true,
      description: '',
      imageUrl: null,
      images: null,
      specifications: null,
      category: null,
    })!;

    const onEnquire = vi.fn();
    renderView(<ProductDetailView product={minimalProduct} onEnquire={onEnquire} />);

    expect(screen.getByRole('heading', { level: 1, name: 'Open Storage Cubby' })).toBeInTheDocument();
    expect(screen.getByText('No product images available')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /View image/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/Product Code:/i)).not.toBeInTheDocument();
    expect(screen.queryByText('Dimensions')).not.toBeInTheDocument();
    expect(screen.queryByText('Materials')).not.toBeInTheDocument();
    expect(screen.queryByText('Age Group')).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: /Colour Options/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    expect(screen.queryByText(/₹0/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Enquire Now/i }));
    expect(onEnquire).toHaveBeenCalledTimes(1);
    expect(onEnquire).toHaveBeenCalledWith(minimalProduct.enquiryOptions);
  });

  it('gracefully shows stage fallback when active gallery image errors and stays isolated when composed alongside companion actions', () => {
    const onEnquire = vi.fn();

    renderView(
      <div>
        <ProductDetailView product={richProduct} onEnquire={onEnquire} />
        <div data-testid="schoolmart-actions">
          <button type="button">Add to Wishlist</button>
          <button type="button">Share</button>
        </div>
      </div>
    );

    const img = screen.getByRole('img', { name: 'Kindergarten Birch Chair' });
    fireEvent.error(img);
    expect(screen.getByText('No product images available')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add to Wishlist' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Share' })).toBeInTheDocument();
    expect(screen.queryByRole('main')).not.toBeInTheDocument();
  });

  it('renders loading, error with optional retry, and unavailable states', async () => {
    const user = userEvent.setup();
    const onEnquire = vi.fn();
    const onRetry = vi.fn();

    const { rerender } = renderView(
      <ProductDetailView product={null} loading onEnquire={onEnquire} />
    );
    expect(screen.getByRole('status')).toHaveTextContent('Loading product details...');

    rerender(
      <MemoryRouter>
        <ProductDetailView product={null} error onEnquire={onEnquire} onRetry={onRetry} />
      </MemoryRouter>
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Unable to load product details right now.'
    );
    await user.click(screen.getByRole('button', { name: 'Try Again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    rerender(
      <MemoryRouter>
        <ProductDetailView product={null} onEnquire={onEnquire} />
      </MemoryRouter>
    );
    expect(screen.getByText('Product unavailable')).toBeInTheDocument();
    expect(onEnquire).not.toHaveBeenCalled();
  });
});
