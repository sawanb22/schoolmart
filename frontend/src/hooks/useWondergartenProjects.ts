import { useQuery } from '@tanstack/react-query';
import api from '@/api/client';
import { resolveSite, siteUrl } from '@/lib/site-routing';

export interface WondergartenProject {
  title: string;
  slug: string;
  category: string;
  description: string;
  images: string[];
  href: string;
}

// Matches the slug used by the existing Schoolmart completed-project detail page.
export function projectSlug(text: string): string {
  return text.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'project';
}

export function mainProjectUrl(slug: string): string {
  const { hostname, protocol, port, pathname } = window.location;
  return siteUrl(resolveSite(hostname, protocol, port, pathname).mainOrigin, `/completed-projects/${encodeURIComponent(slug)}`);
}

export function readWondergartenProjects(content: unknown): WondergartenProject[] {
  if (!content || typeof content !== 'object') return [];
  let sidebar: unknown = (content as Record<string, unknown>).home_sidebar;
  if (typeof sidebar === 'string') {
    try { sidebar = JSON.parse(sidebar); } catch { return []; }
  }
  if (!sidebar || typeof sidebar !== 'object' || Array.isArray(sidebar)) return [];
  const data = sidebar as Record<string, unknown>;
  if (data.hideCompletedProjects || !Array.isArray(data.completedProjects)) return [];
  const result: WondergartenProject[] = [];
  const seen = new Set<string>();
  for (const value of data.completedProjects) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) continue;
    const item = value as Record<string, unknown>;
    if (item.active === false) continue;
    const title = typeof item.label === 'string' && item.label ? item.label : typeof item.title === 'string' ? item.title : '';
    if (!title) continue;
    const slug = projectSlug(typeof item.slug === 'string' && item.slug ? item.slug : title);
    // The main detail page resolves the first matching slug.
    if (seen.has(slug)) continue;
    seen.add(slug);
    const images = Array.isArray(item.images)
      ? item.images.filter((image): image is string => typeof image === 'string' && image.trim() !== '')
      : typeof item.image === 'string' && item.image.trim() ? [item.image.trim()] : [];
    result.push({ title, slug, category: typeof item.category === 'string' ? item.category : '', description: typeof item.description === 'string' ? item.description : '', images, href: mainProjectUrl(slug) });
  }
  return result;
}

/** Published homepage projects, loaded directly so refresh and unavailable states work on deep links. */
export function useWondergartenProjects(slug?: string) {
  const query = useQuery({
    queryKey: ['siteContent'],
    queryFn: async ({ signal }) => {
      const { data } = await api.get('/content', { signal });
      const parsed: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
        if (typeof value === 'string' && /^[\s]*[\[{]/.test(value)) {
          try { parsed[key] = JSON.parse(value); continue; } catch { /* preserve raw value */ }
        }
        parsed[key] = value;
      }
      return parsed;
    },
    select: readWondergartenProjects,
    retry: false,
  });
  const projects = query.data ?? [];
  return { ...query, projects, project: slug ? projects.find(item => item.slug === slug) ?? null : null };
}
