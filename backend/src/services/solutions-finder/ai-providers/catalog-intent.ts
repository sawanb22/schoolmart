import type { CatalogSearchIntent } from '../catalog-recommendations.service';

const MAX_PHRASES = 12;
const MAX_PHRASE_LENGTH = 160;
const ROOM_PREFIX = /^(auditorium|cafeteria|classroom|hostel|kindergarten|library|nursery|office|playgroup|preschool|toddler|workshop)\s+(.+)$/i;

function cleanPhrase(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const phrase = value.trim().replace(/\s+/g, ' ');
  return phrase && phrase.length <= MAX_PHRASE_LENGTH ? phrase : undefined;
}

function cleanPhrases(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const phrases: string[] = [];
  const seen = new Set<string>();
  for (const valuePart of value) {
    const phrase = cleanPhrase(valuePart);
    if (!phrase || seen.has(phrase.toLowerCase())) continue;
    seen.add(phrase.toLowerCase());
    phrases.push(phrase);
    if (phrases.length === MAX_PHRASES) break;
  }
  return phrases;
}

function positiveInteger(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0 ? value : undefined;
}

export function validateCatalogIntent(value: unknown): CatalogSearchIntent | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const raw = value as Record<string, unknown>;
  const items = cleanPhrases(raw.items).map(item => item.replace(/\bseatings\b/gi, 'seating'));
  if (items.length === 0) return undefined;

  let setting = cleanPhrase(raw.setting);
  const room = items.length === 1 ? items[0].match(ROOM_PREFIX) : null;
  if (room && (!setting || setting.toLowerCase().split(/\W+/).includes(room[1].toLowerCase()))) {
    setting ??= room[1];
    items[0] = room[2];
  }
  const quantity = positiveInteger(raw.quantity);
  const capacity = positiveInteger(raw.capacity);
  const exclusions = cleanPhrases(raw.exclusions);
  const attributes = cleanPhrases(raw.attributes).filter(phrase => phrase.toLowerCase() !== setting?.toLowerCase());
  const kind = raw.kind === 'product' || raw.kind === 'project' ? raw.kind : undefined;
  return {
    items,
    ...(setting ? { setting } : {}),
    ...(quantity ? { quantity } : {}),
    ...(capacity ? { capacity } : {}),
    ...(exclusions.length > 0 ? { exclusions } : {}),
    ...(attributes.length > 0 ? { attributes } : {}),
    ...(kind ? { kind } : {}),
  };
}

export function mergeCatalogIntent(
  model: CatalogSearchIntent | undefined,
  local: CatalogSearchIntent | undefined,
): CatalogSearchIntent | undefined {
  if (!model || !local) return model ?? local;
  const items = model.items.flatMap(item => extractLocalCatalogIntent(item)?.items ?? [item]);
  return validateCatalogIntent({
    ...model,
    items,
    setting: local.setting ?? model.setting,
    quantity: local.quantity ?? (model.quantity === local.capacity ? undefined : model.quantity),
    capacity: local.capacity ?? (model.capacity === local.quantity ? undefined : model.capacity),
    kind: local.kind ?? model.kind,
    exclusions: [...(local.exclusions ?? []), ...(model.exclusions ?? [])],
  });
}

const REQUEST_PREFIXES = [
  /^(?:hi|hello|hey|please|kindly)[,:]?\s+/i,
  /^(?:(?:can|could|would|will) (?:i|we|you)|do you have|is there|are there)\s+/i,
  /^(?:what|which)(?: (?:options|products|items|choices))? (?:do you have|are available)(?: for)?\s+/i,
  /^(?:what are the options for|what kind of|what types of)\s+/i,
  /^(?:show|give|tell|help)\s+(?:us|me)(?:\s+(?:find|source|get|about|with))?\s+/i,
  /^(?:i|we)(?:'m|'re|'d| am| are| would)?\s+(?:need|want|require|like|look(?:ing)? for|(?:hoping|trying) to|interested in|would like)\s+(?:to\s+)?/i,
  /^(?:looking for|looking to|need|want|require|recommend|provide|suggest|supply|find|source|see|view)\s+/i,
];
const PRODUCT_LEAD = /^(?:to\s+)?(?:buy|order|purchase|procure)\s+/i;
const PROJECT_LEAD = /^(?:to\s+)?(?:build|construct|design|renovate|retrofit|upgrade|set(?:ting)?\s*up|establish|develop)(?:\s+(?:of|a|an))?\s+/i;
const PROJECT_TRAILER = /\s+(?:setup|installation|renovation|design|build|construction)$/i;
export const FACILITY_END = /\b(?:auditoriums?|campus(?:es)?|centres?|centers?|classrooms?|courts?|facilit(?:y|ies)|grounds?|halls?|labs?|laborator(?:y|ies)|librar(?:y|ies)|makerspaces?|nurser(?:y|ies)|pools?|stadiums?|studios?|workshops?)$/i;
const NEGATION = /\b(?:(?:do not|don't)\s+(?:need|want|require|include)|not\s+(?:looking for|interested in)|instead of|rather than|anything but|excluding|exclude|except(?: for)?|avoid|without|no|not(?! only\b))\s+/i;
const ITEM_NUMBER = /^(?:(?:qty|quantity)\s*[:=]?\s*|(?:about|around|roughly|approximately|at least)\s+)?(\d+(?:,\d{3})*)\s+(?:x\s+)?(?!students?\b|pupils?\b|people\b|children\b|kids?\b|users?\b|seaters?\b|met(?:er|re)s?\b|acres?\b|sq\b|cm\b|mm\b|inch(?:es)?\b|kg\b|percent\b|to\b)(?=[a-z]|\d+\s*[- ]\s*(?:inch(?:es)?|cm|mm)\b)/i;
const CAPACITY_NUMBER = /\b(\d+(?:,\d{3})*)(?:\s*-\s*seats?\b|(?:\s*-\s*|\s+)(?:students?|pupils?|people|children|kids?|users?|seaters?|persons?)\b)/i;
const CONTEXT_LEAD = /\s+\b(?:for|in|at|inside|during)\s+(?!(?:about\s+|around\s+)?\d)/i;
const FRONTED_CONTEXT = /^(?:for|in|at|inside|during)\s+(.+?)(?=\s+(?:i|we)(?:'re|'m|'d| are| am)?\s+(?:need|want|require|like|looking for)\b|$)/i;
const EMPTY_REQUEST = /^(?:i|we|you|it|that|this|hi|hello|hey|please|kindly|thanks|thank you)$/i;
const INDEFINITE_PLACE = '(?:somewhere|something|(?:a|the) (?:place|space|area|way))';

function stripRequestPrefix(phrase: string): string {
  let current = phrase.trim().replace(/^(?:but|and)\s+/i, '');
  let prefix = REQUEST_PREFIXES.find(pattern => pattern.test(current));
  while (prefix) {
    current = current.replace(prefix, '');
    prefix = REQUEST_PREFIXES.find(pattern => pattern.test(current));
  }
  return current
    .replace(/\s+(?:please|thanks(?: in advance)?|thank you|if possible|would be (?:great|ideal))$/i, '')
    .trim();
}

function stripDeterminer(phrase: string): string {
  return phrase.trim().replace(/^(?:a|an|the|some|our|my|your)\s+/i, '');
}

function expressRequestedFunction(phrase: string): string {
  const storage = new RegExp('^' + INDEFINITE_PLACE + ' to (?:store|organise|organize) (.+)$', 'i').exec(phrase);
  if (storage) return stripDeterminer(storage[1]).replace(/^books$/i, 'book') + ' storage';
  const seating = new RegExp('^' + INDEFINITE_PLACE + '(?: for (?:\\d+(?:,\\d{3})* )?(?:students?|pupils?|people|children|kids?|users?|staff|teachers?))? to sit(?: on)?$', 'i');
  return seating.test(phrase) ? 'seating' : phrase;
}

function readSetting(phrase: string): string {
  const setting = stripDeterminer(phrase);
  if (/^(?:one|two|three|four|five|\d+)\s+(?:batches?|groups?|sessions?)\b/i.test(setting)) return '';
  return /^(?:class|lessons?)$/i.test(setting) ? 'classroom' : setting;
}

function readCount(digits: string | undefined): number | undefined {
  return digits ? positiveInteger(Number(digits.replace(/,/g, ''))) : undefined;
}

export function extractLocalCatalogIntent(queryText: string): CatalogSearchIntent | undefined {
  const query = (queryText || '').replace(/[\u2018\u2019]/g, "'").replace(/[^\S\n]+/g, ' ').trim();
  const items: string[] = [];
  const exclusions: string[] = [];
  const settings: string[] = [];
  const quantities: (number | undefined)[] = [];
  let capacity: number | undefined;
  let kind: CatalogSearchIntent['kind'];

  for (const clause of query.split(/[!?;\n]+|(?<!\d)\.(?!\d)|(?<!\d),|,(?!\d)|\bbut\b(?!\s*(?:also|not only)\b)/i)) {
    const [positive, ...negative] = stripRequestPrefix(clause).split(NEGATION);
    exclusions.push(...negative.flatMap(value => value.split(/\band\b|\bor\b|\+/i).map(stripDeterminer)));
    const text = stripRequestPrefix(positive);
    const frontedContext = text.match(FRONTED_CONTEXT);
    if (frontedContext) settings.push(readSetting(frontedContext[1]));
    const request = frontedContext ? stripRequestPrefix(text.slice(frontedContext[0].length)) : text;
    if (!request || EMPTY_REQUEST.test(request)) continue;
    capacity ??= readCount(request.match(CAPACITY_NUMBER)?.[1]);
    const productRequest = PRODUCT_LEAD.test(request);
    if (PROJECT_LEAD.test(request)) kind = 'project';
    if (productRequest) kind ??= 'product';
    const subject = request.replace(PRODUCT_LEAD, '').replace(PROJECT_LEAD, '').replace(/^not only\s+/i, '');

    for (const part of subject.split(/\s+(?:and|or|but also)\s+|\s*\+\s*/i)) {
      const context = part.search(CONTEXT_LEAD);
      const itemText = (context >= 0 ? part.slice(0, context) : part).trim();
      if (context >= 0) settings.push(readSetting(part.slice(context).replace(CONTEXT_LEAD, '')));
      const leading = itemText.match(ITEM_NUMBER);
      const itemPhrase = stripDeterminer(expressRequestedFunction(itemText.slice(leading?.[0].length || 0)))
        .replace(/\bseatings\b/gi, 'seating')
        .replace(CAPACITY_NUMBER, '')
        .replace(/\s+for\s*(?:about|around)?\s*$/i, '')
        .replace(/\s{2,}/g, ' ')
        .trim();
      if (!itemPhrase) continue;
      const itemWithoutProjectTrailer = itemPhrase.replace(PROJECT_TRAILER, '');
      const facility = FACILITY_END.test(itemWithoutProjectTrailer.split(/\s+with\s+/i)[0]);
      items.push(facility && !productRequest ? itemWithoutProjectTrailer : itemPhrase);
      quantities.push(readCount(leading?.[1]));
      if (facility && !productRequest) kind = 'project';
    }
  }

  const uniqueSettings = cleanPhrases(settings);
  return validateCatalogIntent({
    items,
    setting: uniqueSettings.length === 1 ? uniqueSettings[0] : undefined,
    quantity: items.length === 1 && kind !== 'project' ? quantities[0] : undefined,
    capacity,
    exclusions,
    kind,
  });
}
