import { describe, expect, it } from 'vitest';
import {
  cleanOptionList,
  cleanPlannerPackageSlug,
  countCompletedPlannerParameters,
  DEFAULT_PLANNER_CONFIG,
  EMPTY_PLANNER_STATE,
  extractPlannerValue,
  formatPackageLabelFromSlug,
  isCleanPlannerHref,
  kindergartenPlannerConfig,
  PLANNER_PAGE_DATA_KEY,
  PLANNER_PAGE_KEY,
  PLANNER_ROUTE_PATH,
  resolvePlannerFallbackHref,
} from './plannerConfig';

describe('plannerConfig', () => {
  it('defines expected route and CMS storage keys without /p/ prefixes', () => {
    expect(PLANNER_ROUTE_PATH).toBe('/kindergarten-planner');
    expect(PLANNER_PAGE_KEY).toBe('wondergarten-page-kindergarten-planner');
    expect(PLANNER_PAGE_DATA_KEY).toBe('wondergartenKindergartenPlanner');
    expect(kindergartenPlannerConfig(undefined).intro.heading.title).toBe(
      DEFAULT_PLANNER_CONFIG.intro.heading.title
    );
  });

  it('extracts planner data from direct values or pageData wrappers', () => {
    const sample = { intro: { heading: { title: 'Campus Planner Custom' } } };
    expect(extractPlannerValue(undefined, sample)).toBe(sample);
    expect(extractPlannerValue({ [PLANNER_PAGE_DATA_KEY]: sample })).toBe(sample);
    expect(extractPlannerValue({ pageData: { [PLANNER_PAGE_DATA_KEY]: sample } })).toBe(sample);
  });

  it('preserves explicit empty option lists instead of silently falling back to defaults', () => {
    const parsed = kindergartenPlannerConfig({
      plannerInputs: {
        projectTypeOptions: [],
        requiredRoomOptions: [],
        packageLabels: [],
      },
    });
    expect(parsed.plannerInputs.projectTypeOptions).toEqual([]);
    expect(parsed.plannerInputs.requiredRoomOptions).toEqual([]);
    expect(parsed.plannerInputs.packageLabels).toEqual([]);
  });

  it('validates and formats package handoff slugs cleanly and rejects dirty slugs', () => {
    expect(cleanPlannerPackageSlug(' signature-wing-setup ')).toBe('signature-wing-setup');
    expect(cleanPlannerPackageSlug('/p/legacy')).toBe('');
    expect(cleanPlannerPackageSlug('bad/slug')).toBe('');
    expect(formatPackageLabelFromSlug('signature-wing-setup')).toBe('Signature Kindergarten Wing');
    expect(formatPackageLabelFromSlug('custom-discovery-pod')).toBe('Custom Discovery Pod');
  });

  it('enforces clean navigation and publication visibility on fallback contact links', () => {
    expect(isCleanPlannerHref('/p/legacy-contact')).toBe(false);
    expect(isCleanPlannerHref('/contact')).toBe(true);
    expect(isCleanPlannerHref('mailto:hello@wondergarten.in')).toBe(true);

    expect(resolvePlannerFallbackHref('/p/legacy-contact', new Set(['/p/legacy-contact']))).toBe('');
    expect(resolvePlannerFallbackHref('/contact', new Set(['/kindergarten-planner']))).toBe('');
    expect(resolvePlannerFallbackHref('/contact', new Set(['/contact']))).toBe('/contact');
    expect(resolvePlannerFallbackHref('/request-quote', new Set(['/kindergarten-planner']))).toContain(
      '/request-quote'
    );
  });

  it('counts completed planner inputs and deduplicates option lists', () => {
    expect(countCompletedPlannerParameters(EMPTY_PLANNER_STATE)).toBe(0);
    expect(
      countCompletedPlannerParameters({
        projectType: 'New Preschool / Kindergarten',
        studentCapacity: '40–80 students',
        floorArea: '1,200–2,500 sq ft',
        classroomCount: '3–5 classrooms',
        requiredRooms: ['Wonder Room'],
        budgetRange: '₹10–25 Lakhs',
        notes: '',
      })
    ).toBe(6);

    expect(cleanOptionList(['Wonder Room', ' ', 'Wonder Room', 'Story Room'])).toEqual([
      'Wonder Room',
      'Story Room',
    ]);
  });
});
