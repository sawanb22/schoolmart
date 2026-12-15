import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { resolveMediaUrl } from '@/lib/media-url';
import { cn } from '@/lib/utils';

export interface ProjectsMediaBoxProps {
  src?: string | null;
  alt: string;
  aspect?: 'hero' | 'card' | 'stage' | 'thumb';
  priority?: boolean;
  missingTitle?: string;
  missingDescription?: string;
  compact?: boolean;
  className?: string;
}

/**
 * Renders a rounded project photograph and gracefully falls back to an editorial
 * architectural placeholder whenever the photo URL is missing or fails to load.
 */
export function ProjectsMediaBox({
  src,
  alt,
  aspect = 'card',
  priority = false,
  missingTitle = 'Project photo pending',
  missingDescription = 'Approved campus photography will appear here once uploaded.',
  compact = false,
  className,
}: ProjectsMediaBoxProps) {
  const cleanSrc = typeof src === 'string' ? src.trim() : '';
  const resolvedUrl = cleanSrc ? resolveMediaUrl(cleanSrc) : '';
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showPlaceholder = !resolvedUrl || failedUrl === resolvedUrl;

  return (
    <div
      className={cn(
        'wg-proj-media-box',
        `wg-proj-media-box--${aspect}`,
        showPlaceholder && 'wg-proj-media-box--empty',
        className
      )}
    >
      {showPlaceholder ? (
        <div
          className={cn(
            'wg-proj-photo-placeholder',
            compact && 'wg-proj-photo-placeholder--compact'
          )}
          role="img"
          aria-label={alt || missingTitle}
        >
          <span className="wg-proj-photo-placeholder-icon" aria-hidden="true">
            <ImageOff size={compact ? 18 : 24} />
          </span>
          <span className="wg-proj-photo-placeholder-title">{missingTitle}</span>
          {!compact && missingDescription ? (
            <span className="wg-proj-photo-placeholder-copy">{missingDescription}</span>
          ) : null}
        </div>
      ) : (
        <img
          src={resolvedUrl}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={priority ? 'high' : undefined}
          className="wg-proj-media-img"
          onError={() => setFailedUrl(resolvedUrl)}
        />
      )}
    </div>
  );
}
