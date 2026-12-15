import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/utils';
import type { WgSurface } from './tokens';
import './wondergarten.css';

export interface WondergartenShellProps {
  children: ReactNode;
  as?: 'div' | 'article' | 'section';
  surface?: WgSurface;
  className?: string;
  id?: string;
  skipTargetId?: string;
}

export function WondergartenShell({
  children,
  as: Tag = 'div',
  surface = 'canvas',
  className,
  id,
  skipTargetId,
}: WondergartenShellProps) {
  return (
    <Tag
      id={id}
      data-site="wondergarten"
      className={cn('wg-shell', `wg-surface--${surface}`, className)}
    >
      {skipTargetId && (
        <a href={`#${skipTargetId}`} className="wg-visually-hidden wg-skip-link">
          Skip to main content
        </a>
      )}
      {children}
    </Tag>
  );
}

export type WgDecorativeShape = 'none' | 'sky-cloud' | 'warm-glow';
export type WgSectionSpacing = 'compact' | 'default' | 'hero';

export interface SectionBandProps {
  id?: string;
  surface?: WgSurface;
  decorativeShape?: WgDecorativeShape;
  visible?: boolean;
  spacing?: WgSectionSpacing;
  className?: string;
  ariaLabelledBy?: string;
  children: ReactNode;
}

export function SectionBand({
  id,
  surface = 'canvas',
  decorativeShape = 'none',
  visible = true,
  spacing = 'default',
  className,
  ariaLabelledBy,
  children,
}: SectionBandProps) {
  if (visible === false) {
    return null;
  }

  return (
    <section
      id={id}
      aria-labelledby={ariaLabelledBy}
      className={cn(
        'wg-section',
        `wg-section--${surface}`,
        `wg-section--${spacing}`,
        className
      )}
    >
      {decorativeShape === 'sky-cloud' && (
        <div className="wg-cloud-backdrop" aria-hidden="true" />
      )}
      {decorativeShape === 'warm-glow' && (
        <div className="wg-glow-backdrop" aria-hidden="true" />
      )}
      <div className="wg-container">{children}</div>
    </section>
  );
}

export type WgSplitRatio = 'sidebar-wide' | 'even' | 'hero';

export interface SplitLayoutProps {
  intro: ReactNode;
  children: ReactNode;
  ratio?: WgSplitRatio;
  reverseOnDesktop?: boolean;
  className?: string;
}

export function SplitLayout({
  intro,
  children,
  ratio = 'sidebar-wide',
  reverseOnDesktop = false,
  className,
}: SplitLayoutProps) {
  return (
    <div className="wg-split-wrap">
      <div
        className={cn(
          'wg-split',
          `wg-split--${ratio}`,
          reverseOnDesktop && 'wg-split--reverse',
          className
        )}
      >
        <div className="wg-split-col wg-split-col--intro min-w-0">{intro}</div>
        <div className="wg-split-col wg-split-col--main min-w-0">{children}</div>
      </div>
    </div>
  );
}

export type WgGridColumns = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 'auto';
export type WgGridGap = 'sm' | 'md' | 'lg';

export interface ResponsiveGridProps {
  columns?: WgGridColumns;
  minItemWidth?: string;
  gap?: WgGridGap;
  className?: string;
  children: ReactNode;
}

export function ResponsiveGrid({
  columns = 'auto',
  minItemWidth,
  gap = 'md',
  className,
  children,
}: ResponsiveGridProps) {
  const gridStyle = minItemWidth
    ? ({ '--wg-grid-min': minItemWidth } as CSSProperties)
    : undefined;

  return (
    <div className="wg-grid-wrap">
      <div
        className={cn(
          'wg-grid',
          `wg-grid--cols-${columns}`,
          `wg-grid--gap-${gap}`,
          className
        )}
        style={gridStyle}
      >
        {children}
      </div>
    </div>
  );
}

export interface SectionHeadingProps {
  eyebrow?: string;
  showEyebrowLine?: boolean;
  title: string;
  accentWord?: string;
  subtitle?: string;
  as?: 'h1' | 'h2' | 'h3';
  align?: 'start' | 'center';
  action?: ReactNode;
  id?: string;
  className?: string;
}

function renderHeadingTitle(title: string, accentWord?: string): ReactNode {
  const rawAccent = accentWord?.trim();
  if (!rawAccent) {
    return title;
  }

  const normalizedAccent = rawAccent.replace(/\.+$/, '');
  if (!normalizedAccent) {
    return title;
  }

  const trimmedTitle = title.trimEnd();
  const titleWithoutDot = trimmedTitle.endsWith('.')
    ? trimmedTitle.replace(/\.+$/, '')
    : trimmedTitle;

  const prefix = titleWithoutDot.slice(
    0,
    Math.max(0, titleWithoutDot.length - normalizedAccent.length)
  );
  const matchesTrailingAccent =
    titleWithoutDot.endsWith(normalizedAccent) &&
    (prefix.length === 0 || /[\s.]$/.test(prefix));

  if (matchesTrailingAccent) {
    return (
      <>
        {prefix}
        <span className="wg-accent-word">{normalizedAccent}</span>
        <span className="wg-accent-dot">.</span>
      </>
    );
  }

  return (
    <>
      {trimmedTitle}{' '}
      <span className="wg-accent-word">{normalizedAccent}</span>
      <span className="wg-accent-dot">.</span>
    </>
  );
}

export function SectionHeading({
  eyebrow,
  showEyebrowLine = false,
  title,
  accentWord,
  subtitle,
  as = 'h2',
  align = 'start',
  action,
  id,
  className,
}: SectionHeadingProps) {
  const HeadingTag = as;

  return (
    <div className={cn('wg-section-heading', `wg-section-heading--${align}`, className)}>
      {eyebrow && (
        <p className="wg-eyebrow">
          <span>{eyebrow}</span>
          {showEyebrowLine && <span className="wg-eyebrow-line" aria-hidden="true" />}
        </p>
      )}
      <HeadingTag
        id={id}
        tabIndex={id && as === 'h1' ? -1 : undefined}
        className={cn('wg-section-title', `wg-section-title--${as}`)}
      >
        {renderHeadingTitle(title, accentWord)}
      </HeadingTag>
      {subtitle && <p className="wg-section-copy">{subtitle}</p>}
      {action && <div className="wg-section-heading-action">{action}</div>}
    </div>
  );
}
