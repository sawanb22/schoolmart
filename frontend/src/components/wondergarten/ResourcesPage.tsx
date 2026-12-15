import { useHubLegacy } from '@/hooks/useHubLegacy';
import { isDestinationPublished } from './headerConfig';
import { useMemo } from 'react';
import { useWondergartenNavigation } from '@/hooks/useWondergartenNavigation';
import { ResourcesView } from './ResourcesView';
import {
  extractResourcesValue,
  resourcesConfig,
  type ResourcesConfig,
} from './resourcesConfig';

export interface ResourcesPageProps {
  /** Direct specialist field value (matches #13/#14 page convention). */
  value?: unknown;
  /** Optional full pageData object when mounted via spread props. */
  pageData?: Record<string, unknown> | null;
  isPreview?: boolean;
  publishedPaths?: ReadonlySet<string>;
}

/**
 * Container for the Wondergarten resources page (`/resources`).
 * Normalizes CMS content and delegates rendering to `ResourcesView`.
 */
export function ResourcesPage({
  value,
  pageData,
  isPreview = false,
  publishedPaths: publishedPathsProp,
}: ResourcesPageProps) {
  const navState = useWondergartenNavigation();
  const effectivePublishedPaths = publishedPathsProp ?? navState.publishedPaths;

  const rawValue = value !== undefined ? value : extractResourcesValue(pageData);
  const config: ResourcesConfig = useMemo(() => resourcesConfig(rawValue), [rawValue]);

  const needsCatalogue = !isPreview && [config.guides, config.downloads].some(section =>
    section.visible && section.items.some(item => item.visible && item.brochureSlug)
  );
  const { data } = useHubLegacy<{ cards?: { slug?: string; active?: boolean; published?: boolean }[] }>(
    needsCatalogue ? 'catalogues' : ''
  );
  const available = new Set(Array.isArray(data.cards)
    ? data.cards.filter(card => card && card.active !== false && card.published !== false).map(card => card.slug)
    : []);
  const publicConfig: ResourcesConfig = isPreview ? config : {
    ...config,
    guides: { ...config.guides, items: config.guides.items.map(item => ({
      ...item,
      href: !item.brochureSlug && (item.href.startsWith('#') || isDestinationPublished(item.href, effectivePublishedPaths ?? new Set<string>())) ? item.href : '',
      brochureSlug: available.has(item.brochureSlug) ? item.brochureSlug : '',
    })) },
    downloads: { ...config.downloads, items: config.downloads.items.map(item => ({
      ...item, brochureSlug: available.has(item.brochureSlug) ? item.brochureSlug : '',
    })) },
  };

  return (
    <ResourcesView
      config={publicConfig}
      isPreview={isPreview}
      publishedPaths={effectivePublishedPaths}
    />
  );
}

export default ResourcesPage;
