import { useWgAccount } from './WondergartenAccount';
import { useId, useMemo, useState } from 'react';
import { useInRouterContext, useLocation } from 'react-router-dom';
import { ArrowRight, Mail, MapPin, Phone } from 'lucide-react';
import { resolveSite, type SiteContext } from '@/lib/site-routing';
import { cn } from '@/lib/utils';
import type { WgFooterContactItem, WgFooterContract } from './contracts';
import { resolveWgHeaderConfig } from './headerConfig';
import {
  DEFAULT_WG_FOOTER_CONFIG,
  resolveWgFooterConfig,
  resolveWgFooterDestination,
} from './footerConfig';
import { BrandIdentityContent, HeaderDestinationLink } from './WondergartenHeaderParts';
import { stripSiteBasename, type HeaderRouteContext } from './headerRouteUtils';
import './wondergarten.css';

export interface WondergartenFooterProps {
  pageData?: Record<string, unknown> | null;
  publishedPaths?: ReadonlySet<string>;
  siteContext?: SiteContext;
  className?: string;
}

interface FooterRuntimeInfo {
  inRouter: boolean;
  rawPathname: string;
  search: string;
  hash: string;
}

function getContactIcon(contact: WgFooterContactItem) {
  const href = contact.href?.trim().toLowerCase() ?? '';
  if (href.startsWith('mailto:')) {
    return <Mail size={15} aria-hidden="true" className="wg-footer-contact-icon" />;
  }
  if (href.startsWith('tel:')) {
    return <Phone size={15} aria-hidden="true" className="wg-footer-contact-icon" />;
  }
  return <MapPin size={15} aria-hidden="true" className="wg-footer-contact-icon" />;
}

function WondergartenFooterImpl({
  pageData,
  publishedPaths,
  siteContext,
  className,
  runtime,
}: WondergartenFooterProps & { runtime: FooterRuntimeInfo }) {
  const resolvedSiteContext = useMemo<SiteContext>(() => {
    if (siteContext) {
      return siteContext;
    }
    if (typeof window !== 'undefined' && window.location) {
      return resolveSite(
        window.location.hostname || 'localhost',
        window.location.protocol || 'http:',
        window.location.port || '',
        window.location.pathname || '/'
      );
    }
    return {
      site: 'wondergarten',
      mainOrigin: 'https://schoolmart.in',
      basename: '',
    };
  }, [siteContext]);

  const routeCtx: HeaderRouteContext = useMemo(
    () => ({
      siteContext: resolvedSiteContext,
      inRouter: runtime.inRouter,
      activePathname: stripSiteBasename(runtime.rawPathname, resolvedSiteContext.basename),
      activeSearch: runtime.search,
      activeHash: runtime.hash,
    }),
    [resolvedSiteContext, runtime.hash, runtime.inRouter, runtime.rawPathname, runtime.search]
  );

  const headerConfig = useMemo(
    () => resolveWgHeaderConfig(pageData, { publishedPaths }),
    [pageData, publishedPaths]
  );

  const config: WgFooterContract = useMemo(
    () => resolveWgFooterConfig(pageData, { publishedPaths }),
    [pageData, publishedPaths]
  );

  const account = useWgAccount();
  const brandTitle = headerConfig.brandTitle || 'Wondergarten';
  const [failedLogoSrc, setFailedLogoSrc] = useState<string | null>(null);
  const currentLogoSrc = headerConfig.brandLogo?.src ?? '';
  const showCustomLogo = Boolean(currentLogoSrc && failedLogoSrc !== currentLogoSrc);

  const footerNavId = useId();
  const legalNavId = useId();
  const hasGroups = config.groups.length > 0;
  const hasContacts = config.contacts.length > 0;
  const hasLegalLinks = config.legalLinks.length > 0;

  const returnDest =
    config.schoolmartReturnLink.visible !== false
      ? resolveWgFooterDestination(config.schoolmartReturnLink.href, resolvedSiteContext, {
          openInNewTab: config.schoolmartReturnLink.openInNewTab,
          isReturnLink: true,
        })
      : null;

  const returnLabel =
    config.schoolmartReturnLink.label.trim() ||
    DEFAULT_WG_FOOTER_CONFIG.schoolmartReturnLink.label;

  const currentYear = new Date().getFullYear();

  return (
    <footer
      data-wg-footer="true"
      className={cn('wg-surface--navy wg-footer', className)}
    >
      <div className="wg-footer-accent-bar" aria-hidden="true" />
      <div className="wg-container wg-footer-inner">
        <div
          className={cn(
            'wg-footer-top-grid',
            !hasGroups && 'wg-footer-top-grid--no-groups'
          )}
        >
          <div className="wg-footer-brand-col">
            <HeaderDestinationLink
              href="/"
              routeCtx={routeCtx}
              className="wg-footer-brand-link"
              ariaLabel={`${brandTitle} footer home`}
            >
              <BrandIdentityContent
                brandTitle={brandTitle}
                brandLogo={headerConfig.brandLogo}
                showCustomLogo={showCustomLogo}
                onLogoError={() => setFailedLogoSrc(currentLogoSrc)}
                variant="footer"
              />
            </HeaderDestinationLink>

            <p className="wg-footer-tagline">
              Curriculum-aligned kindergarten environments, ergonomic furniture, and
              turnkey early-years spaces by Schoolmart.
            </p>

            {returnDest && (
              <HeaderDestinationLink
                href={config.schoolmartReturnLink.href}
                resolvedDest={returnDest}
                openInNewTab={config.schoolmartReturnLink.openInNewTab}
                routeCtx={routeCtx}
                className="wg-footer-return-link"
                showExternalIcon
              >
                <span>{returnLabel}</span>
                <ArrowRight size={15} aria-hidden="true" className="wg-footer-return-arrow" />
              </HeaderDestinationLink>
            )}

            {hasContacts && (
              <address className="wg-footer-address">
                <h2 className="wg-footer-section-title">Get in Touch</h2>
                <ul className="wg-footer-contact-list">
                  {config.contacts.map((contact) => {
                    const contactDest = contact.href
                      ? resolveWgFooterDestination(contact.href, resolvedSiteContext, {
                          publishedPaths,
                        })
                      : null;

                    return (
                      <li key={contact.id} className="wg-footer-contact-item">
                        <span className="wg-footer-contact-label">
                          {getContactIcon(contact)}
                          <span>{contact.label}</span>
                        </span>
                        {contactDest && contact.href ? (
                          <HeaderDestinationLink
                            href={contact.href}
                            resolvedDest={contactDest}
                            routeCtx={routeCtx}
                            className="wg-footer-contact-link"
                          >
                            {contact.value}
                          </HeaderDestinationLink>
                        ) : (
                          <span className="wg-footer-contact-value">{contact.value}</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </address>
            )}
          </div>

          {hasGroups && (
            <nav
              id={footerNavId}
              aria-label="Footer"
              className="wg-footer-nav"
            >
              <div className="wg-footer-groups-grid">
                {config.groups.map((group) => {
                  const groupHeadingDest = group.href
                    ? resolveWgFooterDestination(group.href, resolvedSiteContext, {
                        publishedPaths,
                      })
                    : null;

                  return (
                    <div key={group.id} className="wg-footer-group">
                      <h2 className="wg-footer-group-heading">
                        {groupHeadingDest && group.href ? (
                          <HeaderDestinationLink
                            href={group.href}
                            resolvedDest={groupHeadingDest}
                            routeCtx={routeCtx}
                            className="wg-footer-group-title-link"
                          >
                            {group.label}
                          </HeaderDestinationLink>
                        ) : (
                          <span className="wg-footer-group-title">{group.label}</span>
                        )}
                      </h2>

                      {group.description && (
                        <p className="wg-footer-group-desc">{group.description}</p>
                      )}

                      {group.items.length > 0 && (
                        <ul className="wg-footer-link-list">
                          {group.items.map((item) => {
                            const itemDest = resolveWgFooterDestination(
                              item.href,
                              resolvedSiteContext,
                              {
                                openInNewTab: item.openInNewTab,
                                publishedPaths,
                              }
                            );
                            if (!itemDest) {
                              return null;
                            }
                            return (
                              <li
                                key={`${group.id}-${item.href}-${item.label}`}
                                className="wg-footer-link-item"
                              >
                                {account && item.href === '/login' ? (
                                  <button type="button" className="wg-footer-link" onClick={() => account.open(account.signedIn ? 'profile' : 'login')}>
                                    {account.signedIn ? 'My account' : item.label}
                                  </button>
                                ) : <HeaderDestinationLink
                                  href={item.href}
                                  resolvedDest={itemDest}
                                  openInNewTab={item.openInNewTab}
                                  routeCtx={routeCtx}
                                  className="wg-footer-link"
                                  showExternalIcon
                                >
                                  <span>{item.label}</span>
                                </HeaderDestinationLink>}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </nav>
          )}
        </div>

        <div className="wg-footer-bottom">
          <p className="wg-footer-copyright">
            &copy; {currentYear} {brandTitle} &middot; A Schoolmart Initiative
          </p>

          {hasLegalLinks && (
            <nav id={legalNavId} aria-label="Legal" className="wg-footer-legal-nav">
              <ul className="wg-footer-legal-list">
                {config.legalLinks.map((link) => {
                  const legalDest = resolveWgFooterDestination(
                    link.href,
                    resolvedSiteContext,
                    {
                      openInNewTab: link.openInNewTab,
                      isLegalLink: true,
                      publishedPaths,
                    }
                  );
                  if (!legalDest) {
                    return null;
                  }
                  return (
                    <li key={`${link.href}-${link.label}`} className="wg-footer-legal-item">
                      <HeaderDestinationLink
                        href={link.href}
                        resolvedDest={legalDest}
                        openInNewTab={link.openInNewTab}
                        routeCtx={routeCtx}
                        className="wg-footer-legal-link"
                        showExternalIcon
                      >
                        <span>{link.label}</span>
                      </HeaderDestinationLink>
                    </li>
                  );
                })}
              </ul>
            </nav>
          )}
        </div>
      </div>
    </footer>
  );
}

function WondergartenFooterWithRouter(props: WondergartenFooterProps) {
  const location = useLocation();
  const runtime: FooterRuntimeInfo = {
    inRouter: true,
    rawPathname: location.pathname,
    search: location.search,
    hash: location.hash,
  };
  return <WondergartenFooterImpl {...props} runtime={runtime} />;
}

function WondergartenFooterRouterless(props: WondergartenFooterProps) {
  const runtime: FooterRuntimeInfo = {
    inRouter: false,
    rawPathname: typeof window !== 'undefined' ? window.location.pathname : '/',
    search: typeof window !== 'undefined' ? window.location.search : '',
    hash: typeof window !== 'undefined' ? window.location.hash : '',
  };
  return <WondergartenFooterImpl {...props} runtime={runtime} />;
}

export function WondergartenFooter(props: WondergartenFooterProps) {
  const inRouter = useInRouterContext();
  return inRouter ? (
    <WondergartenFooterWithRouter {...props} />
  ) : (
    <WondergartenFooterRouterless {...props} />
  );
}
