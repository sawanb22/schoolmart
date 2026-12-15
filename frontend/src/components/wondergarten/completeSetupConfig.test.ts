import { EXAMPLE_SETUP_PACKAGES } from './completeSetupFixtures.test-helper';
import { describe, expect, it } from 'vitest';
import {
  assessPackageCompleteness,

  buildSetupConsultationHref,
  buildSetupPlannerHref,
  cleanSetupSlug,
  COMPLETE_SETUP_PAGE_DATA_KEY,
  COMPLETE_SETUP_PAGE_KEY,
  COMPLETE_SETUP_ROUTE_PATH,
  completeSetupConfig,
  isCleanCompleteSetupHref,
  resolvePublishedSetupHref,
  toCompleteSetupBannerAction,
} from './completeSetupConfig';

describe('completeSetupConfig', () => {
  it('provides clean assessment-to-handover defaults without /p/ routes or kindergarten legacy images', () => {
    const config = completeSetupConfig(undefined);

    expect(COMPLETE_SETUP_PAGE_KEY).toBe('wondergarten-page-complete-setup');
    expect(COMPLETE_SETUP_PAGE_DATA_KEY).toBe('wondergartenCompleteSetup');
    expect(COMPLETE_SETUP_ROUTE_PATH).toBe('/complete-setup');
    expect(config.journey.stages).toHaveLength(8);
    expect(config.journey.stages[0].label).toBe('Site Assessment');
    expect(config.journey.stages[7].label).toBe('Final Handover');
    expect(config.transformations.items).toHaveLength(1);
    expect(config.packagesSection.packages).toHaveLength(0);
    expect(config.hero.heroImage.src).not.toContain('/images/kindergarten/');
    expect(config.closingCta.image.src).not.toContain('/images/kindergarten/');
    expect(JSON.stringify(config)).not.toContain('/p/');
  });

  it('unwraps wondergartenCompleteSetup pageData payloads and preserves edited stage order', () => {
    const base = completeSetupConfig(undefined);
    const reorderedStages = [base.journey.stages[7], base.journey.stages[0]];

    const config = completeSetupConfig({
      wondergartenCompleteSetup: {
        hero: { heading: { title: 'Custom Turnkey Campus Flow' } },
        journey: { stages: reorderedStages },
      },
    });

    expect(config.hero.heading.title).toBe('Custom Turnkey Campus Flow');
    expect(config.journey.stages.map((stage) => stage.id)).toEqual(['proc-8', 'proc-1']);
  });

  it('passes /kindergarten-planner?package=<slug> only when /kindergarten-planner is published and slug is valid', () => {
    expect(buildSetupPlannerHref('signature-wing-setup')).toBeNull();
    expect(buildSetupPlannerHref('signature-wing-setup', new Set(['/complete-setup']))).toBeNull();
    expect(
      buildSetupPlannerHref('', new Set(['/kindergarten-planner']))
    ).toBeNull();

    expect(
      buildSetupPlannerHref(' Signature Wing Setup ', new Set(['/kindergarten-planner']))
    ).toBeNull();
    expect(buildSetupPlannerHref('bad/slug', new Set(['/kindergarten-planner']))).toBeNull();
    expect(assessPackageCompleteness({ ...EXAMPLE_SETUP_PACKAGES[0], slug: 'bad/slug' }, []).canLaunchPlanner).toBe(false);
    expect(cleanSetupSlug('  Foundation--Room/01  ')).toBe('foundation-room-01');
  });

  it('builds a clean consultation fallback link for selected packages', () => {
    const href = buildSetupConsultationHref({
      title: 'Signature Kindergarten Wing',
      slug: 'signature-wing-setup',
    });

    expect(href).toContain('/request-quote?');
    expect(href).toContain('ref_sol=Signature+Kindergarten+Wing');
    expect(href).toContain('ref_intent=Complete+setup+package%3A+signature-wing-setup');
    expect(href).not.toContain('/p/');
  });

  it('detects incomplete package details without discarding partial records', () => {
    const config = completeSetupConfig(undefined);
    const criteria = config.packagesSection.criteria;
    const partialPkg = {
      id: 'pkg-partial',
      slug: '',
      badge: 'Draft',
      title: 'Starter Corner',
      tagline: '',
      summary: '',
      recommendedFor: '',
      highlights: [],
      comparisonValues: { 'crit-spatial': '2D concept sketch' },
      tone: 'sky' as const,
      ctaLabel: '',
      visible: true,
    };

    const status = assessPackageCompleteness(partialPkg, criteria);
    expect(status.isComplete).toBe(false);
    expect(status.canLaunchPlanner).toBe(false);
    expect(status.missingCriteriaCount).toBe(4);
    expect(status.missingFields).toEqual(
      expect.arrayContaining(['slug', 'summary', 'deliverables', 'comparison details'])
    );
  });

  it('rejects /p/ and unsafe links cleanly while allowing clean anchors and published routes', () => {
    expect(isCleanCompleteSetupHref('/p/complete-setup')).toBe(false);
    expect(isCleanCompleteSetupHref('javascript:alert(1)')).toBe(false);
    expect(isCleanCompleteSetupHref('#setup-packages')).toBe(true);
    expect(isCleanCompleteSetupHref('/kindergarten-planner?package=foundation-room-setup')).toBe(true);

    expect(
      resolvePublishedSetupHref('/kindergarten-planner', new Set(['/complete-setup']))
    ).toBe('');
    expect(
      resolvePublishedSetupHref('/kindergarten-planner', new Set(['/kindergarten-planner']))
    ).toBe('/kindergarten-planner');
    expect(toCompleteSetupBannerAction({ label: 'Legacy', href: '/p/old' })).toBeUndefined();
  });
});
