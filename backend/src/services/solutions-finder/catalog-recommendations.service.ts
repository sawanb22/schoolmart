import type { Prisma } from '@prisma/client';
import { extractLocalCatalogIntent } from './ai-providers/catalog-intent';
import { COMMON_TYPOS } from './ai-providers/local-nlp.provider';
import type {
  CatalogProductRecommendationDto,
  ProductRecommendationsDto,
  SearchSite,
} from './types/solutions-search.types';
import { cleanPlainText, redactPrivateText, safeImageUrl, validPositivePrice, validProductSlug } from './privacy';

const catalogProductSelect = {
  id: true,
  name: true,
  slug: true,
  sku: true,
  imageUrl: true,
  description: true,
  specifications: true,
  price: true,
  active: true,
  category: { select: { name: true, slug: true, page: true } },
} satisfies Prisma.ProductSelect;

type CatalogProduct = Prisma.ProductGetPayload<{ select: typeof catalogProductSelect }>;
export type FindCatalogProducts = (args: {
  where: Prisma.ProductWhereInput;
  orderBy: { id: 'asc' };
  take: number;
  select: typeof catalogProductSelect;
}) => Promise<CatalogProduct[]>;

const CANDIDATE_BATCH_SIZE = 120;
const DEFAULT_PAGE_SIZE = 12;
const MAX_PAGE_SIZE = 12;
const MAX_RELATED = 6;

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'around', 'available', 'best', 'buy', 'build', 'can',
  'at', 'design', 'do', 'find', 'for', 'get', 'give', 'help', 'how', 'i', 'in', 'inside',
  'me', 'minimum', 'my', 'new', 'of', 'on', 'only', 'order', 'our', 'please', 'purchase',
  'qty', 'quantity', 'recommend', 'quote', 'set', 'setup', 'show', 'some', 'the', 'to',
  'under', 'unit', 'up', 'upgrade', 'we', 'what', 'where', 'with', 'x', 'you',
]);
const SPACES = new Set([
  'auditorium', 'cafeteria', 'classroom', 'conference', 'hospital', 'hostel', 'kindergarten',
  'lab', 'library', 'makerspace', 'office', 'preschool', 'workshop',
]);
const ENVIRONMENTS = ['indoor', 'outdoor'];
const SPECIALIZED_SPACES = new Set(['cafeteria', 'lab', 'makerspace']);
const ACTIVITIES_BY_SPACE: Readonly<Record<string, readonly string[]>> = {
  classroom: ['learning', 'teaching'],
  lab: ['experimenting', 'testing'],
  library: ['reading', 'studying'],
  office: ['working'],
};
const PROJECT_TARGETS = new Set(['auditorium', 'classroom', 'court', 'lab', 'library', 'makerspace']);
const KNOWN_ITEM_TYPES = new Set([
  'apparatus', 'bed', 'bench', 'bin', 'board', 'bookshelf', 'cabinet', 'cart', 'chair', 'desk', 'gate',
  'kit', 'locker', 'microscope', 'panel', 'projector', 'rack', 'scoreboard', 'seat',
  'shelf', 'stool', 'surface', 'table', 'tablet', 'whiteboard',
]);
const ACCESSORIES = new Set([
  'bag', 'bracket', 'cart', 'case', 'charger', 'cover', 'cushion', 'dolly', 'mount',
  'pad', 'protector', 'slide', 'stand', 'trolley',
]);

// Each group uses the first term for comparisons and all terms when finding candidates.
const TERM_GROUPS = [
  ['lab', 'laboratory', 'laboratories'],
  ['microscope', 'microscopy', 'micrsocope', 'micrsocopes'],
  ['chair', 'chaires'],
  ['apparatus', 'experiment kit', 'experimental kit'],
  ['bin', 'tote'],
  ['mobile', 'rolling', 'wheeled'],
  ['cafeteria', 'dining hall', 'dining', 'lunchroom'],
  ['makerspace', 'maker space', 'maker'],
  ['virtual', 'vr', 'simulated', 'simulation'],
  ['bookshelf', 'bookshelves', 'bookcase', 'book shelf', 'book shelves', 'book rack', 'book storage', 'books storage'],
  ['shelf', 'shelves'],
  ['library', 'libraries'],
  ['adjustable', 'adjustment'],
  ['armrest', 'arm rest'],
  ['stackable', 'stacking', 'stack'],
];
const TERM_VARIANTS = new Map(TERM_GROUPS.map(group => [group[0], group]));
TERM_VARIANTS.set('seating', ['seating', 'chair', 'seat', 'bench', 'stool']);

const TERM_CANONICAL = new Map(TERM_GROUPS.flatMap(group =>
  group.map(term => [term, group[0]] as const)
));
const VIRTUAL_TERMS = new Set(['virtual', 'digital', 'online', 'software']);
const NON_PHYSICAL_TERMS = ['virtual', 'online', 'software'];
const NEGATED = /\b(?:(?:do not|don['’]t)\s+(?:need|want|require|include)|not\s+(?:looking for|interested in)|instead of|rather than|anything but|no|without|exclude|excluding|except(?: for)?|not(?! only\b)|avoid)\b/i;
const PLACEHOLDER_NAME = /^(?:test|testing|demo|dummy|placeholder|sample)(?:[\s_-]+(?:test|demo|product|item|furnicher|furnisher|furniture|\d+))*$/i;

// These rules pair catalog product types. Each related product must still match its own title.
const COMPLEMENTS = [
  {
    request: ['chair'], targets: [['desk'], ['table']],
    reason: 'Optional work surface to pair with seating.',
  },
  {
    request: ['seating'], targets: [['desk'], ['table']],
    reason: 'Optional work surface to pair with seating.',
  },
  {
    request: ['desk'], targets: [['chair'], ['seat']],
    reason: 'Optional seating for a work area.',
  },
  {
    request: ['table'], targets: [['chair'], ['seat']],
    reason: 'Optional seating for a work area.',
  },
  {
    request: ['basketball', 'court'], targets: [['scoreboard'], ['basketball', 'hoop']],
    reason: 'Optional equipment for a basketball court.',
  },
  {
    request: ['badminton', 'court'], targets: [['badminton', 'net'], ['badminton', 'post']],
    reason: 'Optional equipment for a badminton court.',
  },
  {
    request: ['library'], targets: [['reading', 'desk'], ['book', 'trolley'], ['bookshelf']],
    reason: 'Optional furniture and equipment for a library.',
  },
  {
    request: ['microscope'], targets: [['microscope', 'slide'], ['slide', 'set']],
    reason: 'Optional slides for microscopy.',
  },
  {
    request: ['chemistry', 'lab'], targets: [['glassware'], ['lab', 'safety']],
    reason: 'Optional supplies for a physical chemistry lab.',
  },
  {
    request: ['projector'], targets: [['projection', 'screen'], ['projector', 'mount']],
    reason: 'Optional projection equipment.',
  },
  {
    request: ['auditorium'], targets: [['acoustic', 'panel'], ['auditorium', 'seat']],
    reason: 'Optional equipment for an auditorium.',
  },
];

function normalizeTerm(term: string): string {
  const corrected = COMMON_TYPOS[term] || term;
  const singular = corrected.replace(
    /(?:ies|[cs]hes|sses|xes|zzes|(?<![sui])s)$/,
    ending => ending === 'ies' ? 'y' : ending.slice(0, ending.length > 1 ? -2 : -1),
  );
  return TERM_CANONICAL.get(corrected) || TERM_CANONICAL.get(singular) || singular;
}

const PHRASE_VARIANTS = [...TERM_CANONICAL.keys()].filter(term => term.includes(' '));
const CATALOG_PHRASES = new RegExp(`\\b(?:${PHRASE_VARIANTS.map(term => term.replace(/ /g, '[ \\-]+')).join('|')})s?\\b`, 'g');

function words(value: string): string[] {
  const normalized = value.toLowerCase().replace(CATALOG_PHRASES, phrase => {
    const spaced = phrase.replace(/[ -]+/g, ' ');
    return TERM_CANONICAL.get(spaced) || TERM_CANONICAL.get(spaced.slice(0, -1)) || spaced;
  });
  return (normalized.match(/[a-z0-9]+/g) || []).map(normalizeTerm);
}

function hasTerm(tokens: ReadonlySet<string>, term: string): boolean {
  if (term === 'seating') return TERM_VARIANTS.get(term)!.some(variant => tokens.has(variant));
  return tokens.has(term);
}

function searchableDetails(product: CatalogProduct): string {
  let specs = product.specifications || '';
  try {
    const parsed: unknown = JSON.parse(specs);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      specs = Object.entries(parsed).map(([key, value]) => {
        if (typeof value === 'boolean') return value ? key : '';
        if (typeof value !== 'string' && typeof value !== 'number') return '';
        if (typeof value === 'string' && /^(?:no\b|false\b|none\b|n\/a\b|not\b)/i.test(value.trim())) return '';
        return `${key} ${value}`;
      }).join('. ');
    }
  } catch {
    // Older records can have plain-text specifications.
  }

  return [product.description || '', specs]
    .join('. ')
    .replace(/<[^>]*>/g, ' ')
    .split(/[.!?;\n]/)
    .map(clause => clause.split(/\b(?:no\b|not\b|without\b|non-)/i)[0])
    .join(' ');
}

export interface CatalogSearchIntent {
  items: string[];
  setting?: string;
  quantity?: number;
  capacity?: number;
  exclusions?: string[];
  attributes?: string[];
  kind?: 'product' | 'project';
}

interface CatalogSearchOptions {
  site?: SearchSite;
  intent?: CatalogSearchIntent;
  offset?: number;
  limit?: number;
  throwOnLookupError?: boolean;
  includeProposedProductsWhenPrimary?: boolean;
  diagnostics?: { traceId?: string; provider?: string };
}

interface SearchTarget {
  terms: string[];
  head: string;
  spaces: string[];
  quantity: number | null;
  descriptive: boolean;
  requiredModifiers: string[];
  family: string;
  devices?: { minimum: number; type: string };
}

const LEADING_QUANTITY = /^(?:(?:please|to|buy|order|purchase)\s+|(?:qty|quantity)\s*[:=]?\s*)*(\d{1,3}(?:,\d{3})+|\d+)\s+(?:x\s+)?(?!students?\b|people\b|persons?\b|pupils?\b|children\b|kids?\b|users?\b|acres\b|seaters?\b|sq\b|cm\b|mm\b|inch(?:es)?\b|kg\b|percent\b|to\b)(?=[a-z]|\d+\s*-\s*(?:inch(?:es)?|cm|mm)\b)/i;
const DEVICE_REQUIREMENT = /\b(?:for|that\s+(?:holds?|supports?|fits?|charges?)|with\s+(?:capacity|space)\s+for)\s+(?:at\s+least\s+)?(\d+)\s+(devices?|tablets?|laptops?|chromebooks?)\s*$/i;
const DEVICE_CAPACITY = /\b(\d+)\s*[- ]\s*((?:devices?|tablets?|laptops?|chromebooks?)(?:\s*(?:,|or\b|and\b)\s*(?:devices?|tablets?|laptops?|chromebooks?))*)\b/gi;
const CAPACITY = /\b(\d{1,3}(?:,\d{3})+|\d+)(?:\s*-\s*|\s+)(?:students?|people|persons?|pupils?|children|kids?|users?|seaters?)\b/i;
const ITEM_MODIFIERS = /\b(?:with|(?:must|should|needs? to|has to)\s+(?:be|have|include|feature|support)|that\s+(?:are|is|has|have))\b/i;
const DESCRIPTIVE_ITEM = /\b(?:somewhere|something)\b|\b(?:a|the)\s+(?:place|space|area|way)\s+(?:to|for)\b|\bto\s+(?:store|organize|organise|sit|display|present|show|teach|keep|hold)\b/i;

function positiveInteger(value: number | undefined): number | null {
  return value !== undefined && Number.isSafeInteger(value) && value > 0 ? value : null;
}

function parsedNumber(match: RegExpMatchArray | null): number | null {
  return match ? positiveInteger(Number(match[1].replace(/,/g, ''))) : null;
}

function meaningfulWords(phrase: string): string[] {
  return words(phrase).filter(term => !STOP_WORDS.has(term));
}

function normalizeRequestedItem(item: string, spaces: readonly string[]): string {
  const library = spaces.includes('library') || /\blibrar(?:y|ies)\b/i.test(item);
  const namedItem = item
    .replace(/\binteractive boards?\b/gi, 'interactive whiteboard')
    .replace(/\bdigital library management(?: system)?\b/gi, 'digital library system');
  if (library) return namedItem.replace(/\b(?:checkout|check[ -]out) counters?\b/gi, 'circulation desk');
  if (spaces.includes('makerspace')) return namedItem.replace(/\bwork[ -]?tables?\b/gi, 'makerspace table');
  if (spaces.includes('robotic')) return namedItem.replace(/\b(?:student )?work[ -]?stations?\b/gi, 'robotics desk');
  return namedItem;
}

function parseTarget(phrase: string, spaces: string[], attributes: string[] = []): SearchTarget | null {
  const deviceRequirement = phrase.match(DEVICE_REQUIREMENT);
  const cleaned = phrase.replace(DEVICE_REQUIREMENT, '').replace(CAPACITY, '').trim();
  const quantityPrefix = cleaned.match(LEADING_QUANTITY);
  const [item, modifiers = ''] = cleaned.slice(quantityPrefix?.[0].length || 0).split(ITEM_MODIFIERS, 2);
  const itemTerms = meaningfulWords(normalizeRequestedItem(item, spaces));
  // Recover a truncated product noun only when the item vocabulary has one completion.
  const tail = itemTerms[itemTerms.length - 1];
  if (itemTerms.length > 1 && tail.length >= 3 && !isProductType(tail)) {
    const completions = [...KNOWN_ITEM_TYPES].filter(type => type.startsWith(tail));
    if (completions.length === 1) itemTerms[itemTerms.length - 1] = completions[0];
  }
  const head = itemTerms[itemTerms.length - 1];
  if (!head) return null;

  // Ordinary room names help rank products. Specialized settings qualify the product itself.
  const roomTerms = isProductType(head) ? itemTerms.filter(term => SPACES.has(term)) : [];
  const qualifiers = itemTerms.filter(term => !roomTerms.includes(term) || SPECIALIZED_SPACES.has(term));
  const requiredModifiers = meaningfulWords(modifiers);
  const requestedSpaces = [...new Set([...spaces, ...roomTerms])];
  if (head === 'locker' && qualifiers.includes('student')) {
    qualifiers.splice(qualifiers.indexOf('student'), 1);
    requestedSpaces.push('student');
  }
  const minimum = parsedNumber(deviceRequirement);
  return {
    terms: [...new Set([...qualifiers, ...requiredModifiers, ...attributes])],
    head,
    spaces: requestedSpaces,
    quantity: parsedNumber(quantityPrefix),
    descriptive: DESCRIPTIVE_ITEM.test(item),
    requiredModifiers,
    family: JSON.stringify([head, qualifiers, requiredModifiers, requestedSpaces]),
    ...(minimum && deviceRequirement ? { devices: { minimum, type: normalizeTerm(deviceRequirement[2].toLowerCase()) } } : {}),
  };
}

function exclusionTerms(phrase: string): string[][] {
  return phrase.split(/\band\b|\bor\b|\+/i).map(meaningfulWords).filter(terms => terms.length > 0);
}

// Only accept a spelling expansion when the provider supplied the full word.
function expandsFragment(fragment: string, word: string): boolean {
  if (!/^[a-z]{3,}$/.test(fragment) || word.length <= fragment.length || isProductType(fragment)) return false;
  return word.startsWith(fragment) ||
    ((fragment.length >= 4 || !/[aeiou]/.test(fragment)) && word.replace(/[aeiou]/g, '') === fragment.replace(/[aeiou]/g, ''));
}

function constrainInterpretation(target: SearchTarget, literal: SearchTarget): SearchTarget | null {
  const expandedHead = expandsFragment(literal.head, target.head);
  const compatible = expandedHead || target.head === literal.head || target.terms.includes(literal.head) ||
    hasTerm(new Set([literal.head]), target.head) || hasTerm(new Set([target.head]), literal.head);
  if (!compatible) return null;

  const head = expandedHead || literal.head === 'seating' ? target.head : literal.head;
  const spaces = literal.spaces.length ? literal.spaces : target.spaces;
  if (isPhysicalLabTarget(literal) && [...target.terms, ...spaces].some(term => VIRTUAL_TERMS.has(term))) {
    return null;
  }

  // An activity implied by the setting can describe how the product will be used.
  const contextualActivities = spaces.flatMap(space => ACTIVITIES_BY_SPACE[space] || []);
  const qualifiers = literal.terms.filter(term => term !== literal.head &&
    (literal.requiredModifiers.includes(term) || (!contextualActivities.includes(term) &&
      !target.terms.some(word => expandsFragment(term, word)))));
  const interpreted = target.terms.filter(term => term !== target.head);
  return {
    ...target, head, terms: [...new Set([head, ...qualifiers, ...interpreted])], spaces,
    family: literal.family, devices: literal.devices ?? target.devices,
  };
}

export function parseCatalogSearchRequest(customerQuery: string, intent?: CatalogSearchIntent) {
  // Compact searches can put the room after the item, e.g. "seating classroom".
  const tokens = words(customerQuery.trim());
  const suffixRoom = tokens[tokens.length - 1];
  const item = tokens[tokens.length - 2];
  const compactProduct = suffixRoom && SPACES.has(suffixRoom) && item && isProductType(item) &&
    !/\b(?:for|in|at|and|or|without|no|not|except|exclude|avoid|build|design|set\s*up|renovate|upgrade)\b/i.test(customerQuery);
  const query = compactProduct
    ? customerQuery.trim().replace(/\s+([\w-]+)\s*$/i, ' for $1')
    : customerQuery;
  const literalIntent = extractLocalCatalogIntent(query);
  const rawTargets: SearchTarget[] = [];
  const excluded = [...(literalIntent?.exclusions || []), ...(intent?.exclusions || [])].flatMap(exclusionTerms);
  let capacity: number | null = null;
  let project = false;

  for (const clause of query.split(/[!?;\n]|(?<!\d)\.(?!\d)|(?<!\d),|,(?!\d)|(?<!anything )\bbut\b/i)) {
    const [positive, ...negative] = clause.split(NEGATED);
    excluded.push(...negative.flatMap(exclusionTerms));
    capacity ??= parsedNumber(positive.match(CAPACITY));

    const text = positive.split(/\b(?:need|want|require|looking for|interested in)\b/i).pop()!.trim();
    const devicePurpose = text.match(DEVICE_REQUIREMENT)?.[0] || '';
    const [item, purpose = ''] = text.replace(DEVICE_REQUIREMENT, '').split(/\b(?:for|in|at)\b/i, 2);
    const spaces = words(purpose).filter(term => SPACES.has(term) || ENVIRONMENTS.includes(term));
    const phrases = item.split(/\band\b|\+/i);
    for (const [index, phrase] of phrases.entries()) {
      const target = parseTarget(index === phrases.length - 1 ? phrase + ' ' + devicePurpose : phrase, spaces);
      if (!target) continue;
      project ||= PROJECT_TARGETS.has(target.head) ||
        (target.quantity === null && !/\b(?:buy|order|purchase)\b/i.test(text) && /\b(?:build|design|renovate|upgrad(?:e|ing)|set\s*up)\b/i.test(text));
      rawTargets.push(target);
    }
  }

  const literalSpaces = meaningfulWords(literalIntent?.setting || '');
  const literalTargets = literalIntent ? literalIntent.items.flatMap(item => {
    const target = parseTarget(item, literalSpaces);
    if (!target) return [];
    const rawTarget = rawTargets.find(raw => raw.head === target.head);
    const categoryTerms = rawTarget?.terms.filter(term => SPACES.has(term) || ENVIRONMENTS.includes(term)) || [];
    return [{
      ...target,
      terms: [...new Set([...categoryTerms, ...target.terms])],
      spaces: [...new Set([...target.spaces, ...(rawTarget?.spaces ?? [])])],
      devices: target.devices ?? rawTarget?.devices,
    }];
  }) : rawTargets;
  const spaces = meaningfulWords(intent?.setting || '');
  const attributes = (intent?.attributes || []).flatMap(meaningfulWords);
  const paraphrasable = literalTargets.filter(literal => literal.descriptive ||
    (literalTargets.length === 1 && !project && literalIntent?.kind !== 'project' &&
      !isProductType(literal.head) && !PROJECT_TARGETS.has(literal.head) && !SPACES.has(literal.head)));
  const interpretedTargets = (intent?.items || []).flatMap(item => {
    const target = parseTarget(item, spaces, attributes);
    if (!target || !literalTargets.length) return [];

    const compatible = literalTargets.flatMap(literal => {
      const constrained = constrainInterpretation(target, literal);
      return constrained ? [constrained] : [];
    });
    if (compatible.length) return compatible;

    return paraphrasable.map(literal => {
      // A new catalog noun can have a synonym. Keep its modifiers when testing that synonym.
      const qualifiers = literal.descriptive
        ? [...literal.requiredModifiers, ...literal.terms.filter(term => term === 'physical' || VIRTUAL_TERMS.has(term))]
        : literal.terms.filter(term => term !== literal.head);
      return {
        ...target,
        spaces: literal.spaces.length ? literal.spaces : target.spaces,
        terms: [...new Set([...target.terms, ...qualifiers])],
        family: literal.family,
        devices: literal.devices ?? target.devices,
      };
    });
  });

  // Rank one set of grounded products across both sources, with exact duplicates removed.
  const targets = [...new Map([...literalTargets, ...interpretedTargets].map(target =>
    [JSON.stringify([target.family, target.head, [...target.terms].sort(), [...target.spaces].sort(), target.devices]), target],
  )).values()];
  const literalQuantity = positiveInteger(literalIntent?.quantity) ?? (rawTargets.length === 1 ? rawTargets[0].quantity : null);
  const interpretedCapacity = positiveInteger(intent?.capacity);
  capacity = positiveInteger(literalIntent?.capacity) ?? capacity ??
    (interpretedCapacity === literalQuantity ? null : interpretedCapacity);
  const interpretedQuantity = positiveInteger(intent?.quantity);
  const quantity = literalTargets.length === 1
    ? literalQuantity ?? (interpretedQuantity === capacity || literalTargets[0].devices ? null : interpretedQuantity)
    : null;
  const kind = literalIntent?.kind ?? (project ? 'project' : undefined) ??
    (quantity !== null || literalTargets.some(target => !target.descriptive && isProductType(target.head)) ? 'product' : intent?.kind);

  return { targets, excluded, quantity, capacity, project: kind === 'project' };
}

function isAccessory(title: readonly string[], term: string): boolean {
  const at = title.findIndex(word => hasTerm(new Set([word]), term));
  if (at < 0) return false;
  const firstModifier = title.slice(at + 1).find(word => word === 'with' || ACCESSORIES.has(word));
  return firstModifier !== undefined && ACCESSORIES.has(firstModifier);
}

function makeEvidence(product: CatalogProduct) {
  const detailsText = searchableDetails(product);
  return {
    title: words(product.name),
    identity: new Set(words(`${product.name} ${product.sku || ''} ${product.slug}`)),
    category: new Set(words(`${product.category.name} ${product.category.slug}`)),
    details: new Set(words(detailsText)),
    detailsText,
  };
}

type Evidence = ReturnType<typeof makeEvidence>;

function conflictsWithSpace(evidence: Evidence, spaces: readonly string[]): boolean {
  const namedSettings = [...evidence.identity, ...evidence.category];
  const requestedEnvironment = spaces.filter(space => ENVIRONMENTS.includes(space));
  const offeredEnvironment = namedSettings.filter(space => ENVIRONMENTS.includes(space));
  if (requestedEnvironment.length && offeredEnvironment.length &&
      !requestedEnvironment.some(space => offeredEnvironment.includes(space) || evidence.details.has(space))) return true;

  const requestedSpaces = spaces.filter(space => SPACES.has(space));
  const offeredSpaces = namedSettings.filter(space => SPACES.has(space));
  return requestedSpaces.length > 0 && offeredSpaces.length > 0 &&
    !requestedSpaces.some(space => offeredSpaces.includes(space) || evidence.details.has(space));
}

function isProductType(term: string): boolean {
  return KNOWN_ITEM_TYPES.has(term) || term === 'seating';
}

function matchesExclusion(evidence: Evidence, exclusions: readonly string[][]): boolean {
  return exclusions.some(terms => terms.every(term => hasTerm(evidence.identity, term) ||
    (!isProductType(term) && hasTerm(evidence.details, term))));
}

function isPhysicalLabTarget({ terms, spaces }: SearchTarget): boolean {
  const context = [...terms, ...spaces];
  return context.includes('lab') && !context.some(term => VIRTUAL_TERMS.has(term));
}

function isNonPhysical({ identity, category }: Evidence): boolean {
  return NON_PHYSICAL_TERMS.some(term => identity.has(term) || category.has(term));
}

function directMatch(evidence: Evidence, target: SearchTarget, mixed: boolean): { score: number; reason: string } | null {
  const { title, identity, category, details, detailsText } = evidence;
  const { terms, head, spaces, devices } = target;
  if (isAccessory(title, head) || conflictsWithSpace(evidence, spaces)) return null;

  const physical = terms.includes('physical') || isPhysicalLabTarget(target);
  if (physical && isNonPhysical(evidence)) return null;
  if (['seating', 'chair', 'seat'].includes(head) && spaces.includes('auditorium') &&
      ![identity, category, details].some(tokens => tokens.has('auditorium'))) return null;
  if (devices) {
    const capacities = (title.join(' ') + ' ' + detailsText).matchAll(DEVICE_CAPACITY);
    const supported = [...capacities].some(match => {
      if (Number(match[1]) < devices.minimum) return false;
      const types = words(match[2]);
      return devices.type === 'device' || types.includes(devices.type) ||
        (types.includes('device') && (identity.has(devices.type) || details.has(devices.type)));
    });
    if (!supported) return null;
  }

  const titleMatch = hasTerm(new Set(title), head);
  const competingType = isProductType(head) && title.some(isProductType);
  const named = titleMatch || (!competingType && hasTerm(identity, head));
  const categoryMatch = !competingType && (!mixed || !isProductType(head)) && hasTerm(category, head);
  if (!named && !categoryMatch) return null;

  let score = titleMatch ? 12 : named ? 9 : 4;
  // A named combination product belongs behind a dedicated item of the requested type.
  if (titleMatch && !hasTerm(category, head) && title.some(word =>
    word !== head && isProductType(word) && category.has(word))) score -= 5;
  const detailMatches: string[] = [];
  for (const term of terms) {
    if (term === 'physical') continue;
    if (hasTerm(identity, term)) {
      score += 3;
    } else if (!VIRTUAL_TERMS.has(term) && hasTerm(category, term)) {
      score += 2;
    } else if (!VIRTUAL_TERMS.has(term) && hasTerm(details, term) && !KNOWN_ITEM_TYPES.has(term)) {
      detailMatches.push(term);
      score += 1;
    } else {
      return null;
    }
  }

  if (spaces.some(space => identity.has(space) || category.has(space) || details.has(space))) score += 4;
  const reason = detailMatches.length
    ? `Catalog details list ${detailMatches.join(', ')}.`
    : `Catalog match for ${terms.join(' ')}.`;
  return { score, reason };
}

function termConditions(term: string, allowCategory = true): Prisma.ProductWhereInput[] {
  const variants = (TERM_VARIANTS.get(term) || [term])
    .flatMap(variant => variant.includes(' ') ? [variant, variant.replace(/ /g, '-')] : [variant]);
  return variants.flatMap(variant => {
    const filter = { contains: variant, mode: 'insensitive' } as const;
    const identity = [{ name: filter }, { slug: filter }, { sku: filter }];
    return allowCategory
      ? [...identity, { category: { OR: [{ name: filter }, { slug: filter }] } }]
      : identity;
  });
}

function validCatalogProduct(product: CatalogProduct, site: SearchSite): boolean {
  if (!product || typeof product !== 'object') return false;
  if (!Number.isSafeInteger(product.id) || product.id <= 0) return false;
  if (product.active !== true) return false;
  if (!validProductSlug(product.slug)) return false;
  if (product.price !== 0 && !validPositivePrice(product.price)) return false;
  if (!cleanPlainText(product.name, 160)) return false;
  if (site === 'wondergarten' && product.category?.page !== 'furniture') return false;
  return true;
}

function toRecommendation(product: CatalogProduct, reason: string): CatalogProductRecommendationDto {
  return {
    id: product.id,
    name: cleanPlainText(product.name, 160),
    imageUrl: safeImageUrl(product.imageUrl),
    reason: cleanPlainText(redactPrivateText(reason), 200),
    slug: product.slug,
    price: product.price === 0 ? null : product.price,
  };
}

function proposedProductKeys(proposedUrls: readonly string[]): Set<string> {
  return new Set(proposedUrls.flatMap(url => {
    const match = url.match(/^\/product\/([^/?#]+)\/?(?:[?#]|$)/i);
    return match && validProductSlug(match[1].toLowerCase()) ? [match[1].toLowerCase()] : [];
  }));
}

async function* readCatalogProducts(
  findProducts: FindCatalogProducts,
  conditions: Prisma.ProductWhereInput[],
  site: SearchSite,
): AsyncGenerator<CatalogProduct> {
  let afterId: number | undefined;
  while (true) {
    const products = await findProducts({
      where: {
        active: true,
        ...(site === 'wondergarten' ? { category: { page: 'furniture' } } : {}),
        OR: conditions,
        ...(afterId === undefined ? {} : { id: { gt: afterId } }),
      },
      orderBy: { id: 'asc' },
      take: CANDIDATE_BATCH_SIZE,
      select: catalogProductSelect,
    });
    for (const product of products) {
      if (validCatalogProduct(product, site)) yield product;
    }
    if (products.length < CANDIDATE_BATCH_SIZE) return;
    afterId = products[products.length - 1].id;
  }
}

async function rankCatalogProducts(
  findProducts: FindCatalogProducts,
  targets: SearchTarget[],
  exclusions: string[][],
  shouldSkip: (product: CatalogProduct) => boolean,
  site: SearchSite,
) {
  const ranked: {
    recommendation: CatalogProductRecommendationDto;
    score: number;
    family: string;
    target: SearchTarget;
    evidence: Evidence;
  }[] = [];
  const mixed = new Set(targets.map(target => target.family)).size > 1;
  const conditions = [...new Set(targets.map(target => target.head))].flatMap(head => termConditions(head));
  for await (const product of readCatalogProducts(findProducts, conditions, site)) {
    if (shouldSkip(product)) continue;
    const evidence = makeEvidence(product);
    if (matchesExclusion(evidence, exclusions)) continue;
    const match = targets.flatMap(target => {
      const result = directMatch(evidence, target, mixed);
      return result ? [{ ...result, family: target.family, target }] : [];
    }).sort((left, right) => right.score - left.score)[0];
    if (match) ranked.push({
      recommendation: toRecommendation(product, match.reason),
      score: match.score,
      family: match.family,
      target: match.target,
      evidence,
    });
  }

  ranked.sort((left, right) => right.score - left.score || left.recommendation.id - right.recommendation.id);
  if (!mixed) return ranked;

  // Give each matched request item an initial slot while keeping all pages in one stable order.
  const firstByFamily = new Map<string, typeof ranked[number]>();
  const remaining: typeof ranked = [];
  for (const match of ranked) {
    if (firstByFamily.has(match.family)) remaining.push(match);
    else firstByFamily.set(match.family, match);
  }
  return [...firstByFamily.values(), ...remaining];
}

const ALTERNATIVE_WORK_SURFACES = new Map([['desk', 'table'], ['table', 'desk']]);
type CatalogLookupStage = 'direct' | 'alternative' | 'related';

interface CatalogAlternativeSpec {
  target: SearchTarget;
  kind: 'same-type' | 'work-surface';
  unverified: string[];
}

function isHardAlternativeTerm(target: SearchTarget, term: string): boolean {
  return term === target.head ||
    target.requiredModifiers.includes(term) ||
    isProductType(term) ||
    SPACES.has(term) ||
    SPECIALIZED_SPACES.has(term) ||
    ENVIRONMENTS.includes(term) ||
    VIRTUAL_TERMS.has(term) ||
    term === 'physical';
}

function buildSameTypeAlternative(target: SearchTarget): CatalogAlternativeSpec | null {
  const unverified: string[] = [];
  const terms = target.terms.filter(term => {
    if (isHardAlternativeTerm(target, term)) return true;
    unverified.push(term);
    return false;
  });
  if (unverified.length === 0) return null;
  if (!terms.includes(target.head)) terms.push(target.head);
  return {
    target: { ...target, terms: [...new Set(terms)] },
    kind: 'same-type',
    unverified: [...new Set(unverified)],
  };
}

function buildWorkSurfaceAlternative(target: SearchTarget): CatalogAlternativeSpec | null {
  const head = ALTERNATIVE_WORK_SURFACES.get(target.head);
  if (!head || !target.terms.some(term => term !== target.head)) return null;
  return {
    target: { ...target, head, terms: target.terms.map(term => term === target.head ? head : term) },
    kind: 'work-surface',
    unverified: [],
  };
}

function alternativeTargetKey(target: SearchTarget): string {
  return JSON.stringify([
    target.head,
    [...target.terms].sort(),
    [...target.spaces].sort(),
    target.devices ?? null,
  ]);
}

function isVerifiedAttribute(evidence: Evidence, term: string): boolean {
  return hasTerm(evidence.identity, term) ||
    (!VIRTUAL_TERMS.has(term) && (hasTerm(evidence.category, term) ||
      (!KNOWN_ITEM_TYPES.has(term) && hasTerm(evidence.details, term))));
}

function catalogErrorCode(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error &&
      typeof error.code === 'string' && /^P\d{4}$/.test(error.code)) return error.code;
  return 'CATALOG_LOOKUP_FAILED';
}

export async function recommendCatalogProducts(
  query: string,
  findProducts: FindCatalogProducts,
  proposedUrls: readonly string[] = [],
  options: CatalogSearchOptions = {},
): Promise<ProductRecommendationsDto> {
  const site = options.site ?? 'main';
  const offset = options.offset ?? 0;
  if (!Number.isSafeInteger(offset) || offset < 0) {
    throw new RangeError('Invalid result offset');
  }
  const requestedLimit = options.limit ?? DEFAULT_PAGE_SIZE;
  if (!Number.isSafeInteger(requestedLimit) || requestedLimit < 1) {
    throw new RangeError('Invalid result batch size');
  }
  const limit = Math.min(requestedLimit, MAX_PAGE_SIZE);
  const safeQuery = redactPrivateText(query);
  const { targets, excluded, quantity, capacity, project } = parseCatalogSearchRequest(safeQuery, options.intent);
  const primary = !project && (options.intent?.kind === 'product' || quantity !== null ||
    targets.some(target => isProductType(target.head)) ||
    /\b(?:buy|purchase|order)\b/i.test(safeQuery));
  const response: ProductRecommendationsDto = {
    status: 'ready',
    requestedQuantity: project ? null : quantity,
    requestedCapacity: capacity,
    placement: primary ? 'primary' : 'supporting',
    matches: [],
    related: [],
    totalMatches: 0,
    hasMore: false,
  };

  let candidateCount = 0;
  const countCandidates: FindCatalogProducts = async args => {
    const products = await findProducts(args);
    candidateCount += products.length;
    return products;
  };
  const finish = (errorStage: CatalogLookupStage | null = null, error?: unknown) => {
    if (options.diagnostics || errorStage) {
      const log = errorStage ? console.warn : console.info;
      log('[SolutionsFinder] Catalog retrieval', {
        ...options.diagnostics,
        candidateCount,
        directMatchCount: response.status === 'ready' ? response.totalMatches : null,
        relatedMatchCount: response.related.length,
        offset,
        errorStage,
        errorCode: errorStage ? catalogErrorCode(error) : null,
      });
    }
    return response;
  };
  if (!targets.length) return finish();

  const alreadyProposed = proposedProductKeys(options.includeProposedProductsWhenPrimary && !project ? [] : proposedUrls);
  const shouldSkip = (product: CatalogProduct) => PLACEHOLDER_NAME.test(product.name.trim()) ||
    alreadyProposed.has(String(product.id)) || alreadyProposed.has(product.slug.toLowerCase());

  let ranked: Awaited<ReturnType<typeof rankCatalogProducts>>;
  try {
    ranked = await rankCatalogProducts(countCandidates, targets, excluded, shouldSkip, site);
  } catch (error) {
    response.status = 'unavailable';
    finish('direct', error);
    if (options.throwOnLookupError) throw error;
    return response;
  }
  response.matches = ranked.slice(offset, offset + limit).map(({ recommendation }) => recommendation);
  response.totalMatches = ranked.length;
  response.hasMore = offset + response.matches.length < ranked.length;
  if (ranked.length && !project) response.placement = 'primary';
  if (offset > 0 || targets.some(target => [...target.terms, ...target.spaces].some(term => VIRTUAL_TERMS.has(term)))) return finish();

  if (!ranked.length) {
    const alternatives: CatalogAlternativeSpec[] = [];
    const byKey = new Map<string, CatalogAlternativeSpec>();
    const addAlternative = (spec: CatalogAlternativeSpec | null) => {
      if (!spec) return;
      const key = `${spec.kind}:${alternativeTargetKey(spec.target)}`;
      const existing = byKey.get(key);
      if (existing) {
        existing.unverified = [...new Set([...existing.unverified, ...spec.unverified])];
        return;
      }
      byKey.set(key, spec);
      alternatives.push(spec);
    };
    for (const target of targets) addAlternative(buildSameTypeAlternative(target));
    for (const target of targets) addAlternative(buildWorkSurfaceAlternative(target));
    if (!alternatives.length) return finish();

    try {
      const rankedAlternatives = await rankCatalogProducts(
        findProducts,
        alternatives.map(alternative => alternative.target),
        excluded,
        shouldSkip,
        site,
      );
      const specByTarget = new Map(alternatives.map(alternative => [alternative.target, alternative] as const));
      const seenRelated = new Set(ranked.map(({ recommendation }) => recommendation.id));
      const ordered = rankedAlternatives.map(match => {
        const spec = specByTarget.get(match.target)!;
        const unverified = spec.unverified.filter(term => !isVerifiedAttribute(match.evidence, term));
        const verifiedCount = spec.unverified.length - unverified.length;
        const reason = spec.kind === 'work-surface'
          ? 'Alternative work surface.'
          : unverified.length
            ? `Same-type alternative; ${unverified.join(', ')} not confirmed in catalog details.`
            : 'Same-type alternative.';
        return {
          recommendation: {
            ...match.recommendation,
            reason: cleanPlainText(redactPrivateText(`${reason} ${match.recommendation.reason}`), 200),
          },
          score: match.score,
          verifiedCount,
          priority: spec.kind === 'same-type' ? 0 : 1,
          id: match.recommendation.id,
        };
      }).sort((left, right) => right.verifiedCount - left.verifiedCount ||
        right.score - left.score || left.priority - right.priority || left.id - right.id);

      for (const match of ordered) {
        if (seenRelated.has(match.id)) continue;
        seenRelated.add(match.id);
        response.related.push(match.recommendation);
        if (response.related.length >= MAX_RELATED) break;
      }
    } catch (error) {
      return finish('alternative', error);
    }
    return finish();
  }

  const rules = COMPLEMENTS.filter(rule => targets.some(target =>
    rule.request.every(term => target.terms.includes(term) || target.spaces.includes(term))));
  const physicalLab = targets.some(isPhysicalLabTarget);
  if (!rules.length) return finish();

  const directIds = new Set(ranked.map(({ recommendation }) => recommendation.id));
  const spaces = [...new Set(targets.flatMap(target => [
    ...target.spaces, ...target.terms.filter(term => SPACES.has(term) || ENVIRONMENTS.includes(term)),
  ]))];
  const relatedHeads = [...new Set(rules.flatMap(rule => rule.targets.map(group => group[group.length - 1])))];
  try {
    const candidates: { product: CatalogProduct; title: string[]; name: Set<string> }[] = [];
    const conditions = relatedHeads.flatMap(head => termConditions(head, false));
    for await (const product of readCatalogProducts(findProducts, conditions, site)) {
      if (directIds.has(product.id) || shouldSkip(product)) continue;
      const evidence = makeEvidence(product);
      if (matchesExclusion(evidence, excluded) || conflictsWithSpace(evidence, spaces) ||
          (physicalLab && isNonPhysical(evidence))) continue;
      candidates.push({ product, title: evidence.title, name: new Set(evidence.title) });
    }
    const relatedIds = new Set<number>();
    for (const rule of rules) {
      for (const group of rule.targets) {
        const match = candidates.find(({ product, title, name }) =>
          !relatedIds.has(product.id) && group.every(term => hasTerm(name, term)) &&
          !isAccessory(title, group[group.length - 1])
        );
        if (!match) continue;
        relatedIds.add(match.product.id);
        response.related.push(toRecommendation(match.product, rule.reason));
        if (response.related.length >= MAX_RELATED) return finish();
      }
    }
  } catch (error) {
    return finish('related', error);
  }
  return finish();
}
