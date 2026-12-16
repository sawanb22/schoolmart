import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowRight, Check, Package } from 'lucide-react';
import MediaImage from '@/components/ui/media-image';
import type { EnquiryOptions } from '@/lib/wondergarten-enquiry';
import { cn } from '@/lib/utils';
import { ActionButton } from './WondergartenActions';
import { SectionBand, WondergartenShell } from './WondergartenLayout';
import {
  WondergartenEmptyState,
  WondergartenErrorState,
  WondergartenLoadingState,
} from './WondergartenStates';
import type { WgProductDetailData } from './productDetailConfig';
import './product-detail.css';

export interface ProductDetailViewProps {
  product: WgProductDetailData | null;
  loading?: boolean;
  error?: boolean;
  onEnquire: (options: EnquiryOptions) => void;
  onRetry?: () => void;
  onColorChange?: (name: string) => void;
  children?: React.ReactNode;
  className?: string;
}

interface ProductViewUiState {
  productKey: string;
  slideIndex: number;
  selectedColorName: string;
}

function formatInrPrice(price?: number | null): string | null {
  if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0) {
    return null;
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(price);
}

/**
 * Reusable Wondergarten product detail block following Wireframe E.4.
 * Designed to compose cleanly inside the shared /product/:slug page alongside
 * existing Schoolmart controls without overriding global styles or canonical routing.
 */
export function ProductDetailView({
  product,
  loading = false,
  error = false,
  onEnquire,
  onRetry,
  onColorChange,
  children,
  className,
}: ProductDetailViewProps) {
  const headingId = useId();
  const colorGroupName = useId();
  const thumbRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const productKey = product ? `${product.id}:${product.slug}` : '';
  const defaultColor = product?.colorOptions?.[0]?.name ?? '';

  const [uiState, setUiState] = useState<ProductViewUiState>({
    productKey,
    slideIndex: 0,
    selectedColorName: defaultColor,
  });

  const activeSlideIndex = uiState.productKey === productKey ? uiState.slideIndex : 0;
  const activeColorName =
    uiState.productKey === productKey &&
    product?.colorOptions?.some((option) => option.name === uiState.selectedColorName)
      ? uiState.selectedColorName
      : defaultColor;

  const setActiveSlide = (nextIndex: number) => {
    setUiState((prev) => ({
      productKey,
      slideIndex: nextIndex,
      selectedColorName: prev.productKey === productKey ? prev.selectedColorName : defaultColor,
    }));
  };

  const setSelectedColor = (colorName: string) => {
    onColorChange?.(colorName);
    setUiState((prev) => ({
      productKey,
      slideIndex: prev.productKey === productKey ? prev.slideIndex : 0,
      selectedColorName: colorName,
    }));
  };

  if (loading) {
    return (
      <WondergartenShell as="article" className={cn('wg-pd-view', className)}>
        <SectionBand surface="canvas" spacing="compact" className="wg-pd-band">
          <WondergartenLoadingState
            count={2}
            variant="cards"
            statusLabel="Loading product details..."
          />
        </SectionBand>
      </WondergartenShell>
    );
  }

  if (error) {
    return (
      <WondergartenShell as="article" className={cn('wg-pd-view', className)}>
        <SectionBand surface="canvas" spacing="compact" className="wg-pd-band">
          <WondergartenErrorState
            title="Unable to load product details right now."
            message="Please try again in a moment."
            onRetry={onRetry}
          />
        </SectionBand>
      </WondergartenShell>
    );
  }

  if (!product) {
    return (
      <WondergartenShell as="article" className={cn('wg-pd-view', className)}>
        <SectionBand surface="canvas" spacing="compact" className="wg-pd-band">
          <WondergartenEmptyState
            icon="furniture"
            title="Product unavailable"
            description="This product is unavailable or has been removed from the catalogue."
          />
        </SectionBand>
      </WondergartenShell>
    );
  }

  const gallery =
    product.gallery.length > 0
      ? product.gallery
      : product.primaryImage?.src
        ? [product.primaryImage]
        : [];
  const safeSlideIndex = gallery.length > 0 ? Math.min(activeSlideIndex, gallery.length - 1) : 0;
  const activeImage = gallery[safeSlideIndex] ?? null;

  const categoryName = product.category?.name?.trim() || '';
  const code = product.code?.trim() || '';
  const summary = product.summary?.trim() || '';
  const dimensions = product.dimensions?.trim() || '';
  const material = product.material?.trim() || '';
  const ageGroup = product.ageGroup?.trim() || '';
  const formattedPrice = formatInrPrice(product.price);
  const colorOptions = Array.isArray(product.colorOptions) ? product.colorOptions : [];
  const selectedColorOption =
    colorOptions.find((option) => option.name === activeColorName) ?? colorOptions[0] ?? null;

  const specRows = [
    dimensions ? { label: 'Dimensions', value: dimensions } : null,
    material ? { label: 'Materials', value: material } : null,
    ageGroup ? { label: 'Age Group', value: ageGroup } : null,
  ].filter((row): row is { label: string; value: string } => row !== null);

  const focusAndSelectSlide = (nextIndex: number) => {
    setActiveSlide(nextIndex);
    thumbRefs.current[nextIndex]?.focus();
  };

  const handleThumbKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (gallery.length <= 1) return;

    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      focusAndSelectSlide((index + 1) % gallery.length);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      focusAndSelectSlide((index - 1 + gallery.length) % gallery.length);
    } else if (event.key === 'Home') {
      event.preventDefault();
      focusAndSelectSlide(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      focusAndSelectSlide(gallery.length - 1);
    }
  };

  const handleEnquireClick = () => {
    onEnquire(product.enquiryOptions);
  };

  const stageFallback = (
    <div className="wg-pd-stage-empty" role="img" aria-label={`${product.name} preview unavailable`}>
      <Package size={36} strokeWidth={1.6} aria-hidden="true" />
      <p className="wg-pd-stage-empty-title">No product images available</p>
      <p className="wg-pd-stage-empty-copy">
        Images will appear here once uploaded for this product record.
      </p>
    </div>
  );

  return (
    <WondergartenShell as="article" className={cn('wg-pd-view', className)}>
      <SectionBand
        surface="canvas"
        spacing="compact"
        ariaLabelledBy={headingId}
        className="wg-pd-band"
      >
        <div className="wg-pd-card">
          <div className="wg-pd-gallery">
            <div className="wg-pd-stage">
              {activeImage ? (
                <MediaImage
                  key={activeImage.src}
                  src={activeImage.src}
                  alt={activeImage.alt || product.name}
                  priority
                  className="wg-pd-stage-img"
                  fallbackNode={stageFallback}
                />
              ) : (
                stageFallback
              )}
            </div>

            {gallery.length > 1 && (
              <div className="wg-pd-thumbs" role="group" aria-label="Product image gallery">
                {gallery.map((item, index) => {
                  const isSelected = index === safeSlideIndex;
                  return (
                    <button
                      key={`${item.src}-${index}`}
                      ref={(node) => {
                        thumbRefs.current[index] = node;
                      }}
                      type="button"
                      className={cn('wg-pd-thumb', isSelected && 'wg-pd-thumb--active')}
                      aria-pressed={isSelected}
                      aria-label={`View image ${index + 1} of ${gallery.length}: ${item.alt || product.name}`}
                      onClick={() => setActiveSlide(index)}
                      onKeyDown={(event) => handleThumbKeyDown(event, index)}
                    >
                      <MediaImage
                        src={item.src}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        className="wg-pd-thumb-img"
                        fallbackNode={
                          <span className="wg-pd-thumb-fallback" aria-hidden="true">
                            <Package size={18} strokeWidth={1.6} />
                          </span>
                        }
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="wg-pd-info">
            <div className="wg-pd-header">
              {categoryName && (
                <span className="wg-tone-badge wg-tone-badge--sky wg-pd-category">
                  {categoryName}
                </span>
              )}

              <h1 id={headingId} className="wg-pd-title">
                {product.name}
              </h1>

              {(code || formattedPrice) && (
                <div className="wg-pd-meta-row">
                  {code && (
                    <p className="wg-pd-code">
                      <span className="wg-pd-code-label">Product Code:</span>
                      <code className="wg-pd-code-value">{code}</code>
                    </p>
                  )}
                  {formattedPrice && <p className="wg-pd-price">{formattedPrice}</p>}
                </div>
              )}
            </div>

            {summary && <p className="wg-pd-summary">{summary}</p>}

            {specRows.length > 0 && (
              <dl className="wg-pd-specs">
                {specRows.map((row) => (
                  <div key={row.label} className="wg-pd-spec-row">
                    <dt className="wg-pd-spec-term">{row.label}</dt>
                    <dd className="wg-pd-spec-value">{row.value}</dd>
                  </div>
                ))}
              </dl>
            )}

            {colorOptions.length > 0 && (
              <fieldset className="wg-pd-colors">
                <legend className="wg-pd-colors-legend">
                  Colour Options
                  {selectedColorOption ? (
                    <span className="wg-pd-colors-selected-name">
                      {`: ${selectedColorOption.name}`}
                    </span>
                  ) : null}
                </legend>
                <div className="wg-pd-swatch-list">
                  {colorOptions.map((option) => {
                    const isSelected = selectedColorOption?.name === option.name;
                    return (
                      <label key={option.name} className="wg-pd-swatch-option">
                        <input
                          type="radio"
                          name={colorGroupName}
                          value={option.name}
                          checked={isSelected}
                          onChange={() => setSelectedColor(option.name)}
                          className="wg-pd-swatch-input"
                        />
                        <span className="wg-pd-swatch-chip">
                          {option.hex && (
                            <span
                              className="wg-pd-swatch-dot"
                              style={{ backgroundColor: option.hex }}
                              aria-hidden="true"
                            />
                          )}
                          <span className="wg-pd-swatch-name">{option.name}</span>
                          {isSelected && (
                            <Check
                              size={14}
                              strokeWidth={2.5}
                              className="wg-pd-swatch-check"
                              aria-hidden="true"
                            />
                          )}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            )}

            <div className="wg-pd-actions">
              <ActionButton
                type="button"
                variant="yellow"
                size="lg"
                className="wg-pd-enquire-btn"
                icon={<ArrowRight size={18} />}
                iconPosition="end"
                onClick={handleEnquireClick}
              >
                Enquire Now
              </ActionButton>
              {children}
            </div>
          </div>
        </div>
      </SectionBand>
    </WondergartenShell>
  );
}

export default ProductDetailView;
