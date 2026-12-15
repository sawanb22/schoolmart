import { useMemo } from 'react';
import { useReferencedProducts, type CatalogueProduct } from '@/hooks/useWondergartenCatalogue';
import { useWondergartenNavigation } from '@/hooks/useWondergartenNavigation';
import { LearningResourcesView } from './LearningResourcesView';
import {
  extractLearningResourcesValue,
  isValidProductSlug,
  learningResourcesConfig,
} from './learningResourcesConfig';

export interface LearningResourcesInventoryOverride {
  products?: CatalogueProduct[];
  isLoading?: boolean;
  isError?: boolean;
  refetch?: () => void;
}

export interface LearningResourcesPageProps {
  /** Direct specialist field value (matches #14 TechnologyPage convention). */
  value?: unknown;
  /** Optional full pageData object when mounted via spread props. */
  pageData?: Record<string, unknown> | null;
  isPreview?: boolean;
  publishedPaths?: ReadonlySet<string>;
  /** Optional mocked inventory override for previews, stories, or tests. */
  inventoryOverride?: LearningResourcesInventoryOverride;
}

/**
 * Container for Wondergarten Learning Resources (`/learning-resources`).
 * Fetches active Schoolmart inventory via React Query without duplicating product APIs
 * and delegates rendering to `LearningResourcesView`.
 */
export function LearningResourcesPage({
  value,
  pageData,
  isPreview = false,
  publishedPaths: publishedPathsProp,
  inventoryOverride,
}: LearningResourcesPageProps) {
  const navState = useWondergartenNavigation();
  const effectivePublishedPaths =
    publishedPathsProp ?? navState.publishedPaths;

  const rawValue = value !== undefined ? value : extractLearningResourcesValue(pageData);
  const config = useMemo(() => learningResourcesConfig(rawValue), [rawValue]);

  const slugs = [...new Set(config.groups
    .filter(group => group.visible !== false && group.title.trim())
    .flatMap(group => group.productRefs.filter(ref => ref.visible !== false && isValidProductSlug(ref.slug))
      .map(ref => ref.slug)))].sort();
  const hasAnyProductRefs = slugs.length > 0;
  const inventoryQuery = useReferencedProducts(slugs, !inventoryOverride);

  const inventoryProducts = inventoryOverride
    ? (inventoryOverride.products ?? [])
    : (inventoryQuery.data ?? []);
  const inventoryLoading = inventoryOverride
    ? Boolean(inventoryOverride.isLoading)
    : hasAnyProductRefs && inventoryQuery.isLoading;
  const inventoryError = inventoryOverride
    ? Boolean(inventoryOverride.isError)
    : hasAnyProductRefs && inventoryQuery.isError;

  const handleRetryInventory = () => {
    if (inventoryOverride?.refetch) {
      inventoryOverride.refetch();
      return;
    }
    void inventoryQuery.refetch();
  };

  return (
    <LearningResourcesView
      config={config}
      inventoryProducts={inventoryProducts}
      inventoryLoading={inventoryLoading}
      inventoryError={inventoryError}
      onRetryInventory={handleRetryInventory}
      isPreview={isPreview}
      publishedPaths={effectivePublishedPaths}
    />
  );
}

export default LearningResourcesPage;
