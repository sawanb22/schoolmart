import { useQuery } from '@tanstack/react-query';
import api from '@/api/client';
import { useState } from 'react';
import {
  mainProductUrl,
  type CatalogueResponse,
  type CatalogueProduct,
} from '@/hooks/useWondergartenCatalogue';
import { useWondergartenNavigation } from '@/hooks/useWondergartenNavigation';
import {
  useWondergartenProjects,
  type WondergartenProject,
} from '@/hooks/useWondergartenProjects';
import { mainSiteLink } from '@/lib/enquiry-attribution';
import { PlaySolutionsView } from './PlaySolutionsView';
import {
  buildPlaySolutionQuoteParams,
  playSolutionsConfig,
  type PlaySolutionCategoryId,
} from './playSolutionsConfig';

export interface PlaySolutionsPageProps {
  value?: unknown;
  isPreview?: boolean;
  publishedPaths?: ReadonlySet<string>;
  productsOverride?: readonly CatalogueProduct[];
  projectsOverride?: readonly WondergartenProject[];
  onQuoteRedirect?: (destinationUrl: string) => void;
}

export function PlaySolutionsPage({
  value,
  isPreview = false,
  publishedPaths: publishedPathsProp,
  productsOverride,
  projectsOverride,
  onQuoteRedirect,
}: PlaySolutionsPageProps) {
  const navState = useWondergartenNavigation();

  const projectsQuery = useWondergartenProjects();

  const publishedPaths = publishedPathsProp ?? navState.publishedPaths;
  const parsedConfig = playSolutionsConfig(value);
  const config = {
    ...parsedConfig,
    hero: {
      ...parsedConfig.hero,
      heading: {
        ...parsedConfig.hero.heading,
        title:
          parsedConfig.hero.heading.title.trim() ||
          'Indoor, Outdoor, Sensory & Soft Play.',
      },
    },
  };
  const visibleCategories = config.categories.filter((item) => item.visible && item.title.trim());

  const [selectedId, setSelectedId] = useState<PlaySolutionCategoryId | null>(null);
  const resolvedSelectedId =
    selectedId && visibleCategories.some((item) => item.id === selectedId)
      ? selectedId
      : (visibleCategories[0]?.id ?? null);

  const catalogueQuery = useQuery({
    queryKey: ['wondergarten-play-products'],
    enabled: !productsOverride && config.productsSection.visible && !!resolvedSelectedId,
    queryFn: async ({ signal }) => {
      const products: CatalogueProduct[] = [];
      for (let page = 1; ; page++) {
        const { data } = await api.get<CatalogueResponse>('/products', {
          params: { site: 'wondergarten', page, limit: 100 }, signal,
        });
        products.push(...data.products);
        if (!data.products.length || !(page < data.totalPages)) return products;
      }
    },
    staleTime: 60_000,
    retry: false,
  });
  const products = productsOverride ?? catalogueQuery.data ?? [];
  const projects = projectsOverride ?? projectsQuery.projects;

  function requestQuote(categoryId: PlaySolutionCategoryId) {
    const category = visibleCategories.find((item) => item.id === categoryId);
    if (!category || isPreview) {
      return;
    }
    const params = buildPlaySolutionQuoteParams(category.title);
    const destination = mainSiteLink('/request-quote?' + params.toString());
    if (onQuoteRedirect) {
      onQuoteRedirect(destination);
      return;
    }
    window.location.assign(destination);
  }

  return (
    <PlaySolutionsView
      config={config}
      selectedId={resolvedSelectedId}
      onSelectCategory={setSelectedId}
      onQuote={isPreview ? undefined : requestQuote}
      publishedPaths={publishedPaths}
      retryProducts={!productsOverride && catalogueQuery.isError ? () => void catalogueQuery.refetch() : undefined}
      retryProjects={!projectsOverride && projectsQuery.isError ? () => void projectsQuery.refetch() : undefined}
      products={products}
      productsLoading={productsOverride === undefined && catalogueQuery.isLoading}
      projects={projects}
      projectsLoading={projectsOverride === undefined && projectsQuery.isLoading}
      buildProductHref={mainProductUrl}
    />
  );
}

export default PlaySolutionsPage;
