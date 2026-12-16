import crypto from 'crypto';
import { IAIProvider, RawPageSnippet, AIDiscoveryResult, AIExtractedCardsResult } from './ai-providers';
import type { ProductCategoryHint } from './ai-providers';
import { extractLocalCatalogIntent, FACILITY_END, mergeCatalogIntent } from './ai-providers/catalog-intent';
import { COMMON_TYPOS, fuzzyMatchesToken } from './ai-providers/local-nlp.provider';
import type { CatalogSearchIntent } from './catalog-recommendations.service';
import { SolutionsIndexService } from './solutions-index.service';
import { SolutionCardDto } from './types/solutions-card.types';
import { cleanPlainText, redactPrivateText, safeImageUrl, safePublicPath } from './privacy';
import {
  SearchRequestDto,
  ProposalResponseDto,
  CuratedSolutionDto,
  ComplementarySolutionDto,
  ProposalCaseStudyDto,
  RequirementSummaryDto,
  SearchSite,
} from './types/solutions-search.types';

const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'our', 'your', 'this', 'that',
  'have', 'need', 'want', 'require', 'looking', 'are', 'can', 'will',
  'all', 'any', 'per', 'how', 'what', 'into', 'such', 'more', 'campus',
  'mart', 'setup', 'institution', 'college', 'school', 'university',
]);

// A VR lab can share subjects and equipment terms with a physical teaching lab.
const LAB_TERM = /\b(?:labs?|laborator(?:y|ies))\b/i;
const LAB_REQUEST = /\b(?:labs?|laborator(?:y|ies))(?:\s+(?:setup|installation|renovation))?$/i;
const VIRTUAL_TERM = /\b(?:virtual|vr|ar|augmented reality|simulated)\b/i;
const LAB_MODIFIERS = new Set([
  'advanced', 'augmented', 'basic', 'digital', 'hands', 'installation', 'modern', 'new',
  'online', 'person', 'physical', 'real', 'reality', 'renovation', 'setup', 'wet',
]);

interface ScoredCard {
  card: SolutionCardDto;
  score: number;
  categoryScore: number;
  institutionScore: number;
  keywordScore: number;
  editorialScore: number;
  matchedTokens: string[];
  matchedSubjectTerms: string[];
  labEvidence: number;
  constructionMatch?: boolean;
}

export class IntentScorerService {
  constructor(
    private readonly indexService: SolutionsIndexService,
    private readonly aiProvider: IAIProvider
  ) {}

  async generateProposal(
    request: SearchRequestDto,
    productCategories?: readonly ProductCategoryHint[],
    options?: { site?: SearchSite },
  ): Promise<ProposalResponseDto & { catalogIntent?: CatalogSearchIntent }> {
    const startTime = Date.now();
    const site: SearchSite = options?.site ?? 'main';
    const rawQuery = redactPrivateText(request.queryText || '').trim();
    const queryText = rawQuery;
    const institutionHint = redactPrivateText(request.institutionHint || '').trim();
    const categoryHint = redactPrivateText(request.categoryHint || '').trim();
    const subcategoryHint = redactPrivateText(request.subcategoryHint || '').trim();

    let activeCards = this.indexService.getSiteCards(site);
    if (!this.indexService.isReady()) {
      try {
        await this.indexService.rebuild();
      } catch (err: any) {
        console.warn('[IntentScorerService] Auto-rebuild on cold index failed:', err.message);
      }
      activeCards = this.indexService.getSiteCards(site);
    }
    const taxonomy = this.indexService.getTaxonomy();

    // ── Call 1: Intent Extraction & Page Discovery ──────────────────────────────
    let discoveryResult: AIDiscoveryResult | null = null;
    let intentSummaryStr = '';
    let categoryId = 'ai-tech';
    let institutionId = 'all';
    let scaleVal: string | null = null;
    let scopeTagsList: string[] = [];
    let confidence = 0.90;
    let providerName = this.aiProvider.name;

    // Smart pre-filtering for AI Call 1 catalog (up to 60 candidates)
    const rawTokensForCatalog = queryText
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(t => t.length >= 3 && !STOPWORDS.has(t));
    const normalizedTokensForCatalog = rawTokensForCatalog.map(t => COMMON_TYPOS[t] || t);

    const hasSpecificCat = categoryHint.length > 0 && categoryHint.toLowerCase() !== 'all';
    const catHintObj = hasSpecificCat
      ? taxonomy?.categories.find(
          c => c.id.toLowerCase() === categoryHint.toLowerCase() || c.label.toLowerCase() === categoryHint.toLowerCase()
        )
      : undefined;
    const targetCategoryHint = hasSpecificCat ? (catHintObj?.id || categoryHint) : null;

    const candidateCards = [...activeCards];
    candidateCards.sort((a, b) => {
      // Prioritize active requested category
      if (targetCategoryHint) {
        const aCat = (a.categorySlug === targetCategoryHint || a.secondaryCategorySlugs.includes(targetCategoryHint)) ? 1 : 0;
        const bCat = (b.categorySlug === targetCategoryHint || b.secondaryCategorySlugs.includes(targetCategoryHint)) ? 1 : 0;
        if (bCat !== aCat) return bCat - aCat;
      }
      // Prioritize query token matches
      let aMatches = 0;
      let bMatches = 0;
      const aText = `${a.cardSlug} ${a.title} ${a.keywords.join(' ')}`.toLowerCase();
      const bText = `${b.cardSlug} ${b.title} ${b.keywords.join(' ')}`.toLowerCase();
      for (const t of normalizedTokensForCatalog) {
        if (aText.includes(t)) aMatches++;
        if (bText.includes(t)) bMatches++;
      }
      if (bMatches !== aMatches) return bMatches - aMatches;
      return b.priority - a.priority;
    });

    const catalog = candidateCards.slice(0, 60).map(c => ({
      cardSlug: c.cardSlug,
      slug: c.targetSlug,
      title: cleanPlainText(c.title, 160),
      categorySlug: c.categorySlug,
      subcategorySlug: c.subcategorySlug || undefined,
      summary: cleanPlainText(c.summary, 160),
    }));

    const dynamicTaxonomy = taxonomy
      ? {
          categories: taxonomy.categories.map(c => ({ id: c.id, label: c.label, subcategories: c.subcategories })),
          institutions: taxonomy.institutions.map(i => ({ id: i.id, label: i.label })),
        }
      : null;

    if (typeof this.aiProvider.discoverSolutions === 'function') {
      try {
        discoveryResult = await this.aiProvider.discoverSolutions({
          queryText,
          institutionHint: institutionHint || null,
          categoryHint: categoryHint || null,
          subcategoryHint: subcategoryHint || null,
          taxonomy: dynamicTaxonomy,
          catalog,
          productCategories,
        });

        categoryId = discoveryResult.categoryId;
        institutionId = discoveryResult.institutionId;
        scaleVal = discoveryResult.scale || null;
        scopeTagsList = [...discoveryResult.scopeTags];
        confidence = discoveryResult.confidenceScore;
        providerName = discoveryResult.providerName;
        intentSummaryStr = discoveryResult.sectionA.headline;
      } catch (err: any) {
        console.warn('[IntentScorerService] AI Call 1 discoverSolutions failed, falling back to extractIntent:', err.message);
      }
    }

    if (!discoveryResult) {
      const intentResult = await this.aiProvider.extractIntent({
        queryText,
        institutionHint: institutionHint || null,
        categoryHint: categoryHint || null,
        subcategoryHint: subcategoryHint || null,
        taxonomy: dynamicTaxonomy,
      });

      categoryId = intentResult.categoryId;
      institutionId = intentResult.institutionId;
      scaleVal = intentResult.scale || null;
      scopeTagsList = [...intentResult.scopeTags];
      confidence = intentResult.confidenceScore;
      providerName = intentResult.providerName;
      intentSummaryStr = intentResult.intentSummary;
    }

    // Resolve human-readable category, subcategory, and institution labels authoritatively
    const rawCategoryId = typeof categoryId === 'string' ? categoryId.trim() : '';
    const aiCatObj = taxonomy?.categories.find(c => c.id.toLowerCase() === rawCategoryId.toLowerCase());
    const resolvedCategoryId = catHintObj?.id || (hasSpecificCat ? cleanPlainText(categoryHint, 100) : (aiCatObj?.id || rawCategoryId || 'campus-design'));
    const categoryObj = hasSpecificCat ? catHintObj : (aiCatObj || catHintObj);
    const categoryLabel = cleanPlainText(
      categoryObj?.label ||
        (hasSpecificCat && !catHintObj ? cleanPlainText(categoryHint, 100) : cleanPlainText(discoveryResult?.categoryLabel, 120)) ||
        'Campus Solutions',
      120,
    );
    categoryId = resolvedCategoryId;

    const subcategoryRaw = subcategoryHint.length > 0 && subcategoryHint.toLowerCase() !== 'all' ? subcategoryHint : '';
    const subcategoryLabel = subcategoryRaw ? cleanPlainText(subcategoryRaw, 120) : null;

    const hasSpecificHint = institutionHint.length > 0 && institutionHint.toLowerCase() !== 'all';
    const hintObj = hasSpecificHint
      ? taxonomy?.institutions.find(
          i => i.id.toLowerCase() === institutionHint.toLowerCase() || i.label.toLowerCase() === institutionHint.toLowerCase()
        )
      : undefined;
    const rawInstitutionId = typeof institutionId === 'string' ? institutionId.trim() : '';
    const aiObj = rawInstitutionId.toLowerCase() !== 'all'
      ? taxonomy?.institutions.find(i => i.id.toLowerCase() === rawInstitutionId.toLowerCase())
      : undefined;
    const instObj = hasSpecificHint ? hintObj : aiObj;
    const resolvedInstitutionId =
      hintObj?.id ||
      (hasSpecificHint ? cleanPlainText(institutionHint, 100) : (aiObj?.id || (rawInstitutionId.toLowerCase() !== 'all' ? cleanPlainText(rawInstitutionId, 100) : 'all')));
    const institutionLabel = cleanPlainText(
      instObj?.label ||
        (hasSpecificHint ? cleanPlainText(institutionHint, 120) : cleanPlainText(discoveryResult?.institutionLabel, 120)) ||
        'Educational Institutions',
      120,
    );

    // Keep Section A headline & narrative faithful to explicit user selections
    const sanitizeSectionA = (txt: string) => cleanPlainText(txt.replace(/\bturnkey\s*/gi, ''), 400);
    const userSelectedNewHint = hasSpecificHint && rawInstitutionId.toLowerCase() !== resolvedInstitutionId.toLowerCase();
    const aiNarrative = discoveryResult?.sectionA?.narrative || '';
    const aiSubjectOrFocus = subcategoryLabel || queryText || categoryLabel;
    const narrativeNeedsRebuild =
      !aiNarrative ||
      userSelectedNewHint ||
      (aiObj?.label && aiNarrative.toLowerCase().includes(aiObj.label.toLowerCase()) && aiObj.label.toLowerCase() !== institutionLabel.toLowerCase());

    const rawHeadline = (!userSelectedNewHint && discoveryResult?.sectionA?.headline) || (
      resolvedInstitutionId.toLowerCase() !== 'all'
        ? `Solutions for your ${institutionLabel}`
        : `Solutions for your Campus: ${subcategoryLabel || categoryLabel}`
    );

    const institutionTargetText = resolvedInstitutionId.toLowerCase() !== 'all' ? institutionLabel : 'institution';
    const rawNarrative = !narrativeNeedsRebuild
      ? aiNarrative
      : `We understand that you are looking for ${sanitizeSectionA(aiSubjectOrFocus)} for your ${institutionTargetText}.`;

    const headline = sanitizeSectionA(rawHeadline);
    const narrative = sanitizeSectionA(rawNarrative);

    const instNamesToFilter = new Set(
      [institutionLabel.toLowerCase(), aiObj?.label?.toLowerCase()].filter((x): x is string => Boolean(x))
    );
    const userTags: string[] = discoveryResult?.sectionA?.userTags
      ? discoveryResult.sectionA.userTags
          .map(tag => sanitizeSectionA(tag))
          .filter(tag => Boolean(tag) && !instNamesToFilter.has(tag.toLowerCase()))
      : [];
    const primaryFocusTag = sanitizeSectionA(subcategoryLabel || categoryLabel);
    if (primaryFocusTag && !userTags.some(t => t.toLowerCase() === primaryFocusTag.toLowerCase())) {
      userTags.unshift(primaryFocusTag);
    }
    if (scaleVal && !userTags.some(t => t.toLowerCase() === scaleVal.toLowerCase())) {
      userTags.push(scaleVal);
    }

    const requirementSummary: RequirementSummaryDto = {
      intentSummary: cleanPlainText(intentSummaryStr, 140),
      institutionId: resolvedInstitutionId,
      institutionLabel,
      categoryId,
      categoryLabel,
      subcategoryLabel,
      scale: scaleVal ? cleanPlainText(scaleVal, 60) : null,
      scopeTags: scopeTagsList.map(tag => cleanPlainText(tag, 80)).filter(Boolean).slice(0, 5),
      headline,
      narrative,
      userTags: userTags.slice(0, 6),
    };

    // ── Candidate Scoring & Selection ───────────────────────────────────────────
    const queryAndSubcat = `${queryText || intentSummaryStr} ${subcategoryLabel || ''}`;
    const rawTokens = queryAndSubcat
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(t => t.length >= 3 && !STOPWORDS.has(t));

    const queryTokens = Array.from(new Set(rawTokens.map(t => COMMON_TYPOS[t] || t)));

    const matchesCategory = (card: SolutionCardDto) =>
      card.categorySlug === resolvedCategoryId || card.secondaryCategorySlugs.includes(resolvedCategoryId);
    const categoryFiltered = hasSpecificCat ? activeCards.filter(matchesCategory) : activeCards;

    // 1. Direct AI Selection Ordering
    const aiSelectedSlugs = (discoveryResult?.selectedCardSlugs && discoveryResult.selectedCardSlugs.length > 0)
      ? discoveryResult.selectedCardSlugs
      : (discoveryResult?.selectedPageSlugs || []);

    const getAiSelection = (cards: readonly SolutionCardDto[]) => {
      const order = new Map<SolutionCardDto, number>();
      const selectedSlugs = new Set<string>();
      for (const slug of aiSelectedSlugs) {
        if (!slug) continue;
        const cleanSlug = String(slug).trim().toLowerCase();
        const matchedCard = cards.find(c =>
          c.cardSlug.toLowerCase() === cleanSlug ||
          c.targetSlug.toLowerCase() === cleanSlug ||
          c.targetSlug.toLowerCase() === cleanSlug.replace(/^\/+/, '')
        );
        if (matchedCard && !selectedSlugs.has(matchedCard.cardSlug)) {
          order.set(matchedCard, order.size);
          selectedSlugs.add(matchedCard.cardSlug);
        }
      }
      return order;
    };

    // 2. Deterministic Scoring for Points & Offline Fallback
    // Quantities describe the brief; they are not evidence that a card covers its subject.
    const subjectTerms = [...new Set((queryText.toLowerCase().match(/[a-z0-9]+/g) || [])
      .filter(t => (t.length >= 3 || ['ai', 'it', 'ar', 'vr', 'av', '3d'].includes(t)) &&
        !STOPWORDS.has(t) && !/^(?:\d+|one|two|three|batch(?:es)?|students?|please|provide|needs|buy|purchase|find|get|looking)$/.test(t))
      .map(t => COMMON_TYPOS[t] || t))];
    const localCatalogIntent = extractLocalCatalogIntent(queryText);
    // Match the requested space and construction service independently of word order.
    const constructionSpaces = localCatalogIntent?.kind === 'project' &&
      /\b(?:build|construct|construction)\b/i.test(queryText)
      ? localCatalogIntent.items.map(item => item.toLowerCase().replace(/^(?:new|additional)\s+/, ''))
        .filter(item => /^[a-z]+$/.test(item) && FACILITY_END.test(item))
        .map(space => space.replace(/ies$/, 'y').replace(/s$/, ''))
      : [];
    const labItems = (localCatalogIntent?.items || [])
      .map(item => item.split(/\s+with\s+/i, 1)[0].replace(/\s+for\s+\d.*$/i, ''))
      .filter(item => LAB_REQUEST.test(item));
    const labQuery = labItems.length > 0;
    const wantsVirtualLab = labQuery && (VIRTUAL_TERM.test(labItems.join(' ')) ||
      (!/\b(?:physical|hands-on|in-person|wet)\b/i.test(labItems.join(' ')) &&
        !localCatalogIntent?.exclusions?.some(exclusion => VIRTUAL_TERM.test(exclusion)) &&
        VIRTUAL_TERM.test(subcategoryLabel || '')));
    const labSubjectTerms = [...new Set((labItems.join(' ').toLowerCase().match(/[a-z0-9]+/g) || [])
      .filter(t => (t.length >= 3 || t === 'ai') && !/^\d+$/.test(t) &&
        !LAB_TERM.test(t) && !VIRTUAL_TERM.test(t) && !STOPWORDS.has(t) && !LAB_MODIFIERS.has(t)))];

    const scoreCards = (cards: readonly SolutionCardDto[], providerOrder: Map<SolutionCardDto, number>) => cards.flatMap((card): ScoredCard[] => {
      if (!card.active) return [];
      let labEvidence = 0;
      if (labQuery) {
        const identity = [card.title, card.targetSlug.split('/').pop(), card.subcategorySlug].join(' ');
        const virtualOffering = VIRTUAL_TERM.test(identity) || VIRTUAL_TERM.test(card.targetSlug.split('/')[0]);
        if (wantsVirtualLab !== virtualOffering) return [];

        const identityWords = new Set(identity.toLowerCase().match(/[a-z0-9]+/g) || []);
        const description = [card.summary, ...card.inclusions].join(' ');
        const descriptionWords = new Set(description.toLowerCase().match(/[a-z0-9]+/g) || []);
        const identityMatches = labSubjectTerms.filter(term => identityWords.has(term)).length;
        const descriptionMatches = labSubjectTerms.filter(term => descriptionWords.has(term)).length;
        const isLabOffering = LAB_TERM.test(identity) ||
          (card.categorySlug === 'labs' && identityMatches > 0) ||
          (wantsVirtualLab && LAB_TERM.test(description));
        if (!isLabOffering || (labSubjectTerms.length > 0 && identityMatches + descriptionMatches === 0)) return [];
        labEvidence = identityMatches * (labSubjectTerms.length + 1) + descriptionMatches;
      }

      // Factor 1: Category Alignment (40 pts)
      let categoryScore = 0;
      if (card.categorySlug === categoryId) {
        categoryScore = 40;
      } else if (card.secondaryCategorySlugs.includes(categoryId)) {
        categoryScore = 20;
      }

      // Factor 2: Institution Relevance (25 pts)
      let institutionScore = 5;
      if (
        resolvedInstitutionId === 'all' ||
        card.institutionTypes.includes('all') ||
        card.institutionTypes.includes(resolvedInstitutionId)
      ) {
        institutionScore = card.institutionTypes.includes(resolvedInstitutionId) ? 25 : 20;
      }

      // Factor 3: Fuzzy Keyword & Scope Overlap (25 pts)
      const cardKeywords = new Set([
        ...card.keywords.map(k => k.toLowerCase()),
        ...(card.subcategorySlug ? card.subcategorySlug.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length >= 3) : []),
        ...card.title.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length >= 3),
      ]);

      const matchedTokens: string[] = [];
      for (const qt of queryTokens) {
        let matched = false;
        for (const ck of cardKeywords) {
          if (fuzzyMatchesToken(qt, ck)) {
            matched = true;
            break;
          }
        }
        if (matched) matchedTokens.push(qt);
      }

      const denominator = Math.min(5, queryTokens.length);
      const overlapRatio = denominator > 0 ? matchedTokens.length / denominator : 0;
      const keywordScore = Math.min(25, Math.round(overlapRatio * 25));

      // Factor 4: Editorial Priority (10 pts)
      const editorialScore = Math.min(10, Math.round((Math.max(0, card.priority) / 100) * 10));

      // Dominant Title / Subject Match Bonus (+35 pts)
      let titleBonus = 0;
      const lowerTitle = card.title.toLowerCase();
      const titleTokens = lowerTitle.split(/[^a-z0-9]+/).filter(w => w.length >= 3);
      for (const qt of queryTokens) {
        if (titleTokens.some(tt => fuzzyMatchesToken(qt, tt))) {
          titleBonus = 35;
          break;
        }
      }

      // AI Call 1 Discovery Bonus (+20 pts if chosen by Call 1)
      const isChosenByAi = providerOrder.has(card) || aiSelectedSlugs.some(s => s === card.targetSlug);
      const discoveryBonus = isChosenByAi ? 20 : 0;

      const totalScore = Math.min(100, categoryScore + institutionScore + keywordScore + editorialScore + titleBonus + discoveryBonus);

      const catalogWords = new Set(
        [card.title, card.summary, ...card.inclusions, ...card.keywords, card.subcategorySlug || '']
          .join(' ').toLowerCase().match(/[a-z0-9]+/g) || []
      );
      const words = [...catalogWords];
      const serviceIdentity = (card.title + ' ' + card.targetSlug).toLowerCase();
      const constructionMatch = constructionSpaces.some(space =>
        serviceIdentity.split(/[^a-z]+/).some(word => word.replace(/ies$/, 'y').replace(/s$/, '') === space)) &&
        /\b(?:architecture|architectural|construction|execution|build|planning|design)\b/.test(serviceIdentity) &&
        !/\b(?:furniture|audit|equipment)\b/.test(serviceIdentity);

      const matchedSubjectTerms = subjectTerms.filter(term =>
        catalogWords.has(term) ||
        words.some(word => word.length >= 3 && term.length >= 3 &&
          (word.startsWith(term) || term.startsWith(word))) ||
        titleTokens.some(word => term.length >= 5 && word.length >= 5 &&
          Math.abs(term.length - word.length) <= 1 && fuzzyMatchesToken(term, word))
      );

      return [{
        constructionMatch,
        matchedSubjectTerms,
        labEvidence,
        card,
        score: totalScore,
        categoryScore,
        institutionScore,
        keywordScore,
        editorialScore,
        matchedTokens,
      }];
    }).sort((a, b) => b.score - a.score ||
      b.card.priority - a.card.priority ||
      a.card.cardSlug.localeCompare(b.card.cardSlug));

    const eligibleCards = subjectTerms.length === 0 && categoryFiltered.length === 0 ? activeCards : categoryFiltered;
    const providerOrder = getAiSelection(eligibleCards);
    const scoredCards = scoreCards(eligibleCards, providerOrder);
    let topScored: ScoredCard[] = [];
    let crossCategoryMatch = false;

    if (subjectTerms.length > 0) {
      const minimumEvidence = Math.min(2, subjectTerms.length);
      const rankByEvidence = (cards: ScoredCard[], order: Map<SolutionCardDto, number>) =>
        cards.filter(sc => labQuery || sc.constructionMatch || sc.matchedSubjectTerms.length >= minimumEvidence)
          .sort((a, b) => Number(!!b.constructionMatch) - Number(!!a.constructionMatch) || b.labEvidence - a.labEvidence ||
            b.matchedSubjectTerms.length - a.matchedSubjectTerms.length ||
            (order.get(a.card) ?? order.size) - (order.get(b.card) ?? order.size) ||
            b.score - a.score)
          .slice(0, 6);

      topScored = rankByEvidence(scoredCards, providerOrder);
      if (hasSpecificCat && (topScored.length === 0 || labSubjectTerms.length > 0 || (constructionSpaces.length > 0 && !topScored[0].constructionMatch))) {
        const otherCards = activeCards.filter(card => !matchesCategory(card));
        const otherProviderOrder = getAiSelection(otherCards);
        const expanded = rankByEvidence(scoreCards(otherCards, otherProviderOrder), otherProviderOrder);
        if (expanded.length > 0 && (topScored.length === 0 || expanded[0].constructionMatch || expanded[0].labEvidence > topScored[0].labEvidence)) {
          topScored = expanded;
          crossCategoryMatch = true;
        }
      }
    } else if (providerOrder.size >= 3) {
      // AI direct ordering takes absolute precedence for ranking
      for (const ac of [...providerOrder.keys()].slice(0, 6)) {
        const scored = scoredCards.find(sc => sc.card.cardSlug === ac.cardSlug);
        if (scored) {
          topScored.push(scored);
        } else {
          topScored.push({
            card: ac,
            matchedSubjectTerms: [],
            labEvidence: 0,
            score: 95,
            categoryScore: 40,
            institutionScore: 20,
            keywordScore: 25,
            editorialScore: 10,
            matchedTokens: queryTokens,
          });
        }
      }
    } else {
      // Deterministic fallback using fuzzy scoring and title dominance
      let curatedMatches = scoredCards.filter(sc => sc.score >= 35);
      if (curatedMatches.length === 0) {
        curatedMatches = scoredCards.slice(0, 3);
      }
      topScored = curatedMatches.slice(0, Math.min(6, Math.max(3, curatedMatches.length)));
    }

    if (topScored.some(result => result.constructionMatch)) {
      topScored = topScored.filter(result => result.constructionMatch ||
        /\b(?:master planning|architectural execution)\b/i.test(result.card.title));
    }

    // Only cards whose target page resolves to a safe visible path on this site can be returned.
    topScored = topScored.filter(sc => {
      const path = this.indexService.getCardTargetUrl(site, sc.card.cardSlug);
      return Boolean(path && safePublicPath(path));
    });

    // ── Call 2: Authentic Content Extraction & Consultant Reasoning ─────────────
    const extractedCardsMap = new Map<string, { whyRelevant?: string }>();

    if (topScored.length > 0 && typeof this.aiProvider.extractPageCards === 'function') {
      try {
        const pageSnippets: RawPageSnippet[] = topScored.map(sc => ({
          slug: sc.card.targetSlug,
          cardSlug: sc.card.cardSlug,
          title: cleanPlainText(sc.card.title, 160),
          heroTitle: cleanPlainText(sc.card.title, 160),
          heroSubtitle: cleanPlainText(sc.card.summary, 300),
          heroImage: safeImageUrl(sc.card.imageUrl),
          contentSnippets: sc.card.inclusions.slice(0, 5).map(line => cleanPlainText(line, 200)).filter(Boolean),
        }));

        const extractionResult: AIExtractedCardsResult = await this.aiProvider.extractPageCards({
          userRequirement: queryText || intentSummaryStr,
          institutionLabel,
          pages: pageSnippets,
        });

        for (const item of extractionResult.cards) {
          const whyRelevant = cleanPlainText(item.whyRelevant, 300);
          if (!whyRelevant) continue;
          if (item.cardSlug) extractedCardsMap.set(item.cardSlug, { whyRelevant });
          if (item.slug) extractedCardsMap.set(item.slug, { whyRelevant });
        }
      } catch (err: any) {
        console.warn('[IntentScorerService] AI Call 2 extractPageCards failed, using deterministic synthesis:', err.message);
      }
    }

    const curatedCardSlugs = new Set<string>();
    const curatedSolutions: CuratedSolutionDto[] = [];
    for (const sc of topScored) {
      const targetUrl = this.indexService.getCardTargetUrl(site, sc.card.cardSlug);
      if (!targetUrl || !safePublicPath(targetUrl)) continue;
      curatedCardSlugs.add(sc.card.cardSlug);
      const aiExtracted = extractedCardsMap.get(sc.card.cardSlug) || extractedCardsMap.get(sc.card.targetSlug);
      const whyRelevant = cleanPlainText(aiExtracted?.whyRelevant, 300) || cleanPlainText(this.buildWhyRelevantRationale(sc, requirementSummary), 300);
      curatedSolutions.push({
        cardSlug: sc.card.cardSlug,
        targetUrl,
        title: cleanPlainText(sc.card.title, 160),
        summary: cleanPlainText(sc.card.summary, 400),
        inclusions: sc.card.inclusions.map(item => cleanPlainText(item, 160)).filter(Boolean).slice(0, 6),
        badge: sc.card.badge ? cleanPlainText(sc.card.badge, 80) : null,
        imageUrl: safeImageUrl(sc.card.imageUrl),
        categorySlug: sc.card.categorySlug,
        whyRelevant,
        score: sc.score,
      });
    }

    // ── Section C: Complementary Hubs (site-scoped, grounded in visible cards) ──
    const complementaryInfra: ComplementarySolutionDto[] = [];
    const seenCompSlugs = new Set<string>();
    const seenCategories = new Set<string>([categoryId]);
    const addComplementary = (card: SolutionCardDto, badge?: string | null) => {
      if (complementaryInfra.length >= 3) return;
      if (!card.active || curatedCardSlugs.has(card.cardSlug) || seenCompSlugs.has(card.cardSlug)) return;
      if (seenCategories.has(card.categorySlug)) return;
      const targetUrl = this.indexService.getCardTargetUrl(site, card.cardSlug);
      if (!targetUrl || !safePublicPath(targetUrl)) return;
      seenCompSlugs.add(card.cardSlug);
      seenCategories.add(card.categorySlug);
      complementaryInfra.push({
        cardSlug: card.cardSlug,
        targetUrl,
        title: cleanPlainText(card.title, 160),
        badge: badge ? cleanPlainText(badge, 80) : 'Complementary Hub',
        imageUrl: safeImageUrl(card.imageUrl),
        categorySlug: card.categorySlug,
        description: cleanPlainText(card.summary, 300),
      });
    };

    // Priority 0: Pick from AI Call 1 recommended complementary categories if available
    const aiCompCategories = discoveryResult?.complementaryCategories || [];
    for (const compCat of aiCompCategories) {
      if (complementaryInfra.length >= 3) break;
      const cleanComp = String(compCat).toLowerCase().trim();
      const match = activeCards.find(c =>
        c.active &&
        !curatedCardSlugs.has(c.cardSlug) &&
        !seenCategories.has(c.categorySlug) &&
        (c.categorySlug === cleanComp ||
         cleanComp.includes(c.categorySlug) ||
         c.categorySlug.includes(cleanComp) ||
         (taxonomy?.categories.find(cat => cat.id === c.categorySlug)?.label.toLowerCase().includes(cleanComp)))
      );
      if (match) addComplementary(match, match.badge || 'Complementary Hub');
    }

    // Priority 1: Pick related cards from distinct adjacent categories
    for (const sc of topScored) {
      for (const relSlug of sc.card.relatedCardSlugs) {
        if (complementaryInfra.length >= 3) break;
        if (!curatedCardSlugs.has(relSlug) && !seenCompSlugs.has(relSlug)) {
          const match = activeCards.find(c => c.cardSlug === relSlug && c.active);
          if (match) addComplementary(match, match.badge || 'Complementary Hub');
        }
      }
      if (complementaryInfra.length >= 3) break;
    }

    // Priority 2: Fill up to 3 cards from remaining categories
    if (complementaryInfra.length < 3) {
      for (const card of activeCards) {
        if (complementaryInfra.length >= 3) break;
        addComplementary(card, card.badge || 'Complementary Hub');
      }
    }

    // Final safety fill if catalogue has limited distinct categories
    if (complementaryInfra.length < 3) {
      for (const card of activeCards) {
        if (complementaryInfra.length >= 3) break;
        if (card.active && !curatedCardSlugs.has(card.cardSlug) && !seenCompSlugs.has(card.cardSlug)) {
          const targetUrl = this.indexService.getCardTargetUrl(site, card.cardSlug);
          if (!targetUrl || !safePublicPath(targetUrl)) continue;
          seenCompSlugs.add(card.cardSlug);
          complementaryInfra.push({
            cardSlug: card.cardSlug,
            targetUrl,
            title: cleanPlainText(card.title, 160),
            badge: card.badge ? cleanPlainText(card.badge, 80) : 'Complementary Hub',
            imageUrl: safeImageUrl(card.imageUrl),
            categorySlug: card.categorySlug,
            description: cleanPlainText(card.summary, 300),
          });
        }
      }
    }

    // ── Section D: Published projects only (never invented references) ──────────
    const caseStudies: ProposalCaseStudyDto[] = site === 'main'
      ? this.indexService.getCaseStudies()
          .filter(cs => cs.active && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(cs.slug))
          .slice(0, 3)
          .map((cs, idx) => ({
            title: cleanPlainText(cs.title, 160),
            slug: cs.slug,
            imageUrl: safeImageUrl(cs.imageUrl),
            badge: idx === 0 ? 'COMPLETED PROJECT' : 'CONCEPTUAL DESIGN',
            description: cleanPlainText(cs.description, 300) || undefined,
          }))
      : [];

    const traceId = `trace-sm-${Date.now().toString(36)}-${crypto.randomBytes(4).toString('hex')}`;
    const executionTimeMs = Date.now() - startTime;

    return {
      success: true,
      traceId,
      executionTimeMs,
      unmatchedFallback: subjectTerms.length > 0 && topScored.length === 0,
      ...(crossCategoryMatch ? { crossCategoryMatch } : {}),
      provider: providerName,
      confidenceScore: confidence,
      requirementSummary,
      curatedSolutions,
      complementaryInfra: complementaryInfra.slice(0, 3),
      caseStudies,
      catalogIntent: queryText
        ? mergeCatalogIntent(discoveryResult?.catalogIntent, localCatalogIntent)
        : undefined,
    };
  }

  private buildWhyRelevantRationale(sc: ScoredCard, summary: RequirementSummaryDto): string {
    const cardTitle = sc.card.title.toLowerCase();
    const cat = sc.card.categorySlug;

    if (cat === 'ai-tech' && (cardTitle.includes('gpu') || cardTitle.includes('ai') || cardTitle.includes('centre of excellence'))) {
      return 'Directly satisfies your requirement for high-density computing clusters and AI workstations.';
    }

    if (cat === 'ai-tech' && (cardTitle.includes('smart') || cardTitle.includes('classroom'))) {
      return 'Configured for hybrid digital pedagogy, interactive presentation displays, and connected audio-visual control.';
    }

    if (cat === 'furniture') {
      return 'Ergonomic, modular institutional furniture configured for high-density modern campus learning spaces.';
    }

    if (cat === 'sports-infra') {
      if (cardTitle.includes('badminton')) {
        return 'BWF-standard shock-absorbing tournament court configuration engineered for professional indoor badminton play.';
      }
      if (cardTitle.includes('basketball')) {
        return 'FIBA-compliant regulation court engineered for high-impact shock absorption and inter-collegiate play.';
      }
      if (cardTitle.includes('tennis')) {
        return 'ITF-approved multi-layer cushioned surface designed for all-weather collegiate tournament competition.';
      }
      if (cardTitle.includes('football') || cardTitle.includes('turf')) {
        return 'FIFA-certified artificial turf with integrated sub-base drainage and competition floodlighting.';
      }
      if (cardTitle.includes('swimming')) {
        return 'Semi-Olympic competitive swimming facility equipped with sand filtration and anti-slip racing decks.';
      }
      if (cardTitle.includes('track') || cardTitle.includes('athletics')) {
        return 'IAAF-certified seamless polyurethane running track engineered for high energy return and athlete joint safety.';
      }
      return 'Regulation FIBA/FIFA compliant sporting infrastructure designed for university athletic programs.';
    }

    if (cat === 'labs') {
      return 'Laboratory installation meeting national research, ventilation, and academic safety standards.';
    }

    if (sc.matchedTokens.length > 0) {
      return `Targeted solution aligned with your requirements for ${sc.matchedTokens.slice(0, 3).join(', ')}.`;
    }

    return `Recommended infrastructure for ${summary.institutionLabel} modernising their ${summary.categoryLabel} facilities.`;
  }
}
