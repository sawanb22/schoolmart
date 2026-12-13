import type { ReactNode } from 'react';
import { AlertCircle } from 'lucide-react';
import { safeHref } from '@/lib/richtext-normalizer';
import { cn } from '@/lib/utils';
import { ActionButton } from './WondergartenActions';
import { ToneIconBadge, type WgIconKey } from './WondergartenMedia';
import './wondergarten.css';

export interface WondergartenLoadingStateProps {
  count?: number;
  variant?: 'cards' | 'lines';
  statusLabel?: string;
  className?: string;
}

export function WondergartenLoadingState({
  count = 4,
  variant = 'cards',
  statusLabel = 'Loading content...',
  className,
}: WondergartenLoadingStateProps) {
  const itemCount = Math.max(1, count);

  return (
    <div className={className}>
      {statusLabel ? (
        <p className="wg-visually-hidden" role="status">
          {statusLabel}
        </p>
      ) : null}
      <div
        className={cn('wg-skeleton-grid', variant === 'lines' && 'wg-skeleton-grid--lines')}
        aria-busy="true"
        aria-hidden="true"
      >
        {Array.from({ length: itemCount }).map((_, index) => (
          <div
            key={index}
            className={variant === 'lines' ? 'wg-skeleton-line' : 'wg-skeleton-card'}
          />
        ))}
      </div>
    </div>
  );
}

export interface WondergartenErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  retryLabel?: string;
  fallbackAction?: { label: string; href: string };
  className?: string;
}

export function WondergartenErrorState({
  title = 'Unable to load content right now.',
  message,
  onRetry,
  retryLabel = 'Try Again',
  fallbackAction,
  className,
}: WondergartenErrorStateProps) {
  const validFallbackHref = fallbackAction ? safeHref(fallbackAction.href) : null;

  return (
    <div className={cn('wg-state-box', 'wg-state-error', className)} role="alert">
      <div className="wg-state-icon-wrap">
        <AlertCircle size={24} className="wg-state-icon" aria-hidden="true" />
      </div>
      <p className="wg-state-title">{title}</p>
      {message && <p className="wg-state-copy">{message}</p>}
      {(onRetry || (fallbackAction && validFallbackHref)) && (
        <div className="wg-state-actions">
          {onRetry && (
            <ActionButton variant="navy" onClick={onRetry}>
              {retryLabel}
            </ActionButton>
          )}
          {fallbackAction && validFallbackHref && (
            <ActionButton variant="yellow" href={validFallbackHref}>
              {fallbackAction.label}
            </ActionButton>
          )}
        </div>
      )}
    </div>
  );
}

export interface WondergartenEmptyStateProps {
  icon?: WgIconKey | ReactNode;
  title: string;
  description?: string;
  primaryAction?: { label: string; href?: string; onClick?: () => void };
  secondaryAction?: { label: string; href?: string; onClick?: () => void };
  className?: string;
}

function canRenderStateAction(action?: { href?: string; onClick?: () => void }): boolean {
  if (!action) return false;
  return Boolean(action.onClick || safeHref(action.href));
}

export function WondergartenEmptyState({
  icon,
  title,
  description,
  primaryAction,
  secondaryAction,
  className,
}: WondergartenEmptyStateProps) {
  const canRenderPrimary = canRenderStateAction(primaryAction);
  const canRenderSecondary = canRenderStateAction(secondaryAction);

  return (
    <div className={cn('wg-state-box', className)}>
      {icon !== undefined && (
        <div className="wg-state-icon-wrap">
          <ToneIconBadge icon={icon} tone="sky" size="md" shape="circle" />
        </div>
      )}
      <p className="wg-state-title">{title}</p>
      {description && <p className="wg-state-copy">{description}</p>}
      {(canRenderPrimary || canRenderSecondary) && (
        <div className="wg-state-actions">
          {canRenderPrimary && primaryAction && (
            <ActionButton
              variant="navy"
              href={primaryAction.href}
              onClick={primaryAction.onClick}
            >
              {primaryAction.label}
            </ActionButton>
          )}
          {canRenderSecondary && secondaryAction && (
            <ActionButton
              variant="yellow"
              href={secondaryAction.href}
              onClick={secondaryAction.onClick}
            >
              {secondaryAction.label}
            </ActionButton>
          )}
        </div>
      )}
    </div>
  );
}
