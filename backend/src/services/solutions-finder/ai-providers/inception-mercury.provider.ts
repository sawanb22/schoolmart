import {
  IAIProvider,
  AIIntentRequest,
  AIIntentResult,
  AIDiscoveryRequest,
  AIDiscoveryResult,
  AIExtractCardsRequest,
  AIExtractedCardsResult,
  ExtractedCardItem,
  DynamicTaxonomyHint,
} from './ai-provider.interface';
import { validateCatalogIntent } from './catalog-intent';
import { cleanPlainText, redactPrivateText } from '../privacy';

export function parseLLMJson<T = any>(rawContent: string): T {
  let cleaned = (rawContent || '').trim();

  // Strip leading code fence ```json or ```
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '');
  // Strip trailing code fence ```
  cleaned = cleaned.replace(/\s*```$/i, '').trim();

  // Extract JSON payload bounded by outermost braces
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }

  return JSON.parse(cleaned) as T;
}

function parseMercuryCompletion<T>(payload: unknown): T {
  const response = payload as { choices?: { finish_reason?: string; message?: { content?: unknown } }[] } | null;
  const choice = response?.choices?.[0];
  if (choice?.finish_reason === 'length') {
    throw new Error('Inception completion reached its output token limit');
  }
  const content = choice?.message?.content;
  if (typeof content !== 'string' || !content.trim()) {
    throw new Error('Inception completion returned empty content');
  }
  try {
    return parseLLMJson<T>(content);
  } catch {
    throw new Error('Inception completion returned invalid JSON');
  }
}

const CATEGORY_LABEL_MAP: Record<string, string> = {
  'campus-design': 'Campus Design & Architecture',
  'furniture': 'Furniture & Interiors',
  'sports-infra': 'Sports Infrastructure',
  'ai-tech': 'AI & Technology Infrastructure',
  'labs': 'Science & Healthcare Labs',
  'libraries': 'Library & Learning Resources',
  'additional-infra': 'Student Life & Campus Amenities',
  'strategic-services': 'Strategic Campus Services',
  'automation': 'Campus Management & Automation',
  'turnkey-projects': 'Turnkey Academic Projects',
  'renovation': 'Renovation & Modernisation',
  'hr-placements': 'Strategic Campus Services',
  'innovation': 'Turnkey Academic Projects',
};

const INSTITUTION_LABEL_MAP: Record<string, string> = {
  'all': 'All Educational Institutions',
  'universities': 'Universities (State & Private)',
  'engineering': 'Engineering & Technical Colleges',
  'degree': 'Degree & Management Colleges',
  'vocational': 'Vocational & Polytechnic Institutes',
  'skill': 'Skill Development Centers',
  'schools': 'K-12 & International Schools',
  'medical': 'Medical & Healthcare Colleges',
};

function buildDynamicTaxonomyMaps(taxonomy?: DynamicTaxonomyHint | null) {
  const categories: Record<string, string> = { ...CATEGORY_LABEL_MAP };
  const institutions: Record<string, string> = { ...INSTITUTION_LABEL_MAP };
  if (taxonomy?.categories) {
    for (const c of taxonomy.categories) {
      if (typeof c?.id === 'string' && c.id.trim() && typeof c.label === 'string' && c.label.trim()) {
        categories[c.id.trim().toLowerCase()] = cleanPlainText(c.label, 120);
      }
    }
  }
  if (taxonomy?.institutions) {
    for (const i of taxonomy.institutions) {
      if (typeof i?.id === 'string' && i.id.trim() && typeof i.label === 'string' && i.label.trim()) {
        institutions[i.id.trim().toLowerCase()] = cleanPlainText(i.label, 120);
      }
    }
  }
  return { categories, institutions };
}

function resolveDynamicHints(
  request: { categoryHint?: string | null; institutionHint?: string | null },
  dynCats: Record<string, string>,
  dynInsts: Record<string, string>,
  parsedCategory?: unknown,
  parsedInstitution?: unknown,
) {
  const parsedCat = typeof parsedCategory === 'string' ? parsedCategory.trim().toLowerCase() : '';
  if (!parsedCat) throw new Error('Inception completion omitted categoryId');
  if (!dynCats[parsedCat]) throw new Error('Inception completion returned an unknown category');

  const parsedInst = typeof parsedInstitution === 'string' ? parsedInstitution.trim().toLowerCase() : '';
  if (!parsedInst) throw new Error('Inception completion omitted institutionId');
  if (!dynInsts[parsedInst]) throw new Error('Inception completion returned an unknown institution');

  const explicitCat = redactPrivateText(request.categoryHint || '').trim();
  const hasExplicitCat = explicitCat.length > 0 && explicitCat.toLowerCase() !== 'all';
  const matchedExplicitCat = hasExplicitCat
    ? Object.entries(dynCats).find(([id, label]) =>
        id === explicitCat.toLowerCase() || label.toLowerCase() === explicitCat.toLowerCase())?.[0]
    : undefined;
  const validCat = matchedExplicitCat || (hasExplicitCat ? explicitCat.toLowerCase().slice(0, 100) : parsedCat);
  const resolvedCatLabel = dynCats[validCat] || (hasExplicitCat ? cleanPlainText(explicitCat, 120) : dynCats[parsedCat]);

  const explicitInst = redactPrivateText(request.institutionHint || '').trim();
  const hasExplicitInst = explicitInst.length > 0 && explicitInst.toLowerCase() !== 'all';
  const matchedExplicitInst = hasExplicitInst
    ? Object.entries(dynInsts).find(([id, label]) =>
        id === explicitInst.toLowerCase() || label.toLowerCase() === explicitInst.toLowerCase())?.[0]
    : undefined;
  const validInst = matchedExplicitInst || (hasExplicitInst ? explicitInst.toLowerCase().slice(0, 100) : parsedInst);
  const resolvedInstLabel = dynInsts[validInst] || (hasExplicitInst ? cleanPlainText(explicitInst, 120) : dynInsts[parsedInst]);

  return { validCat, validInst, resolvedCatLabel, resolvedInstLabel };
}

function readStringList(value: unknown, limit: number, maxLength = 120): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((entry): entry is string => typeof entry === 'string')
    .map(entry => cleanPlainText(entry, maxLength))
    .filter(Boolean)
    .slice(0, limit);
}

function readConfidence(value: unknown, fallback: number): number {
  if (value === undefined) return fallback;
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error('Inception completion returned an invalid confidence score');
  }
  return Math.max(0.1, Math.min(1, value));
}

function readSlugList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((entry): entry is string => typeof entry === 'string')
    .map(entry => entry.trim().toLowerCase())
    .filter(entry => /^[a-z0-9][a-z0-9/_-]{0,119}$/.test(entry))
    .slice(0, 8);
}

export class InceptionMercuryProvider implements IAIProvider {
  readonly name = 'inception-mercury';

  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly modelName: string;
  private readonly timeoutMs: number;

  constructor(options?: {
    apiKey?: string;
    baseUrl?: string;
    modelName?: string;
    timeoutMs?: number;
  }) {
    this.apiKey = options?.apiKey !== undefined ? options.apiKey : (process.env.INCEPTION_API_KEY || '');
    this.baseUrl = (options?.baseUrl || process.env.INCEPTION_BASE_URL || 'https://api.inceptionlabs.ai/v1').replace(/\/+$/, '');
    this.modelName = options?.modelName || process.env.INCEPTION_MODEL || 'mercury-3';
    const timeoutMs = Number(options?.timeoutMs ?? process.env.INCEPTION_TIMEOUT_MS ?? process.env.AI_TIMEOUT_MS);
    this.timeoutMs = Number.isFinite(timeoutMs) && timeoutMs > 0
      ? Math.min(20000, Math.max(250, Math.round(timeoutMs)))
      : 20000;
  }

  isAvailable(): boolean {
    return typeof this.apiKey === 'string' && this.apiKey.trim().length > 0;
  }

  async extractIntent(request: AIIntentRequest): Promise<AIIntentResult> {
    if (!this.isAvailable()) {
      throw new Error('[InceptionMercuryProvider] INCEPTION_API_KEY is not configured');
    }

    const maxRetries = 2;
    let lastError: any = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await this.callInceptionAPI(request);
      } catch (err: any) {
        lastError = err;
        console.warn(`[InceptionMercuryProvider] Attempt ${attempt}/${maxRetries} failed: ${err.message}`);
        if (attempt < maxRetries) {
          await new Promise(resolve => setTimeout(resolve, attempt * 200));
        }
      }
    }

    throw new Error(`[InceptionMercuryProvider] Exhausted all ${maxRetries} retry attempts. Last error: ${lastError?.message}`);
  }

  private async callInceptionAPI(request: AIIntentRequest): Promise<AIIntentResult> {
    const startTime = Date.now();
    const { categories: dynCats, institutions: dynInsts } = buildDynamicTaxonomyMaps(request.taxonomy);
    const catKeys = Object.keys(dynCats).join(', ');
    const instKeys = Object.keys(dynInsts).join(', ');

    const systemPrompt = `You are the executive solution intent classifier for SchoolMart, India's B2B school procurement and infrastructure platform.
Analyze the user's institution brief and extract structured institutional intent in strict JSON format:
{
  "intentSummary": "Short 5-10 word executive procurement proposal title",
  "categoryId": "one of: ${catKeys}",
  "institutionId": "one of: ${instKeys}",
  "scale": "Estimated capacity/scale (e.g. '50 Workstations', '100-Seater Auditorium') or null",
  "scopeTags": ["Array", "Of", "3-5", "Key", "Deliverable", "Tags"],
  "detectedKeywords": ["array", "of", "search", "keywords"],
  "confidenceScore": 0.95
}
Return strictly raw JSON. Do not include introductory text, explanations, or markdown fences.`;

    const userContent = JSON.stringify({
      userBrief: redactPrivateText(request.queryText || '').slice(0, 300),
      institutionHint: redactPrivateText(request.institutionHint || '').slice(0, 100) || null,
      categoryHint: redactPrivateText(request.categoryHint || '').slice(0, 100) || null,
      subcategoryHint: redactPrivateText(request.subcategoryHint || '').slice(0, 120) || null,
    });

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.modelName,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userContent },
          ],
          temperature: 0.5,
          max_tokens: 4096,
          response_format: { type: 'json_object' },
          reasoning_effort: 'medium',
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errorText = await response.text().catch(() => '');
        throw new Error(`Inception API responded with HTTP ${response.status}: ${errorText.slice(0, 200)}`);
      }

      const parsed = parseMercuryCompletion<Record<string, unknown>>(await response.json());
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('Inception completion returned an invalid payload');
      }
      const { validCat, validInst, resolvedCatLabel, resolvedInstLabel } = resolveDynamicHints(
        request,
        dynCats,
        dynInsts,
        parsed.categoryId,
        parsed.institutionId,
      );
      const rawScope = readStringList(parsed.scopeTags, 5);
      const rawKeywords = readStringList(parsed.detectedKeywords, 12, 60).map(keyword => keyword.toLowerCase());
      const scale = parsed.scale == null ? null : cleanPlainText(String(parsed.scale), 60) || null;

      return {
        intentSummary: cleanPlainText(parsed.intentSummary, 140) || cleanPlainText(request.queryText, 140) || 'Institutional Campus Solution',
        categoryId: validCat,
        categoryLabel: resolvedCatLabel || 'Campus Solutions',
        institutionId: validInst,
        institutionLabel: resolvedInstLabel || 'Educational Institutions',
        detectedKeywords: rawKeywords.length > 0 ? rawKeywords : [validCat],
        scale,
        scopeTags: rawScope.length > 0 ? rawScope : ['Design', 'Procurement', 'Installation'],
        confidenceScore: readConfidence(parsed.confidenceScore, 0.90),
        providerName: this.name,
        rawLatencyMs: Date.now() - startTime,
      };
    } catch (err: any) {
      if (err.name === 'AbortError') {
        throw new Error(`[InceptionMercuryProvider] Request timed out after ${this.timeoutMs}ms`);
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  // ── Call 1: Discovery & Section A Synthesis ─────────────────────────────────
  async discoverSolutions(request: AIDiscoveryRequest): Promise<AIDiscoveryResult> {
    if (!this.isAvailable()) {
      throw new Error('[InceptionMercuryProvider] INCEPTION_API_KEY is not configured');
    }

    const startTime = Date.now();
    const { categories: dynCats, institutions: dynInsts } = buildDynamicTaxonomyMaps(request.taxonomy);
    const catKeys = Object.keys(dynCats).join(', ');
    const instKeys = Object.keys(dynInsts).join(', ');

    const systemPrompt = `You are the Executive School Infrastructure Consultant for SchoolMart India.
Analyze the user's institution brief and select up to 6 relevant service cards (zero if unrelated) in order of relevance (best match first) from the provided catalog.

CRITICAL: If institutionHint, categoryHint, or subcategoryHint are non-null, treat them as authoritative user selections — NEVER change the institution to a different type or swap the user's requested domain.

IMPORTANT COPYWRITING RULES FOR sectionA:
- NEVER use the word 'turnkey', 'orchestration', 'paradigm', or complex vendor jargon. Use simple, everyday words that a school principal or customer understands.
- "headline":
  * If an institution is specified: Use "Solutions for your [Exact Institution Name]".
  * If no specific institution is mentioned: Use "Solutions for your Campus: [Simple Subject]".
- "narrative":
  * Answer conversationally in one concise sentence specific to the request. Avoid boilerplate and generic introductions.
  * Do NOT invent numbers or swap the user's requested domain.
- "userTags": 2 to 4 clean tags reflecting requirement and scale only (do NOT include the institution name inside userTags).

PRODUCT CATALOG INTENT:
- Extract the independently requested items or facilities from userBrief. Preserve meaningful qualifiers, material, specification, project domain, and original item names. Use conventional product language for functional requests, such as seating when someone asks for somewhere to sit. Keep per-item qualifiers in that item's phrase.
- productCategories lists the active product taxonomy scoped to this site. Use it to understand vocabulary, but never assume a catalog category, product, or specification was requested just because it appears there.
- setting is the intended room, activity, or campus setting. Keep that context separate from the requested item name when it simply describes where the item will be used. Use attributes for explicit positive requirements shared by all items. List explicit exclusions separately and omit excluded items from items.
- Interpret short fragments, common misspellings, singular/plural variants and natural descriptions using the supplied catalog vocabulary. Prefer specific relevant product nouns. When a brief is abbreviated or misspelled, put the corrected full product phrase in catalogIntent.items. Keep stated constraints, negations and quantities. Never invent an unstated requirement. For genuinely ambiguous fragments, ask one short clarifying question in the narrative. Rank exact intent first, then useful related solutions. Do not claim stock, pricing or a feature unless verified.
- quantity is a single unambiguous count of requested product units, such as 40 in '40 seats for a classroom'. capacity is how many people a space or item must accommodate, such as 40 in 'a room for 40 students'. Omit numbers that are absent or ambiguous. Classify kind as 'product' for procurement or 'project' for setup or a whole facility. Use null for an uncertain kind. Return null catalogIntent when there is no identifiable request.

Return strict JSON:
{
  "sectionA": {
    "headline": "Solutions for your [Institution] or Solutions for your Campus: [Simple Subject]",
    "narrative": "We understand that you are looking for [plain language need] for your [institution/campus].",
    "userTags": ["2-4 clean tags"]
  },
  "categoryId": "primary category slug from: ${catKeys}",
  "institutionId": "institution slug from: ${instKeys}",
  "scale": "Extracted scale ONLY if explicitly mentioned in user brief, otherwise null",
  "scopeTags": ["3-5", "scope", "tags"],
  "selectedCardSlugs": ["card_id_1", "card_id_2", "card_id_3"],
  "selectedPageSlugs": ["page_slug_1", "page_slug_2"],
  "complementaryCategories": ["Category 1", "Category 2", "Category 3"],
  "catalogIntent": {
    "items": ["requested item or facility"],
    "setting": null,
    "quantity": null,
    "capacity": null,
    "exclusions": [],
    "attributes": [],
    "kind": null
  },
  "confidenceScore": 0.95
}
Leave complementaryCategories empty unless a category directly complements the request. Only return valid card IDs from the catalog. Order matters: place the card that most directly satisfies the user's exact query at index 0. Return raw JSON only.`;

    const compactCatalog = (request.catalog || []).slice(0, 60).map(c => ({
      id: cleanPlainText(c.cardSlug || c.slug, 120),
      slug: cleanPlainText(c.slug, 120),
      title: cleanPlainText(c.title, 160),
      cat: cleanPlainText(c.categorySlug, 80),
      summary: cleanPlainText(c.summary || '', 100),
    }));

    const userContent = JSON.stringify({
      userBrief: redactPrivateText(request.queryText || '').slice(0, 300),
      institutionHint: redactPrivateText(request.institutionHint || '').slice(0, 100) || null,
      categoryHint: redactPrivateText(request.categoryHint || '').slice(0, 100) || null,
      subcategoryHint: redactPrivateText(request.subcategoryHint || '').slice(0, 120) || null,
      catalog: compactCatalog,
      productCategories: request.productCategories?.slice(0, 60).map(category => ({
        name: cleanPlainText(category.name, 100),
        slug: cleanPlainText(category.slug, 100),
        description: cleanPlainText(category.description || '', 120) || undefined,
      })) ?? [],
    });

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      // A malformed completion can be retried once within the same abort deadline.
      const discover = async (retry: boolean) => {
        const response = await fetch(`${this.baseUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.apiKey}`,
          },
          body: JSON.stringify({
            model: this.modelName,
            messages: [
              { role: 'system', content: retry ? systemPrompt + " Return one JSON object even if there are zero matches. Never return an array." : systemPrompt },
              { role: 'user', content: userContent },
            ],
            temperature: 0.3,
            max_tokens: 12000,
            response_format: { type: 'json_object' },
            reasoning_effort: retry || request.queryText.split(/\s+/).length <= 8 ? 'low' : 'medium',
          }),
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`Inception API responded with HTTP ${response.status}`);
        }

        const parsed = parseMercuryCompletion<Record<string, unknown>>(await response.json());
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new Error('Inception completion returned an invalid payload');
        }
        return parsed;
      };
      const parsed = await discover(false).catch(error => {
        if (controller.signal.aborted || !(error instanceof Error) ||
            !/^Inception completion returned (an invalid payload|invalid JSON|empty content)$/.test(error.message)) throw error;
        return discover(true);
      });
      const { validCat, validInst, resolvedCatLabel, resolvedInstLabel } = resolveDynamicHints(
        request,
        dynCats,
        dynInsts,
        parsed.categoryId,
        parsed.institutionId,
      );

      const sectionA = parsed.sectionA;
      if (!sectionA || typeof sectionA !== 'object' || Array.isArray(sectionA)) {
        throw new Error('Inception completion omitted sectionA');
      }
      const sectionARaw = sectionA as Record<string, unknown>;
      const rawHeadline = cleanPlainText(sectionARaw.headline, 120)
        || (validInst !== 'all' ? `Solutions for your ${resolvedInstLabel}` : `Solutions for your Campus: ${resolvedCatLabel}`);
      const rawNarrative = cleanPlainText(sectionARaw.narrative, 400)
        || `We understand that you are looking for ${cleanPlainText(request.subcategoryHint || resolvedCatLabel, 120).toLowerCase()} solutions for your ${validInst !== 'all' ? resolvedInstLabel : 'institution'}.`;
      const rawCardSlugs = readSlugList(parsed.selectedCardSlugs);
      const validSlugs = readSlugList(parsed.selectedPageSlugs);
      const selectedCardSlugs = rawCardSlugs.length > 0 ? rawCardSlugs : validSlugs;

      return {
        sectionA: {
          headline: rawHeadline,
          narrative: rawNarrative,
          userTags: readStringList(sectionARaw.userTags, 4, 60),
        },
        categoryId: validCat,
        categoryLabel: resolvedCatLabel,
        institutionId: validInst,
        institutionLabel: resolvedInstLabel,
        scale: parsed.scale == null ? null : cleanPlainText(String(parsed.scale), 60) || null,
        scopeTags: readStringList(parsed.scopeTags, 5),
        selectedPageSlugs: validSlugs,
        selectedCardSlugs,
        complementaryCategories: readStringList(parsed.complementaryCategories, 4),
        catalogIntent: validateCatalogIntent(parsed.catalogIntent),
        confidenceScore: readConfidence(parsed.confidenceScore, 0.95),
        providerName: this.name,
        rawLatencyMs: Date.now() - startTime,
      };
    } catch (err: any) {
      if (err.name === 'AbortError') {
        throw new Error(`[InceptionMercuryProvider] Request timed out after ${this.timeoutMs}ms`);
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  // ── Call 2: Authentic Content Extraction & Consultant Reasoning ─────────────
  async extractPageCards(request: AIExtractCardsRequest): Promise<AIExtractedCardsResult> {
    if (!this.isAvailable()) {
      throw new Error('[InceptionMercuryProvider] INCEPTION_API_KEY is not configured');
    }

    const startTime = Date.now();
    const systemPrompt = `You are the Senior Technical Solutions Architect for SchoolMart.
Extract card metadata for each provided service page based strictly on the provided page content snippets.

CRITICAL RULES:
1. STRICT AUTHENTICITY: All inclusions and summaries MUST be sourced from the provided page snippets. Do NOT invent deliverables.
2. KEY INCLUSIONS: Extract up to 3 distinct deliverables mentioned on that page. If the page does not contain deliverables, return an empty array [].
3. WHY RELEVANT: Write a 1-sentence consultant rationale explaining why this service page addresses the user's requirement.

Return strict JSON:
{
  "cards": [
    {
      "slug": "page-slug",
      "title": "Clean service title",
      "summary": "1-2 sentence description",
      "inclusions": ["Inclusion 1", "Inclusion 2", "Inclusion 3"],
      "whyRelevant": "1-sentence consultant explanation"
    }
  ]
}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.modelName,
          messages: [
            { role: 'system', content: systemPrompt },
            {
              role: 'user',
              content: JSON.stringify({
                userRequirement: redactPrivateText(request.userRequirement || '').slice(0, 300),
                pages: request.pages.slice(0, 12).map(page => ({
                  slug: cleanPlainText(page.slug, 120),
                  cardSlug: cleanPlainText(page.cardSlug || '', 120) || undefined,
                  title: cleanPlainText(page.title, 160),
                  heroSubtitle: cleanPlainText(page.heroSubtitle || '', 300) || null,
                  contentSnippets: page.contentSnippets.slice(0, 5).map(line => cleanPlainText(line, 200)),
                })),
              }),
            },
          ],
          temperature: 0.3,
          max_tokens: 6000,
          response_format: { type: 'json_object' },
          reasoning_effort: 'medium',
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`Inception API responded with HTTP ${response.status}`);
      }

      const parsed = parseMercuryCompletion<{ cards?: unknown }>(await response.json());
      if (!parsed || !Array.isArray(parsed.cards)) {
        throw new Error('Inception completion returned an invalid card list');
      }

      const cards: ExtractedCardItem[] = [];
      for (const rawCard of parsed.cards.slice(0, 12)) {
        if (!rawCard || typeof rawCard !== 'object' || Array.isArray(rawCard)) continue;
        const card = rawCard as Record<string, unknown>;
        const slug = typeof card.slug === 'string' ? card.slug.trim().toLowerCase() : '';
        const cardSlug = typeof card.cardSlug === 'string' ? card.cardSlug.trim().toLowerCase() : '';
        if (!/^[a-z0-9][a-z0-9/_-]{0,119}$/.test(slug) && !/^[a-z0-9][a-z0-9/_-]{0,119}$/.test(cardSlug)) continue;
        const whyRelevant = cleanPlainText(card.whyRelevant, 300);
        if (!whyRelevant) continue;
        cards.push({
          slug,
          ...(cardSlug ? { cardSlug } : {}),
          title: cleanPlainText(card.title, 160),
          summary: cleanPlainText(card.summary, 400),
          inclusions: readStringList(card.inclusions, 3, 160),
          whyRelevant,
        });
      }

      return {
        cards,
        providerName: this.name,
        rawLatencyMs: Date.now() - startTime,
      };
    } catch (err: any) {
      if (err.name === 'AbortError') {
        throw new Error(`[InceptionMercuryProvider] Request timed out after ${this.timeoutMs}ms`);
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }
}
