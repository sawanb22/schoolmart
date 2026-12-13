import type { ReactNode } from 'react';
import {
  Armchair,
  Award,
  BookOpen,
  Building2,
  CheckCircle2,
  FlaskConical,
  GraduationCap,
  Hammer,
  Lightbulb,
  Monitor,
  Package,
  Palette,
  PencilRuler,
  PersonStanding,
  ShieldCheck,
  Sparkles,
  Trees,
  Users,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import MediaImage from '@/components/ui/media-image';
import { cn } from '@/lib/utils';
import type { WgTone } from './tokens';
import './wondergarten.css';

export type WgIconKey =
  | 'architecture'
  | 'environment'
  | 'furniture'
  | 'resources'
  | 'tech'
  | 'play'
  | 'safety'
  | 'setup'
  | 'creative'
  | 'reading'
  | 'discovery'
  | 'plan'
  | 'design'
  | 'install'
  | 'curriculum'
  | 'age'
  | 'award'
  | 'check';

// eslint-disable-next-line react-refresh/only-export-components
export const WONDERGARTEN_ICON_MAP: Record<WgIconKey, LucideIcon> = {
  architecture: Building2,
  environment: Trees,
  furniture: Armchair,
  resources: Package,
  tech: Monitor,
  play: PersonStanding,
  safety: ShieldCheck,
  setup: Hammer,
  creative: Palette,
  reading: BookOpen,
  discovery: FlaskConical,
  plan: Lightbulb,
  design: PencilRuler,
  install: Wrench,
  curriculum: GraduationCap,
  age: Users,
  award: Award,
  check: CheckCircle2,
};

// eslint-disable-next-line react-refresh/only-export-components
export function renderWgIcon(icon?: WgIconKey | ReactNode, size = 18): ReactNode {
  if (icon === undefined || icon === null) {
    return <Sparkles size={size} strokeWidth={1.75} aria-hidden="true" />;
  }
  if (typeof icon === 'string') {
    const IconComponent = Object.prototype.hasOwnProperty.call(WONDERGARTEN_ICON_MAP, icon)
      ? WONDERGARTEN_ICON_MAP[icon as WgIconKey]
      : Sparkles;
    return <IconComponent size={size} strokeWidth={1.75} aria-hidden="true" />;
  }
  return (
    <span className="wg-icon-badge-custom" aria-hidden="true">
      {icon}
    </span>
  );
}

export interface ToneIconBadgeProps {
  icon?: WgIconKey | ReactNode;
  tone?: WgTone;
  size?: 'sm' | 'md' | 'lg';
  shape?: 'circle' | 'pill';
  className?: string;
}

const BADGE_ICON_SIZES: Record<NonNullable<ToneIconBadgeProps['size']>, number> = {
  sm: 14,
  md: 18,
  lg: 22,
};

export function ToneIconBadge({
  icon,
  tone = 'sky',
  size = 'md',
  shape = 'circle',
  className,
}: ToneIconBadgeProps) {
  return (
    <span
      className={cn(
        'wg-tone-badge',
        `wg-tone-badge--${tone}`,
        'wg-icon-badge',
        `wg-icon-badge--${size}`,
        `wg-icon-badge--${shape}`,
        className
      )}
    >
      {renderWgIcon(icon, BADGE_ICON_SIZES[size])}
    </span>
  );
}

export type WgMediaFrame = 'rounded' | 'blob' | 'arch' | 'circle' | 'plain';
export type WgMediaAspect =
  | 'hero-blob'
  | 'square'
  | 'landscape'
  | 'portrait'
  | 'arch'
  | 'card'
  | 'auto';

export interface WondergartenMediaProps {
  src?: string | null;
  alt: string;
  frame?: WgMediaFrame;
  aspect?: WgMediaAspect;
  priority?: boolean;
  decorative?: boolean;
  fallbackSrc?: string;
  className?: string;
  imgClassName?: string;
}

function isSvgSource(src?: string | null): boolean {
  if (typeof src !== 'string') return false;
  const trimmed = src.trim();
  return /\.svg(?:[?#]|$)/i.test(trimmed) || /^data:image\/svg\+xml/i.test(trimmed);
}

export function WondergartenMedia({
  src,
  alt,
  frame = 'rounded',
  aspect,
  priority = false,
  decorative = false,
  fallbackSrc,
  className,
  imgClassName,
}: WondergartenMediaProps) {
  const isSvg = isSvgSource(src);
  const resolvedAspect: WgMediaAspect = aspect ?? (frame === 'circle' ? 'square' : 'card');

  return (
    <div
      className={cn(
        'wg-media-frame',
        `wg-media-frame--${frame}`,
        resolvedAspect === 'arch'
          ? 'wg-media-frame--aspect-arch'
          : `wg-media-frame--${resolvedAspect}`,
        className
      )}
    >
      <MediaImage
        src={src || undefined}
        alt={decorative ? '' : alt}
        fallbackSrc={fallbackSrc}
        priority={priority}
        loading={priority ? 'eager' : 'lazy'}
        className={cn(isSvg && 'wg-media-frame-img--svg', imgClassName)}
      />
    </div>
  );
}
