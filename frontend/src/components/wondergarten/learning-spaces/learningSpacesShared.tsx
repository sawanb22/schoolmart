import { ArrowRight, ImageOff } from 'lucide-react';
import type { ReactNode } from 'react';
import type { SiteContext } from '@/lib/site-routing';
import type { WgLinkField } from '../contracts';
import { ActionButton, CircleLinkCta } from '../WondergartenActions';
import {
  ToneIconBadge,
  WondergartenMedia,
  type WgIconKey,
  type WgMediaAspect,
  type WgMediaFrame,
} from '../WondergartenMedia';
import {
  isLearningSpaceDestinationPublished,
  resolveLearningSpaceDestination,
} from './learningSpacesConfig';

export interface SpaceActionLinkProps {
  link?: WgLinkField | null;
  variant?: 'yellow' | 'navy' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  siteContext: SiteContext;
  publishedPaths?: ReadonlySet<string>;
  isPreview?: boolean;
  asCircleCta?: boolean;
  icon?: ReactNode;
  className?: string;
}

/**
 * Renders a Wondergarten action button or circle CTA after enforcing clean-URL
 * validation and live destination publication checks.
 */
export function SpaceActionLink({
  link,
  variant = 'navy',
  size = 'md',
  siteContext,
  publishedPaths,
  isPreview = false,
  asCircleCta = false,
  icon,
  className,
}: SpaceActionLinkProps) {
  if (!link || link.visible === false || !link.label.trim()) {
    return null;
  }
  if (!isPreview && !isLearningSpaceDestinationPublished(link.href, publishedPaths)) {
    return null;
  }
  const resolved = resolveLearningSpaceDestination(link.href, siteContext, {
    openInNewTab: link.openInNewTab,
  });
  if (!resolved) {
    return null;
  }

  if (asCircleCta) {
    return (
      <CircleLinkCta
        label={link.label}
        href={resolved.href}
        openInNewTab={resolved.target === '_blank'}
        icon={icon}
        className={className}
      />
    );
  }

  return (
    <ActionButton
      variant={variant}
      size={size}
      href={resolved.href}
      openInNewTab={resolved.target === '_blank'}
      icon={icon ?? <ArrowRight size={16} />}
      iconPosition="end"
      className={className}
    >
      {link.label}
    </ActionButton>
  );
}

export interface LearningSpaceMediaBoxProps {
  src?: string | null;
  alt: string;
  frame?: WgMediaFrame;
  aspect?: WgMediaAspect;
  priority?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyIcon?: WgIconKey;
  compactEmpty?: boolean;
  className?: string;
}

/**
 * Displays Wondergarten media with a clean architectural fallback state whenever
 * CMS image sources are omitted, empty, or unavailable.
 */
export function LearningSpaceMediaBox({
  src,
  alt,
  frame = 'rounded',
  aspect = 'landscape',
  priority = false,
  emptyTitle = 'Visual preview unavailable',
  emptyDescription = 'Add a room photo or schematic inside the CMS editor to display this visual.',
  emptyIcon,
  compactEmpty = false,
  className,
}: LearningSpaceMediaBoxProps) {
  const cleanSrc = typeof src === 'string' ? src.trim() : '';

  if (!cleanSrc) {
    return (
      <div
        role="img"
        aria-label={alt || emptyTitle}
        className={`wg-ls-missing-media ${compactEmpty ? 'wg-ls-missing-media--compact' : ''} ${className ?? ''}`.trim()}
      >
        {emptyIcon ? (
          <ToneIconBadge icon={emptyIcon} tone="sky" size="md" shape="circle" />
        ) : (
          <ImageOff size={28} aria-hidden="true" />
        )}
        <p className="wg-ls-missing-media-title">{emptyTitle}</p>
        <p className="wg-ls-missing-media-copy">{emptyDescription}</p>
      </div>
    );
  }

  return (
    <WondergartenMedia
      src={cleanSrc}
      alt={alt}
      frame={frame}
      aspect={aspect}
      priority={priority}
      className={className}
    />
  );
}
