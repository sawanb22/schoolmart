import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import api from '@/api/client';
import type { CatalogueProduct, CatalogueResponse } from '@/hooks/useWondergartenCatalogue';
import { useWondergartenNavigation } from '@/hooks/useWondergartenNavigation';
import { mainSiteLink } from '@/lib/enquiry-attribution';
import { AgeWiseView } from './AgeWiseView';
import {
  ageWiseConfig,
  buildAgeWiseQuoteParams,
  resolveStageIdFromHash,
  type AgeWiseStageId,
} from './ageWiseConfig';

export interface AgeWiseSolutionsPageProps {
  value?: unknown;
  pageData?: Record<string, unknown> | null;
  isPreview?: boolean;
  publishedPaths?: ReadonlySet<string>;
  productsOverride?: readonly CatalogueProduct[];
  onPlanRedirect?: (destinationUrl: string) => void;
}

export function AgeWiseSolutionsPage({
  value,
  pageData,
  isPreview = false,
  publishedPaths: publishedPathsProp,
  productsOverride,
  onPlanRedirect,
}: AgeWiseSolutionsPageProps) {
  const location = useLocation();
  const navState = useWondergartenNavigation();
  const publishedPaths = publishedPathsProp ?? navState.publishedPaths;

  const rawValue = value !== undefined ? value : pageData;
  const parsedConfig = ageWiseConfig(rawValue);
  const config = {
    ...parsedConfig,
    hero: {
      ...parsedConfig.hero,
      heading: {
        ...parsedConfig.hero.heading,
        title: parsedConfig.hero.heading.title.trim() || 'Age-Wise Learning Solutions.',
      },
    },
  };

  const visibleStages = config.stages.filter((stage) => stage.visible && stage.title.trim());

  const [selection, setSelection] = useState<{ hash: string; id: AgeWiseStageId | null }>({
    hash: location.hash,
    id: null,
  });

  const userSelectedId = selection.hash === location.hash ? selection.id : null;
  const hashSelectedId = resolveStageIdFromHash(location.hash, visibleStages);
  const resolvedSelectedId =
    userSelectedId && visibleStages.some((stage) => stage.id === userSelectedId)
      ? userSelectedId
      : (hashSelectedId ?? visibleStages[0]?.id ?? null);

  const hasProductRefs = visibleStages.some(
    (stage) =>
      stage.furniture.some((item) => item.visible !== false && item.productSlug.trim()) ||
      stage.resources.some((item) => item.visible !== false && item.productSlug.trim())
  );

  const catalogueQuery = useQuery({
    queryKey: ['wondergarten-age-wise-products'],
    enabled: !productsOverride && hasProductRefs,
    queryFn: async ({ signal }) => {
      const { data } = await api.get<CatalogueResponse>('/products', {
        params: { active: 'true', limit: 100 },
        signal,
      });
      return Array.isArray(data?.products) ? data.products : [];
    },
    staleTime: 60_000,
    retry: false,
  });

  const products = productsOverride ?? catalogueQuery.data ?? [];

  function handlePlanStage(stageId: AgeWiseStageId) {
    const stage = visibleStages.find((item) => item.id === stageId);
    if (!stage || isPreview) return;
    const params = buildAgeWiseQuoteParams(stage);
    const destination = mainSiteLink(`/request-quote?${params.toString()}`);
    if (onPlanRedirect) {
      onPlanRedirect(destination);
      return;
    }
    window.location.assign(destination);
  }

  return (
    <AgeWiseView
      config={config}
      selectedId={resolvedSelectedId}
      onSelectStage={(id) => setSelection({ hash: location.hash, id })}
      onPlanStage={isPreview ? undefined : handlePlanStage}
      publishedPaths={publishedPaths}
      products={products}
      productsLoading={!productsOverride && hasProductRefs && catalogueQuery.isLoading}
      productsError={!productsOverride && hasProductRefs && catalogueQuery.isError}
      onRetryProducts={() => {
        void catalogueQuery.refetch();
      }}
      isPreview={isPreview}
    />
  );
}

export default AgeWiseSolutionsPage;
