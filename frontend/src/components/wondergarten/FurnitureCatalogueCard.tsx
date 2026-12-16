import { ProductHeart } from './WondergartenAccount';
import { ArrowRight } from 'lucide-react';
import type { CatalogueProduct } from '@/hooks/useWondergartenCatalogue';
import { cn } from '@/lib/utils';
import { WondergartenLink } from './WondergartenActions';
import { WondergartenMedia } from './WondergartenMedia';
import { parseProductSpecifications, safeMainProductUrl } from './furnitureCatalogueConfig';
import './furniture-catalogue.css';

export interface FurnitureCatalogueCardProps {
  product: CatalogueProduct;
  className?: string;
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
 * Reusable Wondergarten product card following Wireframe E.3 and semantic stretched-link
 * card guidance. Displays only stored product record fields without inventing specs or stock.
 */
export function FurnitureCatalogueCard({ product, className }: FurnitureCatalogueCardProps) {
  const detailHref = safeMainProductUrl(product.slug);
  const specs = parseProductSpecifications(product.specifications);
  const formattedPrice = formatInrPrice(product.price);
  const categoryName = product.category?.name?.trim();

  const specPills = [
    specs.ageGroup ? { label: 'Age', value: specs.ageGroup } : null,
    specs.material ? { label: 'Material', value: specs.material } : null,
    specs.dimensions ? { label: 'Size', value: specs.dimensions } : null,
    specs.room ? { label: 'Room', value: specs.room } : null,
  ].filter((entry): entry is { label: string; value: string } => entry !== null);

  return (
    <article className={cn('wg-cat-card', className)}>
      <div className="wg-cat-card-media">
        <ProductHeart id={product.id} name={product.name} />
        <WondergartenMedia
          src={product.imageUrl || undefined}
          alt={product.name}
          frame="plain"
          aspect="card"
        />
      </div>

      <div className="wg-cat-card-body">
        {(categoryName || specs.productCode) && (
          <div className="wg-cat-card-meta">
            {categoryName && (
              <span className="wg-tone-badge wg-tone-badge--sky">{categoryName}</span>
            )}
            {specs.productCode && <span className="wg-cat-card-sku">{specs.productCode}</span>}
          </div>
        )}

        <h3 className="wg-cat-card-title">
          {detailHref ? (
            <WondergartenLink href={detailHref} openInNewTab={false} className="wg-cat-card-link">
              {product.name}
            </WondergartenLink>
          ) : (
            product.name
          )}
        </h3>

        {specPills.length > 0 && (
          <ul className="wg-cat-card-specs" aria-label="Product specifications">
            {specPills.slice(0, 3).map((item) => (
              <li key={item.label} className="wg-cat-spec-pill">
                <span>
                  {item.label}: {item.value}
                </span>
              </li>
            ))}
          </ul>
        )}

        <div className="wg-cat-card-footer">
          {formattedPrice ? (
            <span className="wg-cat-card-price">{formattedPrice}</span>
          ) : (
            <span className="wg-cat-card-quote-note">Quote on request</span>
          )}

          {detailHref ? (
            <span className="wg-cat-card-view-cue" aria-hidden="true">
              <span>View specs</span>
              <ArrowRight size={14} />
            </span>
          ) : (
            <span className="wg-cat-card-quote-note">Details unavailable</span>
          )}
        </div>
      </div>
    </article>
  );
}

export default FurnitureCatalogueCard;
