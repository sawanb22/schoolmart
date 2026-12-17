import React from 'react';
import { Check, Heart, Loader2, Package, AlertTriangle, ArrowRight, HelpCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MediaImage } from '@/components/ui/media-image';
import type { ProductRecommendationsDto } from '@/api/finder';
import type { CatalogProductRecommendationDto } from '../../../../backend/src/services/solutions-finder/types/solutions-search.types';
import { isExternalFinderHref, safeProductPath, validProductQuantity } from './finder-links';

export type ProductExpansionStatus = 'idle' | 'loading' | 'failed' | 'expired';

export interface FinderProductRecommendationsProps {
  recommendations: ProductRecommendationsDto;
  quantities: Record<number, string>;
  selectedIds: ReadonlySet<number>;
  onQuantityChange: (productId: number, quantity: string) => void;
  onToggleSelect: (product: CatalogProductRecommendationDto, quantity: number) => void;
  savedIds?: ReadonlySet<number>;
  savingIds?: ReadonlySet<number>;
  onToggleSave?: (product: CatalogProductRecommendationDto, quantity: number) => void;
  renderSaveAction?: (product: CatalogProductRecommendationDto, quantity: number) => React.ReactNode;
  resolveProductHref?: (product: CatalogProductRecommendationDto, quantity: number) => string | undefined;
  isRetryingCatalog: boolean;
  onRetryCatalog: () => void;
  expansionStatus: ProductExpansionStatus;
  onLoadMore: () => void;
  onRestartSearch?: () => void;
  clarification?: string | null;
  isRefining?: boolean;
  actionLabel?: string;
  addedActionLabel?: string;
  enquiryHref?: string;
  enquiryLabel?: string;
  batchSize?: number;
}

const numberFormatter = new Intl.NumberFormat('en-IN');
const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900';

interface ProductListRowsProps {
  products: CatalogProductRecommendationDto[];
  defaultQuantity: number;
  quantities: Record<number, string>;
  selectedIds: ReadonlySet<number>;
  onQuantityChange: (productId: number, quantity: string) => void;
  onToggleSelect: (product: CatalogProductRecommendationDto, quantity: number) => void;
  savedIds?: ReadonlySet<number>;
  savingIds?: ReadonlySet<number>;
  onToggleSave?: (product: CatalogProductRecommendationDto, quantity: number) => void;
  renderSaveAction?: (product: CatalogProductRecommendationDto, quantity: number) => React.ReactNode;
  resolveProductHref?: (product: CatalogProductRecommendationDto, quantity: number) => string | undefined;
  actionLabel: string;
  addedActionLabel: string;
  optional?: boolean;
}

function ProductListRows({
  products,
  defaultQuantity,
  quantities,
  selectedIds,
  onQuantityChange,
  onToggleSelect,
  savedIds,
  savingIds,
  onToggleSave,
  renderSaveAction,
  resolveProductHref,
  actionLabel,
  addedActionLabel,
  optional = false,
}: ProductListRowsProps) {
  return (
    <ul
      role="list"
      className={`divide-y divide-slate-200 rounded-xl border border-slate-200 ${
        optional ? 'bg-slate-50/90' : 'bg-white'
      }`}
    >
      {products.map((product) => {
        const isSelected = selectedIds.has(product.id);
        const isSaved = Boolean(savedIds?.has(product.id));
        const isSaving = Boolean(savingIds?.has(product.id));
        const currentRaw = quantities[product.id];
        const effectiveQty = validProductQuantity(currentRaw, defaultQuantity);
        const displayQty = currentRaw ?? String(defaultQuantity);
        const productHref = resolveProductHref
          ? resolveProductHref(product, effectiveQty)
          : safeProductPath(product.slug, { refQuantity: effectiveQty });
        const hasValidPrice =
          typeof product.price === 'number' && Number.isFinite(product.price) && product.price > 0;

        const saveButton = renderSaveAction ? (
          renderSaveAction(product, effectiveQty)
        ) : onToggleSave ? (
          <button
            type="button"
            aria-label={
              isSaved ? `Remove ${product.name} from saved items` : `Save ${product.name} to wishlist`
            }
            aria-pressed={isSaved}
            disabled={isSaving}
            onClick={() => onToggleSave(product, effectiveQty)}
            className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 ${FOCUS_RING} ${
              isSaved
                ? 'border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {isSaving ? (
              <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin shrink-0" />
            ) : (
              <Heart aria-hidden="true" className={`h-4 w-4 shrink-0 ${isSaved ? 'fill-current' : ''}`} />
            )}
            <span className="sr-only sm:not-sr-only">{isSaved ? 'Saved' : 'Save'}</span>
          </button>
        ) : null;

        const titleNode = productHref ? (
          isExternalFinderHref(productHref) ? (
            <a
              href={productHref}
              rel="noopener noreferrer"
              className={`break-words text-sm font-semibold text-slate-900 underline decoration-slate-300 underline-offset-2 hover:text-slate-700 hover:decoration-slate-500 sm:text-base rounded ${FOCUS_RING}`}
            >
              {product.name}
            </a>
          ) : (
            <Link
              to={productHref}
              className={`break-words text-sm font-semibold text-slate-900 underline decoration-slate-300 underline-offset-2 hover:text-slate-700 hover:decoration-slate-500 sm:text-base rounded ${FOCUS_RING}`}
            >
              {product.name}
            </Link>
          )
        ) : (
          <p className="break-words text-sm font-semibold text-slate-900 sm:text-base">{product.name}</p>
        );

        return (
          <li
            key={product.id}
            className="grid grid-cols-[4rem_minmax(0,1fr)] items-start gap-x-3 gap-y-3 p-3.5 sm:grid-cols-[5rem_minmax(0,1fr)_auto] sm:items-center sm:gap-x-4 sm:px-5 sm:py-4"
          >
            <div className="aspect-square overflow-hidden rounded-lg border border-slate-200 bg-white">
              <MediaImage
                src={product.imageUrl || undefined}
                alt=""
                className="h-full w-full object-contain"
                fallbackNode={
                  <span className="flex h-full items-center justify-center bg-slate-50 text-slate-400">
                    <Package aria-hidden="true" className="h-6 w-6" />
                  </span>
                }
              />
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                {titleNode}
                {hasValidPrice ? (
                  <span className="text-xs font-bold tabular-nums text-slate-700 sm:text-sm">
                    {currencyFormatter.format(product.price as number)}
                  </span>
                ) : (
                  <span className="text-xs font-semibold text-slate-600">Quote on request</span>
                )}
              </div>
              {product.reason && (
                <p className="break-words text-xs leading-relaxed text-slate-600 sm:text-sm">
                  {product.reason}
                </p>
              )}
            </div>

            <div className="col-span-2 flex flex-wrap items-end gap-2.5 sm:col-span-1 sm:flex-nowrap">
              <label className="w-20 shrink-0 text-xs font-medium text-slate-700">
                Quantity
                <input
                  aria-label={`Quantity for ${product.name}`}
                  type="number"
                  min={1}
                  step={1}
                  inputMode="numeric"
                  value={displayQty}
                  onChange={(event) => onQuantityChange(product.id, event.currentTarget.value)}
                  onBlur={() =>
                    onQuantityChange(
                      product.id,
                      String(validProductQuantity(quantities[product.id], defaultQuantity)),
                    )
                  }
                  className={`mt-1 block min-h-11 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm tabular-nums text-slate-900 ${FOCUS_RING}`}
                />
              </label>

              {saveButton}

              <button
                type="button"
                aria-label={`${isSelected ? addedActionLabel : actionLabel}: ${product.name}`}
                aria-pressed={isSelected}
                onClick={() => onToggleSelect(product, effectiveQty)}
                className={`inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg border px-3.5 py-2 text-center text-sm font-semibold transition-colors cursor-pointer sm:min-w-[9.5rem] sm:flex-none ${FOCUS_RING} ${
                  isSelected
                    ? 'border-emerald-800 bg-emerald-700 text-white hover:bg-emerald-800'
                    : optional
                      ? 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                      : 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800'
                }`}
              >
                {isSelected && <Check aria-hidden="true" className="h-4 w-4 shrink-0" />}
                <span>{isSelected ? addedActionLabel : actionLabel}</span>
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function FinderProductRecommendations({
  recommendations,
  quantities,
  selectedIds,
  onQuantityChange,
  onToggleSelect,
  savedIds,
  savingIds,
  onToggleSave,
  renderSaveAction,
  resolveProductHref,
  isRetryingCatalog,
  onRetryCatalog,
  expansionStatus,
  onLoadMore,
  onRestartSearch,
  clarification,
  isRefining = false,
  actionLabel = 'Add to quote',
  addedActionLabel = 'Added to quote',
  enquiryHref = '#consultation-form',
  enquiryLabel = 'Continue to quote request',
  batchSize = 12,
}: FinderProductRecommendationsProps) {
  const { placement, status, requestedQuantity, requestedCapacity, matches, related } = recommendations;
  const catalogUnavailable = status === 'unavailable';
  const clarificationOnly = Boolean(clarification?.trim()) && matches.length === 0;
  const showAlternatives = matches.length === 0 && related.length > 0;
  const defaultQuantity = validProductQuantity(requestedQuantity ?? undefined);
  const total = recommendations.totalMatches ?? matches.length;
  const matchCount = `${numberFormatter.format(total)} ${total === 1 ? 'direct match' : 'direct matches'}`;
  const isExpanding = expansionStatus === 'loading';
  const canExpand = !catalogUnavailable && Boolean(recommendations.hasMore && recommendations.continuationToken);
  const remaining = Math.max(0, total - matches.length);
  const nextBatchCount = remaining > 0 ? Math.min(batchSize, remaining) : batchSize;

  return (
    <section
      id="product-recommendations"
      aria-labelledby="product-recommendations-title"
      className="scroll-mt-24 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-slate-200 pb-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h2
              id="product-recommendations-title"
              className="font-poppins text-lg font-bold text-slate-900 sm:text-2xl"
            >
              {placement === 'supporting' ? 'Matching catalog products' : 'Direct product matches'}
            </h2>
            {!catalogUnavailable && !clarificationOnly && (
              <p role="status" className="text-xs font-medium tabular-nums text-slate-600 sm:text-sm">
                {matches.length < total
                  ? `Showing ${numberFormatter.format(matches.length)} of ${numberFormatter.format(total)} direct matches`
                  : matchCount}
              </p>
            )}
          </div>

          <dl className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600 empty:hidden sm:text-sm">
            {requestedQuantity != null && (
              <div className="flex gap-1.5">
                <dt>Requested quantity:</dt>
                <dd className="font-semibold tabular-nums text-slate-900">
                  {numberFormatter.format(defaultQuantity)}
                </dd>
              </div>
            )}
            {requestedCapacity != null && (
              <div className="flex gap-1.5">
                <dt>Requested capacity:</dt>
                <dd className="font-semibold tabular-nums text-slate-900">
                  {numberFormatter.format(requestedCapacity)} seats
                </dd>
              </div>
            )}
          </dl>
        </div>
      </div>

      {catalogUnavailable ? (
        <div
          role="status"
          className="rounded-xl border border-amber-300 bg-amber-50/90 p-5 text-slate-900 space-y-3"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-900">
                {isRetryingCatalog
                  ? 'Checking the live product catalog…'
                  : 'The live product catalog is temporarily unavailable.'}
              </p>
              <p className="text-xs leading-relaxed text-slate-700 sm:text-sm">
                Planning recommendations remain available below, or you can retry the product lookup.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              disabled={isRetryingCatalog || isRefining}
              onClick={onRetryCatalog}
              className={`min-h-11 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-900 hover:bg-slate-50 disabled:opacity-60 cursor-pointer ${FOCUS_RING}`}
            >
              {isRetryingCatalog ? 'Retrying…' : 'Retry product search'}
            </button>
            <a
              href={enquiryHref}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-slate-900 underline underline-offset-2 ${FOCUS_RING}`}
            >
              <span>{enquiryLabel}</span>
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </a>
          </div>
        </div>
      ) : clarificationOnly ? (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50/90 p-5 text-slate-900"
        >
          <HelpCircle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-900">
              Product matching is waiting for a clarifying answer.
            </p>
            <p className="text-xs leading-relaxed text-slate-700 sm:text-sm">
              Answer the clarifying question above and refine your search to see relevant catalog items.
            </p>
          </div>
        </div>
      ) : matches.length > 0 ? (
        <>
          <ProductListRows
            products={matches}
            defaultQuantity={defaultQuantity}
            quantities={quantities}
            selectedIds={selectedIds}
            onQuantityChange={onQuantityChange}
            onToggleSelect={onToggleSelect}
            savedIds={savedIds}
            savingIds={savingIds}
            onToggleSave={onToggleSave}
            renderSaveAction={renderSaveAction}
            resolveProductHref={resolveProductHref}
            actionLabel={actionLabel}
            addedActionLabel={addedActionLabel}
          />

          {canExpand && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
              <div>
                {expansionStatus === 'failed' && (
                  <p role="alert" className="text-sm font-medium text-red-800">
                    More matches couldn’t be loaded. Please try again.
                  </p>
                )}
                {expansionStatus === 'expired' && (
                  <p role="alert" className="text-sm font-medium text-red-800">
                    These search results have expired.
                  </p>
                )}
                {expansionStatus !== 'failed' && expansionStatus !== 'expired' && (
                  <p className="text-xs text-slate-600 sm:text-sm">
                    Showing {numberFormatter.format(matches.length)} of {numberFormatter.format(total)} matches
                  </p>
                )}
              </div>

              {expansionStatus === 'expired' ? (
                onRestartSearch && (
                  <button
                    type="button"
                    onClick={onRestartSearch}
                    className={`min-h-11 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-900 hover:bg-slate-50 cursor-pointer ${FOCUS_RING}`}
                  >
                    Run this search again
                  </button>
                )
              ) : (
                <button
                  type="button"
                  disabled={isExpanding || isRefining}
                  onClick={onLoadMore}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-900 hover:bg-slate-50 disabled:opacity-60 cursor-pointer ${FOCUS_RING}`}
                >
                  {isExpanding && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
                  <span>
                    {isExpanding
                      ? 'Loading more products…'
                      : `Load ${numberFormatter.format(nextBatchCount)} more ${nextBatchCount === 1 ? 'product' : 'products'}`}
                  </span>
                </button>
              )}
            </div>
          )}
        </>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-5 text-sm leading-relaxed text-slate-700">
          <p>
            No direct catalog items matched this exact specification.{' '}
            <a
              href={enquiryHref}
              className={`font-semibold text-slate-900 underline underline-offset-2 ${FOCUS_RING}`}
            >
              Ask our sourcing team for a custom quote.
            </a>
          </p>
        </div>
      )}

      {!catalogUnavailable && related.length > 0 && (
        <div className="space-y-3 border-t border-slate-200 pt-5">
          <div>
            <h3 className="font-poppins text-base font-bold text-slate-900 sm:text-lg">
              {showAlternatives ? 'Alternative products' : 'Optional related products & extras'}
            </h3>
            <p className="text-xs text-slate-600 sm:text-sm">
              {showAlternatives
                ? 'Closest alternatives shown separately because no direct matches were found for this specification.'
                : 'Supporting catalog items that pair with your primary requirement, shown separately from direct matches.'}
            </p>
          </div>
          <ProductListRows
            products={related}
            defaultQuantity={1}
            quantities={quantities}
            selectedIds={selectedIds}
            onQuantityChange={onQuantityChange}
            onToggleSelect={onToggleSelect}
            savedIds={savedIds}
            savingIds={savingIds}
            onToggleSave={onToggleSave}
            renderSaveAction={renderSaveAction}
            resolveProductHref={resolveProductHref}
            actionLabel={actionLabel}
            addedActionLabel={addedActionLabel}
            optional={!showAlternatives}
          />
        </div>
      )}
    </section>
  );
}
