export interface SearchRequestDto {
  queryText?: string;
  institutionHint?: string | null;
  categoryHint?: string | null;
  subcategoryHint?: string | null;
}

export interface RequirementSummaryDto {
  intentSummary: string;
  institutionId: string;
  institutionLabel: string;
  categoryId: string;
  categoryLabel: string;
  subcategoryLabel?: string | null;
  scale?: string | null;
  scopeTags: string[];
  // Section A: Personalised requirement summary
  headline?: string;
  narrative?: string;
  userTags?: string[];
}

export interface CuratedSolutionDto {
  cardSlug: string;
  targetUrl: string;
  title: string;
  summary: string;
  inclusions: readonly string[];
  badge?: string | null;
  imageUrl?: string | null;
  categorySlug: string;
  whyRelevant: string;
  score: number;
}

export interface ComplementarySolutionDto {
  cardSlug: string;
  targetUrl: string;
  title: string;
  badge?: string | null;
  imageUrl?: string | null;
  categorySlug: string;
  description?: string;
}

export interface ProposalCaseStudyDto {
  title: string;
  slug: string;
  imageUrl?: string | null;
  badge?: string; // "COMPLETED PROJECT" | "CONCEPTUAL DESIGN"
  description?: string;
}

export interface ProposalResponseDto {
  success: boolean;
  traceId: string;
  executionTimeMs: number;
  unmatchedFallback: boolean;
  /** Grounded recommendations were found outside the selected category after it yielded no matches. */
  crossCategoryMatch?: boolean;
  provider: string;
  confidenceScore: number;
  requirementSummary: RequirementSummaryDto;
  curatedSolutions: CuratedSolutionDto[];
  complementaryInfra: ComplementarySolutionDto[];
  caseStudies: ProposalCaseStudyDto[];
}

export interface CatalogProductRecommendationDto {
  id: number;
  name: string;
  imageUrl: string | null;
  reason: string;
  slug: string;
  price?: number | null;
}

export interface ProductRecommendationsDto {
  /** A failed direct catalog lookup leaves the proposal usable and the match count unknown. */
  status: 'ready' | 'unavailable';
  requestedQuantity: number | null;
  requestedCapacity: number | null;
  placement: 'primary' | 'supporting';
  matches: CatalogProductRecommendationDto[];
  related: CatalogProductRecommendationDto[];
  totalMatches: number;
  hasMore: boolean;
  continuationToken?: string;
}

export interface VerticalPageDto {
  title: string;
  targetUrl: string;
  summary: string;
  imageUrl?: string | null;
}

export interface PublicSearchResponseDto extends ProposalResponseDto {
  productRecommendations: ProductRecommendationsDto;
  /** Published planning details relevant to a product request. */
  planningSolutions: CuratedSolutionDto[];
  /** Published landing pages supported by the query and absent from other visible results. */
  verticalPages: VerticalPageDto[];
}

export type SearchSite = 'main' | 'wondergarten';

/** User messages only, oldest first. Never include model output or private session data. */
export interface FinderQuery {
  site: SearchSite;
  query: string;
  previousQueries?: string[];
  institution?: string;
  category?: string;
  subcategory?: string;
}

export interface FinderReply extends PublicSearchResponseDto {
  site: SearchSite;
  clarification?: string;
  followUps: string[];
}
