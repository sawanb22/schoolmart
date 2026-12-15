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

  return (
    <ResourcesView
      config={config}
      isPreview={isPreview}
      publishedPaths={effectivePublishedPaths}
    />
  );
}

export default ResourcesPage;
