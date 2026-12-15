import Seo from '@/components/seo/Seo';
import { useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { useWondergartenNavigation } from '@/hooks/useWondergartenNavigation';
import {
  useWondergartenProjects,
  type WondergartenProject,
} from '@/hooks/useWondergartenProjects';
import { mainSiteLink } from '@/lib/enquiry-attribution';
import { ProjectCaseStudyView } from './ProjectCaseStudyView';
import {
  buildProjectConsultationParams,
  cleanProjectSlug,
  mergePublishedProjectsAndCaseStudies,
  normalizeCaseStudyRecord,
  projectsConfig,
  resolveProjectCaseStudyBySlug,
} from './projectsConfig';

export interface ProjectCaseStudyPageProps {
  /** Optional portfolio page CMS config containing `caseStudies` records. */
  value?: unknown;
  /** Optional standalone case-study CMS record (`WgProjectCaseStudyContract`). */
  caseStudyValue?: unknown;
  /** Optional explicit slug override (defaults to route `:slug` param). */
  slug?: string;
  isPreview?: boolean;
  renderSeo?: boolean;
  noindex?: boolean;
  publishedPaths?: ReadonlySet<string>;
  projectsOverride?: readonly WondergartenProject[];
  loadingOverride?: boolean;
  errorOverride?: boolean;
  onConsultRedirect?: (destinationUrl: string) => void;
}

export function ProjectCaseStudyPage({
  value,
  caseStudyValue,
  slug: slugProp,
  isPreview = false,
  renderSeo = false,
  noindex = false,
  publishedPaths: publishedPathsProp,
  projectsOverride,
  loadingOverride,
  errorOverride,
  onConsultRedirect,
}: ProjectCaseStudyPageProps) {
  const params = useParams<{ slug?: string; projectSlug?: string }>();
  const navState = useWondergartenNavigation();
  const publishedPaths = publishedPathsProp ?? navState.publishedPaths;

  const directCaseStudyInput =
    caseStudyValue !== undefined
      ? caseStudyValue
      : value &&
          typeof value === 'object' &&
          !Array.isArray(value) &&
          !('caseStudies' in value) &&
          ('brief' in value || 'concept' in value || 'scopeOfWork' in value)
        ? value
        : undefined;

  const standaloneRecord = useMemo(
    () => normalizeCaseStudyRecord(directCaseStudyInput),
    [directCaseStudyInput]
  );

  const activeSlug = cleanProjectSlug(
    slugProp ?? params.slug ?? params.projectSlug ?? standaloneRecord?.slug ?? ''
  );

  const projectsQuery = useWondergartenProjects(activeSlug || undefined);
  const sharedProjects = projectsOverride ?? projectsQuery.projects;

  const config = useMemo(() => projectsConfig(value), [value]);
  const combinedCaseStudies = useMemo(() => {
    if (!standaloneRecord) {
      return config.caseStudies;
    }
    const standaloneSlug = cleanProjectSlug(standaloneRecord.slug, standaloneRecord.title);
    return [
      standaloneRecord,
      ...config.caseStudies.filter(
        (item) => cleanProjectSlug(item.slug, item.title) !== standaloneSlug
      ),
    ];
  }, [config.caseStudies, standaloneRecord]);

  const isLoading =
    loadingOverride ??
    (projectsOverride === undefined && !standaloneRecord && projectsQuery.isLoading);
  const isError =
    errorOverride ?? (projectsOverride === undefined && projectsQuery.isError);

  const resolution = useMemo(
    () =>
      resolveProjectCaseStudyBySlug(
        activeSlug,
        sharedProjects,
        combinedCaseStudies,
        isPreview
      ),
    [activeSlug, sharedProjects, combinedCaseStudies, isPreview]
  );

  const relatedProjects = useMemo(() => {
    if (resolution.status !== 'found' || !resolution.entry) {
      return [];
    }
    return mergePublishedProjectsAndCaseStudies(
      sharedProjects,
      combinedCaseStudies,
      isPreview
    )
      .filter((item) => item.slug !== resolution.entry?.slug)
      .slice(0, 3);
  }, [resolution, sharedProjects, combinedCaseStudies, isPreview]);

  function handleConsult(projectTitle?: string, projectLocation?: string) {
    if (isPreview) {
      return;
    }
    const query = buildProjectConsultationParams(projectTitle, projectLocation);
    const destination = mainSiteLink('/request-quote?' + query.toString());
    if (onConsultRedirect) {
      onConsultRedirect(destination);
      return;
    }
    window.location.assign(destination);
  }

  const viewStatus = isLoading && resolution.status === 'not-found'
    ? 'loading'
    : isError && resolution.status === 'not-found'
      ? 'error'
      : resolution.status;

  const publicEntry = viewStatus === 'found' ? resolution.entry : null;
  return <>
    {renderSeo && !isPreview && <Seo site="wondergarten"
      path={'/projects/' + activeSlug}
      title={publicEntry?.title || 'Project unavailable'}
      description={publicEntry?.brief || publicEntry?.concept}
      image={publicEntry?.heroImage.src}
      noindex={noindex || !publicEntry || publicEntry.noindex}
    />}
    <ProjectCaseStudyView
      status={viewStatus}
      entry={resolution.entry}
      relatedProjects={relatedProjects}
      publishedPaths={publishedPaths}
      isPreview={isPreview}
      onRetry={projectsOverride === undefined ? () => void projectsQuery.refetch() : undefined}
      onConsult={isPreview ? undefined : handleConsult}
    />
  </>;
}

export default ProjectCaseStudyPage;
