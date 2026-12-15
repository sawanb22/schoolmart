# Task 3 Implementation Report: Lazy App Layout Integration, Isolation Verification & Headless Browser Checks

- **Status:** DONE
- **Commit:** `d5473cd` (`T3: Wire lazy WondergartenSiteLayout, tests, and browser checks`)
- **Worktree / Branch:** `D:\schoolmart-wg-07` (`feature/wg-07-header-mega-menu`)
- **Base Commit:** `ca8be04`

## Summary of Changes

1. **Lazy Site Layout Shell (`frontend/src/components/wondergarten/WondergartenSiteLayout.tsx`, `index.ts`, `wondergarten.css`):**
   - Created `WondergartenSiteLayout` (default and named export) wrapping `<WondergartenShell skipTargetId="wg-main-content">` -> `<WondergartenHeader />` -> `<main id="wg-main-content" tabIndex={-1} className="wg-site-main">` with an inner `<Suspense fallback={<PageCardGridSkeleton cardCount={6} />}>` so lazy page transitions keep the Wondergarten header mounted.
   - Fetches `wondergarten-home` via `fetchPageLegacy('wondergarten-home')` (`queryKey: ['wgSiteHeaderConfig']`, ignoring `published === false` drafts and returning `null` on 404/network errors) and `/api/pages/published` via `api.get('/pages/published')` (`queryKey: ['wgSitePublishedPages']`, passing `publishedPaths` ONLY when `publishedQuery.isSuccess && Array.isArray(publishedQuery.data)` via `extractPublishedWgPaths(publishedQuery.data)` so non-array fallback stubs and loading/error states never wipe out routes or block rendering `{children}`).
   - Added strictly scoped `.wg-site-main` layout rules under `:where([data-site="wondergarten"], .wg-shell, .kg-page)` in `wondergarten.css` and re-exported `WondergartenSiteLayout` + `WondergartenSiteLayoutProps` in `frontend/src/components/wondergarten/index.ts`.

2. **Lazy App Integration & Single `<main>` Landmark (`frontend/src/App.tsx`, `frontend/src/components/cms/GenericPageRenderer.tsx`):**
   - Lazy-loaded `WondergartenSiteLayout` via `lazy(() => import('@/components/wondergarten/WondergartenSiteLayout'))` in `App.tsx` and wrapped ONLY the `site.site === 'wondergarten'` `<Routes>` branch, leaving Schoolmart `<Layout>` and routes untouched.
   - Updated `GenericPageRenderer.tsx` (both article layout and standard hub/grid layout) to render `<div>` instead of a nested `<main>` when `site === 'wondergarten'`, leaving `<main>` 100% unchanged when `site !== 'wondergarten'`.

3. **Tests & Execution Log (`WondergartenSiteLayout.test.tsx`, `WondergartenRoutes.test.tsx`, `SchoolmartIsolation.test.tsx`, `EXECUTION_LOG.md`):**
   - Created `WondergartenSiteLayout.test.tsx` (3 tests) covering non-blocking render on pending/404/500 queries, `wondergarten-home` CMS header hydration + unpublished route hiding from `/api/pages/published`, and resilience against non-array `/api/pages/published` stubs and draft `wondergarten-home` pages.
   - Extended `WondergartenRoutes.test.tsx` (9 tests total) verifying `/preview/wondergarten/*` renders `WondergartenHeader` without Schoolmart `TopBar`/`Header`/`CategoryBar`/`Footer`/`BreadcrumbBar`, keeps `Get a Quote` pointing to `https://schoolmart-preview.vercel.app/request-quote`, uses a single `<main id="wg-main-content">` across article, grid, and `kindergarten-design` routes, and leaves Schoolmart routes isolated.
   - Updated `SchoolmartIsolation.test.tsx` (5 tests) to verify `GenericPageRenderer` with `site="wondergarten"` (article and grid) emits zero `<main>` elements and to assert zero synchronous `@/components/wondergarten` imports in `App.tsx` while verifying lazy `WondergartenSiteLayout` import.
   - Logged WG-06 Task 1–3 milestones and verified numbers in `docs/wondergarten/EXECUTION_LOG.md`.

## Strict TDD & Verification Evidence

### 1. RED Phase
Commands run prior to implementing `WondergartenSiteLayout.tsx`, `App.tsx`, and `GenericPageRenderer.tsx`:
- `npx.cmd vitest run src/components/wondergarten/WondergartenSiteLayout.test.tsx`:
  - **Failed** (`Error: Failed to resolve import "./WondergartenSiteLayout"`).
- `npx.cmd vitest run src/WondergartenRoutes.test.tsx`:
  - **2 failed | 7 passed (9)**: new assertions failed because `header[data-wg-header]` was not rendered by `App.tsx` yet.

### 2. GREEN Phase (Vitest, TypeScript, ESLint)
Commands & observed results after final code/test edit:
- Targeted suites (`npx.cmd vitest run src/components/wondergarten/WondergartenSiteLayout.test.tsx src/WondergartenRoutes.test.tsx src/components/wondergarten/SchoolmartIsolation.test.tsx src/components/wondergarten/WondergartenLayout.test.tsx src/components/cms/KindergartenPage.test.tsx`):
  - **5 test files passed, 42 passed (42)** (`WondergartenLayout.test.tsx` 10, `WondergartenSiteLayout.test.tsx` 3, `SchoolmartIsolation.test.tsx` 5, `WondergartenRoutes.test.tsx` 9, `KindergartenPage.test.tsx` 15).
- `npx.cmd tsc -p tsconfig.app.json --noEmit`: exited `0` (0 errors).
- `npx.cmd eslint src/components/wondergarten src/admin/components/wondergarten src/App.tsx src/WondergartenRoutes.test.tsx`:
  - `src/components/wondergarten`, `src/admin/components/wondergarten`, `src/WondergartenRoutes.test.tsx`: 0 errors, 0 warnings.
  - `src/App.tsx`: only the 2 pre-existing `@typescript-eslint/no-explicit-any` errors at lines 42 and 182 (0 new lint issues on introduced lines).
- `npx.cmd eslint src/components/cms/GenericPageRenderer.tsx`: only the 4 pre-existing issues at lines 375, 390, 541, 881 (0 new lint errors/warnings on introduced lines).
- Full frontend test suite (`npx.cmd vitest run`):
  - **53 test files passed (53), 310 tests passed (310)** (0 failures).

### 3. Production Build & Bundle Budget (`npm.cmd run build`)
Command: `npm.cmd run build` (`tsc -p tsconfig.app.json --noEmit` + `vite build` + `node scripts/check-bundle-budget.mjs`):
- Build succeeded cleanly (`2046 modules transformed`).
- Lazy chunks isolated from entry:
  - `dist/assets/WondergartenSiteLayout-CR5M7prd.js`: `28.46 kB` raw / `9.15 kB` gzip
  - `dist/assets/wondergarten-CNQ6Sc4e.css`: `74.31 kB` raw / `9.07 kB` gzip
- Bundle budget check (`scripts/check-bundle-budget.mjs`, target `<= 170.00 KB` gzip):
  - `assets/index-CI9C-6kt.js`: `159.08 KB` raw / `47.14 KB` gzip
  - `assets/react-BWqev--j.js`: `217.04 KB` raw / `67.56 KB` gzip
  - `assets/query-CTtFv6aV.js`: `36.28 KB` raw / `10.84 KB` gzip
  - `assets/icons-CIY6_I-p.js`: `38.31 KB` raw / `12.87 KB` gzip
  - `assets/router-C9QeD1Ud.js`: `38.46 KB` raw / `13.87 KB` gzip
  - **TOTAL (Entry + Modulepreloads):** **`489.17 KB` raw / `152.28 KB` gzip** (**`17.72 KB` under the `170 KB` budget**).

### 4. Headless Playwright Chromium Verification (`ALL_PLAYWRIGHT_CHECKS_PASSED`)
Ran headless Chromium against live Vite dev server on `http://localhost:5175` / `http://wondergarten.localhost:5175` (and an isolated `https://schoolmart-preview.vercel.app/preview/wondergarten/design-planning` preview context proxying assets to Vite) with deterministic `/api/*` route mocks (`url.pathname.startsWith('/api/')`):
- **`360x800`, `768x1024`, `1440x900` on Wondergarten (`wondergarten.localhost:5175/` & `/design-planning`):**
  - 0 console errors, 0 page errors, 0 horizontal overflow (`scrollWidth <= innerWidth`).
  - Verified 1 `<header data-wg-header>`, 1 `<nav aria-label="Primary">`, 1 `<main id="wg-main-content">`, Wondergarten logo link, `Design & Planning`, `Learning Spaces`, `Furniture`, `More`, Search button, and `Get a Quote` pointing to `http://localhost:5175/request-quote` (0 Schoolmart header/TopBar/CategoryBar elements).
- **Desktop (`1440x900`) keyboard & search:**
  - Trigger click/`Enter` opens mega menu (`aria-expanded="true"`), `Tab` enters panel links, `Escape` closes panel and restores focus to trigger `<button>`.
  - Search button click focuses `<input type="search">`, typing `'wonder'` renders `Wonder Room` suggestion, `Escape` closes search and restores focus to Search toggle, and submitting `'chair'` navigates to `http://localhost:5175/furniture?search=chair`.
- **Tablet (`768x1024`) & Mobile (`360x800`) drawer:**
  - `Open menu` opens modal `<dialog class="wg-nav-drawer">` (`open === true`, `:modal`), accordion toggles `aria-expanded` `'false' -> 'true'`, `Escape` and `Close menu` both close drawer and restore focus to `Open menu` with 0 horizontal overflow.
- **Long-label stress check (`140`-char unbroken brand/group/link text at `1440x900` and `360x800`):** 0 horizontal overflow.
- **`prefers-reduced-motion: reduce`:** Verified `matchMedia('(prefers-reduced-motion: reduce)').matches === true`, `.wg-nav-trigger` transition duration `<= 0.001s` (`1e-05s` via `index.css` reduced-motion clamp), and mega menu `.wg-mega-panel` `animationName === 'none'`.
- **Preview Basename check (`https://schoolmart-preview.vercel.app/preview/wondergarten/design-planning`):** Verified logo stays inside `/preview/wondergarten` while `Get a Quote` escapes basename to `https://schoolmart-preview.vercel.app/request-quote`.
- **Main Schoolmart spot check (`http://localhost:5175/`):** Verified unchanged Schoolmart header with zero `[data-wg-header]` or `[data-site="wondergarten"]`.
- Verified Vite dev server terminated cleanly with zero listeners remaining on port `5175`.

## Git Diff Stat

Command: `git diff --stat ca8be04..HEAD`
```text
 docs/wondergarten/EXECUTION_LOG.md                 |  11 +
 frontend/src/App.tsx                               |  17 +-
 frontend/src/WondergartenRoutes.test.tsx           | 109 +++++++++-
 .../src/components/cms/GenericPageRenderer.tsx     |  26 ++-
 .../wondergarten/SchoolmartIsolation.test.tsx      |  32 ++-
 .../wondergarten/WondergartenSiteLayout.test.tsx   | 231 +++++++++++++++++++++
 .../wondergarten/WondergartenSiteLayout.tsx        |  99 +++++++++
 frontend/src/components/wondergarten/index.ts      |   5 +
 .../src/components/wondergarten/wondergarten.css   |  10 +
 9 files changed, 514 insertions(+), 26 deletions(-)
```


---

## Fix Round 1 (`0b2079a`)

- **Commit:** `0b2079a` (`T3: Fix nested main in loading skeletons and test settling races`)

### Fixes Applied

1. **Eliminated Nested `<main>` During Suspense & `DynamicPageRoute` Loading (`page-skeleton.tsx`, `WondergartenSiteLayout.tsx`, `App.tsx`):**
   - Added `as?: 'main' | 'div'` (defaulting to `'main'` for full Schoolmart backward compatibility) to `PageCardGridSkeletonProps` and `PageCardGridSkeleton` in `frontend/src/components/ui/page-skeleton.tsx`.
   - Updated `WondergartenSiteLayout.tsx:93` to pass `as="div"` (`<Suspense fallback={<PageCardGridSkeleton cardCount={6} as="div" />}>`) inside `<main id="wg-main-content">`.
   - Updated `DynamicPageRoute` in `frontend/src/App.tsx:128` to pass `as={pageSlug ? 'div' : 'main'}` so Wondergarten CMS route loading renders `<div>` inside `<main id="wg-main-content">` while Schoolmart routes keep `<main>`.

2. **Eliminated Async Settling Race & Added Loading/Suspense Single-`<main>` Coverage (`WondergartenSiteLayout.test.tsx`, `WondergartenRoutes.test.tsx`, `SchoolmartIsolation.test.tsx`):**
   - Updated Tests 1 and 3 in `WondergartenSiteLayout.test.tsx` to verify both MSW handler execution flags (`homeHandled`, `publishedHandled`) AND settled React Query cache states (`queryClient.isFetching() === 0`, `status === 'success'`) before asserting settled header brand/navigation state, ensuring draft-rejection and non-array `/api/pages/published` handling actually run before assertions pass.
   - Added `keeps a single <main> landmark while a lazy child is suspended` in `WondergartenSiteLayout.test.tsx`, `keeps a single <main> landmark while DynamicPageRoute is loading on Wondergarten routes` in `WondergartenRoutes.test.tsx`, and `PageCardGridSkeleton` default `'main'` vs `as="div"` assertions in `SchoolmartIsolation.test.tsx`.

### Fix Round 1 Verification Evidence

- **RED check before `PageCardGridSkeleton` `as` fix (`npx.cmd vitest run src/components/wondergarten/WondergartenSiteLayout.test.tsx src/WondergartenRoutes.test.tsx`):**
  - `WondergartenSiteLayout.test.tsx`: 1 failed (`keeps a single <main> landmark while a lazy child is suspended` — `expected …(2) to have a length of 1 but got 2`).
  - `WondergartenRoutes.test.tsx`: 1 failed (`keeps a single <main> landmark while DynamicPageRoute is loading on Wondergarten routes` — `expected …(2) to have a length of 1 but got 2`).
- **Covering Vitest suites after Fix Round 1 (`npx.cmd vitest run src/components/wondergarten/WondergartenSiteLayout.test.tsx src/WondergartenRoutes.test.tsx src/components/wondergarten/SchoolmartIsolation.test.tsx src/components/cms/KindergartenPage.test.tsx`):**
  - **4 test files passed, 34 passed (34):** `SchoolmartIsolation.test.tsx` (5/5), `WondergartenSiteLayout.test.tsx` (4/4), `WondergartenRoutes.test.tsx` (10/10), `KindergartenPage.test.tsx` (15/15).
- **Full frontend Vitest suite (`npx.cmd vitest run`):**
  - **53 test files passed (53), 312 tests passed (312)** (`VITEST_EXIT=0`).
- **TypeScript (`npx.cmd tsc -p tsconfig.app.json --noEmit`):** exited `0` (0 errors).
- **ESLint (`npx.cmd eslint src/components/wondergarten src/admin/components/wondergarten src/WondergartenRoutes.test.tsx src/App.tsx src/components/ui/page-skeleton.tsx`):**
  - `src/components/wondergarten`, `src/admin/components/wondergarten`, `src/WondergartenRoutes.test.tsx`: 0 errors, 0 warnings.
  - `src/App.tsx`: only the 2 pre-existing `@typescript-eslint/no-explicit-any` errors at lines 42 and 182.
  - `src/components/ui/page-skeleton.tsx`: only the 1 pre-existing `@typescript-eslint/no-empty-object-type` error at line 353 (`FaqPageSkeletonProps`) — 0 new lint errors/warnings on changed lines.
- **Production build & bundle budget (`npm.cmd run build`):**
  - Exited `0` (`2046 modules transformed`); `WondergartenSiteLayout-Bp7g0eNB.js` `28.47 kB` raw / `9.15 kB` gzip; **TOTAL (Entry + Modulepreloads):** `489.19 KB` raw / `152.29 KB` gzip (`17.71 KB` under `170 KB` gzip budget).
- **Playwright Chromium verification (`ALL_PLAYWRIGHT_CHECKS_PASSED`):**
  - Re-ran against Vite dev server (`port 5175`) and Vite preview (`port 5176` for `/preview/wondergarten/design-planning` basename test) including a new delayed `/api/pages/resolve` loading check verifying `document.querySelectorAll('main').length === 1` (`#wg-main-content`) while `.animate-pulse` skeleton is mounted and after page resolution, with 0 console/page errors and ports cleaned up.

### Fix Round 1 Diff Stat

Command: `git diff --stat d5473cd..HEAD`
```text
 docs/wondergarten/EXECUTION_LOG.md                 | 10 +--
 frontend/src/App.tsx                               |  2 +-
 frontend/src/WondergartenRoutes.test.tsx           | 13 ++++
 frontend/src/components/ui/page-skeleton.tsx       | 10 ++-
 .../wondergarten/SchoolmartIsolation.test.tsx      |  8 +++
 .../wondergarten/WondergartenSiteLayout.test.tsx   | 79 ++++++++++++++++++----
 .../wondergarten/WondergartenSiteLayout.tsx        |  2 +-
 7 files changed, 100 insertions(+), 24 deletions(-)
```

Command: `git diff --stat ca8be04..HEAD`
```text
 docs/wondergarten/EXECUTION_LOG.md                 |  11 +
 frontend/src/App.tsx                               |  19 +-
 frontend/src/WondergartenRoutes.test.tsx           | 122 ++++++++-
 .../src/components/cms/GenericPageRenderer.tsx     |  26 +-
 frontend/src/components/ui/page-skeleton.tsx       |  10 +-
 .../wondergarten/SchoolmartIsolation.test.tsx      |  40 ++-
 .../wondergarten/WondergartenSiteLayout.test.tsx   | 282 +++++++++++++++++++++
 .../wondergarten/WondergartenSiteLayout.tsx        |  99 ++++++++
 frontend/src/components/wondergarten/index.ts      |   5 +
 .../src/components/wondergarten/wondergarten.css   |  10 +
 10 files changed, 594 insertions(+), 30 deletions(-)
```
