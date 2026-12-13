import { describe, expect, it } from 'vitest';
import { inspectCardLink, normalizeCardHref } from './cms-routing';

describe('legacy CMS page links', () => {
  it('normalizes stored paths while retaining queries and fragments', () => {
    expect(normalizeCardHref('/p/kindergarten-design?view=1#section')).toBe('/kindergarten-design?view=1#section');
    expect(normalizeCardHref('p/library-innovations')).toBe('/library-innovations');
    expect(inspectCardLink('/p/composite-skill-lab').slug).toBe('composite-skill-lab');
  });
  it('preserves external URLs and unrelated paths', () => {
    expect(normalizeCardHref('https://example.org/p/page')).toBe('https://example.org/p/page');
    expect(normalizeCardHref('//example.org/p/page')).toBe('https://example.org/p/page');
    expect(normalizeCardHref('/products/chair')).toBe('/products/chair');
  });
});
