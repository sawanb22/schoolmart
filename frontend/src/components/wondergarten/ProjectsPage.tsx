import { useMemo, useState } from 'react';
import { useWondergartenNavigation } from '@/hooks/useWondergartenNavigation';
import {
  useWondergartenProjects,
  type WondergartenProject,
} from '@/hooks/useWondergartenProjects';
import { mainSiteLink } from '@/lib/enquiry-attribution';
import { ALL_PROJECT_CATEGORIES, ProjectsView } from './ProjectsView';
import {
  buildProjectConsultationParams,
  mergePublishedProjectsAndCaseStudies,
  projectsConfig,
} from './projectsConfig';

export interface ProjectsPageProps {
  value?: unknown;
  isPreview?: boolean;
  publishedPaths?: ReadonlySet<string>;
  projectsOverride?: readonly WondergartenProject[];
  loadingOverride?: boolean;
  errorOverride?: boolean;
  onConsultRedirect?: (destinationUrl: string) => void;
}

export function ProjectsPage({
  value,
  isPreview = false,
  publishedPaths: publishedPathsProp,
  projectsOverride,
  loadingOverride,
  errorOverride,
  onConsultRedirect,
}: ProjectsPageProps) {
  const navState = useWondergartenNavigation();
  const projectsQuery = useWondergartenProjects();
  const [selectedCategory, setSelectedCategory] = useState<string>(ALL_PROJECT_CATEGORIES);

  const publishedPaths = publishedPathsProp ?? navState.publishedPaths;
  const config = useMemo(() => projectsConfig(value), [value]);

  const sharedProjects = projectsOverride ?? projectsQuery.projects;

  const mergedProjects = useMemo(
    () =>
      mergePublishedProjectsAndCaseStudies(sharedProjects, config.caseStudies, isPreview),
    [sharedProjects, config.caseStudies, isPreview]
  );

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(
        mergedProjects
          .map((project) => project.category.trim())
          .filter(Boolean)
      )
    );
    return [ALL_PROJECT_CATEGORIES, ...unique];
  }, [mergedProjects]);

  const activeCategory = categories.includes(selectedCategory)
    ? selectedCategory
    : ALL_PROJECT_CATEGORIES;

  const filteredProjects = useMemo(() => {
    if (activeCategory === ALL_PROJECT_CATEGORIES) {
      return mergedProjects;
    }
    return mergedProjects.filter(
      (project) => project.category.trim() === activeCategory
    );
  }, [mergedProjects, activeCategory]);

  function handleConsult(projectTitle?: string, projectLocation?: string) {
    if (isPreview) {
      return;
    }
    const params = buildProjectConsultationParams(projectTitle, projectLocation);
    const destination = mainSiteLink('/request-quote?' + params.toString());
    if (onConsultRedirect) {
      onConsultRedirect(destination);
      return;
    }
    window.location.assign(destination);
  }

  return (
    <ProjectsView
      config={config}
      projects={filteredProjects}
      totalPublishedCount={mergedProjects.length}
      categories={categories}
      selectedCategory={activeCategory}
      onSelectCategory={setSelectedCategory}
      projectsLoading={loadingOverride ?? (projectsOverride === undefined && projectsQuery.isLoading)}
      projectsError={errorOverride ?? (projectsOverride === undefined && projectsQuery.isError)}
      onRetryProjects={
        projectsOverride === undefined ? () => void projectsQuery.refetch() : undefined
      }
      onConsult={isPreview ? undefined : handleConsult}
      publishedPaths={publishedPaths}
      isPreview={isPreview}
    />
  );
}

export default ProjectsPage;
