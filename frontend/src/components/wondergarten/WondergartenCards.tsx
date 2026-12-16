import { useWgAccount } from './WondergartenAccount';
import { useEffect, useId, useMemo, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Download, FileText, Lock, MapPin, X } from 'lucide-react';
import { useRequireLogin } from '@/components/common/LoginGate';
import { protectedFileUrl } from '@/lib/protected-file-url';
import { safeHref } from '@/lib/richtext-normalizer';
import { cn } from '@/lib/utils';
import type { WgTone } from './tokens';
import { ActionButton, WondergartenLink } from './WondergartenActions';
import {
  ToneIconBadge,
  WondergartenMedia,
  renderWgIcon,
  type WgIconKey,
} from './WondergartenMedia';
import './wondergarten.css';

function formatInrPrice(price: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(price);
}

export type FeatureCardVariant = 'tile' | 'elevated' | 'arched';

export interface FeatureCardProps {
  variant?: FeatureCardVariant;
  title: string;
  description?: string;
  icon?: WgIconKey | ReactNode;
  tone?: WgTone;
  image?: string | null;
  imageAlt?: string;
  href?: string | null;
  openInNewTab?: boolean;
  onClick?: () => void;
  visible?: boolean;
  className?: string;
}

export function FeatureCard({
  variant = 'tile',
  title,
  description,
  icon,
  tone,
  image,
  imageAlt,
  href,
  openInNewTab,
  onClick,
  visible = true,
  className,
}: FeatureCardProps) {
  if (visible === false) {
    return null;
  }

  const validHref = safeHref(href);
  const isInteractive = Boolean(validHref || onClick);
  const resolvedTone: WgTone = tone ?? (variant === 'arched' ? 'surface' : 'sky');

  const cardClasses =
    variant === 'arched'
      ? cn('wg-zone-card', !isInteractive && 'wg-zone-card--static', className)
      : cn(
          'wg-feature-tile',
          variant === 'elevated' && 'wg-feature-tile--elevated',
          isInteractive && 'wg-feature-tile--interactive',
          className
        );

  const body =
    variant === 'arched' ? (
      <>
        <span className="wg-zone-card-media">
          <WondergartenMedia
            src={image}
            alt={imageAlt || title}
            frame="plain"
            aspect="arch"
          />
          <svg
            className="wg-zone-arch-notch"
            viewBox="0 0 240 42"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d="M0 42 L0 36 Q120 -6 240 36 L240 42 Z" fill="var(--wg-surface, #ffffff)" />
          </svg>
        </span>
        <span
          className={cn(
            'wg-zone-card-badge',
            resolvedTone !== 'surface' && `wg-tone-badge--${resolvedTone}`
          )}
          aria-hidden="true"
        >
          {renderWgIcon(icon, 24)}
        </span>
        {isInteractive ? (
          <span className="wg-zone-card-title">{title}</span>
        ) : (
          <h3 className="wg-zone-card-title">{title}</h3>
        )}
        {description &&
          (isInteractive ? (
            <span className="wg-feature-tile-desc">{description}</span>
          ) : (
            <p className="wg-feature-tile-desc">{description}</p>
          ))}
      </>
    ) : (
      <>
        {image !== undefined && (
          <WondergartenMedia
            src={image}
            alt={imageAlt ?? ''}
            decorative={!imageAlt}
            frame="rounded"
            aspect="landscape"
          />
        )}
        {icon !== undefined && (
          <ToneIconBadge icon={icon} tone={resolvedTone} size="md" shape="circle" />
        )}
        {isInteractive ? (
          <span className="wg-feature-tile-title">{title}</span>
        ) : (
          <h3 className="wg-feature-tile-title">{title}</h3>
        )}
        {description &&
          (isInteractive ? (
            <span className="wg-feature-tile-desc">{description}</span>
          ) : (
            <p className="wg-feature-tile-desc">{description}</p>
          ))}
      </>
    );

  if (validHref) {
    return (
      <WondergartenLink href={validHref} openInNewTab={openInNewTab} onClick={onClick} className={cardClasses}>
        {body}
      </WondergartenLink>
    );
  }

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cardClasses}>
        {body}
      </button>
    );
  }

  return <article className={cardClasses}>{body}</article>;
}

export type MediaCardVariant = 'category' | 'project' | 'product' | 'age-group' | 'space';

export interface MediaCardProps {
  variant?: MediaCardVariant;
  title: string;
  subtitle?: string;
  location?: string;
  badge?: string;
  price?: number | null;
  code?: string;
  summary?: string;
  image?: string | null;
  imageAlt?: string;
  href?: string | null;
  openInNewTab?: boolean;
  onClick?: () => void;
  active?: boolean;
  ariaExpanded?: boolean;
  ariaControls?: string;
  visible?: boolean;
  className?: string;
}

export function MediaCard({
  variant = 'category',
  title,
  subtitle,
  location,
  badge,
  price,
  code,
  summary,
  image,
  imageAlt,
  href,
  openInNewTab,
  onClick,
  active = false,
  ariaExpanded,
  ariaControls,
  visible = true,
  className,
}: MediaCardProps) {
  if (visible === false) {
    return null;
  }

  const validHref = safeHref(href);
  const isInteractive = Boolean(validHref || onClick);
  const formattedPrice = typeof price === 'number' && price > 0 ? formatInrPrice(price) : null;

  const classes = cn(
    'wg-card',
    `wg-card--${variant}`,
    active && 'wg-card--active',
    isInteractive && 'wg-card--interactive',
    className
  );

  const body = (
    <>
      {image !== undefined && (
        <span className="wg-card-media">
          <WondergartenMedia
            src={image}
            alt={imageAlt ?? title}
            frame="plain"
            aspect={variant === 'project' ? 'landscape' : 'card'}
          />
        </span>
      )}
      <span className="wg-card-body">
        {(badge || code) && (
          <span className="wg-card-meta-row">
            {badge && <span className="wg-tone-badge wg-tone-badge--sky">{badge}</span>}
            {code && <span className="wg-card-code">{code}</span>}
          </span>
        )}
        <span className="wg-card-title-row">
          {isInteractive ? (
            <span className="wg-card-title">{title}</span>
          ) : (
            <h3 className="wg-card-title">{title}</h3>
          )}
          {variant === 'category' && isInteractive && (
            <ArrowRight size={16} className="wg-card-arrow" aria-hidden="true" />
          )}
        </span>
        {subtitle && <span className="wg-card-subtitle">{subtitle}</span>}
        {location && (
          <span className="wg-card-location">
            <MapPin size={15} className="wg-card-location-pin" aria-hidden="true" />
            <span>{location}</span>
          </span>
        )}
        {summary && <span className="wg-card-summary">{summary}</span>}
        {formattedPrice && <span className="wg-card-price">{formattedPrice}</span>}
      </span>
    </>
  );

  if (validHref) {
    return (
      <WondergartenLink href={validHref} openInNewTab={openInNewTab} onClick={onClick} className={classes}>
        {body}
      </WondergartenLink>
    );
  }

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-expanded={ariaExpanded}
        aria-controls={ariaControls}
        className={classes}
      >
        {body}
      </button>
    );
  }

  return <article className={classes}>{body}</article>;
}

export interface BeforeAfterShowcaseProps {
  beforeLabel?: string;
  afterLabel?: string;
  beforeImage?: string | null;
  beforeAlt?: string;
  afterImage?: string | null;
  afterAlt?: string;
  caption?: string;
  mode?: 'split' | 'toggle';
  visible?: boolean;
  className?: string;
}

function BeforeAfterPanel({
  label,
  tone,
  image,
  alt,
}: {
  label: string;
  tone: 'lavender' | 'mint';
  image?: string | null;
  alt: string;
}) {
  return (
    <div className="wg-before-after-panel">
      <span className={cn('wg-before-after-label', 'wg-tone-badge', `wg-tone-badge--${tone}`)}>
        {label}
      </span>
      <div className="wg-before-after-media">
        <WondergartenMedia src={image} alt={alt} frame="plain" aspect="card" />
      </div>
    </div>
  );
}

export function BeforeAfterShowcase({
  beforeLabel = 'Before',
  afterLabel = 'After',
  beforeImage,
  beforeAlt,
  afterImage,
  afterAlt,
  caption,
  mode = 'split',
  visible = true,
  className,
}: BeforeAfterShowcaseProps) {
  const [activeView, setActiveView] = useState<'before' | 'after'>('before');

  if (visible === false) {
    return null;
  }

  const resolvedBeforeAlt = beforeAlt || `${beforeLabel} view`;
  const resolvedAfterAlt = afterAlt || `${afterLabel} view`;

  return (
    <figure className={cn('wg-before-after', className)}>
      {mode === 'toggle' ? (
        <>
          <div className="wg-before-after-tabs" role="group" aria-label="Before and after comparison">
            <button
              type="button"
              className="wg-before-after-tab"
              aria-pressed={activeView === 'before'}
              onClick={() => setActiveView('before')}
            >
              {beforeLabel}
            </button>
            <button
              type="button"
              className="wg-before-after-tab"
              aria-pressed={activeView === 'after'}
              onClick={() => setActiveView('after')}
            >
              {afterLabel}
            </button>
          </div>
          <BeforeAfterPanel
            label={activeView === 'before' ? beforeLabel : afterLabel}
            tone={activeView === 'before' ? 'lavender' : 'mint'}
            image={activeView === 'before' ? beforeImage : afterImage}
            alt={activeView === 'before' ? resolvedBeforeAlt : resolvedAfterAlt}
          />
        </>
      ) : (
        <div className="wg-before-after-grid">
          <BeforeAfterPanel
            label={beforeLabel}
            tone="lavender"
            image={beforeImage}
            alt={resolvedBeforeAlt}
          />
          <BeforeAfterPanel
            label={afterLabel}
            tone="mint"
            image={afterImage}
            alt={resolvedAfterAlt}
          />
        </div>
      )}
      {caption && <figcaption className="wg-before-after-caption">{caption}</figcaption>}
    </figure>
  );
}

export type WgStepTone = 'plan' | 'design' | 'install' | WgTone;

export interface WgStepItem {
  id: string;
  label: string;
  description?: string;
  tone?: WgStepTone;
  stepNumber?: number;
  visible?: boolean;
}

export interface StepSequenceProps {
  steps: WgStepItem[];
  variant?: 'horizontal-badges' | 'horizontal-pills' | 'numbered-grid';
  ariaLabel?: string;
  onStepClick?: (step: WgStepItem, index: number) => void;
  className?: string;
}

function getStepCircleClass(tone?: WgStepTone): string {
  if (!tone) return 'wg-step-circle--plan';
  return `wg-step-circle--${tone}`;
}

export function StepSequence({
  steps,
  variant = 'horizontal-badges',
  ariaLabel = 'Process steps',
  onStepClick,
  className,
}: StepSequenceProps) {
  const visibleSteps = useMemo(
    () => steps.filter((step) => step.visible !== false),
    [steps]
  );

  if (visibleSteps.length === 0) {
    return null;
  }

  if (variant === 'numbered-grid') {
    return (
      <ol className={cn('wg-step-list', 'wg-step-list--numbered', className)} aria-label={ariaLabel}>
        {visibleSteps.map((step, index) => {
          const numText = String(step.stepNumber ?? index + 1).padStart(2, '0');
          const content = (
            <>
              <span
                className={cn(
                  'wg-step-number-badge',
                  'wg-tone-badge',
                  step.tone && step.tone !== 'plan' && step.tone !== 'design' && step.tone !== 'install'
                    ? `wg-tone-badge--${step.tone}`
                    : 'wg-tone-badge--sky'
                )}
              >
                {numText}
              </span>
              <span className="wg-step-label">{step.label}</span>
              {step.description && <span className="wg-step-desc">{step.description}</span>}
            </>
          );

          return (
            <li key={step.id} className="wg-step-numbered-item">
              {onStepClick ? (
                <button
                  type="button"
                  className="wg-step-numbered-card wg-step-numbered-card--interactive"
                  onClick={() => onStepClick(step, index)}
                >
                  {content}
                </button>
              ) : (
                <div className="wg-step-numbered-card">{content}</div>
              )}
            </li>
          );
        })}
      </ol>
    );
  }

  if (variant === 'horizontal-pills') {
    return (
      <ol className={cn('wg-step-list', 'wg-step-pills', className)} aria-label={ariaLabel}>
        {visibleSteps.map((step, index) => {
          const stepTone = step.tone ?? 'sky';
          const badgeNum = step.stepNumber ?? index + 1;
          const content = (
            <>
              <span
                className={cn(
                  'wg-step-pill-num',
                  stepTone === 'plan'
                    ? 'wg-step-circle--plan'
                    : stepTone === 'design'
                      ? 'wg-step-circle--design'
                      : stepTone === 'install'
                        ? 'wg-step-circle--install'
                        : `wg-tone-badge--${stepTone}`
                )}
                aria-hidden="true"
              >
                {badgeNum}
              </span>
              <span className="wg-step-label">{step.label}</span>
            </>
          );

          return (
            <li key={step.id} className="wg-step-item">
              {onStepClick ? (
                <button
                  type="button"
                  className="wg-step-pill wg-step-pill-btn"
                  onClick={() => onStepClick(step, index)}
                >
                  {content}
                </button>
              ) : (
                <div className="wg-step-pill">{content}</div>
              )}
            </li>
          );
        })}
      </ol>
    );
  }

  return (
    <ol className={cn('wg-step-list', className)} aria-label={ariaLabel}>
      {visibleSteps.map((step, index) => {
        const iconOrNumber =
          step.tone === 'plan' || step.tone === 'design' || step.tone === 'install'
            ? renderWgIcon(step.tone, 28)
            : step.stepNumber !== undefined
              ? String(step.stepNumber).padStart(2, '0')
              : renderWgIcon('check', 26);

        const content = (
          <>
            <span className={cn('wg-step-circle', getStepCircleClass(step.tone))}>
              {iconOrNumber}
            </span>
            <span className="wg-step-label">{step.label}</span>
          </>
        );

        return (
          <li key={step.id} className="wg-step-item">
            {onStepClick ? (
              <button
                type="button"
                className="wg-step-btn"
                onClick={() => onStepClick(step, index)}
              >
                {content}
              </button>
            ) : (
              <div className="wg-step-btn wg-step-btn--static">{content}</div>
            )}
            {index < visibleSteps.length - 1 && (
              <ArrowRight size={17} className="wg-step-connector" aria-hidden="true" />
            )}
          </li>
        );
      })}
    </ol>
  );
}

export interface WgQuoteItem {
  id: string;
  quote: string;
  author: string;
  role?: string;
  avatar?: string;
  initials: string;
  visible?: boolean;
}

export interface QuoteCarouselProps {
  items: WgQuoteItem[];
  ariaLabel?: string;
  className?: string;
}

export function QuoteCarousel({
  items,
  ariaLabel = 'Client testimonials',
  className,
}: QuoteCarouselProps) {
  const visibleItems = useMemo(
    () => items.filter((item) => item.visible !== false),
    [items]
  );
  const [index, setIndex] = useState(0);

  if (visibleItems.length === 0) {
    return null;
  }

  const safeIndex = ((index % visibleItems.length) + visibleItems.length) % visibleItems.length;
  const activeItem = visibleItems[safeIndex];
  const hasMultiple = visibleItems.length > 1;

  const cycle = (delta: -1 | 1) => {
    if (!hasMultiple) return;
    setIndex((prev) => (prev + delta + visibleItems.length) % visibleItems.length);
  };

  return (
    <div
      className={cn('wg-quote-card', className)}
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
    >
      <div aria-live="polite">
        <span className="wg-quote-mark" aria-hidden="true">
          &ldquo;
        </span>
        <blockquote className="wg-quote-body">
          <p className="wg-quote-text">&ldquo;{activeItem.quote}&rdquo;</p>
        </blockquote>
        <p className="wg-quote-author">&mdash; {activeItem.author}</p>
        {activeItem.role && <p className="wg-quote-role">{activeItem.role}</p>}
      </div>

      <div className="wg-quote-avatar">
        {activeItem.avatar && activeItem.avatar.trim() ? (
          <WondergartenMedia
            src={activeItem.avatar}
            alt={`Portrait of ${activeItem.author}`}
            frame="circle"
            aspect="square"
          />
        ) : (
          <span aria-hidden="true">{activeItem.initials}</span>
        )}
      </div>

      <div className="wg-quote-arrows">
        <ActionButton
          variant="icon-circle"
          aria-label="Previous testimonial"
          disabled={!hasMultiple}
          onClick={() => cycle(-1)}
          icon={<ArrowLeft size={16} />}
        />
        <ActionButton
          variant="icon-circle"
          aria-label="Next testimonial"
          disabled={!hasMultiple}
          onClick={() => cycle(1)}
          icon={<ArrowRight size={16} />}
        />
      </div>
    </div>
  );
}

export interface DetailDialogProps {
  open: boolean;
  onClose: () => void;
  badge?: string;
  title: string;
  description: string;
  bullets?: string[];
  primaryAction?: { label: string; onClick: () => void };
  secondaryAction?: { label: string; href?: string | null };
  className?: string;
}

function isPointerOutsideDialog(
  event: PointerEvent<HTMLDialogElement>,
  dialog: HTMLDialogElement
): boolean {
  const rect = dialog.getBoundingClientRect();
  if (
    (rect.width === 0 && rect.height === 0) ||
    !Number.isFinite(event.clientX) ||
    !Number.isFinite(event.clientY)
  ) {
    return event.target === dialog;
  }
  return (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  );
}

export function DetailDialog({
  open,
  onClose,
  badge,
  title,
  description,
  bullets,
  primaryAction,
  secondaryAction,
  className,
}: DetailDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pointerStartedOutsideRef = useRef(false);
  const cancelNotifiedRef = useRef(false);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    cancelNotifiedRef.current = false;

    if (open) {
      if (typeof dialog.showModal === 'function') {
        if (!dialog.open) dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    } else if (typeof dialog.close === 'function') {
      if (dialog.open) dialog.close();
    } else {
      dialog.removeAttribute('open');
    }
  }, [open]);

  const validSecondaryHref = secondaryAction?.href ? safeHref(secondaryAction.href) : null;
  const hasNativeClosedBy = () =>
    typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype;

  return (
    <dialog
      ref={dialogRef}
      className={cn('wg-dialog', className)}
      aria-labelledby={open ? titleId : undefined}
      {...({ closedby: 'any' } as Record<string, string>)}
      onClose={() => {
        if (cancelNotifiedRef.current) {
          cancelNotifiedRef.current = false;
          return;
        }
        if (open) onClose();
      }}
      onCancel={(event) => {
        event.preventDefault();
        cancelNotifiedRef.current = true;
        queueMicrotask(() => {
          cancelNotifiedRef.current = false;
        });
        onClose();
      }}
      onPointerDown={(event) => {
        if (hasNativeClosedBy()) {
          pointerStartedOutsideRef.current = false;
          return;
        }
        const dialog = dialogRef.current;
        pointerStartedOutsideRef.current = Boolean(
          dialog && isPointerOutsideDialog(event, dialog)
        );
      }}
      onPointerUp={(event) => {
        if (hasNativeClosedBy()) {
          pointerStartedOutsideRef.current = false;
          return;
        }
        const dialog = dialogRef.current;
        if (
          dialog &&
          pointerStartedOutsideRef.current &&
          isPointerOutsideDialog(event, dialog)
        ) {
          onClose();
        }
        pointerStartedOutsideRef.current = false;
      }}
    >
      {open && (
        <div className="wg-dialog-inner">
          <div className="wg-dialog-header">
            <div>
              {badge && (
                <span className="wg-dialog-badge wg-tone-badge wg-tone-badge--sky">
                  {badge}
                </span>
              )}
              <h2 id={titleId} className="wg-dialog-title">
                {title}
              </h2>
            </div>
            <button
              type="button"
              className="wg-dialog-close"
              aria-label="Close details"
              autoFocus
              onClick={onClose}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <p className="wg-dialog-desc">{description}</p>

          {bullets && bullets.length > 0 && (
            <ul className="wg-dialog-list">
              {bullets.map((bullet, idx) => (
                <li key={idx}>{bullet}</li>
              ))}
            </ul>
          )}

          {(primaryAction || validSecondaryHref) && (
            <div className="wg-dialog-actions">
              {primaryAction && (
                <ActionButton
                  variant="yellow"
                  onClick={primaryAction.onClick}
                  icon={<ArrowRight size={16} />}
                  iconPosition="end"
                >
                  {primaryAction.label}
                </ActionButton>
              )}
              {secondaryAction && validSecondaryHref && (
                <ActionButton variant="navy" href={validSecondaryHref} onClick={onClose}>
                  {secondaryAction.label}
                </ActionButton>
              )}
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}

export interface BrochureItem {
  id: string;
  title: string;
  fileUrl: string;
  visible?: boolean;
}

export interface BrochureListProps {
  brochures: BrochureItem[];
  className?: string;
}

export function BrochureList({ brochures, className }: BrochureListProps) {
  const account = useWgAccount();
  const { loggedIn, loginHref, registerHref } = useRequireLogin();
  const [loginPromptBrochure, setLoginPromptBrochure] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const bannerId = useId();

  const validBrochures = useMemo(
    () =>
      brochures
        .filter((brochure) => brochure.visible !== false)
        .map((brochure) => {
          const validUrl = safeHref(brochure.fileUrl);
          const isBrochureUrl = Boolean(validUrl && /^(\/(?!\/)|https?:)/i.test(validUrl));
          return isBrochureUrl && validUrl ? { ...brochure, safeUrl: validUrl } : null;
        })
        .filter((item): item is NonNullable<typeof item> => item !== null),
    [brochures]
  );

  if (validBrochures.length === 0) {
    return null;
  }

  return (
    <div className={cn('wg-brochures', className)}>
      <ul className="wg-brochure-list">
        {validBrochures.map((brochure) => {
          const isPromptOpen = !loggedIn && loginPromptBrochure?.id === brochure.id;
          return (
            <li key={brochure.id} className="wg-brochure-item">
              <span className="wg-brochure-name">
                <FileText size={15} aria-hidden="true" />
                <span>{brochure.title}</span>
              </span>
              {loggedIn ? (
                <a
                  href={
                    brochure.safeUrl.includes('/uploads/')
                      ? protectedFileUrl(brochure.safeUrl)
                      : brochure.safeUrl
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="wg-brochure-btn"
                >
                  <Download size={14} aria-hidden="true" />
                  <span>
                    Download
                    <span className="wg-visually-hidden"> {brochure.title} PDF</span>
                  </span>
                </a>
              ) : (
                <button
                  type="button"
                  className={cn('wg-brochure-btn', isPromptOpen && 'wg-brochure-btn--active')}
                  aria-expanded={isPromptOpen}
                  aria-controls={isPromptOpen ? bannerId : undefined}
                  onClick={() =>
                    setLoginPromptBrochure({
                      id: brochure.id,
                      title: brochure.title,
                    })
                  }
                >
                  <Download size={14} aria-hidden="true" />
                  <span>
                    Download
                    <span className="wg-visually-hidden"> {brochure.title} PDF</span>
                  </span>
                </button>
              )}
            </li>
          );
        })}
      </ul>

      {!loggedIn && loginPromptBrochure && (
        <div
          id={bannerId}
          className="wg-brochure-login-banner"
          role="status"
          aria-live="polite"
        >
          <div className="wg-brochure-login-copy">
            <span className="wg-brochure-login-icon" aria-hidden="true">
              <Lock size={14} />
            </span>
            <span className="wg-brochure-login-text">
              <strong>Log in to download</strong>
              <span className="wg-brochure-login-doc">
                {' '}
                &middot; {loginPromptBrochure.title}
              </span>
            </span>
          </div>

          <div className="wg-brochure-login-actions">
            {account ? <>
              <button type="button" className="wg-brochure-login-cta" onClick={() => account.open('login')}>Log in</button>
              <button type="button" className="wg-brochure-login-signup" onClick={() => account.open('signup')}>Sign up</button>
            </> : <>
            <Link to={loginHref} className="wg-brochure-login-cta">
              Log in
            </Link>
            <Link to={registerHref} className="wg-brochure-login-signup">
              Sign up
            </Link>
            </>}
            <button
              type="button"
              className="wg-brochure-login-close"
              aria-label="Close login prompt"
              onClick={() => setLoginPromptBrochure(null)}
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
