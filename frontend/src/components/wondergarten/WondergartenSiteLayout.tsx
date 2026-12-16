import { WondergartenAccount } from './WondergartenAccount';
import { Suspense, useMemo, type ReactNode } from 'react';
import { useWondergartenNavigation } from '@/hooks/useWondergartenNavigation';
import { PageCardGridSkeleton } from '@/components/ui/page-skeleton';
import { resolveSite, type SiteContext } from '@/lib/site-routing';
import { WondergartenShell } from './WondergartenLayout';
import { WondergartenHeader } from './WondergartenHeader';
import { WondergartenFooter } from './WondergartenFooter';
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
  const { pageData, publishedPaths } = useWondergartenNavigation();
  const resolvedSiteContext = useMemo(
    () => resolveWondergartenSiteContext(siteContext),
    [siteContext]
  );

  return (
    <WondergartenShell skipTargetId="wg-main-content">
      <WondergartenAccount>
        <WondergartenHeader
          pageData={pageData}
          publishedPaths={publishedPaths}
          siteContext={resolvedSiteContext}
        />
        <main id="wg-main-content" tabIndex={-1} className="wg-site-main">
          <Suspense fallback={<PageCardGridSkeleton cardCount={6} as="div" />}>{children}</Suspense>
        </main>
        <WondergartenFooter
          pageData={pageData}
          publishedPaths={publishedPaths}
          siteContext={resolvedSiteContext}
        />
      </WondergartenAccount>
    </WondergartenShell>
  );
}

export default WondergartenSiteLayout;
