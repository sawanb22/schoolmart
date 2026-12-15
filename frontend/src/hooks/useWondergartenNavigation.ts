import { useQuery } from '@tanstack/react-query';
import api from '@/api/client';
import { isSharedPath, isWondergartenPath } from '@/lib/site-paths';
import { resolveSite, siteUrl } from '@/lib/site-routing';
import type { WgHeaderContract, WgFooterContract, WgLinkField } from '@/components/wondergarten/contracts';

type NavigationSettings = {
  wondergartenHeader?: WgHeaderContract;
  wondergartenFooter?: WgFooterContract;
  wondergartenNavigation?: WgLinkField[];
  wondergartenFooterLinks?: WgLinkField[];
};

type NavigationResponse = { pageData: NavigationSettings; publishedPaths: string[] };

const emptyPaths: ReadonlySet<string> = new Set();
const emptySettings: NavigationSettings = {};

export function useWondergartenNavigation() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['wondergarten', 'navigation'],
    queryFn: async ({ signal }) => {
      const response = await api.get<NavigationResponse>('/pages/wondergarten/navigation', { signal });
      return response.data;
    },
    select: ({ pageData, publishedPaths }) => ({
      pageData,
      publishedPaths: new Set(publishedPaths.filter(path =>
        typeof path === 'string' && isWondergartenPath(path) && !isSharedPath(path))),
    }),
    refetchOnWindowFocus: true,
    staleTime: 30_000,
    // Admin and storefront use separate origins, so query invalidation cannot cross tabs.
    refetchInterval: 60_000,
  });
  return {
    pageData: data?.pageData ?? emptySettings,
    publishedPaths: data?.publishedPaths ?? emptyPaths,
    isLoading,
    isError,
  };
}

export function wondergartenSearchUrl(query: string, current: URL | Location = window.location) {
  const { mainOrigin } = resolveSite(current.hostname, current.protocol, current.port, current.pathname);
  const term = query.trim();
  return siteUrl(mainOrigin, '/find-solutions' + (term ? '?' + new URLSearchParams({ q: term }) : ''));
}
