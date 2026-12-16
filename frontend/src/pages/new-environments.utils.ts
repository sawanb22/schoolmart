import { isExternalLink, normalizeCardHref } from '@/lib/cms-routing';
import { stripHtml } from '@/lib/richtext-normalizer';

export const NEW_ENVIRONMENTS_PAGE_SLUG = 'new-environments';
export const MAX_ENVIRONMENT_CARD_SUMMARY_LENGTH = 155;

export interface EnvironmentCardInput {
  title?: string;
  description?: string;
  desc?: string;
  summary?: string;
  shortDescription?: string;
  excerpt?: string;
  cardSummary?: string;
  tagline?: string;
  subtitle?: string;
  image?: string;
  imageUrl?: string;
  href?: string;
  slug?: string;
  badge?: string;
  category?: string;
  categories?: string[];
  ctaLabel?: string;
  ctaButtonLabel?: string;
  active?: boolean;
}

export interface ResolvedEnvironmentCard {
  key: string;
  title: string;
  summary: string;
  image: string;
  category: string;
  badge: string;
  href: string;
  isExternal: boolean;
  ctaLabel: string;
}

export const ENVIRONMENT_CLOSING = {
  quoteText: "Learning environments shape minds. We design spaces where students don't just acquire knowledge—they develop wisdom.",
  quoteLabel: 'SchoolMart Learning Environment Philosophy',
  ctaButtonLabel: 'Plan My Learning Space',
  ctaHref: '/contact-us#contact-form',
};

export const NEW_ENVIRONMENTS_DEFAULTS = {
  heroTitle: 'New Learning Environments',
  heroSubtitle:
    'Create innovative spaces that inspire learning, foster creativity, and adapt to the evolving needs of modern education.',
  heroImage:
    'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80',
  section1Title: 'Specialized Learning Spaces',
  cards: [
    {
      title: 'Wondergarten Room',
      description: 'A magical space designed for early childhood development with interactive learning elements.',
      image:
        'https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80',
      href: '/furniture',
    },
    {
      title: 'Rumpus Room',
      description: 'Active play area designed for physical development and social interaction.',
      image:
        'https://images.unsplash.com/photo-1596908181055-e10301d47d03?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80',
      href: '/furniture',
    },
    {
      title: 'Art & Craft Room',
      description: 'Creative space equipped for artistic expression and craft activities.',
      image:
        'https://images.unsplash.com/photo-1513364776144-60967b0f800f?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80',
      href: '/furniture',
    },
    {
      title: 'Music Room',
      description: 'Acoustically designed space for musical education and practice.',
      image:
        'https://images.unsplash.com/photo-1511379938547-c1f69419868d?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80',
      href: '/furniture',
    },
    {
      title: 'Discovery Pod',
      description: 'STEM-focused learning environment for scientific exploration.',
      image:
        'https://images.unsplash.com/photo-1532094349884-543bc11b234d?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80',
      href: '/labs',
    },
    {
      title: 'Collaboration Room',
      description: 'Flexible space designed for group projects and teamwork.',
      image:
        'https://images.unsplash.com/photo-1522071820081-009f0129c71c?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80',
      href: '/collaboration',
    },
  ] satisfies EnvironmentCardInput[],
};

export function slugifyNewEnvironmentCard(title: string): string {
  return (
    (title || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'space'
  );
}

function cleanText(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return stripHtml(raw).replace(/\s+/g, ' ').trim();
}

/**
 * Condenses plain text at a word boundary without mutating source CMS content.
 */
export function condenseCardText(
  rawText: string,
  maxLength = MAX_ENVIRONMENT_CARD_SUMMARY_LENGTH
): string {
  const normalized = cleanText(rawText);
  if (!normalized || normalized.length <= maxLength) {
    return normalized;
  }

  const limit = Math.max(24, maxLength - 3);
  const slice = normalized.slice(0, limit);
  const lastSpace = slice.lastIndexOf(' ');
  const boundary = lastSpace >= Math.floor(limit * 0.55) ? slice.slice(0, lastSpace) : slice;
  const trimmed = boundary.replace(/[,:;.\-–—\s]+$/u, '').trim();
  return `${trimmed || slice.trim()}...`;
}

/**
 * Prefers dedicated CMS summary fields when provided and falls back to a concise
 * excerpt of the full description while leaving stored CMS data untouched.
 */
export function pickEnvironmentCardSummary(
  card: EnvironmentCardInput,
  maxLength = MAX_ENVIRONMENT_CARD_SUMMARY_LENGTH
): string {
  const candidates = [
    card.summary,
    card.shortDescription,
    card.excerpt,
    card.cardSummary,
    card.tagline,
    card.subtitle,
    card.description,
    card.desc,
  ];

  for (const candidate of candidates) {
    const cleaned = cleanText(candidate);
    if (cleaned) {
      return condenseCardText(cleaned, maxLength);
    }
  }

  return '';
}

export function resolveEnvironmentCardLink(
  card: EnvironmentCardInput,
  fallbackTitle: string
): { href: string; isExternal: boolean } {
  const rawHref = typeof card.href === 'string' ? card.href.trim() : '';
  if (rawHref && rawHref !== '#') {
    const normalized = normalizeCardHref(rawHref);
    if (normalized && normalized !== '#') {
      return {
        href: normalized,
        isExternal: isExternalLink(normalized),
      };
    }
  }

  const rawSlug = typeof card.slug === 'string' ? card.slug.trim().replace(/^\/+|\/+$/g, '') : '';
  const slugSegment = rawSlug || slugifyNewEnvironmentCard(fallbackTitle);
  return {
    href: `/${NEW_ENVIRONMENTS_PAGE_SLUG}/${slugSegment}`,
    isExternal: false,
  };
}

export function resolveEnvironmentCards(rawCards: unknown): ResolvedEnvironmentCard[] {
  const sourceCards: EnvironmentCardInput[] = Array.isArray(rawCards)
    ? rawCards.filter((item): item is EnvironmentCardInput => Boolean(item) && typeof item === 'object')
    : NEW_ENVIRONMENTS_DEFAULTS.cards;

  return sourceCards
    .filter((card) => card.active !== false)
    .map((card, index) => {
      const title = cleanText(card.title) || 'Learning Space';
      const summary = pickEnvironmentCardSummary(card);
      const image =
        (typeof card.image === 'string' && card.image.trim()) ||
        (typeof card.imageUrl === 'string' && card.imageUrl.trim()) ||
        '';
      const category =
        (Array.isArray(card.categories) && cleanText(card.categories[0])) ||
        cleanText(card.category) ||
        'Learning Space';
      const badge = cleanText(card.badge);
      const { href, isExternal } = resolveEnvironmentCardLink(card, title);
      const ctaLabel =
        cleanText(card.ctaButtonLabel) || cleanText(card.ctaLabel) || 'Explore space';
      const keySlug = cleanText(card.slug) || slugifyNewEnvironmentCard(title);

      return {
        key: `${keySlug}-${index}`,
        title,
        summary,
        image,
        category,
        badge,
        href,
        isExternal,
        ctaLabel,
      };
    });
}
