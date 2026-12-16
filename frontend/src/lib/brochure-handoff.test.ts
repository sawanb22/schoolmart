import { expect, it } from 'vitest';
import { validBrochureSlug, brochureHandoffUrl } from './brochure-handoff';

it('accepts published catalogue card slugs only', () => {
  expect(validBrochureSlug('early-learning')).toBe('early-learning');
  expect(validBrochureSlug(12)).toBeNull();
  expect(validBrochureSlug('../file')).toBeNull();
  expect(() => brochureHandoffUrl('../file')).toThrow();
  expect(brochureHandoffUrl('early-learning')).toContain('/catalogues?brochure=early-learning');
  expect(brochureHandoffUrl('early-learning')).not.toContain('/p/');
});
