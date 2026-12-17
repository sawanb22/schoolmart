import { finderPagePath } from './finder-query';
import { parsePageData } from '../../lib/page-data';
import { approvedProjectStudies } from '../../lib/wondergarten-projects';
import { extractLocalCatalogIntent } from './ai-providers/catalog-intent';
import { parseCatalogSearchRequest, type CatalogSearchIntent } from './catalog-recommendations.service';
import { COMMON_TYPOS } from './ai-providers/local-nlp.provider';
import { cleanText, EXCLUDED_PAGE_SLUGS, slugify } from './page-solutions-extractor';
import {
  cleanPlainText,
  redactPrivateText,
  safeImageUrl,
  safePublicPath,
} from './privacy';
import type { SolutionCardDto } from './types/solutions-card.types';
import type {
  CuratedSolutionDto,
  ProductRecommendationsDto,
  SearchSite,
  VerticalPageDto,
} from './types/solutions-search.types';

export interface PublishedFinderPageInput {
  slug: string;
  title: string;
  published: boolean;
  pageData?: unknown;
  template?: string | null;
  content?: string | null;
}

export interface PublishedFinderPage extends VerticalPageDto {
  slug: string;
  identity: ReadonlySet<string>;
  evidence: ReadonlySet<string>;
  detailSlugs: ReadonlySet<string>;
}

const STOP_WORDS = new Set([
  'about', 'all', 'and', 'any', 'are', 'buy', 'can', 'campus', 'college', 'education',
  'educational', 'for', 'from', 'get', 'have', 'how', 'institution', 'institutional',
  'looking', 'need', 'new', 'option', 'our', 'people', 'please', 'product', 'provide',
  'quote', 'request', 'school', 'show', 'some', 'solution', 'student', 'supply',
  'the', 'their', 'this', 'turnkey', 'university', 'want', 'what', 'with', 'would', 'your',
]);
const SPACES = new Set([
  'auditorium', 'cafeteria', 'classroom', 'conference', 'hostel', 'indoor', 'kindergarten',
  'lab', 'library', 'makerspace', 'office', 'outdoor', 'playground', 'preschool', 'workshop',
]);
const ALIASES: Readonly<Record<string, string>> = {
  laboratories: 'lab', laboratory: 'lab', maker: 'makerspace',
  bench: 'seating', chair: 'seating', seat: 'seating', stool: 'seating',
  libraries: 'library', shelving: 'shelf', shelves: 'shelf',
  vr: 'virtual', simulated: 'virtual',
};
const SHORT_TERMS = new Set(['ai', 'ar', 'av', 'it', 'pe']);
const EXCLUDED_PATHS = new Set([
  '/', '/contact', '/contact-us', '/find-solutions', '/about-us', '/faq', '/resources', '/blog', '/login',
  '/register', '/registration', '/my-account', '/request-quote', '/catalogues', '/guides',
  '/classifieds', '/job-openings', '/partner-with-colleges', '/wishlist', '/cart', '/shop',
]);
const TEXT_KEYS = new Set([
  'heroTitle', 'heroSubtitle', 'title', 'heading', 'subtitle', 'description', 'summary',
  'eyebrow', 'label', 'name', 'alt',
]);

function terms(text: string): Set<string> {
  return new Set((text.toLowerCase().match(/[a-z0-9]+/g) ?? []).map(word => {
    const corrected = COMMON_TYPOS[word] || word;
    const singular = corrected.replace(/(?<![sui])s$/, '');
    return ALIASES[corrected] || ALIASES[singular] || singular;
  }).filter(word => !STOP_WORDS.has(word) && (SHORT_TERMS.has(word) || (word.length >= 3 && !/^\d+$/.test(word)))));
}

function collectPublicText(value: unknown, depth = 0, budget = { remaining: 900 }): string[] {
  if (!value || depth > 4 || budget.remaining <= 0) return [];
  if (typeof value === 'string') {
    const text = cleanPlainText(value, 220);
    if (!text || !/[a-z]/i.test(text)) return [];
    budget.remaining -= text.length;
    return [text];
  }
  if (Array.isArray(value)) {
    return value.flatMap(entry => collectPublicText(entry, depth + 1, budget));
  }
  if (typeof value !== 'object') return [];
  const record = value as Record<string, unknown>;
  if (record.published === false || record.visible === false || record.active === false) return [];
  const collected: string[] = [];
  for (const [key, entry] of Object.entries(record)) {
    if (budget.remaining <= 0) break;
    if (key === 'href' || key === 'url' || key === 'slug' || key === 'id') continue;
    if (typeof entry === 'string' && TEXT_KEYS.has(key)) {
      const text = cleanPlainText(entry, 220);
      if (text) {
        budget.remaining -= text.length;
        collected.push(text);
      }
    } else if (entry && typeof entry === 'object') {
      collected.push(...collectPublicText(entry, depth + 1, budget));
    }
  }
  return collected;
}

function visibleCards(data: Record<string, unknown>): Record<string, unknown>[] {
  const rawCards: Record<string, unknown>[] = [];
  for (const key of ['cards', 'section2Cards', 'moreCards', 'sections', 'featured']) {
    const value = data[key];
    if (Array.isArray(value)) {
      for (const entry of value) {
        if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
          const card = entry as Record<string, unknown>;
          if (card.published === false || card.visible === false || card.active === false) continue;
          rawCards.push(card);
        }
      }
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      const card = value as Record<string, unknown>;
      if (card.published !== false && card.visible !== false && card.active !== false) rawCards.push(card);
    }
  }
  return rawCards;
}

function detailSlugsForPage(page: PublishedFinderPageInput, data: Record<string, unknown>): Set<string> {
  const detailSlugs = new Set<string>();
  const add = (candidate: unknown) => {
    if (typeof candidate !== 'string') return;
    const clean = candidate.split(/[?#]/)[0].replace(/^\/+|\/+$/g, '').toLowerCase();
    if (!clean || clean.includes('/') || clean.includes('..')) return;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(clean)) return;
    if (clean === page.slug) return;
    detailSlugs.add(clean);
  };
  for (const card of visibleCards(data)) {
    add(card.slug);
    const cardTitle = card.title ?? card.heading ?? card.name ?? card.label;
    if (typeof cardTitle === 'string') add(slugify(cardTitle));
    if (typeof card.href === 'string') {
      const leaf = card.href.split(/[?#]/)[0].split('/').filter(Boolean).pop();
      add(leaf);
    }
  }
  if (typeof data.slug === 'string' && data.slug !== page.slug) add(data.slug);
  return detailSlugs;
}

function wondergartenDetailSlugs(
  slug: string,
  data: Record<string, unknown>,
  roomKeys: ReadonlySet<string>,
): Set<string> {
  if (slug === 'wondergarten-page-learning-spaces') return new Set(roomKeys);
  if (slug === 'wondergarten-page-projects') {
    const projectSlugs = new Set<string>();
    for (const project of approvedProjectStudies(data)) {
      const seo = project.seo && typeof project.seo === 'object' && !Array.isArray(project.seo)
        ? project.seo as Record<string, unknown> : {};
      if (project.noindex === true || seo.noindex === true) continue;
      projectSlugs.add(String(project.slug).toLowerCase());
    }
    return projectSlugs;
  }
  return new Set();
}

export function compilePublishedFinderPages(
  site: SearchSite,
  pages: readonly PublishedFinderPageInput[],
): PublishedFinderPage[] {
  const accepted: Array<{
    page: PublishedFinderPageInput;
    slug: string;
    targetUrl: string;
    data: Record<string, unknown>;
    title: string;
  }> = [];

  for (const page of pages) {
    const slug = (page.slug || '').trim().toLowerCase();
    const targetUrl = finderPagePath(site, page);
    if (!targetUrl || !safePublicPath(targetUrl)) continue;
    if (EXCLUDED_PAGE_SLUGS.has(slug) || EXCLUDED_PATHS.has(targetUrl)) continue;

    const data = parsePageData(page.pageData);
    const title = cleanPlainText(data.heroTitle || data.title || page.title, 160);
    if (!title) continue;
    accepted.push({ page, slug, targetUrl, data, title });
  }

  const roomKeys = new Set<string>();
  if (site === 'wondergarten') {
    for (const entry of accepted) {
      const room = /^\/learning-spaces\/([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(entry.targetUrl);
      if (room) roomKeys.add(room[1]);
    }
  }

  return accepted.map(({ page, slug, targetUrl, data, title }) => {
    const collectedText = collectPublicText(data).join(' ');
    const bodyText = cleanText(typeof page.content === 'string' ? page.content : '').slice(0, 400);
    const summary = cleanPlainText(
      data.heroSubtitle || data.description || data.summary || bodyText || collectedText,
      300,
    );
    const imageUrl = safeImageUrl(data.heroImage);
    const detailSlugs = site === 'wondergarten'
      ? wondergartenDetailSlugs(slug, data, roomKeys)
      : detailSlugsForPage(page, data);

    return {
      slug,
      targetUrl,
      title,
      summary,
      imageUrl,
      identity: terms([slug, title, targetUrl].join(' ')),
      evidence: terms([slug, title, targetUrl, summary, collectedText, bodyText].join(' ')),
      detailSlugs,
    };
  });
}

interface OfferingEvidence {
  identity: ReadonlySet<string>;
  content: ReadonlySet<string>;
}

function scoreOffering(
  offering: OfferingEvidence,
  items: readonly ReadonlySet<string>[],
  context: ReadonlySet<string>,
  excluded: readonly ReadonlySet<string>[],
): number {
  if (excluded.some(group => [...group].every(term => offering.identity.has(term)))) return 0;
  const requestedSpaces = [...context].filter(term => SPACES.has(term));
  const offeringSpaces = [...offering.identity].filter(term => SPACES.has(term));
  if (requestedSpaces.length > 0 && offeringSpaces.length > 0 &&
      !offeringSpaces.some(term => requestedSpaces.includes(term))) return 0;

  let score = 0;
  for (const item of items) {
    if (item.has('lab') && (item.has('virtual') !== offering.identity.has('virtual'))) continue;
    if (![...item].every(term => offering.content.has(term))) continue;
    const identityCount = [...item].filter(term => offering.identity.has(term)).length;
    if (!identityCount && !requestedSpaces.some(space => offering.identity.has(space))) continue;
    if (requestedSpaces.length && !requestedSpaces.some(space => offering.content.has(space))) continue;
    const contextCount = [...context].filter(term => offering.content.has(term)).length;
    score = Math.max(score, item.size * 10 + identityCount * 6 + contextCount * 8);
  }
  return score;
}

interface SuggestionInput {
  query: string;
  category: string;
  catalogIntent?: CatalogSearchIntent;
  subcategory?: string | null;
  placement: ProductRecommendationsDto['placement'];
  curated: readonly { targetUrl: string }[];
}

function resolveCardTarget(
  card: SolutionCardDto,
  bySlug: ReadonlyMap<string, PublishedFinderPage>,
  byPath: ReadonlyMap<string, PublishedFinderPage>,
): { page: PublishedFinderPage; targetUrl: string; nested: string | null; leaf: string } | null {
  const rawTarget = card.targetSlug.trim().replace(/^\/+|\/+$/g, '').toLowerCase();
  if (!rawTarget || !/^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/.test(rawTarget)) return null;

  const exact = bySlug.get(rawTarget) || byPath.get(rawTarget);
  if (exact) {
    return {
      page: exact,
      targetUrl: exact.targetUrl,
      nested: null,
      leaf: rawTarget.split('/').pop() || rawTarget,
    };
  }

  const segments = rawTarget.split('/');
  const root = segments[0];
  const page = bySlug.get(root) || byPath.get(root);
  const rest = segments.slice(1).join('/');
  if (!page || !rest) return null;
  const leaf = rest.split('/').pop() || rest;
  if (!page.detailSlugs.has(rest)) {
    if (!safePublicPath(page.targetUrl)) return null;
    return { page, targetUrl: page.targetUrl, nested: rest, leaf };
  }
  const targetUrl = page.targetUrl.replace(/\/+$/, '') + '/' + rest;
  if (!safePublicPath(targetUrl)) return null;
  return { page, targetUrl, nested: rest, leaf };
}

export function recommendSearchPages(
  input: SuggestionInput,
  cards: readonly SolutionCardDto[],
  pages: readonly PublishedFinderPage[],
): { planningSolutions: CuratedSolutionDto[]; verticalPages: VerticalPageDto[] } {
  const planningSolutions: CuratedSolutionDto[] = [];
  const verticalPages: VerticalPageDto[] = [];
  if (pages.length === 0) return { planningSolutions, verticalPages };

  const safeQuery = redactPrivateText(input.query || '');
  const intent = extractLocalCatalogIntent(safeQuery);
  const items = (intent?.items ?? []).map(item => terms(item.split(/\s+with\s+/i, 1)[0])).filter(item => item.size);
  const parsed = parseCatalogSearchRequest(safeQuery, input.catalogIntent);
  for (const target of parsed.targets) {
    const item = terms(target.terms.join(' '));
    if (item.size) items.push(item);
  }
  if (items.length === 0) return { planningSolutions, verticalPages };

  const bySlug = new Map(pages.map(page => [page.slug, page]));
  const byPath = new Map(pages.map(page => [page.targetUrl.replace(/^\/+|\/+$/g, ''), page]));
  const isProductSearch = input.placement === 'primary';
  const context = terms(intent?.setting || '');
  for (const target of parsed.targets) {
    for (const word of [...target.spaces, ...target.terms]) {
      if (SPACES.has(word)) context.add(word);
    }
  }
  const excluded = parsed.excluded.map(group => terms(group.join(' '))).filter(group => group.size);
  // Generic furniture searches should not inherit a specialist setting from a child card.
  const generalFurniture = isProductSearch && ![...context].some(term => SPACES.has(term)) &&
    items.some(item => ['seating', 'desk', 'table'].some(term => item.has(term)));
  const relevantPage = (page: PublishedFinderPage) => !generalFurniture ||
    page.identity.has('furniture') || items.some(item => [...item].every(term => page.identity.has(term)));

  const candidates = cards.flatMap(card => {
    if (!card.active) return [];
    const resolved = resolveCardTarget(card, bySlug, byPath);
    if (!resolved) return [];
    const { page, targetUrl, nested, leaf } = resolved;
    if (!relevantPage(page)) return [];
    const identity = terms([card.title, leaf].join(' '));
    if (generalFurniture && [...identity].some(term => SPACES.has(term) && term !== 'classroom')) return [];
    const content = terms([card.title, leaf, card.summary, ...card.keywords].join(' '));
    return [{ card, page, targetUrl, nested, identity, content }];
  });

  // A selected subcategory refines product context after the query already matches that category.
  if (isProductSearch && input.subcategory && ![...context].some(term => SPACES.has(term)) &&
      candidates.some(candidate => candidate.card.categorySlug === input.category &&
        scoreOffering(candidate, items, context, excluded) > 0)) {
    for (const term of terms(input.subcategory)) context.add(term);
  }

  const rankedCards = candidates
    .map(candidate => ({ ...candidate, score: scoreOffering(candidate, items, context, excluded) }))
    .filter(candidate => candidate.score > 0)
    .sort((a, b) => b.score - a.score || b.card.priority - a.card.priority ||
      a.card.cardSlug.localeCompare(b.card.cardSlug));

  const seenPaths = new Set(isProductSearch ? [] : input.curated.map(
    card => card.targetUrl.toLowerCase().replace(/[?#].*$/, '').replace(/\/+$/, ''),
  ));
  const representedPlanningPages = new Set<string>();
  if (isProductSearch) {
    for (const { card, page, targetUrl, nested, score } of rankedCards) {
      if (!nested || seenPaths.has(targetUrl)) continue;
      seenPaths.add(targetUrl);
      representedPlanningPages.add(page.slug);
      planningSolutions.push({
        cardSlug: card.cardSlug,
        targetUrl,
        title: cleanPlainText(card.title, 160),
        summary: cleanPlainText(card.summary, 300),
        inclusions: card.inclusions.map(item => cleanPlainText(item, 160)).filter(Boolean),
        badge: card.badge,
        imageUrl: safeImageUrl(card.imageUrl),
        categorySlug: card.categorySlug,
        whyRelevant: 'This planning service covers items or spaces in your request.',
        score: Math.min(100, score),
      });
      if (planningSolutions.length === 3) break;
    }
  }

  const strongestCardByPage = new Map<string, number>();
  for (const candidate of rankedCards) {
    if (!strongestCardByPage.has(candidate.page.slug)) strongestCardByPage.set(candidate.page.slug, candidate.score);
  }
  const rankedPages = pages.flatMap(page => {
    if (!relevantPage(page) || seenPaths.has(page.targetUrl) || representedPlanningPages.has(page.slug)) return [];
    const directScore = scoreOffering({ identity: page.identity, content: page.evidence }, items, context, excluded);
    const score = Math.max(directScore, strongestCardByPage.get(page.slug) ?? 0);
    if (score === 0) return [];
    return [{ page, score }];
  }).sort((a, b) => b.score - a.score || a.page.slug.localeCompare(b.page.slug));

  for (const { page: { title, targetUrl, summary, imageUrl } } of rankedPages.slice(0, 3)) {
    verticalPages.push({ title, targetUrl, summary, imageUrl });
  }
  return { planningSolutions, verticalPages };
}
