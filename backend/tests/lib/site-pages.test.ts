import { describe, expect, it } from 'vitest';
import { WONDERGARTEN_PAGES, isWondergartenSlug, validWondergartenNavigation } from '../../src/lib/site-pages';
describe('site ownership', () => {
 it('maps registered pages', () => { expect(WONDERGARTEN_PAGES['/']).toBe('wondergarten-home'); expect(isWondergartenSlug('home')).toBe(false); });
 it('rejects unsafe navigation', () => { expect(validWondergartenNavigation([{label:'Rooms',href:'/learning-spaces'}])).toBe(true); for (const href of ['//evil.test','/\\evil','javascript:alert(1)','/x\nthing']) expect(validWondergartenNavigation([{label:'Bad',href}])).toBe(false); expect(validWondergartenNavigation(Array(21).fill({label:'x',href:'/'}))).toBe(false); });
});
