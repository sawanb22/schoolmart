import { ProductHeart } from './WondergartenAccount';
import { useId } from 'react';
import { AlertTriangle, ArrowRight, PackageX } from 'lucide-react';
import type { CatalogueProduct } from '@/hooks/useWondergartenCatalogue';
import { cn } from '@/lib/utils';
import { WondergartenLink } from './WondergartenActions';
import { ToneIconBadge, WondergartenMedia } from './WondergartenMedia';
import {
  WondergartenEmptyState,
  WondergartenErrorState,
  WondergartenLoadingState,
} from './WondergartenStates';
import {
  isCleanPublishedLink,
  resolveInventoryReferences,
  type WgLearningResourceGroup,
} from './learningResourcesConfig';
import './learning-resources.css';

export interface LearningResourcesGroupCardProps {
  group: WgLearningResourceGroup;
  inventoryProducts: readonly CatalogueProduct[];
  inventoryLoading?: boolean;
  inventoryError?: boolean;
  onRetryInventory?: () => void;
  missingProductLabel: string;
  missingProductMessage: string;
  emptyInventoryMessage: string;
  publishedPaths?: ReadonlySet<string>;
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
 * Reusable Learning Resources group card rendering approved media, developmental
 * learning outcomes, and live or graceful-missing inventory references.
 */
export function LearningResourcesGroupCard({
  group,
  inventoryProducts,
  inventoryLoading = false,
  inventoryError = false,
  onRetryInventory,
  missingProductLabel,
  missingProductMessage,
  emptyInventoryMessage,
  publishedPaths,
  className,
}: LearningResourcesGroupCardProps) {
  const headingId = useId();
  const visibleOutcomes = group.outcomes.filter(
    (item) => item.visible !== false && item.title.trim().length > 0
  );
  const configuredRefs = group.productRefs.filter(
    (ref) => ref.visible !== false && ref.slug.trim().length > 0
  );
  const resolvedRefs = resolveInventoryReferences(group.productRefs, inventoryProducts);

  const catalogueFallbackHref = isCleanPublishedLink(
    { label: 'Browse furniture', href: '/furniture', visible: true },
    publishedPaths
  )
    ? '/furniture'
    : '/request-quote';

  return (
    <article
      id={`group-${group.key}`}
      aria-labelledby={headingId}
      className={cn('wg-lr-group-card', className)}
    >
      <div className="wg-lr-group-top">
        {group.media.src ? (
          <div className="wg-lr-group-media">
            <WondergartenMedia
              src={group.media.src}
              alt={group.media.alt || group.title}
              frame="rounded"
              aspect="landscape"
            />
          </div>
        ) : null}

        <div className="wg-lr-group-copy">
          <div className="wg-lr-group-meta">
            <ToneIconBadge icon={group.icon} tone={group.tone} size="sm" shape="circle" />
            {group.eyebrow.trim() ? (
              <span className="wg-lr-group-eyebrow">{group.eyebrow}</span>
            ) : null}
            {group.ageRange.trim() ? (
              <span className="wg-lr-age-pill">{group.ageRange}</span>
            ) : null}
          </div>

          <h3 id={headingId} className="wg-lr-group-title">
            {group.title}
          </h3>

          {group.summary.trim() ? (
            <p className="wg-lr-group-summary">{group.summary}</p>
          ) : null}

          {visibleOutcomes.length > 0 ? (
            <div className="wg-lr-outcomes-block">
              <h4 className="wg-lr-subhead">Intended learning outcomes</h4>
              <ul className="wg-lr-outcomes-list">
                {visibleOutcomes.map((outcome) => (
                  <li key={outcome.id} className="wg-lr-outcome-item">
                    <p className="wg-lr-outcome-title">{outcome.title}</p>
                    {outcome.description.trim() ? (
                      <p className="wg-lr-outcome-desc">{outcome.description}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </div>

      <div className="wg-lr-inventory-block">
        <div className="wg-lr-inventory-header">
          <h4 className="wg-lr-subhead">Linked inventory</h4>
          {configuredRefs.length > 0 && !inventoryLoading && !inventoryError ? (
            <span className="wg-lr-group-eyebrow">
              {resolvedRefs.filter((item) => item.status === 'available').length} of{' '}
              {resolvedRefs.length} active
            </span>
          ) : null}
        </div>

        {configuredRefs.length === 0 ? (
          <WondergartenEmptyState
            icon={group.icon}
            title={emptyInventoryMessage}
            secondaryAction={{
              label:
                catalogueFallbackHref === '/furniture'
                  ? 'Browse Furniture Catalogue'
                  : 'Request Custom Kit List',
              href: catalogueFallbackHref,
            }}
          />
        ) : inventoryLoading ? (
          <WondergartenLoadingState
            count={Math.min(configuredRefs.length, 3)}
            variant="cards"
            statusLabel={`Loading linked inventory for ${group.title}...`}
          />
        ) : inventoryError ? (
          <WondergartenErrorState
            title="Unable to verify linked inventory right now."
            message="Please retry loading active catalogue products, or request a curriculum kit quote."
            onRetry={onRetryInventory}
            fallbackAction={{ label: 'Request Quote', href: '/request-quote' }}
          />
        ) : (
          <ul className="wg-lr-inventory-grid" aria-label={`${group.title} linked inventory`}>
            {resolvedRefs.map((entry) => {
              if (entry.status === 'available' && entry.product && entry.href) {
                const priceText = formatInrPrice(entry.product.price);
                const specChips = [
                  entry.specs.ageGroup ? `Age: ${entry.specs.ageGroup}` : null,
                  entry.specs.material ? `Material: ${entry.specs.material}` : null,
                ].filter((item): item is string => item !== null);

                return (
                  <li key={entry.ref.id}>
                    <article
                      className="wg-lr-product-card wg-save-host"
                      data-product-status="available"
                      data-product-slug={entry.product.slug}
                    >
                      <ProductHeart id={entry.product.id} name={entry.product.name} />
                      <WondergartenMedia
                        src={entry.product.imageUrl || undefined}
                        alt={entry.product.name}
                        frame="plain"
                        aspect="card"
                      />
                      <div className="wg-lr-product-body">
                        {(entry.product.category?.name || entry.specs.code) && (
                          <div className="wg-lr-product-meta">
                            {entry.product.category?.name && (
                              <span className="wg-tone-badge wg-tone-badge--sky">
                                {entry.product.category.name}
                              </span>
                            )}
                            {entry.specs.code && (
                              <span className="wg-lr-product-sku">{entry.specs.code}</span>
                            )}
                          </div>
                        )}

                        <h5 className="wg-lr-product-title">
                          <WondergartenLink
                            href={entry.href}
                            openInNewTab={false}
                            className="wg-lr-product-link"
                          >
                            {entry.displayName}
                          </WondergartenLink>
                        </h5>

                        {entry.ref.note?.trim() ? (
                          <p className="wg-lr-product-note">{entry.ref.note}</p>
                        ) : null}

                        {specChips.length > 0 && (
                          <ul className="wg-lr-product-specs">
                            {specChips.map((chip) => (
                              <li key={chip} className="wg-lr-spec-chip">
                                {chip}
                              </li>
                            ))}
                          </ul>
                        )}

                        <div className="wg-lr-product-footer">
                          <span className="wg-lr-product-price">
                            {priceText ?? 'Quote on request'}
                          </span>
                          <span className="wg-lr-product-cue" aria-hidden="true">
                            <span>View product</span>
                            <ArrowRight size={14} />
                          </span>
                        </div>
                      </div>
                    </article>
                  </li>
                );
              }

              return (
                <li key={entry.ref.id}>
                  <article
                    className="wg-lr-product-card wg-lr-product-card--missing"
                    data-product-status="missing"
                    data-product-slug={entry.ref.slug}
                  >
                    <div className="wg-lr-product-body">
                      <div className="wg-lr-product-meta">
                        <span className="wg-lr-missing-badge">
                          <AlertTriangle size={12} aria-hidden="true" />
                          <span>{missingProductLabel}</span>
                        </span>
                      </div>

                      <h5 className="wg-lr-product-title">{entry.displayName}</h5>
                      <p className="wg-lr-missing-slug">
                        <PackageX
                          size={13}
                          aria-hidden="true"
                          className="mr-1 inline-block align-text-bottom"
                        />
                        Ref: {entry.ref.slug}
                      </p>
                      <p className="wg-lr-product-note">{missingProductMessage}</p>

                      <div className="wg-lr-product-footer">
                        <span className="wg-lr-product-sku">No active listing</span>
                        <WondergartenLink
                          href={catalogueFallbackHref}
                          className="wg-lr-missing-fallback"
                        >
                          {catalogueFallbackHref === '/furniture'
                            ? 'Explore catalogue'
                            : 'Request kit quote'}
                        </WondergartenLink>
                      </div>
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </article>
  );
}

export default LearningResourcesGroupCard;
