import { SolutionCardDto, SolutionsTaxonomy, DataWatermarks, CaseStudyDto } from './types/solutions-card.types';

export interface PublishedPageRecord {
  readonly slug: string;
  readonly title: string;
  readonly published: boolean;
  readonly template?: string | null;
  readonly pageData?: unknown;
  readonly content?: string | null;
}

export interface ISolutionsRepository {
  fetchActiveCards(): Promise<SolutionCardDto[]>;
  fetchPublishedSlugs(): Promise<Set<string>>;
  fetchTaxonomy(): Promise<SolutionsTaxonomy | null>;
  fetchDataWatermarks(): Promise<DataWatermarks>;
  fetchCaseStudies(): Promise<CaseStudyDto[]>;
  fetchCmsVersion?(): Promise<number>;
  fetchPublishedPages?(): Promise<PublishedPageRecord[]>;
}
