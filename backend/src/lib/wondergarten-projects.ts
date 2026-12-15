import { parsePageData } from './page-data';

export function approvedProjectStudies(data: Record<string, unknown>): Record<string, unknown>[] {
  const source = data.wondergartenProjects;
  if (!source || typeof source !== 'object' || Array.isArray(source)) return [];
  const studies = (source as Record<string, unknown>).caseStudies;
  if (!Array.isArray(studies)) return [];
  return studies.filter((entry): entry is Record<string, unknown> => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return false;
    const item = entry as Record<string, unknown>;
    return item.published === true && item.visible !== false && typeof item.slug === 'string' &&
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.slug);
  });
}
export function publicProjectsData(data: Record<string, unknown>): Record<string, unknown> {
  const source = data.wondergartenProjects;
  if (!source || typeof source !== 'object' || Array.isArray(source)) return data;
  const caseStudies = approvedProjectStudies(data).map(study => ({
    ...study,
    gallery: Array.isArray(study.gallery)
      ? study.gallery.filter(photo => photo && photo.visible !== false) : [],
  }));
  return { ...data, wondergartenProjects: { ...source, caseStudies } };
}

export function filterProjectDrafts<T extends { slug: string; pageData: unknown }>(page: T, isAdmin = false) {
  if (isAdmin || page.slug !== 'wondergarten-page-projects') return page;
  return { ...page, pageData: publicProjectsData(parsePageData(page.pageData)) };
}
