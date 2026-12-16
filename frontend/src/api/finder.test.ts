import { expect, it, vi } from 'vitest';
import { findSolutions, loadMoreProducts, refineSearch, type FinderQuery } from './finder';
const post = vi.hoisted(() => vi.fn());
vi.mock('./client', () => ({ default: { post } }));

it('preserves site and filters while bounding user turns', () => {
  const input: FinderQuery = { site: 'wondergarten', category: 'chairs', query: 'for ages 3–5', previousQueries: ['a','b','c','d'] };
  const result = refineSearch(input, ' only wood ');
  expect(result).toEqual({ ...input, query: 'only wood', previousQueries: ['b','c','d','for ages 3–5'] });
  expect(input.previousQueries).toHaveLength(4);
  expect(() => refineSearch(input, ' ')).toThrow();
});
it('rejects a result from the wrong site and sends continuation in the body', async () => {
  post.mockResolvedValueOnce({ data: { site: 'main' } });
  await expect(findSolutions({ site: 'wondergarten', query: 'chair' })).rejects.toThrow('site mismatch');
  post.mockResolvedValueOnce({ data: { matches: [] } });
  await loadMoreProducts('wondergarten', 'example', 12);
  expect(post).toHaveBeenLastCalledWith('/solutions-finder/products', { site: 'wondergarten', token: 'example', offset: 12 }, { signal: undefined });
});
