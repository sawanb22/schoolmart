import { useMemo } from 'react';
import { useInRouterContext, useSearchParams } from 'react-router-dom';
import { usePageData } from '@/hooks/usePageData';
import { COMPLETE_SETUP_PAGE_DATA_KEY, COMPLETE_SETUP_PAGE_KEY, completeSetupConfig, assessPackageCompleteness } from './completeSetupConfig';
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
  validatedPackage?: { slug: string; label: string } | null;
}

function resolvePackage(data: Record<string, unknown>, raw: unknown) {
  const slug = cleanPlannerPackageSlug(raw);
  if (!slug || !data[COMPLETE_SETUP_PAGE_DATA_KEY]) return null;
  const section = completeSetupConfig(data).packagesSection;
  if (!section.visible) return null;
  const matches = section.packages.filter((pkg) => cleanPlannerPackageSlug(pkg.slug) === slug);
  if (matches.length !== 1) return null;
  const pkg = matches[0];
  return pkg.visible && assessPackageCompleteness(pkg, []).canLaunchPlanner
    ? { slug: pkg.slug.trim(), label: pkg.title.trim() } : null;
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
  const { data: setupData } = usePageData(COMPLETE_SETUP_PAGE_KEY);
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
      validatedPackage={resolvePackage(setupData, packageParam)}
      isPreview={isPreview}
      publishedPaths={effectivePublishedPaths}
    />
  );
}

export function KindergartenPlannerPage(props: KindergartenPlannerPageProps) {
  const { data } = usePageData(COMPLETE_SETUP_PAGE_KEY);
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
      validatedPackage={resolvePackage(data, readWindowPackageSlug())}
      isPreview={props.isPreview}
      publishedPaths={props.publishedPaths}
    />
  );
}

export default KindergartenPlannerPage;
