import { extractLocalCatalogIntent } from './ai-providers/catalog-intent';
import { cleanPlainText, redactPrivateText } from './privacy';
import type { FinderQuery, SearchSite } from './types/solutions-search.types';

export interface FinderConversationState {
  items: string[];
  setting: string;
  quantity?: number;
  capacity?: number;
  attributes: string[];
  exclusions: string[];
  kind?: 'product' | 'project';
}

export interface ResolvedFinderConversation {
  effectiveQuery: string;
  clarification?: string;
  state: FinderConversationState;
}

const ATTRIBUTE_WORDS = new Set([
  'wooden', 'wood', 'timber', 'birch', 'beech', 'beechwood', 'plywood', 'bamboo', 'plastic', 'metal',
  'steel', 'aluminium', 'aluminum', 'iron', 'glass', 'fabric', 'foam', 'leather', 'upholstered', 'padded',
  'cushioned', 'laminated', 'adjustable', 'stackable', 'foldable', 'portable', 'mobile', 'rolling',
  'wheeled', 'ergonomic', 'large', 'small', 'medium', 'big', 'compact', 'round', 'rectangular', 'square',
  'oval', 'tall', 'short', 'heavy', 'light', 'soft', 'hard', 'blue', 'green', 'red', 'yellow', 'white',
  'black', 'grey', 'gray', 'brown', 'natural', 'colorful', 'waterproof', 'kids', 'child', 'children',
  'toddler', 'toddlers',
]);
const FILLER_WORDS = new Set([
  'only', 'just', 'please', 'that', 'it', 'this', 'them', 'these', 'those', 'ones', 'one', 'also', 'too',
  'as', 'well', 'and', 'the', 'a', 'an', 'some', 'more', 'fewer', 'less', 'to', 'at', 'for', 'with',
  'in', 'on', 'of', 'instead', 'actually', 'now', 'kindly', 'all', 'options', 'ones',
]);
const CHANGE_PREFIX = /^(?:please\s+|kindly\s+)?(?:make|change|set|update|turn|switch|bump|increase|reduce|lower|raise|use)\b\s*/i;
const ADDITIVE_PREFIX = /^(?:also|and|add|plus|\+)\s+/i;
const REFINEMENT_LEAD = /^(?:actually|instead|now|just)[,\s]+/i;
const RESET_MESSAGE = /^(?:start over|start again|reset|reset search|clear search)$/i;
const CAPACITY_PHRASE = /\b(?:for\s+)?(\d{1,5})\s*(?:students?|pupils?|people|persons?|children|kids?|users?|seaters?)\b/i;
const EXCLUSION_PHRASE = /\b(?:without|excluding|exclude|except(?:\s+for)?|avoid|no|not|instead\s+of|rather\s+than|anything\s+but)\s+([^,;.!?]+)/gi;

function extractExclusionPhrases(text: string): string[] {
  const phrases: string[] = [];
  let match: RegExpExecArray | null;
  EXCLUSION_PHRASE.lastIndex = 0;
  while ((match = EXCLUSION_PHRASE.exec(text)) !== null) {
    const segment = match[1].trim();
    if (!segment || /^only\b/i.test(segment)) continue;
    phrases.push(segment);
  }
  return phrases;
}

function unique(values: readonly string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of values) {
    const clean = value.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(clean);
  }
  return result;
}

function tokens(value: string): string[] {
  return (value.toLowerCase().match(/[a-z0-9]+/g) || []);
}

function mergeItemPhrases(existing: readonly string[], added: readonly string[]): string[] {
  return unique([...existing, ...added]);
}

function extractSettingFallback(working: string): string {
  const match = working.match(/(?:^|\s)(?:for|in|at)\s+([^,;]+)$/i);
  if (!match) return '';
  const value = match[1]
    .replace(/\b(?:please|thanks|thank you)\b/gi, '')
    .replace(/^(?:a|an|the)\s+/i, '')
    .trim();
  if (!value || value.length > 80 || /^\d/.test(value)) return '';
  if (/^(?:that|it|this|them|these|those)\b/i.test(value)) return '';
  if (/\b(?:what|which|how)\b/i.test(value)) return '';
  return value.toLowerCase();
}

interface MessageAnalysis {
  items: string[];
  setting: string;
  quantity?: number;
  capacity?: number;
  attributes: string[];
  exclusions: string[];
  kind?: 'product' | 'project';
  additive: boolean;
  change: boolean;
  ambiguousNumbers?: [number, number, string];
}

function analyzeMessage(rawMessage: string): MessageAnalysis {
  const message = redactPrivateText(rawMessage).replace(/[\u2018\u2019]/g, "'");
  let working = message.trim();
  const change = CHANGE_PREFIX.test(working);
  let additive = false;

  const originalIntent = extractLocalCatalogIntent(working);
  let setting = originalIntent?.setting || '';
  let quantity: number | undefined = originalIntent?.quantity;
  let capacity: number | undefined = originalIntent?.capacity;
  const exclusions: string[] = [...(originalIntent?.exclusions ?? []), ...extractExclusionPhrases(working)];
  let kind = originalIntent?.kind;

  let changedNumber: number | undefined;
  if (change) {
    working = working.replace(CHANGE_PREFIX, '').replace(/^(?:that|it|this|them|these|those)\b\s*/i, '');
    working = working.replace(/^(?:to|at)\s+/i, '');
    const numbers = [...working.matchAll(/(?<![a-z0-9])(\d{1,5})(?![a-z0-9])/gi)]
      .map(match => ({ value: Number(match[1]), index: match.index ?? 0, text: match[0] }));
    if (numbers.length > 0) {
      const chosen = numbers[numbers.length - 1];
      if (chosen.value > 0 && chosen.value < 100000) {
        const before = working.slice(0, chosen.index);
        const after = working.slice(chosen.index + chosen.text.length);
        const capacityWindow = `${working.slice(Math.max(0, chosen.index - 8), chosen.index + chosen.text.length + 12)}`;
        if (CAPACITY_PHRASE.test(capacityWindow)) {
          capacity = chosen.value;
          working = `${before} ${after}`.replace(/\s+/g, ' ');
        } else {
          changedNumber = chosen.value;
          quantity = chosen.value;
          working = `${before} ${after}`.replace(/\s+/g, ' ');
        }
      }
    }
  } else {
    while (ADDITIVE_PREFIX.test(working)) {
      additive = true;
      working = working.replace(ADDITIVE_PREFIX, '').trim();
    }
    working = working.replace(REFINEMENT_LEAD, '').trim();
  }

  working = working
    .replace(/\s*\b(?:as well|too)\s*$/i, '')
    .replace(/^\s*(?:please|kindly)\s+/i, '')
    .trim();

  const ambiguousMatch = message.match(/\b(\d{1,4})\s+or\s+(\d{1,4})\b(?:\s+([a-z][a-z ]{0,40}))?/i);
  let ambiguousNumbers: [number, number, string] | undefined;
  if (ambiguousMatch) {
    const first = Number(ambiguousMatch[1]);
    const second = Number(ambiguousMatch[2]);
    const suffix = (ambiguousMatch[3] || '').trim().replace(/[.,;].*$/, '');
    if (first !== second && first > 0 && second > 0 &&
        !/^(?:students?|pupils?|people|persons?|children|kids?|users?|seaters?)$/i.test(suffix.split(/\s+/)[0] || '')) {
      ambiguousNumbers = [first, second, suffix];
    }
  }

  const capacityMatch = working.match(CAPACITY_PHRASE);
  if (capacityMatch) {
    const parsed = Number(capacityMatch[1]);
    if (Number.isSafeInteger(parsed) && parsed > 0) capacity = parsed;
    working = working.replace(/\bfor\s+\d{1,5}\s*(?:students?|pupils?|people|persons?|children|kids?|users?|seaters?)\b/i, ' ')
      .replace(CAPACITY_PHRASE, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  if (!change) {
    const leading = working.match(/^(?:(?:qty|quantity)\s*[:=]?\s*)?(\d{1,5})\s*(?:x\s+)?(?=[a-z,;]|$)/i);
    if (leading) {
      const parsed = Number(leading[1]);
      if (Number.isSafeInteger(parsed) && parsed > 0) quantity = parsed;
      working = working.slice(leading[0].length).replace(/^[,;\s]+/, '').trim();
    }
  } else if (changedNumber === undefined) {
    const leading = working.match(/^\s*[,;\s]*(\d{1,5})(?=\s*,|\s*;|\s*$|\s+[a-z])/i);
    if (leading) {
      const parsed = Number(leading[1]);
      if (Number.isSafeInteger(parsed) && parsed > 0) quantity = parsed;
      working = working.slice(leading[0].length).replace(/^[,;\s]+/, '').trim();
    }
  }

  if (quantity === undefined && !capacityMatch) {
    const bareNumber = working.match(/^\s*(?:for|qty|quantity)?\s*[:=]?\s*(\d{1,5})\s*$/i);
    if (bareNumber) {
      const parsed = Number(bareNumber[1]);
      if (Number.isSafeInteger(parsed) && parsed > 0) quantity = parsed;
      working = '';
    }
  }

  working = working.replace(/\s+/g, ' ').trim();
  const intent = extractLocalCatalogIntent(working);
  if (intent?.setting) setting = intent.setting;
  if (!setting) setting = extractSettingFallback(working);
  setting = cleanPlainText(setting, 80).toLowerCase();
  if (intent?.quantity !== undefined) quantity = intent.quantity;
  if (intent?.capacity !== undefined) capacity = intent.capacity;
  if (intent?.exclusions) {
    exclusions.push(...intent.exclusions);
  }
  exclusions.push(...extractExclusionPhrases(working));
  if (intent?.kind) kind = intent.kind;
  if (!kind && (CAPACITY_PHRASE.test(message) || /\bfor\s+\d{1,5}\s*(?:students?|pupils?|people|children|kids?)\b/i.test(message))) {
    kind = undefined;
  }

  const rawItems = intent?.items ?? [];
  const itemPhrases: string[] = [];
  const attributes: string[] = [];
  for (const rawItem of rawItems) {
    const cleanedTokens = tokens(rawItem).filter(token => !FILLER_WORDS.has(token) && !/^\d+$/.test(token));
    if (cleanedTokens.length === 0) continue;
    if (cleanedTokens.every(token => ATTRIBUTE_WORDS.has(token))) {
      attributes.push(...cleanedTokens);
      continue;
    }
    const originalTokens = tokens(rawItem)
      .filter(token => !FILLER_WORDS.has(token) || token === 'with' || token === 'and')
      .filter(token => !/^\d+$/.test(token));
    const phrase = originalTokens.length > 0 ? originalTokens : cleanedTokens;
    const phraseText = phrase.join(' ');
    if (phraseText) itemPhrases.push(phraseText);
  }

  // A bare "wooden only" or "wooden" phrase is an attribute refinement, not a product noun.
  if (itemPhrases.length === 0 && attributes.length === 0) {
    const leftover = tokens(working).filter(token => !FILLER_WORDS.has(token) && !/^\d+$/.test(token));
    if (leftover.length > 0 && leftover.every(token => ATTRIBUTE_WORDS.has(token))) {
      attributes.push(...leftover);
    }
  }

  const cleanedExclusions = exclusions
    .flatMap(exclusion => exclusion.split(/\band\b|\bor\b|\+/i))
    .map(exclusion => exclusion.trim().toLowerCase())
    .filter(exclusion => exclusion.length > 0 && exclusion.length <= 60);

  return {
    items: unique(itemPhrases),
    setting,
    quantity,
    capacity,
    attributes: unique(attributes),
    exclusions: unique(cleanedExclusions),
    kind,
    additive,
    change,
    ambiguousNumbers,
  };
}

function composeQuery(state: FinderConversationState): string {
  const parts: string[] = [];
  if (state.kind === 'project') parts.push('setup');
  if (state.quantity) parts.push(String(state.quantity));
  const itemText = state.items.join(' and ');
  const itemTokens = tokens(itemText);
  const attributeTokens = state.attributes.filter(attr =>
    !itemTokens.includes(attr.toLowerCase()),
  );
  const subject = [attributeTokens.join(' '), itemText].filter(Boolean).join(' ').trim();
  if (subject) parts.push(subject);
  if (state.capacity) parts.push(`for ${state.capacity} students`);
  if (state.setting) parts.push(`for ${state.setting}`);
  if (state.exclusions.length > 0) parts.push(`without ${state.exclusions.join(' and ')}`);
  return parts.join(' ').replace(/\s+/g, ' ').trim().slice(0, 1000);
}

function emptyState(): FinderConversationState {
  return { items: [], setting: '', attributes: [], exclusions: [] };
}

function clarificationFor(state: FinderConversationState): string | undefined {
  if (state.items.length > 0) return undefined;
  if (state.quantity) {
    if (state.setting) return `What would you like ${state.quantity} of for ${state.setting}?`;
    return `What would you like ${state.quantity} of?`;
  }
  if (state.capacity) {
    return state.setting
      ? `What product or space do you need for ${state.capacity} people in the ${state.setting}?`
      : `What product or space do you need for ${state.capacity} people?`;
  }
  if (state.attributes.length > 0) {
    return `Which product or space should be ${state.attributes.join(' ')}?`;
  }
  if (state.setting) return `What product or space do you need for the ${state.setting}?`;
  return 'What product or space are you looking for?';
}

export function resolveFinderConversation(input: FinderQuery): ResolvedFinderConversation {
  const state = emptyState();
  let clarification: string | undefined;
  const messages = [...(input.previousQueries ?? []), input.query].filter(message => message.trim().length > 0);
  const hintOnly = messages.length === 0 && Boolean(input.institution || input.category || input.subcategory);

  for (const message of messages) {
    const clean = redactPrivateText(message);
    if (!clean || RESET_MESSAGE.test(clean)) {
      state.items = [];
      state.setting = '';
      state.quantity = undefined;
      state.capacity = undefined;
      state.attributes = [];
      state.exclusions = [];
      state.kind = undefined;
      clarification = undefined;
      continue;
    }
    const analysis = analyzeMessage(clean);
    if (analysis.ambiguousNumbers) {
      const [first, second, suffix] = analysis.ambiguousNumbers;
      clarification = `Should I use ${first} or ${second}${suffix ? ` ${suffix}` : ''}?`;
      continue;
    }
    clarification = undefined;

    if (analysis.items.length > 0) {
      if (analysis.additive && !analysis.change && state.items.length > 0) {
        state.items = mergeItemPhrases(state.items, analysis.items);
      } else {
        state.items = analysis.items;
      }
    }
    if (analysis.setting) state.setting = analysis.setting.toLowerCase();
    if (analysis.quantity !== undefined) state.quantity = analysis.quantity;
    if (analysis.capacity !== undefined) state.capacity = analysis.capacity;
    if (analysis.exclusions.length > 0) {
      state.exclusions = unique([...state.exclusions, ...analysis.exclusions]);
      const excludedTokens = new Set(analysis.exclusions.flatMap(exclusion => tokens(exclusion)));
      state.attributes = state.attributes.filter(attribute => !excludedTokens.has(attribute.toLowerCase()));
      state.items = state.items
        .map(item => tokens(item).filter(token => !excludedTokens.has(token)).join(' '))
        .filter(Boolean);
    }
    if (analysis.attributes.length > 0) {
      state.attributes = analysis.additive && !analysis.change
        ? unique([...state.attributes, ...analysis.attributes])
        : unique(analysis.attributes);
    }
    if (analysis.kind) state.kind = analysis.kind;
  }

  if (!clarification && !hintOnly && state.items.length === 0) {
    clarification = clarificationFor(state);
  }

  return {
    effectiveQuery: composeQuery(state),
    ...(clarification ? { clarification } : {}),
    state,
  };
}

export function buildFinderFollowUps(
  resolved: ResolvedFinderConversation,
  site: SearchSite,
): string[] {
  const state = resolved.state;
  if (resolved.clarification) {
    if (state.quantity) {
      return [`${state.quantity} chairs`, `${state.quantity} tables`];
    }
    if (state.setting) {
      return [`chairs for ${state.setting}`, `tables for ${state.setting}`];
    }
    return site === 'wondergarten' ? ['nursery chairs', 'classroom tables'] : ['classroom chairs', 'tables'];
  }
  const suggestions: string[] = [];
  if (state.quantity) {
    const next = state.quantity < 30 ? 30 : state.quantity + 10;
    suggestions.push(`make that ${next}`);
  }
  const queryWords = tokens([
    ...state.items,
    ...state.attributes,
    ...state.exclusions,
  ].join(' '));
  if (!queryWords.some(word => word.startsWith('wood') || word === 'timber' || word === 'birch' || word === 'beech')) {
    suggestions.push('wooden only');
  }
  const hasSeating = queryWords.some(word => ['chair', 'chairs', 'seating', 'seat', 'bench', 'stool'].includes(word));
  const hasSurface = queryWords.some(word => ['table', 'tables', 'desk', 'desks'].includes(word));
  if (hasSeating && !hasSurface) suggestions.push('add tables');
  if (hasSurface && !hasSeating) suggestions.push('add chairs');
  if (!state.setting) {
    suggestions.push(site === 'wondergarten' ? 'for nursery' : 'for classroom');
  }
  return unique(suggestions).slice(0, 4);
}
