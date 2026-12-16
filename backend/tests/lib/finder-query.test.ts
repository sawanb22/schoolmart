import { describe, expect, it } from 'vitest';
import { finderPagePath, parseFinderQuery } from '../../src/services/solutions-finder/finder-query';

describe('finder boundaries', () => {
  it('accepts existing Schoolmart links and new refinements', () => {
    expect(parseFinderQuery({ q: '  science   labs ', institutionType: 'school' })).toMatchObject({
      query: 'science labs', institution: 'school', site: 'main',
    });
    expect(parseFinderQuery({ categorySlug: 'furniture' }).category).toBe('furniture');
    expect(parseFinderQuery({ site: 'wondergarten', query: 'for 20', previousQueries: [' chairs '] }))
      .toMatchObject({ site: 'wondergarten', previousQueries: ['chairs'] });
  });
  it('rejects unknown sites, invalid turns and excessive context', () => {
    expect(() => parseFinderQuery({ site: 'other', query: 'chairs' })).toThrow();
    expect(() => parseFinderQuery({ query: 'chairs', previousQueries: [{}] })).toThrow();
    expect(() => parseFinderQuery({ query: 'chairs', previousQueries: Array(5).fill('x') })).toThrow();
    expect(() => parseFinderQuery({ query: ' ' })).toThrow();
  });
  it('separates hosts and excludes hidden or unpublished pages', () => {
    const room = { slug: 'wondergarten-wonder-room', published: true };
    expect(finderPagePath('wondergarten', room)).toBe('/learning-spaces/wonder-room');
    expect(finderPagePath('main', room)).toBeUndefined();
    expect(finderPagePath('wondergarten', { ...room, slug: 'catalogues' })).toBeUndefined();
    expect(finderPagePath('wondergarten', { ...room, published: false })).toBeUndefined();
    expect(finderPagePath('wondergarten', { ...room, pageData: { wondergartenLearningSpace: { published: false } } })).toBeUndefined();
    expect(finderPagePath('main', { ...room, slug: 'labs', pageData: { seo: { noindex: true } } })).toBeUndefined();
    expect(finderPagePath('main', { ...room, slug: '../private' })).toBeUndefined();
  });
});
