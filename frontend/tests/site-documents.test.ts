// @vitest-environment node
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { WONDERGARTEN_PATHS, SHARED_PATHS, PREVIEW_PREFIX } from '../src/lib/site-paths';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const paths = [...WONDERGARTEN_PATHS, ...SHARED_PATHS, '/admin/pages', '/product/chair', '/completed-projects/school'];
const missing = ['/missing', '/design-planning/extra', '/learning-spaces/unknown', '/login-other'];

it.each(['../vercel.json', '../../vercel.json'])('restricts the preview SPA fallback in %s', file => {
  const rules = JSON.parse(read(file)).rewrites.map(({source}: {source:string}) => new RegExp('^'+source+'$'));
  const serves = (path:string) => rules.some((rule:RegExp) => rule.test(path));
  for (const path of [...paths, '']) expect(serves(PREVIEW_PREFIX + path), path).toBe(true);
  for (const path of missing) expect(serves(PREVIEW_PREFIX + path), path).toBe(false);
  expect(serves('/product/a')).toBe(true);
});

it('keeps Apache document routes aligned with the registry', () => {
  const config = read('../public/.htaccess');
  const pattern = config.match(/RewriteRule (\S+) - \[R=404,L\]/)?.[1];
  expect(pattern).toBeDefined();
  const rejected = new RegExp(pattern!);
  for (const path of paths) expect(rejected.test(path.slice(1)),path).toBe(false);
  for (const path of missing) expect(rejected.test(path.slice(1)),path).toBe(true);
});
