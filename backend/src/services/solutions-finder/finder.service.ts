import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { validateCatalogIntent } from './ai-providers/catalog-intent';
import type { ProductCategoryHint } from './ai-providers/ai-provider.interface';
import { recommendCatalogProducts, type CatalogSearchIntent, type FindCatalogProducts } from './catalog-recommendations.service';
import { buildFinderFollowUps, resolveFinderConversation, type ResolvedFinderConversation } from './conversation';
import { recommendSearchPages } from './search-page-suggestions.service';
import type { SolutionsIndexService } from './solutions-index.service';
import type { IntentScorerService } from './intent-scorer.service';
import { cleanPlainText, safePublicPath } from './privacy';
import type {
  FinderQuery,
  FinderReply,
  ProductRecommendationsDto,
  RequirementSummaryDto,
  SearchSite,
} from './types/solutions-search.types';

export class FinderHttpError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = 'FinderHttpError';
  }
}

interface ContinuationContext {
  v: 1;
  site: SearchSite;
  query: string;
  intent?: CatalogSearchIntent;
  proposedUrls: string[];
  initialShown: number;
  totalMatches: number;
  diagnostics?: { provider?: string; traceId?: string };
}

export interface FinderServiceDeps {
  indexService: Pick<SolutionsIndexService, 'ensureFresh' | 'getSiteCards' | 'getPublishedFinderPages'>;
  intentScorer: Pick<IntentScorerService, 'generateProposal'>;
  findProducts: FindCatalogProducts;
  findProductCategories?: (site: SearchSite) => Promise<readonly ProductCategoryHint[]>;
  continuationKey?: () => Buffer;
}

function defaultContinuationKey(): Buffer {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('JWT_SECRET is required for continuation tokens');
    }
    return crypto.createHash('sha256').update('schoolmart-finder-local-continuation').digest();
  }
  return crypto.createHmac('sha256', secret).update('schoolmart/finder/products/v1').digest();
}

function isSearchSite(value: unknown): value is SearchSite {
  return value === 'main' || value === 'wondergarten';
}

function parseContinuationContext(value: unknown): ContinuationContext {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new FinderHttpError(410, 'Run the search again to refresh these results.');
  }
  const raw = value as Record<string, unknown>;
  if (raw.v !== 1 || !isSearchSite(raw.site) || typeof raw.query !== 'string' || raw.query.length > 1200) {
    throw new FinderHttpError(410, 'Run the search again to refresh these results.');
  }
  const intent = raw.intent == null ? undefined : validateCatalogIntent(raw.intent);
  if (raw.intent != null && !intent) {
    throw new FinderHttpError(410, 'Run the search again to refresh these results.');
  }
  const proposedUrls = Array.isArray(raw.proposedUrls)
    ? raw.proposedUrls
        .filter((url): url is string => typeof url === 'string' && url.length <= 200 && safePublicPath(url))
        .slice(0, 20)
    : [];
  const initialShown = typeof raw.initialShown === 'number' && Number.isSafeInteger(raw.initialShown) ? raw.initialShown : 0;
  const totalMatches = typeof raw.totalMatches === 'number' && Number.isSafeInteger(raw.totalMatches) ? raw.totalMatches : 0;
  if (initialShown < 1 || initialShown > 12 || totalMatches <= initialShown) {
    throw new FinderHttpError(410, 'Run the search again to refresh these results.');
  }
  const diagnosticsRaw = raw.diagnostics;
  const diagnostics = diagnosticsRaw && typeof diagnosticsRaw === 'object' && !Array.isArray(diagnosticsRaw)
    ? {
        ...(typeof (diagnosticsRaw as Record<string, unknown>).provider === 'string'
          ? { provider: cleanPlainText((diagnosticsRaw as Record<string, unknown>).provider, 60) } : {}),
        ...(typeof (diagnosticsRaw as Record<string, unknown>).traceId === 'string'
          ? { traceId: cleanPlainText((diagnosticsRaw as Record<string, unknown>).traceId, 80) } : {}),
      }
    : undefined;
  return {
    v: 1,
    site: raw.site,
    query: raw.query,
    ...(intent ? { intent } : {}),
    proposedUrls,
    initialShown,
    totalMatches,
    ...(diagnostics ? { diagnostics } : {}),
  };
}

export class FinderService {
  constructor(private readonly deps: FinderServiceDeps) {}

  private signingKey(): Buffer {
    return this.deps.continuationKey ? this.deps.continuationKey() : defaultContinuationKey();
  }

  private signContinuation(context: ContinuationContext): string {
    return jwt.sign(context, this.signingKey(), {
      algorithm: 'HS256',
      audience: 'finder-products',
      expiresIn: '30m',
    });
  }

  private clarificationReply(
    input: FinderQuery,
    conversation: ResolvedFinderConversation,
    followUps: string[],
  ): FinderReply {
    const start = Date.now();
    const traceId = `trace-sm-${Date.now().toString(36)}-${crypto.randomBytes(4).toString('hex')}`;
    const quantity = conversation.state.quantity ?? null;
    const capacity = conversation.state.capacity ?? null;
    const requirementSummary: RequirementSummaryDto = {
      intentSummary: 'More detail needed',
      institutionId: input.institution || 'all',
      institutionLabel: input.institution || 'Educational Institutions',
      categoryId: input.category || 'general',
      categoryLabel: input.category || 'Campus Solutions',
      subcategoryLabel: input.subcategory || null,
      scale: quantity ? `${quantity} items` : capacity ? `for ${capacity} people` : null,
      scopeTags: [],
      headline: conversation.clarification,
      narrative: 'Tell us what you need and we will match published services, pages and products.',
      userTags: [],
    };
    return {
      success: true,
      traceId,
      executionTimeMs: Date.now() - start,
      unmatchedFallback: false,
      provider: 'local-nlp',
      confidenceScore: 0,
      requirementSummary,
      curatedSolutions: [],
      complementaryInfra: [],
      caseStudies: [],
      productRecommendations: {
        status: 'ready',
        requestedQuantity: quantity,
        requestedCapacity: capacity,
        placement: 'supporting',
        matches: [],
        related: [],
        totalMatches: 0,
        hasMore: false,
      },
      planningSolutions: [],
      verticalPages: [],
      site: input.site,
      clarification: conversation.clarification,
      followUps,
    };
  }

  async search(input: FinderQuery): Promise<FinderReply> {
    const conversation = resolveFinderConversation(input);
    const followUps = buildFinderFollowUps(conversation, input.site);
    if (conversation.clarification) {
      return this.clarificationReply(input, conversation, followUps);
    }

    await this.deps.indexService.ensureFresh();

    let productCategories: readonly ProductCategoryHint[] = [];
    if (this.deps.findProductCategories) {
      try {
        productCategories = await this.deps.findProductCategories(input.site);
      } catch {
        productCategories = [];
      }
    }

    const { catalogIntent, ...proposal } = await this.deps.intentScorer.generateProposal(
      {
        queryText: conversation.effectiveQuery,
        institutionHint: input.institution || null,
        categoryHint: input.category || null,
        subcategoryHint: input.subcategory || null,
      },
      productCategories,
      { site: input.site },
    );

    const proposedUrls = [...proposal.curatedSolutions, ...proposal.complementaryInfra]
      .map(card => card.targetUrl)
      .filter(url => typeof url === 'string' && url.startsWith('/product/') && safePublicPath(url));
    const diagnostics = { provider: proposal.provider, traceId: proposal.traceId };

    const productRecommendations = await recommendCatalogProducts(
      conversation.effectiveQuery,
      this.deps.findProducts,
      proposedUrls,
      {
        site: input.site,
        intent: catalogIntent,
        diagnostics,
        includeProposedProductsWhenPrimary: true,
        limit: 12,
      },
    );

    if (productRecommendations.hasMore) {
      const context: ContinuationContext = {
        v: 1,
        site: input.site,
        query: conversation.effectiveQuery,
        ...(catalogIntent ? { intent: catalogIntent } : {}),
        proposedUrls,
        initialShown: productRecommendations.matches.length,
        totalMatches: productRecommendations.totalMatches,
        diagnostics,
      };
      productRecommendations.continuationToken = this.signContinuation(context);
    }

    const suggestions = recommendSearchPages(
      {
        query: conversation.effectiveQuery,
        catalogIntent,
        category: proposal.requirementSummary.categoryId,
        subcategory: input.subcategory || null,
        placement: productRecommendations.placement,
        curated: proposal.curatedSolutions,
      },
      this.deps.indexService.getSiteCards(input.site),
      this.deps.indexService.getPublishedFinderPages(input.site),
    );
    const suggestedPaths = new Set(
      suggestions.verticalPages.map(page => page.targetUrl.toLowerCase()),
    );

    return {
      ...proposal,
      complementaryInfra: proposal.complementaryInfra.filter(
        card => !suggestedPaths.has(card.targetUrl.toLowerCase()),
      ),
      productRecommendations,
      ...suggestions,
      site: input.site,
      followUps,
    };
  }

  async loadMoreProducts(
    site: SearchSite,
    token: string,
    offset: number,
  ): Promise<ProductRecommendationsDto> {
    if (!isSearchSite(site)) {
      throw new FinderHttpError(400, 'A valid search site is required.');
    }
    if (typeof token !== 'string' || !token.trim()) {
      throw new FinderHttpError(400, 'A search token and valid result offset are required.');
    }
    if (typeof offset !== 'number' || !Number.isSafeInteger(offset) || offset < 0) {
      throw new FinderHttpError(400, 'A valid result offset is required.');
    }

    let context: ContinuationContext;
    try {
      const decoded = jwt.verify(token, this.signingKey(), {
        audience: 'finder-products',
        algorithms: ['HS256'],
      });
      context = parseContinuationContext(decoded);
    } catch (err) {
      if (err instanceof FinderHttpError) throw err;
      throw new FinderHttpError(410, 'Run the search again to refresh these results.');
    }

    if (context.site !== site) {
      throw new FinderHttpError(400, 'Continuation does not match this search site.');
    }
    if (offset < context.initialShown || offset > context.totalMatches) {
      throw new FinderHttpError(400, 'The result offset is outside the saved search context.');
    }

    try {
      const page = await recommendCatalogProducts(
        context.query,
        this.deps.findProducts,
        context.proposedUrls,
        {
          site,
          intent: context.intent,
          diagnostics: context.diagnostics,
          offset,
          limit: 12,
          includeProposedProductsWhenPrimary: true,
          throwOnLookupError: true,
        },
      );
      if (page.hasMore) {
        page.continuationToken = this.signContinuation(context);
      }
      return page;
    } catch (err) {
      if (err instanceof FinderHttpError) throw err;
      throw new FinderHttpError(503, 'Unable to load additional products. Please try again.');
    }
  }
}
