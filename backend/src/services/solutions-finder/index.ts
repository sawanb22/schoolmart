import prisma from '../../lib/prisma';
import { PrismaSolutionsRepository } from './prisma-solutions.repository';
import { SolutionsIndexService } from './solutions-index.service';
import { AIProviderFactory } from './ai-providers';
import { IntentScorerService } from './intent-scorer.service';
import { FinderService } from './finder.service';
import type { SearchSite } from './types/solutions-search.types';

export * from './types/solutions-card.types';
export * from './types/solutions-search.types';
export * from './taxonomy.validator';
export * from './solutions-repository.interface';
export * from './prisma-solutions.repository';
export * from './in-memory-solutions.repository';
export * from './solutions-index.service';
export * from './page-solutions-extractor';
export * from './ai-providers';
export * from './intent-scorer.service';
export * from './catalog-recommendations.service';
export * from './search-page-suggestions.service';
export * from './conversation';
export * from './finder.service';
export * from './privacy';

export const solutionsRepository = new PrismaSolutionsRepository(prisma);
export const solutionsIndexService = new SolutionsIndexService(solutionsRepository);
export const solutionsAIProvider = AIProviderFactory.create();
export const intentScorerService = new IntentScorerService(solutionsIndexService, solutionsAIProvider);
export const finderService = new FinderService({
  indexService: solutionsIndexService,
  intentScorer: intentScorerService,
  findProducts: args => prisma.product.findMany(args),
  findProductCategories: (site: SearchSite) => prisma.category.findMany({
    where: {
      product: { some: { active: true } },
      ...(site === 'wondergarten' ? { page: 'furniture' } : {}),
    },
    select: { name: true, slug: true },
    orderBy: { slug: 'asc' },
  }),
});

export function stopSolutionsIndexer(): void {
  solutionsIndexService.stop();
}
