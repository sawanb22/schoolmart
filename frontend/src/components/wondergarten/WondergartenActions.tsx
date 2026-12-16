import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  MouseEventHandler,
  ReactNode,
} from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { safeHref } from '@/lib/richtext-normalizer';
import { resolveSite } from '@/lib/site-routing';
import { isProductPath, mainSiteLink } from '@/lib/enquiry-attribution';
import { cn } from '@/lib/utils';
import { WondergartenMedia, type WgMediaAspect } from './WondergartenMedia';
import './wondergarten.css';

export interface WondergartenLinkProps
  extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  href?: string | null;
  fallbackHref?: string;
  visible?: boolean;
  openInNewTab?: boolean;
  children?: ReactNode;
}

function mergeRelTokens(existingRel?: string): string {
  const tokens = new Set(
    (existingRel || '')
      .split(/\s+/)
      .map((t) => t.trim())
      .filter(Boolean)
  );
  tokens.add('noopener');
  tokens.add('noreferrer');
  return Array.from(tokens).join(' ');
}

export function WondergartenLink({
  href,
  fallbackHref,
  visible = true,
  openInNewTab,
  className,
  rel,
  target,
  children,
  ...rest
}: WondergartenLinkProps) {
  if (visible === false) {
    return null;
  }

  const valid = safeHref(href) ?? (fallbackHref ? safeHref(fallbackHref) : null);
  if (!valid) {
    return null;
  }

  const isInternal = valid.startsWith('/') && !valid.startsWith('//');
  const isHttp = /^https?:/i.test(valid);
  let destination = valid;
  let sharedForm = false;
  if (isHttp && typeof window !== 'undefined' && URL.canParse(valid)) {
    const { hostname, protocol, port, pathname } = window.location;
    const site = resolveSite(hostname, protocol, port, pathname);
    const url = new URL(valid);
    if (site.site === 'wondergarten' && url.origin === site.mainOrigin &&
        (/^\/(contact-us|request-quote)\/?$/.test(url.pathname) || isProductPath(url.pathname)) && !url.hash.startsWith('#wg-ref=')) {
      destination = mainSiteLink(url.pathname + url.search + url.hash);
      sharedForm = true;
    }
  }
  const useNewTab = Boolean((openInNewTab ?? (isHttp && !sharedForm)) || target === '_blank');

  const linkTargetProps = useNewTab
    ? { target: '_blank', rel: mergeRelTokens(rel) }
    : { target, rel };

  if (isInternal) {
    if (isProductPath(valid.split(/[?#]/)[0]) || /^\/(contact-us|request-quote)\/?(?:[?#]|$)/.test(valid)) {
      const destination = mainSiteLink(valid);
      if (destination.includes('#wg-ref=')) {
        return <a href={destination} className={className} {...linkTargetProps} {...rest}>{children}</a>;
      }
    }
    return (
      <Link to={valid} className={className} {...linkTargetProps} {...rest}>
        {children}
      </Link>
    );
  }

  return (
    <a href={destination} className={className} {...linkTargetProps} {...rest}>
      {children}
    </a>
  );
}

export type WgActionVariant = 'yellow' | 'navy' | 'outline' | 'ghost' | 'icon-circle';
export type WgActionSize = 'sm' | 'md' | 'lg';

export interface ActionButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: WgActionVariant;
  size?: WgActionSize;
  href?: string | null;
  fallbackHref?: string;
  openInNewTab?: boolean;
  visible?: boolean;
  icon?: ReactNode;
  iconPosition?: 'start' | 'end';
  className?: string;
  children?: ReactNode;
}

export function ActionButton({
  variant = 'yellow',
  size = 'md',
  href,
  fallbackHref,
  openInNewTab,
  visible = true,
  icon,
  iconPosition = 'start',
  className,
  children,
  disabled,
  type = 'button',
  onClick,
  form,
  formAction,
  formEncType,
  formMethod,
  formNoValidate,
  formTarget,
  name,
  value,
  ...rest
}: ActionButtonProps) {
  if (visible === false) {
    return null;
  }

  const classes =
    variant === 'icon-circle'
      ? cn('wg-btn--icon-circle', className)
      : cn('wg-btn', `wg-btn--${variant}`, size !== 'md' && `wg-btn--${size}`, className);

  const iconNode = icon ? (
    <span className="wg-btn-icon" aria-hidden="true">
      {icon}
    </span>
  ) : null;

  const content = (
    <>
      {iconPosition === 'start' && iconNode}
      {children}
      {iconPosition === 'end' && iconNode}
    </>
  );

  const resolvedHref = !disabled
    ? (safeHref(href) ?? (fallbackHref ? safeHref(fallbackHref) : null))
    : null;

  if (resolvedHref) {
    const handleAnchorClick: MouseEventHandler<HTMLAnchorElement> | undefined = onClick
      ? (event) => {
          onClick(event as unknown as Parameters<MouseEventHandler<HTMLButtonElement>>[0]);
        }
      : undefined;

    return (
      <WondergartenLink
        href={resolvedHref}
        openInNewTab={openInNewTab}
        className={classes}
        onClick={handleAnchorClick}
        {...(rest as Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'className' | 'onClick'>)}
      >
        {content}
      </WondergartenLink>
    );
  }

  return (
    <button
      type={type || 'button'}
      disabled={disabled}
      className={classes}
      onClick={onClick}
      form={form}
      formAction={formAction}
      formEncType={formEncType}
      formMethod={formMethod}
      formNoValidate={formNoValidate}
      formTarget={formTarget}
      name={name}
      value={value}
      {...rest}
    >
      {content}
    </button>
  );
}

export interface CircleLinkCtaProps {
  label: string;
  href?: string | null;
  fallbackHref?: string;
  openInNewTab?: boolean;
  visible?: boolean;
  onClick?: () => void;
  className?: string;
  icon?: ReactNode;
}

export function CircleLinkCta({
  label,
  href,
  fallbackHref,
  openInNewTab,
  visible = true,
  onClick,
  className,
  icon,
}: CircleLinkCtaProps) {
  if (visible === false) {
    return null;
  }

  const validHref = safeHref(href) ?? (fallbackHref ? safeHref(fallbackHref) : null);
  if (!validHref && !onClick) {
    return null;
  }

  const inner = (
    <>
      <span>{label}</span>
      <span className="wg-circle-cta-ring" aria-hidden="true">
        {icon ?? <ArrowRight size={14} aria-hidden="true" />}
      </span>
    </>
  );

  if (validHref) {
    return (
      <WondergartenLink
        href={validHref}
        openInNewTab={openInNewTab}
        onClick={onClick}
        className={cn('wg-circle-cta', className)}
      >
        {inner}
      </WondergartenLink>
    );
  }

  return (
    <button type="button" onClick={onClick} className={cn('wg-circle-cta', className)}>
      {inner}
    </button>
  );
}

export interface CtaBannerAction {
  label: string;
  href?: string | null;
  fallbackHref?: string;
  openInNewTab?: boolean;
  onClick?: () => void;
  disabled?: boolean;
  size?: WgActionSize;
  visible?: boolean;
}

export interface CtaBannerProps {
  id?: string;
  headingId?: string;
  eyebrow?: string;
  eyebrowIcon?: ReactNode;
  title: string;
  subtitle?: string;
  primaryAction?: CtaBannerAction;
  secondaryAction?: CtaBannerAction;
  image?: string | null;
  imageAlt?: string;
  mediaAspect?: WgMediaAspect;
  variant?: 'navy-hill' | 'card';
  actionSize?: WgActionSize;
  visible?: boolean;
  className?: string;
}

function shouldRenderBannerAction(action?: CtaBannerAction): action is CtaBannerAction {
  if (!action || action.visible === false || !action.label?.trim()) {
    return false;
  }
  if (action.onClick) {
    return true;
  }
  return Boolean(
    safeHref(action.href) ?? (action.fallbackHref ? safeHref(action.fallbackHref) : null)
  );
}

export function CtaBanner({
  id,
  headingId,
  eyebrow,
  eyebrowIcon,
  title,
  subtitle,
  primaryAction,
  secondaryAction,
  image,
  imageAlt,
  mediaAspect,
  variant = 'navy-hill',
  actionSize = 'md',
  visible = true,
  className,
}: CtaBannerProps) {
  if (visible === false) {
    return null;
  }

  const trimmedImage = typeof image === 'string' ? image.trim() : '';
  const trimmedEyebrow = typeof eyebrow === 'string' ? eyebrow.trim() : '';
  const trimmedSubtitle = typeof subtitle === 'string' ? subtitle.trim() : '';
  const showPrimary = shouldRenderBannerAction(primaryAction);
  const showSecondary = shouldRenderBannerAction(secondaryAction);

  const actionsBlock = (showPrimary || showSecondary) && (
    <div className="wg-cta-banner-actions">
      {showPrimary && (
        <ActionButton
          variant="yellow"
          size={primaryAction.size ?? actionSize}
          href={primaryAction.href}
          fallbackHref={primaryAction.fallbackHref}
          openInNewTab={primaryAction.openInNewTab}
          disabled={primaryAction.disabled}
          onClick={primaryAction.onClick}
          icon={<ArrowRight size={17} />}
          iconPosition="end"
        >
          {primaryAction.label}
        </ActionButton>
      )}
      {showSecondary && (
        <ActionButton
          variant={variant === 'navy-hill' ? 'ghost' : 'outline'}
          size={secondaryAction.size ?? actionSize}
          href={secondaryAction.href}
          fallbackHref={secondaryAction.fallbackHref}
          openInNewTab={secondaryAction.openInNewTab}
          disabled={secondaryAction.disabled}
          onClick={secondaryAction.onClick}
        >
          {secondaryAction.label}
        </ActionButton>
      )}
    </div>
  );

  const bodyContent = (
    <>
      <div className="wg-cta-banner-text">
        {trimmedEyebrow && (
          <p className="wg-cta-banner-eyebrow">
            {eyebrowIcon && (
              <span className="wg-cta-banner-eyebrow-icon" aria-hidden="true">
                {eyebrowIcon}
              </span>
            )}
            <span>{trimmedEyebrow}</span>
          </p>
        )}
        <h2 id={headingId} className="wg-cta-banner-title">
          {title}
        </h2>
        {trimmedSubtitle && <p className="wg-cta-banner-copy">{trimmedSubtitle}</p>}
      </div>
      {actionsBlock}
    </>
  );

  const visualContent = trimmedImage ? (
    <div className="wg-cta-banner-visual">
      <WondergartenMedia
        src={trimmedImage}
        alt={imageAlt ?? ''}
        decorative={!imageAlt}
        frame="rounded"
        aspect={mediaAspect ?? 'landscape'}
      />
    </div>
  ) : null;

  if (variant === 'card') {
    return (
      <div
        id={id}
        className={cn(
          'wg-cta-banner',
          'wg-cta-banner--card',
          !trimmedImage && 'wg-cta-banner--card-single',
          className
        )}
      >
        <div className="wg-cta-banner-card-body">{bodyContent}</div>
        {visualContent}
      </div>
    );
  }

  return (
    <div id={id} className={cn('wg-cta-banner', 'wg-cta-banner--navy-hill', className)}>
      <div className={cn('wg-cta-banner-wave', !trimmedImage && 'wg-cta-banner-wave--single')}>
        <div className="wg-cta-banner-hill">{bodyContent}</div>
        {visualContent}
      </div>
    </div>
  );
}
