import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/api/client';
import type { CatalogueProduct, CatalogueResponse } from '@/hooks/useWondergartenCatalogue';
import { useWondergartenNavigation } from '@/hooks/useWondergartenNavigation';
import { LearningResourcesView } from './LearningResourcesView';
import {
  extractLearningResourcesValue,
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
    publishedPathsProp ??
    (navState.publishedPaths.size > 0 ? navState.publishedPaths : undefined);

  const rawValue = value !== undefined ? value : extractLearningResourcesValue(pageData);
  const config = useMemo(() => learningResourcesConfig(rawValue), [rawValue]);

  const hasAnyProductRefs = useMemo(
    () =>
      config.groups.some(
        (group) =>
          group.visible !== false &&
          group.productRefs.some((ref) => ref.visible !== false && ref.slug.trim().length > 0)
      ),
    [config.groups]
  );

  const inventoryQuery = useQuery<CatalogueProduct[]>({
    queryKey: ['wondergarten-learning-resources-inventory'],
    enabled: !inventoryOverride && hasAnyProductRefs,
    queryFn: async ({ signal }) => {
      const { data } = await api.get<CatalogueResponse | { products?: CatalogueProduct[] }>(
        '/products',
        {
          params: { active: 'true', limit: 100 },
          signal,
        }
      );
      return Array.isArray(data?.products) ? data.products : [];
    },
    staleTime: 60_000,
    retry: false,
  });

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
