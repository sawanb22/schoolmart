import { useMemo } from 'react';
import { useInRouterContext, useSearchParams } from 'react-router-dom';
import { useResolvePath } from '@/hooks/useResolvePath';
import { COMPLETE_SETUP_ROUTE_PATH, COMPLETE_SETUP_PAGE_KEY, completeSetupConfig, assessPackageCompleteness } from './completeSetupConfig';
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

function resolvePackage(rawData: unknown, slug: string) {
  let data = rawData;
  if (typeof data === 'string') {
    try { data = JSON.parse(data); } catch { return null; }
  }
  const section = completeSetupConfig(data).packagesSection;
  if (!section.visible) return null;
  const matches = section.packages.filter((pkg) => cleanPlannerPackageSlug(pkg.slug) === slug);
  if (matches.length !== 1) return null;
  const pkg = matches[0];
  return pkg.visible && assessPackageCompleteness(pkg, []).canLaunchPlanner
    ? { slug: pkg.slug.trim(), label: pkg.title.trim().replace(/\s+/g, ' ').slice(0, 200).trimEnd() } : null;
}

function PlannerWithPackage({ slug, ...props }: React.ComponentProps<typeof KindergartenPlannerView> & { slug: string }) {
  const { data, isLoading, isError } = useResolvePath(COMPLETE_SETUP_ROUTE_PATH, 'wondergarten');
  if (isLoading) return <p role="status">Loading setup package…</p>;
  const available = !isError && data?.type === 'page' && data.slug === COMPLETE_SETUP_PAGE_KEY && data.page?.published === true;
  return <KindergartenPlannerView {...props} validatedPackage={available ? resolvePackage(data.page?.pageData, slug) : null} />;
}

function RoutedPlanner(props: KindergartenPlannerPageProps) {
  const [params] = useSearchParams();
  const { publishedPaths } = useWondergartenNavigation();
  return <PlannerContent {...props} params={params} publishedPaths={props.publishedPaths ?? publishedPaths} />;
}

function PlannerContent({ pageData, value, params, isPreview, publishedPaths }: KindergartenPlannerPageProps & { params: URLSearchParams }) {
  const config = useMemo(() => {
    const parsed = kindergartenPlannerConfig(extractPlannerValue(pageData, value));
    const heading = parsed.intro.heading;
    return { ...parsed, intro: { ...parsed.intro, heading: { ...heading, title: heading.title.trim() || 'Plan Your Early-Years Campus.' } } };
  }, [pageData, value]);
  const values = params.getAll('package');
  const slug = values.length === 1 && cleanPlannerPackageSlug(values[0]) === values[0] ? values[0] : '';
  const props = { config, initialPackageSlug: slug, isPreview, publishedPaths };
  return slug && !isPreview
    ? <PlannerWithPackage key={slug} {...props} slug={slug} />
    : <KindergartenPlannerView {...props} />;
}

export function KindergartenPlannerPage(props: KindergartenPlannerPageProps) {
  const inRouter = useInRouterContext();
  if (inRouter) return <RoutedPlanner {...props} />;
  const params = new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search);
  return <PlannerContent {...props} params={params} />;
}

export default KindergartenPlannerPage;
