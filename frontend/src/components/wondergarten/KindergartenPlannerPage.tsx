import { useMemo } from 'react';
import { useInRouterContext, useSearchParams } from 'react-router-dom';
import { useWondergartenNavigation } from '@/hooks/useWondergartenNavigation';
import { KindergartenPlannerView } from './KindergartenPlannerView';
import {
  cleanPlannerPackageSlug,
  extractPlannerValue,
  kindergartenPlannerConfig,
} from './plannerConfig';

export interface KindergartenPlannerPageProps {
  value?: unknown;
  pageData?: unknown;
  isPreview?: boolean;
  publishedPaths?: ReadonlySet<string>;
}

function readWindowPackageSlug(): string | undefined {
  if (typeof window === 'undefined') {
    return undefined;
  }
  const raw = new URLSearchParams(window.location.search).get('package');
  const clean = cleanPlannerPackageSlug(raw);
  return clean || undefined;
}

function KindergartenPlannerPageWithRouter({
  value,
  pageData,
  isPreview = false,
  publishedPaths: publishedPathsOverride,
}: KindergartenPlannerPageProps) {
  const [searchParams] = useSearchParams();
  const packageParam = cleanPlannerPackageSlug(searchParams.get('package')) || undefined;
  const { publishedPaths } = useWondergartenNavigation();
  const effectivePublishedPaths = publishedPathsOverride ?? publishedPaths;

  const config = useMemo(() => {
    const rawValue = extractPlannerValue(pageData, value);
    const parsed = kindergartenPlannerConfig(rawValue);
    return {
      ...parsed,
      intro: {
        ...parsed.intro,
        heading: {
          ...parsed.intro.heading,
          title: parsed.intro.heading.title.trim() || 'Plan Your Early-Years Campus.',
        },
      },
    };
  }, [pageData, value]);

  return (
    <KindergartenPlannerView
      config={config}
      initialPackageSlug={packageParam}
      isPreview={isPreview}
      publishedPaths={effectivePublishedPaths}
    />
  );
}

export function KindergartenPlannerPage(props: KindergartenPlannerPageProps) {
  const inRouter = useInRouterContext();

  if (inRouter) {
    return <KindergartenPlannerPageWithRouter {...props} />;
  }

  const rawValue = extractPlannerValue(props.pageData, props.value);
  const parsed = kindergartenPlannerConfig(rawValue);
  const config = {
    ...parsed,
    intro: {
      ...parsed.intro,
      heading: {
        ...parsed.intro.heading,
        title: parsed.intro.heading.title.trim() || 'Plan Your Early-Years Campus.',
      },
    },
  };

  return (
    <KindergartenPlannerView
      config={config}
      initialPackageSlug={readWindowPackageSlug()}
      isPreview={props.isPreview}
      publishedPaths={props.publishedPaths}
    />
  );
}

export default KindergartenPlannerPage;
