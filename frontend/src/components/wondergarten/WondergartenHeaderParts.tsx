import type { FormEvent, MouseEvent, ReactNode, RefObject } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Search } from 'lucide-react';
import { resolveMediaUrl } from '@/lib/media-url';
import { mainSiteLink } from '@/lib/enquiry-attribution';
import { resolveSite } from '@/lib/site-routing';
import type { WgMediaField } from './contracts';
import {
  resolveWgDestination,
  type ResolvedWgDestination,
  type WgHeaderSearchSuggestion,
} from './headerConfig';
import {
  isDestinationCurrent,
  withRouterlessBasename,
  type HeaderRouteContext,
} from './headerRouteUtils';

export interface HeaderDestinationLinkProps {
  href?: string | null;
  resolvedDest?: ResolvedWgDestination | null;
  openInNewTab?: boolean;
  routeCtx: HeaderRouteContext;
  className?: string;
  ariaLabel?: string;
  showExternalIcon?: boolean;
  onNavigate?: () => void;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
  children: ReactNode;
}

export function HeaderDestinationLink({
  href,
  resolvedDest,
  openInNewTab,
  routeCtx,
  className,
  ariaLabel,
  showExternalIcon = false,
  onNavigate,
  onClick,
  children,
}: HeaderDestinationLinkProps) {
  const dest =
    resolvedDest !== undefined
      ? resolvedDest
      : resolveWgDestination(
          href,
          routeCtx.siteContext,
          openInNewTab !== undefined ? { openInNewTab } : undefined
        );
  if (!dest) {
    return null;
  }

  const isCurrent =
    typeof href === 'string' && isDestinationCurrent(href, dest, routeCtx);

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    onNavigate?.();
  };

  const externalIcon =
    showExternalIcon && dest.target === '_blank' ? (
      <ArrowUpRight size={13} className="wg-nav-external-icon" aria-hidden="true" />
    ) : null;

  if (dest.kind === 'router-link' && routeCtx.inRouter) {
    return (
      <Link
        to={dest.href}
        className={className}
        aria-label={ariaLabel}
        aria-current={isCurrent ? 'page' : undefined}
        target={dest.target}
        rel={dest.rel}
        onClick={handleClick}
      >
        {children}
        {externalIcon}
      </Link>
    );
  }

  let anchorHref = withRouterlessBasename(
    dest,
    routeCtx.inRouter,
    routeCtx.siteContext.basename
  );
  // Lead attribution is carried only to Schoolmart's enquiry forms.
  if (dest.kind === 'anchor' && typeof window.location.href === 'string') {
    const target = new URL(anchorHref, window.location.href);
    const main = new URL(routeCtx.siteContext.mainOrigin);
    const current = new URL(window.location.href);
    const currentSite = resolveSite(current.hostname, current.protocol, current.port, current.pathname);
    if (currentSite.site === 'wondergarten' && currentSite.mainOrigin === main.origin &&
      target.origin === main.origin && ['/request-quote', '/contact-us'].includes(target.pathname.replace(/\/$/, ''))) {
      anchorHref = mainSiteLink(target.pathname + target.search + target.hash, new URL(window.location.href));
    }
  }

  return (
    <a
      href={anchorHref}
      className={className}
      aria-label={ariaLabel}
      aria-current={isCurrent ? 'page' : undefined}
      target={dest.target}
      rel={dest.rel}
      onClick={handleClick}
    >
      {children}
      {externalIcon}
    </a>
  );
}

export function BrandIdentityContent({
  brandTitle,
  brandLogo,
  showCustomLogo,
  onLogoError,
  variant = 'header',
}: {
  brandTitle: string;
  brandLogo?: WgMediaField;
  showCustomLogo: boolean;
  onLogoError: () => void;
  variant?: 'header' | 'footer';
}) {
  const isFooter = variant === 'footer';
  if (showCustomLogo && brandLogo) {
    return (
      <img
        src={resolveMediaUrl(brandLogo.src)}
        alt={brandLogo.alt || brandTitle}
        width={brandLogo.width}
        height={brandLogo.height}
        className={isFooter ? 'wg-footer-brand-logo' : 'wg-header-brand-logo'}
        onError={onLogoError}
      />
    );
  }

  return (
    <>
      <svg
        className={isFooter ? 'wg-footer-brand-mark' : 'wg-header-brand-mark'}
        viewBox="0 0 36 36"
        width={isFooter ? '36' : '34'}
        height={isFooter ? '36' : '34'}
        fill="none"
        aria-hidden="true"
      >
        <circle cx="11.5" cy="11.5" r="7.5" fill="#f6cf46" />
        <circle cx="24.5" cy="11.5" r="7.5" fill="#63b3ed" />
        <circle cx="11.5" cy="24.5" r="7.5" fill="#68d391" />
        <circle cx="24.5" cy="24.5" r="7.5" fill="#9f7aea" />
        <circle cx="18" cy="18" r="5" fill={isFooter ? '#ffffff' : '#1a2b49'} />
      </svg>
      <span className={isFooter ? 'wg-footer-brand-text' : 'wg-header-brand-text'}>
        {brandTitle}
      </span>
    </>
  );
}

export interface HeaderSearchContentProps {
  inputId: string;
  inputRef?: RefObject<HTMLInputElement | null>;
  brandTitle: string;
  searchPlaceholder: string;
  searchQuery: string;
  onQueryChange: (nextQuery: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  suggestions: WgHeaderSearchSuggestion[];
  routeCtx: HeaderRouteContext;
  onNavigate: () => void;
  keyPrefix: string;
}

export function HeaderSearchContent({
  inputId,
  inputRef,
  brandTitle,
  searchPlaceholder,
  searchQuery,
  onQueryChange,
  onSubmit,
  suggestions,
  routeCtx,
  onNavigate,
  keyPrefix,
}: HeaderSearchContentProps) {
  const trimmed = searchQuery.trim();

  return (
    <>
      <form className="wg-search-form" onSubmit={onSubmit}>
        <label htmlFor={inputId} className="wg-visually-hidden">
          {`Search ${brandTitle}`}
        </label>
        <div className="wg-search-input-row">
          <Search size={16} className="wg-search-input-icon" aria-hidden="true" />
          <input
            ref={inputRef}
            id={inputId}
            type="search"
            name="q"
            maxLength={300}
            enterKeyHint="search"
            value={searchQuery}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder={searchPlaceholder}
            className="wg-search-input"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
          />
          <button type="submit" className="wg-btn wg-btn--navy wg-btn--sm wg-search-submit">
            Go
          </button>
        </div>
      </form>

      {trimmed.length > 0 && (
        <div className="wg-search-results" aria-live="polite">
          {suggestions.length > 0 ? (
            <ul className="wg-search-suggestion-list" aria-label="Matching pages">
              {suggestions.map((suggestion) => (
                <li
                  key={`${keyPrefix}-${suggestion.href}-${suggestion.label}`}
                  className="wg-search-suggestion-item"
                >
                  <HeaderDestinationLink
                    href={suggestion.href}
                    routeCtx={routeCtx}
                    className="wg-search-suggestion-link"
                    onNavigate={onNavigate}
                  >
                    <span className="wg-search-suggestion-label">{suggestion.label}</span>
                    <span className="wg-search-suggestion-group">{suggestion.groupLabel}</span>
                  </HeaderDestinationLink>
                </li>
              ))}
            </ul>
          ) : (
            <p className="wg-search-empty">
              {`Press Enter to search "${trimmed}" in our catalogue.`}
            </p>
          )}
        </div>
      )}
    </>
  );
}
