import { beforeEach, describe, expect, it, vi } from 'vitest';
import { InMemorySolutionsRepository } from '../../src/services/solutions-finder/in-memory-solutions.repository';
import { SolutionsIndexService } from '../../src/services/solutions-finder/solutions-index.service';
import { IntentScorerService } from '../../src/services/solutions-finder/intent-scorer.service';
import { LocalRuleNLPProvider } from '../../src/services/solutions-finder/ai-providers/local-nlp.provider';
import { ResilientAIProvider } from '../../src/services/solutions-finder/ai-providers/ai-provider.factory';
import type { IAIProvider } from '../../src/services/solutions-finder/ai-providers/ai-provider.interface';
import type { SolutionCardDto, SolutionsTaxonomy } from '../../src/services/solutions-finder/types/solutions-card.types';

const now = new Date('2026-01-01T00:00:00Z');

const taxonomy: SolutionsTaxonomy = {
  categories: [
    { id: 'furniture', label: 'Furniture & Interiors', shortLabel: 'Furniture', letterCode: 'A', subcategories: ['Classroom Furniture'] },
    { id: 'labs', label: 'Science & Healthcare Labs', shortLabel: 'Labs', letterCode: 'B', subcategories: ['Physics Laboratories'] },
    { id: 'ai-tech', label: 'AI & Technology Infrastructure', shortLabel: 'AI & Tech', letterCode: 'C', subcategories: ['AI & Machine Learning Labs'] },
  ],
  institutions: [
    { id: 'all', label: 'All Educational Institutions', shortLabel: 'All' },
    { id: 'schools', label: 'K-12 & International Schools', shortLabel: 'Schools' },
    { id: 'universities', label: 'Universities (State & Private)', shortLabel: 'Universities' },
  ],
};

const publishedPages = [
  {
    slug: 'labs',
    title: 'Labs & Innovation',
    published: true,
    template: 'labs',
    pageData: {
      heroTitle: 'Labs & Innovation',
      heroSubtitle: 'Robotics and science laboratories.',
      cards: [{ title: 'Robotics Lab', slug: 'robotics-lab' }],
    },
  },
  {
    slug: 'ai-ml',
    title: 'AI & ML',
    published: true,
    template: 'ai-ml',
    pageData: {
      heroTitle: 'AI & ML',
      heroSubtitle: 'AI learning stations.',
      cards: [{ title: 'AI Learning Station', slug: 'ai-learning-station' }],
    },
  },
  {
    slug: 'wondergarten-furniture',
    title: 'Kindergarten Furniture',
    published: true,
    pageData: {
      heroTitle: 'Kindergarten Furniture',
      heroSubtitle: 'Wooden nursery chairs and classroom tables.',
    },
  },
  {
    slug: 'wondergarten-page-complete-setup',
    title: 'Complete Furniture Setup',
    published: true,
    pageData: {
      heroTitle: 'Complete Furniture Setup',
      heroSubtitle: 'Nursery chairs and tables.',
      cards: [{ title: 'Play Checklist', slug: 'play-checklist' }],
    },
  },
  {
    slug: 'wondergarten-page-learning-resources',
    title: 'Learning Resources',
    published: true,
    pageData: {
      heroTitle: 'Nursery Learning Resources',
      heroSubtitle: 'Hands-on learning resources.',
    },
  },
  {
    slug: 'wondergarten-page-learning-spaces',
    title: 'Learning Spaces',
    published: true,
    pageData: { heroTitle: 'Learning Spaces', heroSubtitle: 'Rooms for nursery learning.' },
  },
  {
    slug: 'wondergarten-room-story-room',
    title: 'Story Room',
    published: true,
    pageData: { heroTitle: 'Story Room', heroSubtitle: 'Storytelling nursery room.' },
  },
  {
    slug: 'wondergarten-page-projects',
    title: 'Projects',
    published: true,
    pageData: {
      heroTitle: 'Projects',
      heroSubtitle: 'Delivered early-years projects.',
      wondergartenProjects: { caseStudies: [
        { slug: 'oak', title: 'Oak Campus', published: true, visible: true },
        { slug: 'hidden', title: 'Hidden Campus', published: false },
        { slug: 'private', title: 'Private Campus', published: true, noindex: true },
      ] },
    },
  },
  {
    slug: 'contact-us',
    title: 'Contact Us',
    published: true,
    pageData: { heroTitle: 'Contact Us' },
  },
  {
    slug: 'wondergarten-room-secret',
    title: 'Secret Room',
    published: true,
    pageData: { wondergartenLearningSpace: { published: false } },
  },
  {
    slug: 'unpublished-page',
    title: 'Unpublished',
    published: false,
    pageData: { heroTitle: 'Unpublished' },
  },
];

function makeCard(overrides: Partial<SolutionCardDto>): SolutionCardDto {
  return {
    id: 1,
    cardSlug: 'card',
    targetSlug: 'labs',
    sectionAnchor: null,
    categorySlug: 'labs',
    subcategorySlug: 'Physics Laboratories',
    secondaryCategorySlugs: [],
    title: 'Labs Planning',
    summary: 'Plan and equip science facilities.',
    inclusions: ['Lab layout', 'Equipment planning', 'Installation support'],
    badge: 'Campus Solution',
    imageUrl: '/images/labs.jpg',
    keywords: ['labs', 'science'],
    institutionTypes: ['all'],
    relatedCardSlugs: [],
    priority: 70,
    active: true,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

const cards: SolutionCardDto[] = [
  makeCard({ id: 1, cardSlug: 'main-robotics-target', targetSlug: 'ai-ml/ai-learning-station', categorySlug: 'ai-tech', title: 'AI Learning Station', summary: 'Interactive AI learning stations.', keywords: ['ai', 'learning', 'station'], priority: 90 }),
  makeCard({ id: 2, cardSlug: 'main-robotics-lab', targetSlug: 'labs/robotics-lab', categorySlug: 'labs', title: 'Robotics Lab Setup', summary: 'Turnkey robotics lab for schools.', keywords: ['robotics', 'lab', 'maker'], priority: 80 }),
  makeCard({ id: 3, cardSlug: 'main-labs-hub', targetSlug: 'labs', categorySlug: 'labs', title: 'Labs Planning Hub', summary: 'Plan science and robotics labs.', keywords: ['labs', 'planning'], priority: 70 }),
  makeCard({ id: 4, cardSlug: 'main-contact', targetSlug: 'contact-us', categorySlug: 'labs', title: 'Contact Page Card', summary: 'Should not appear because contact is excluded.', keywords: ['contact'], priority: 95 }),
  makeCard({ id: 5, cardSlug: 'main-missing', targetSlug: 'unpublished-page', categorySlug: 'labs', title: 'Unpublished Target Card', summary: 'Should not appear.', keywords: ['unpublished'], priority: 96 }),
  makeCard({ id: 6, cardSlug: 'wg-furniture-plan', targetSlug: 'wondergarten-furniture', categorySlug: 'furniture', title: 'Kindergarten Furniture Planning', summary: 'Plan nursery chairs and kindergarten furniture.', keywords: ['nursery', 'chairs', 'furniture', 'kindergarten'], priority: 85 }),
  makeCard({ id: 7, cardSlug: 'wg-setup-play', targetSlug: 'wondergarten-page-complete-setup/play-checklist', categorySlug: 'furniture', title: 'Nursery Play Checklist', summary: 'Plan nursery chairs and play areas.', keywords: ['nursery', 'chairs', 'play'], priority: 60 }),
  makeCard({ id: 8, cardSlug: 'wg-secret', targetSlug: 'wondergarten-page-secret/x', categorySlug: 'furniture', title: 'Secret Room Card', summary: 'Should not appear.', keywords: ['secret'], priority: 99 }),
  makeCard({ id: 9, cardSlug: 'wg-resources', targetSlug: 'wondergarten-page-learning-resources', categorySlug: 'furniture', title: 'Nursery Learning Resources', summary: 'Nursery chairs, tables and learning resources.', keywords: ['nursery', 'chairs', 'resources'], priority: 55 }),
];

const caseStudies = [
  { id: 1, title: 'Real Lab Project', slug: 'real-lab-project', description: 'Delivered lab project.', imageUrl: 'https://images.example.com/lab.jpg', active: true },
  { id: 2, title: 'Broken Slug Project', slug: '../bad', description: 'Invalid slug.', imageUrl: 'javascript:alert(1)', active: true },
];

function makeIndex(caseStudyRows = caseStudies, cardRows = cards) {
  const repository = new InMemorySolutionsRepository(
    cardRows,
    publishedPages.filter(page => page.published).map(page => page.slug),
    taxonomy,
    caseStudyRows,
    1,
    publishedPages,
  );
  return new SolutionsIndexService(repository);
}

describe('site-scoped solutions index and intent scoring', () => {
  let index: SolutionsIndexService;

  beforeEach(async () => {
    vi.restoreAllMocks();
    index = makeIndex();
    await index.rebuild();
  });

  it('compiles site scoped cards and published pages including nested rooms', () => {
    const mainCards = index.getSiteCards('main').map(card => card.cardSlug);
    const wonderCards = index.getSiteCards('wondergarten').map(card => card.cardSlug);
    expect(mainCards).toEqual(expect.arrayContaining(['main-robotics-target', 'main-robotics-lab', 'main-labs-hub']));
    expect(mainCards).not.toContain('wg-furniture-plan');
    expect(mainCards).not.toContain('main-contact');
    expect(mainCards).not.toContain('main-missing');
    expect(wonderCards).toEqual(expect.arrayContaining(['wg-furniture-plan', 'wg-setup-play', 'wg-resources']));
    expect(wonderCards).not.toContain('main-robotics-lab');
    expect(wonderCards).not.toContain('wg-secret');

    expect(index.getCardTargetUrl('main', 'main-robotics-lab')).toBe('/labs/robotics-lab');
    expect(index.getCardTargetUrl('main', 'main-robotics-target')).toBe('/ai-ml/ai-learning-station');
    expect(index.getCardTargetUrl('wondergarten', 'wg-setup-play')).toBe('/complete-setup');
    expect(index.getCardTargetUrl('main', 'wg-furniture-plan')).toBeUndefined();

    const mainPaths = index.getPublishedFinderPages('main').map(page => page.targetUrl);
    expect(mainPaths).toContain('/labs');
    expect(mainPaths).not.toContain('/furniture');
    const wonderPaths = index.getPublishedFinderPages('wondergarten').map(page => page.targetUrl);
    expect(wonderPaths).toEqual(expect.arrayContaining(['/furniture', '/complete-setup', '/learning-resources']));
    expect(wonderPaths).not.toContain('/labs');
    expect(index.getPublishedFinderPages('wondergarten').find(page => page.slug === 'wondergarten-page-learning-resources')?.targetUrl).toBe('/learning-resources');
  });

  it('restricts Wondergarten curated links to published rooms, projects and parents', async () => {
    const localCards = [
      makeCard({ id: 10, cardSlug: 'wg-room-nested', targetSlug: 'wondergarten-page-learning-spaces/story-room', title: 'Story Room' }),
      makeCard({ id: 11, cardSlug: 'wg-room-direct', targetSlug: 'wondergarten-room-story-room', title: 'Story Room Direct' }),
      makeCard({ id: 12, cardSlug: 'wg-project', targetSlug: 'wondergarten-page-projects/oak', title: 'Oak Campus' }),
      makeCard({ id: 13, cardSlug: 'wg-hidden-room', targetSlug: 'wondergarten-page-learning-spaces/secret', title: 'Secret Room' }),
      makeCard({ id: 14, cardSlug: 'wg-hidden-project', targetSlug: 'wondergarten-page-projects/hidden', title: 'Hidden Project' }),
      makeCard({ id: 15, cardSlug: 'wg-private-project', targetSlug: 'wondergarten-page-projects/private', title: 'Private Project' }),
      makeCard({ id: 16, cardSlug: 'main-science-detail', targetSlug: 'labs/robotics-lab', title: 'Robotics Lab' }),
    ];
    const local = makeIndex(caseStudies, localCards);
    await local.rebuild();
    expect(local.getCardTargetUrl('wondergarten', 'wg-room-nested')).toBe('/learning-spaces/story-room');
    expect(local.getCardTargetUrl('wondergarten', 'wg-room-direct')).toBe('/learning-spaces/story-room');
    expect(local.getCardTargetUrl('wondergarten', 'wg-project')).toBe('/projects/oak');
    expect(local.getCardTargetUrl('wondergarten', 'wg-hidden-room')).toBe('/learning-spaces');
    expect(local.getCardTargetUrl('wondergarten', 'wg-hidden-project')).toBe('/projects');
    expect(local.getCardTargetUrl('wondergarten', 'wg-private-project')).toBe('/projects');
    expect(local.getCardTargetUrl('main', 'wg-room-nested')).toBeUndefined();
    expect(local.getCardTargetUrl('main', 'main-science-detail')).toBe('/labs/robotics-lab');
  });

  it('returns grounded, site scoped recommendations with real case studies only', async () => {
    const scorer = new IntentScorerService(index, new LocalRuleNLPProvider());
    const refined = await scorer.generateProposal({ queryText: '30 wooden chairs for nursery' }, undefined, { site: 'main' });
    const summaryText = `${refined.requirementSummary.narrative || ''} ${refined.requirementSummary.scale || ''}`;
    expect(summaryText).toContain('30');
    expect(summaryText).not.toContain('20');

    const main = await scorer.generateProposal({ queryText: 'robotics lab' }, undefined, { site: 'main' });
    expect(main.curatedSolutions.map(card => card.cardSlug)).toEqual(expect.arrayContaining(['main-robotics-lab']));
    expect(main.curatedSolutions.map(card => card.cardSlug)).not.toContain('main-robotics-target');
    expect(main.curatedSolutions.every(card => card.targetUrl.startsWith('/') && !card.targetUrl.startsWith('/p/'))).toBe(true);
    expect(main.caseStudies.map(cs => cs.slug)).toEqual(['real-lab-project']);
    expect(main.complementaryInfra.every(card => !card.targetUrl.includes('wondergarten'))).toBe(true);

    const wonder = await scorer.generateProposal({ queryText: '20 chairs for nursery' }, undefined, { site: 'wondergarten' });
    expect(wonder.curatedSolutions.length).toBeGreaterThan(0);
    expect(wonder.curatedSolutions.every(card => ['/furniture', '/complete-setup', '/learning-resources'].includes(card.targetUrl))).toBe(true);
    expect(wonder.caseStudies).toEqual([]);
    expect(wonder.complementaryInfra.every(card => card.targetUrl !== '/labs/robotics-lab' && card.targetUrl !== '/ai-ml/ai-learning-station')).toBe(true);

    const isolated = await scorer.generateProposal({ queryText: 'robotics lab' }, undefined, { site: 'wondergarten' });
    expect(isolated.curatedSolutions.map(card => card.cardSlug)).not.toContain('main-robotics-lab');
    expect(isolated.curatedSolutions.every(card => !card.targetUrl.startsWith('/labs'))).toBe(true);

    const emptyCaseIndex = makeIndex([]);
    await emptyCaseIndex.rebuild();
    const withoutCases = await new IntentScorerService(emptyCaseIndex, new LocalRuleNLPProvider())
      .generateProposal({ queryText: 'robotics lab' }, undefined, { site: 'main' });
    expect(withoutCases.caseStudies).toEqual([]);
  });

  it('respects explicit hints over query keywords and falls back to local deterministic scoring', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const scorer = new IntentScorerService(index, new LocalRuleNLPProvider());
    const proposal = await scorer.generateProposal(
      { queryText: 'chairs for schools', institutionHint: 'universities', categoryHint: 'labs' },
      undefined,
      { site: 'main' },
    );
    expect(proposal.requirementSummary.institutionId).toBe('universities');
    expect(proposal.requirementSummary.institutionLabel).toBe('Universities (State & Private)');
    expect(proposal.requirementSummary.categoryId).toBe('labs');
    expect(proposal.requirementSummary.categoryLabel).toBe('Science & Healthcare Labs');
  });

  it('uses provider selection order and ignores ungrounded AI card content', async () => {
    const aiProvider: IAIProvider = {
      name: 'fixture-ai',
      isAvailable: () => true,
      extractIntent: async () => {
        throw new Error('should not be called');
      },
      discoverSolutions: async () => ({
        sectionA: { headline: 'Solutions for your Campus: Labs', narrative: 'We understand your lab requirement.', userTags: ['Labs'] },
        categoryId: 'labs',
        categoryLabel: 'Science & Healthcare Labs',
        institutionId: 'all',
        institutionLabel: 'All Educational Institutions',
        scopeTags: ['Planning'],
        selectedPageSlugs: ['main-labs-hub', 'main-robotics-target', 'main-robotics-lab'],
        selectedCardSlugs: ['main-labs-hub', 'main-robotics-target', 'main-robotics-lab'],
        complementaryCategories: [],
        confidenceScore: 0.93,
        providerName: 'fixture-ai',
        rawLatencyMs: 1,
      }),
      extractPageCards: async () => ({
        cards: [
          { slug: 'labs', cardSlug: 'main-labs-hub', title: 'Invented Title', summary: 'Invented summary', inclusions: ['Invented inclusion'], whyRelevant: '<b>Grounded reason</b>' },
        ],
        providerName: 'fixture-ai',
        rawLatencyMs: 1,
      }),
    };
    const scorer = new IntentScorerService(index, aiProvider);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const proposal = await scorer.generateProposal({ queryText: 'campus' }, undefined, { site: 'main' });
    expect(proposal.curatedSolutions.map(card => card.cardSlug)).toEqual(['main-labs-hub', 'main-robotics-target', 'main-robotics-lab']);
    const first = proposal.curatedSolutions[0];
    expect(first.title).toBe('Labs Planning Hub');
    expect(first.summary).toBe('Plan science and robotics labs.');
    expect(first.inclusions).toEqual(['Lab layout', 'Equipment planning', 'Installation support']);
    expect(first.whyRelevant).toBe('Grounded reason');
    expect(first.whyRelevant).not.toContain('<');
  });

  it('falls back deterministically when the configured provider fails', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const failing: IAIProvider = {
      name: 'broken-provider',
      isAvailable: () => true,
      extractIntent: async () => { throw new Error('provider unavailable'); },
      discoverSolutions: async () => { throw new Error('provider unavailable'); },
      extractPageCards: async () => { throw new Error('provider unavailable'); },
    };
    const scorer = new IntentScorerService(index, new ResilientAIProvider(failing, new LocalRuleNLPProvider()));
    const proposal = await scorer.generateProposal({ queryText: 'robotics lab' }, undefined, { site: 'main' });
    expect(proposal.provider).toBe('local-nlp');
    expect(proposal.curatedSolutions.map(card => card.cardSlug)).toContain('main-robotics-lab');
  });
});
