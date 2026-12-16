// @vitest-environment node
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { fixedSchoolmartRoutes } from '../src/lib/legacy-page-path';
import { WONDERGARTEN_PATHS, SHARED_PATHS, PREVIEW_PREFIX } from '../src/lib/site-paths';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const paths = [...WONDERGARTEN_PATHS, ...SHARED_PATHS, '/admin/pages', '/product/chair', '/completed-projects/school'];
paths.push('/projects/little-explorers-preschool', '/projects/demo-school/', '/learning-resources', '/about-us/', '/learning-spaces/story-room', '/learning-spaces/art-studio/');
const missing = ['/projects/bad--slug', '/projects/demo/extra', '/missing/path', '/design-planning/extra', '/learning-spaces/bad--room', '/learning-spaces/story/extra', '/campus-design', '/p/old', '/bad--slug'];

it.each(['../vercel.json', '../../vercel.json'])('restricts the preview SPA fallback in %s', file => {
  const rules = JSON.parse(read(file)).rewrites.map(({source}: {source:string}) => new RegExp('^'+source+'$'));
  const serves = (path:string) => rules.some((rule:RegExp) => rule.test(path));
  for (const path of [...paths, '']) expect(serves(PREVIEW_PREFIX + path), path).toBe(true);
  for (const path of missing) expect(serves(PREVIEW_PREFIX + path), path).toBe(false);
  expect(serves('/product/a')).toBe(true);
});

it('keeps legacy article redirects separate from fixed Schoolmart pages on each host', () => {
  const app = read('../src/App.tsx');
  const fixed = new Set(Array.from(app.matchAll(/path="\/([a-z0-9-]+)(?:\/\*)?"|^  '([a-z0-9-]+)':/gm), m => m[1] || m[2]));
  expect(fixedSchoolmartRoutes).toEqual(fixed);
  const pattern = '(' + [...fixedSchoolmartRoutes].join('|') + ')';
  for (const file of ['../vercel.json', '../../vercel.json']) {
    expect(JSON.parse(read(file)).redirects).toEqual([
      { source: '/p/:slug' + pattern, destination: '/articles/:slug', permanent: true },
      { source: '/p/:slug', destination: '/:slug', permanent: true },
    ]);
  }
  expect(read('../public/.htaccess')).toContain('RewriteRule ^p/' + pattern + '/?$ /articles/$1 [R=301,L,NC]');
});

it('keeps Apache document routes aligned with the registry', () => {
  const config = read('../public/.htaccess');
  const pattern = config.match(/RewriteRule (\S+) - \[R=404,L\]/)?.[1];
  expect(pattern).toBeDefined();
  const rejected = new RegExp(pattern!);
  for (const path of paths) expect(rejected.test(path.slice(1)),path).toBe(false);
  for (const path of missing) expect(rejected.test(path.slice(1)),path).toBe(true);
});
