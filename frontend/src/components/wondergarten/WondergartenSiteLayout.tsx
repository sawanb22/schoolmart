import { Suspense, useMemo, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/api/client';
import { fetchPageLegacy } from '@/api/cms';
import { PageCardGridSkeleton } from '@/components/ui/page-skeleton';
import { resolveSite, type SiteContext } from '@/lib/site-routing';
import { WondergartenShell } from './WondergartenLayout';
import { WondergartenHeader } from './WondergartenHeader';
import { extractPublishedWgPaths } from './headerConfig';
import './wondergarten.css';

export interface WondergartenSiteLayoutProps {
  children: ReactNode;
  siteContext?: SiteContext;
}

function resolveWondergartenSiteContext(override?: SiteContext): SiteContext {
  if (override) {
    return override;
  }
  if (typeof window !== 'undefined' && window.location) {
    const resolved = resolveSite(
      window.location.hostname || 'localhost',
      window.location.protocol || 'http:',
      window.location.port || '',
      window.location.pathname || '/'
    );
    if (resolved.site === 'wondergarten') {
      return resolved;
    }
    return {
      ...resolved,
      site: 'wondergarten',
    };
  }
  return {
    site: 'wondergarten',
    mainOrigin: 'https://schoolmart.in',
    basename: '',
  };
}

export function WondergartenSiteLayout({ children, siteContext }: WondergartenSiteLayoutProps) {
  const { data: headerPageData } = useQuery<Record<string, unknown> | null>({
    queryKey: ['wgSiteHeaderConfig'],
    queryFn: async () => {
      try {
        const { record, pageData } = await fetchPageLegacy('wondergarten-home');
        if (record?.published === false) {
          return null;
        }
        return pageData;
      } catch (err: unknown) {
        const axiosError = err as { response?: { status?: number } };
        if (axiosError.response?.status === 404) {
          return null;
        }
        throw err;
      }
    },
    retry: false,
    staleTime: 60_000,
  });

  const publishedQuery = useQuery<unknown>({
    queryKey: ['wgSitePublishedPages'],
    queryFn: async () => {
      const res = await api.get('/pages/published');
      return Array.isArray(res.data) ? res.data : null;
    },
    retry: false,
    staleTime: 60_000,
  });

  const publishedPaths = useMemo(
    () =>
      publishedQuery.isSuccess && Array.isArray(publishedQuery.data)
        ? extractPublishedWgPaths(publishedQuery.data)
        : undefined,
    [publishedQuery.data, publishedQuery.isSuccess]
  );

  const resolvedSiteContext = useMemo(
    () => resolveWondergartenSiteContext(siteContext),
    [siteContext]
  );

  return (
    <WondergartenShell skipTargetId="wg-main-content">
      <WondergartenHeader
        pageData={headerPageData ?? null}
        publishedPaths={publishedPaths}
        siteContext={resolvedSiteContext}
      />
      <main id="wg-main-content" tabIndex={-1} className="wg-site-main">
        <Suspense fallback={<PageCardGridSkeleton cardCount={6} as="div" />}>{children}</Suspense>
      </main>
    </WondergartenShell>
  );
}

export default WondergartenSiteLayout;
