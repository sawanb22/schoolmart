import { describe, expect, it } from 'vitest';
import {
  buildFinderFollowUps,
  resolveFinderConversation,
} from '../../src/services/solutions-finder/conversation';
import type { FinderQuery } from '../../src/services/solutions-finder/types/solutions-search.types';

function query(overrides: Partial<FinderQuery> = {}): FinderQuery {
  return { site: 'wondergarten', query: '20 chairs for nursery', ...overrides };
}

describe('finder conversation refinement', () => {
  it('preserves context and supersedes the old count', () => {
    const first = resolveFinderConversation(query());
    expect(first.effectiveQuery).toBe('20 chairs for nursery');
    expect(first.state).toMatchObject({ items: ['chairs'], setting: 'nursery', quantity: 20 });
    expect(first.clarification).toBeUndefined();

    const refined = resolveFinderConversation(query({
      previousQueries: ['20 chairs for nursery'],
      query: 'make that 30, wooden only',
    }));
    expect(refined.effectiveQuery).toBe('30 wooden chairs for nursery');
    expect(refined.effectiveQuery).not.toContain('20');
    expect(refined.state).toMatchObject({
      items: ['chairs'],
      setting: 'nursery',
      quantity: 30,
      attributes: ['wooden'],
    });
    expect(refined.clarification).toBeUndefined();
  });

  it('supports attribute-only refinements and additive items', () => {
    const attributes = resolveFinderConversation(query({
      previousQueries: ['20 chairs for nursery'],
      query: 'wooden only',
    }));
    expect(attributes.effectiveQuery).toBe('20 wooden chairs for nursery');
    expect(attributes.state.quantity).toBe(20);

    const bareCount = resolveFinderConversation(query({
      previousQueries: ['chairs'],
      query: 'for 20',
    }));
    expect(bareCount.effectiveQuery).toBe('20 chairs');
    expect(bareCount.state.quantity).toBe(20);

    const added = resolveFinderConversation(query({
      previousQueries: ['20 chairs for nursery'],
      query: 'also add tables',
    }));
    expect(added.effectiveQuery).toBe('20 chairs and tables for nursery');
    expect(added.state.items).toEqual(['chairs', 'tables']);
    expect(added.state.quantity).toBe(20);
  });

  it('preserves requested quantity and capacity separately through refinements', () => {
    const initial = resolveFinderConversation(query({ query: '20 chairs for 30 students' }));
    expect(initial.state).toMatchObject({ items: ['chairs'], quantity: 20, capacity: 30 });
    expect(initial.effectiveQuery).toBe('20 chairs for 30 students');

    const refined = resolveFinderConversation(query({
      previousQueries: ['20 chairs for 30 students'],
      query: 'for 40 students',
    }));
    expect(refined.state).toMatchObject({ items: ['chairs'], quantity: 20, capacity: 40 });
    expect(refined.effectiveQuery).toBe('20 chairs for 40 students');

    const capacityFirst = resolveFinderConversation(query({
      previousQueries: ['for 30 students'],
      query: 'chairs',
    }));
    expect(capacityFirst.state.items).toEqual(['chairs']);
    expect(capacityFirst.state.quantity).toBeUndefined();
    expect(capacityFirst.state.capacity).toBe(30);
    expect(capacityFirst.effectiveQuery).toBe('chairs for 30 students');
  });

  it('tracks exclusions and removes conflicting attributes', () => {
    const result = resolveFinderConversation(query({
      previousQueries: ['20 wooden chairs for nursery'],
      query: 'without wooden',
    }));
    expect(result.state.exclusions).toEqual(['wooden']);
    expect(result.state.attributes).toEqual([]);
    expect(result.effectiveQuery).toBe('20 chairs for nursery without wooden');
  });

  it('asks a specific question when a refinement lacks context', () => {
    const counted = resolveFinderConversation(query({ query: 'make that 30' }));
    expect(counted.clarification).toContain('30');
    expect(counted.clarification).toMatch(/what/i);
    expect(buildFinderFollowUps(counted, 'wondergarten')).toContain('30 chairs');

    const settingOnly = resolveFinderConversation(query({ query: 'for nursery' }));
    expect(settingOnly.clarification).toContain('nursery');

    const attributeOnly = resolveFinderConversation(query({ query: 'wooden only' }));
    expect(attributeOnly.clarification).toContain('wooden');

    const capacityOnly = resolveFinderConversation(query({ query: 'for 40 students' }));
    expect(capacityOnly.clarification).toContain('40');
    expect(capacityOnly.state.capacity).toBe(40);
  });

  it('asks when a quantity is ambiguous and supports start over', () => {
    const ambiguous = resolveFinderConversation(query({ query: '20 or 30 chairs' }));
    expect(ambiguous.clarification).toBe('Should I use 20 or 30 chairs?');

    const reset = resolveFinderConversation(query({
      previousQueries: ['20 chairs for nursery'],
      query: 'start over',
    }));
    expect(reset.effectiveQuery).toBe('');
    expect(reset.clarification).toBe('What product or space are you looking for?');

    const hintOnly = resolveFinderConversation({ site: 'main', query: '', category: 'furniture' });
    expect(hintOnly.effectiveQuery).toBe('');
    expect(hintOnly.clarification).toBeUndefined();
  });

  it('suggests useful follow ups without repeating existing attributes', () => {
    const initial = resolveFinderConversation(query());
    const followUps = buildFinderFollowUps(initial, 'wondergarten');
    expect(followUps).toContain('make that 30');
    expect(followUps).toContain('wooden only');
    expect(followUps).toContain('add tables');

    const refined = resolveFinderConversation(query({
      previousQueries: ['20 chairs for nursery'],
      query: 'make that 30, wooden only',
    }));
    const refinedFollowUps = buildFinderFollowUps(refined, 'wondergarten');
    expect(refinedFollowUps).toContain('make that 40');
    expect(refinedFollowUps).not.toContain('wooden only');
    expect(refinedFollowUps.length).toBeLessThanOrEqual(4);
  });
});
