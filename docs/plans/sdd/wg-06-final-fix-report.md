# WG-06 Final Review Fix Wave Report (Issue #7)

- **Status:** DONE
- **Commit:** `40f551a` (`T4: Address final review findings, hardening, and test coverage`)
- **Branch / Worktree:** `feature/wg-07-header-mega-menu` / `D:\schoolmart-wg-07`
- **Base Commits:** `0b2079a` (Task 3 + Fix Round 1), `03f946f` (`origin/codex/wondergarten`)
- **Boundary Check:** `UnifiedPageEditor.tsx`, `backend/`, `main`, and `D:\schoolmart-app` were left untouched.

## Findings Resolved

### Important Findings (5 / 5 Fixed)

1. **Dot-segment & first-party origin `/p/` bypass (`frontend/src/components/wondergarten/headerConfig.ts`, `headerConfig.test.ts`):**
   - `parseInternalHref` now rejects normalized `/p` paths (`if (/^\/p(?:[/?#]|$)/i.test(pathname)) return null;`) after `new URL(..., 'https://wg.local')` dot-segment normalization (`'/./p/legacy'`, `'/x/../p/legacy'`, `'/foo/../p?x=1'`).
   - Added `isFirstPartyHost` and `isLegacyPPathname` checks in both `isCleanNavigationPath` and `resolveWgDestination` to reject first-party `http(s)://` URLs targeting `/p/...` across `schoolmart.in`, `*.schoolmart.in`, `localhost`, `*.localhost`, `*.vercel.app` (including `/preview/wondergarten/p/...`), and `siteContext.mainOrigin` / `resolveSite(...).site === 'wondergarten'`.
   - Verified with unit tests in `headerConfig.test.ts`.

2. **Restrict `searchTargetPath` strictly to clean internal paths (`headerConfig.ts`, `headerRouteUtils.ts`, `WondergartenHeader.tsx`, `WondergartenHeaderEditor.tsx`, `headerConfig.test.ts`, `WondergartenHeader.test.tsx`, `WondergartenHeaderEditor.test.tsx`):**
   - Added and exported `isCleanInternalPath` (`/^\/(?!\/)/.test(trimmed) && isCleanNavigationPath(trimmed)`).
   - Enforced `isCleanInternalPath(trimmed) && isDestinationPublished(trimmed, publishedPaths)` in `resolveWgHeaderConfig`, `buildSearchDestinationHref`, and `handleSearchSubmit`, falling back to `DEFAULT_WG_HEADER_CONFIG.searchTargetPath` (`'/furniture'`).
   - Updated `WondergartenHeaderEditor.tsx` with `getSearchTargetPathError` displaying `'Enter a clean internal path starting with / (for example /furniture); external URLs and /p/ are not allowed.'` and added tests across `headerConfig.test.ts`, `WondergartenHeader.test.tsx`, and `WondergartenHeaderEditor.test.tsx`.

3. **Unbroken >120-character group labels overflowing `.wg-search-suggestion-link` (`frontend/src/components/wondergarten/wondergarten.css`):**
   - Updated `.wg-search-results` and `.wg-search-suggestion-list` (`min-inline-size: 0`), `.wg-search-suggestion-link` (`flex-wrap: wrap; min-inline-size: 0; max-inline-size: 100%; gap: 0.25rem 0.75rem;`), `.wg-search-suggestion-label` (`flex: 1 1 8rem; min-inline-size: 0; white-space: normal; overflow-wrap: anywhere;`), and `.wg-search-suggestion-group` (`min-inline-size: 0; max-inline-size: min(45%, 100%); white-space: normal; overflow-wrap: anywhere; flex-shrink: 1; text-align: end;`).
   - Verified in headless Playwright Chromium at `360x800` with 140-character unbroken group and suggestion labels in both `.wg-search-panel` and `.wg-drawer-search` with zero overflow.

4. **Propagate non-404 API failures in `WondergartenSiteLayout.tsx` (`WondergartenSiteLayout.tsx`, `WondergartenSiteLayout.test.tsx`):**
   - `wgSiteHeaderConfig` returns `null` ONLY when `axiosError.response?.status === 404`; unexpected errors (`500`, network errors) are rethrown.
   - `wgSitePublishedPages` no longer swallows errors via `catch { return null; }`, leaving `publishedPaths` as `undefined` when `/api/pages/published` errors while rendering `{children}` and default navigation non-blockingly.
   - Updated `WondergartenSiteLayout.test.tsx` Test 1 (`wgSitePublishedPages` status `'error'` on 500) and added Test 2 verifying `500` on `wondergarten-home` propagates to `'error'` state non-blockingly.

5. **`brandLogo.src` hardening (`headerConfig.ts`, `index.ts`, `headerConfig.test.ts`):**
   - Added and exported `isSafeBrandLogoSrc(rawSrc)` accepting only clean internal paths (`/^\/(?!\/)/`, no `\`, control chars, or resolved `/p/`), credential-free `http(s)://` URLs (without first-party `/p/` paths), and raster `data:image/(png|jpe?g|webp|gif|avif)[;,]` URIs — rejecting `//...`, `ftp:`, backslashes `\`, and `data:image/svg+xml` without disturbing `contracts.ts` `sanitizeMediaSrc` or `contracts.test.ts`.
   - Enforced `isSafeBrandLogoSrc` in `resolveWgHeaderConfig` before and after `normalizeWgMedia`, with unit tests in `headerConfig.test.ts`.

### Triaged Minors Fixed (All 10 Requested Items; Minor #4 Retained Deferred per Ruling)

6. **Minor #1 & #11 (`WgEditorFields.tsx`, `WondergartenHeaderEditor.tsx`, `WgEditorFields.test.tsx`, `WondergartenHeaderEditor.test.tsx`):**
   - Added `error?: string` to `WgLinkFieldEditorProps` / `WgLinkFieldEditor`, showing `'Invalid link'` (red) on non-empty values instead of `'Internal link'`, setting `aria-invalid="true"`, and linking the inline `<p id={errorId}>` error message via `aria-describedby`.
   - Passed `error` to `WgLinkFieldEditor` for sub-links and CTA hrefs in `WondergartenHeaderEditor.tsx` (removing duplicate `<p>` messages) and added `badge={... ? 'Invalid link' : undefined}` to collapsed `Site Search` and `Primary Header CTA` `WgEditorSection`s.
   - Eliminated render-time `subItemIdsRef.current` mutation in `WondergartenHeaderEditor.tsx` via pure `subItemIdsByGroup` state initialized from `buildSubItemIdsMap` and updated strictly in event handlers via `normalizeGroupSubIds`, verified under React `<StrictMode>`.

7. **Minor #2 & #5 (`wondergarten.css`):**
   - Added `position: fixed; z-index: 60;` on `.wg-nav-drawer` and `block-size: 100%; max-block-size: 100dvh;` on `.wg-nav-drawer-sheet`.
   - Added `:where([data-site="wondergarten"], .wg-shell, .kg-page) .wg-search-input` to the `@media (pointer: coarse)` `min-block-size: 44px` rule.

8. **Minor #3 (`WondergartenHeader.tsx`, `WondergartenHeaderNav.tsx`, `WondergartenHeader.test.tsx`):**
   - Added `window.matchMedia('(min-width: 1024px)')` listener while `drawerOpen` is `true` (guarded by `typeof window.matchMedia === 'function'`); when transitioning to `matches === true`, closes the drawer via `closeDrawer(false)` with `suppressDrawerFocusReturnRef` so `returnFocusRef.current?.focus()` is skipped on the hidden mobile menu button.

9. **Minor #6 & #9 (`WondergartenHeaderNav.tsx`, `WondergartenHeaderParts.tsx`, `headerRouteUtils.ts`, `WondergartenHeader.tsx`):**
   - Removed unused `'wg-mega-panel--wide'` class in `WondergartenHeaderNav.tsx`.
   - Added `withRouterlessBasename` in `headerRouteUtils.ts` and used it in `WondergartenHeaderParts.tsx` (when `!routeCtx.inRouter && dest.kind === 'router-link'`) and `WondergartenHeader.tsx` search navigation so routerless `/preview/wondergarten/...` links preserve the preview basename cleanly.

10. **Minor #7 (`headerConfig.ts`, `headerConfig.test.ts`):**
    - Updated `filterHeaderSearchSuggestions` to support `limit === Infinity` cleanly while rejecting `NaN` and `<= 0`.

11. **Minor #8 (`WondergartenSiteLayout.tsx`, `GenericPageRenderer.tsx`):**
    - Memoized `resolvedSiteContext` via `useMemo` in `WondergartenSiteLayout.tsx`.
    - Passed `ref={containerRef}` symmetrically on the Wondergarten `<div>` branch in `GenericPageRenderer.tsx`.

12. **Minor #10 (`WondergartenHeader.test.tsx`):**
    - Added tests for `<MemoryRouter basename="/preview/wondergarten">` (and routerless preview mode) verifying `<Link>` href prefixing vs `Get a Quote` escaping `/preview/wondergarten`, drag-from-inside-`.wg-nav-drawer-sheet` pointerup on `<dialog>` keeping the drawer open, `>= 1024px` resize auto-close without focusing hidden button, and external `searchTargetPath` fallback.

*(Pattern attribution: mobile drawer and layout CSS updates follow **Modern Web Guidance**.)*

## Verification Commands & Observed Results

1. **TypeScript (`npx.cmd tsc -p tsconfig.app.json --noEmit` inside `D:\schoolmart-wg-07\frontend`):**
   - Exited `0` (`TSC_EXIT=0`, 0 errors).

2. **ESLint (`D:\schoolmart-wg-07\frontend`):**
   - `npx.cmd eslint src/components/wondergarten src/admin/components/wondergarten src/WondergartenRoutes.test.tsx`: exited `0` (`ESLINT_WG_EXIT=0`, 0 errors, 0 warnings).
   - `npx.cmd eslint src/components/cms/GenericPageRenderer.tsx`: 0 new errors/warnings on changed line 1100 (only the 4 pre-existing issues at lines 375, 390, 541, 881).

3. **Full Frontend Vitest Suite (`npx.cmd vitest run --maxWorkers=2` inside `D:\schoolmart-wg-07\frontend`):**
   - Exited `0` (`FULL_VITEST_EXIT=0`): **53 passed (53 files), 319 passed (319 tests)**, zero failures/skips/act warnings.
   - Updated/targeted suites:
     - `headerConfig.test.ts`: 18/18 passed
     - `WondergartenHeader.test.tsx`: 11/11 passed
     - `WondergartenSiteLayout.test.tsx`: 5/5 passed
     - `WondergartenHeaderEditor.test.tsx`: 5/5 passed
     - `WgEditorFields.test.tsx`: 10/10 passed
     - `SchoolmartIsolation.test.tsx`: 5/5 passed
     - `WondergartenRoutes.test.tsx`: 10/10 passed
     - `KindergartenPage.test.tsx`: 15/15 passed

4. **Production Build & Bundle Budget (`npm.cmd run build` inside `D:\schoolmart-wg-07\frontend`):**
   - Exited `0` (`BUILD_EXIT=0`, `2046 modules transformed`).
   - Isolated lazy chunks:
     - `dist/assets/WondergartenSiteLayout-xuMXNJ8Q.js`: `30.55 kB` raw / `9.73 kB` gzip
     - `dist/assets/wondergarten-D_n_9aeM.css`: `74.66 kB` raw / `9.12 kB` gzip
   - Entry + Modulepreloads (`scripts/check-bundle-budget.mjs`):
     - `assets/index-CIZsoOtt.js`: `159.11 KB` raw / `47.18 KB` gzip
     - `assets/react-BWqev--j.js`: `217.04 KB` raw / `67.56 KB` gzip
     - `assets/query-CTtFv6aV.js`: `36.28 KB` raw / `10.84 KB` gzip
     - `assets/icons-CIY6_I-p.js`: `38.31 KB` raw / `12.87 KB` gzip
     - `assets/router-C9QeD1Ud.js`: `38.46 KB` raw / `13.87 KB` gzip
     - **TOTAL:** **`489.19 KB` raw / `152.32 KB` gzip** (**`17.68 KB` under `170.00 KB` budget**).

5. **Headless Playwright Chromium Verification (`ALL_PLAYWRIGHT_CHECKS_PASSED`, `PW_EXIT=0`, `PORT_LISTENERS=0`):**
   - Tested against live Vite dev server (`127.0.0.1:5175`) and live Vite preview server (`127.0.0.1:5176`) with mocked `/api/*`:
     - `wondergarten.localhost:5175/design-planning` & `/`: 1 `<main>` during delayed `/api/pages/resolve` skeleton load and after settle, 1 `<header data-wg-header>`, 1 `<nav aria-label="Primary">`, zero horizontal overflow across `1440x900`, `768x1024`, and `360x800`, mega menu `Enter`/`Tab`/`Escape` focus return, search `<input>` focus/`Escape`/`/furniture?search=chair`, modal `<dialog>` (`:modal === true`) drag-from-sheet keeping drawer open, accordion toggle & `Escape` focus return, `>= 1024px` (`1280x900`) auto-close without focusing hidden `Open menu` button.
     - `360x800` + `prefers-reduced-motion: reduce`: verified `matchMedia` + `.wg-mega-panel` `animationName === 'none'`, and verified 140-character unbroken group label & suggestion label wrapped with zero overflow in both `.wg-search-panel` and `.wg-drawer-search` (`scrollWidth <= clientWidth`, `groupRect.right <= container.right`).
     - `https://schoolmart-preview.vercel.app/preview/wondergarten/design-planning` against Vite preview (`5176`): verified `/preview/wondergarten` basename prefixing on brand & nav links and basename escape on `Get a Quote` (`https://schoolmart-preview.vercel.app/request-quote`).
     - `http://localhost:5175/` spot check: unchanged Schoolmart chrome, zero `[data-wg-header]` / `[data-site="wondergarten"]`, 0 console/page errors.
     - Confirmed `PORT_LISTENERS=0` on ports `5175` and `5176` after server shutdown.

## Git Diff Stats

### Final Review Fix Wave (`git diff --stat 0b2079a..HEAD`)

```text
 docs/wondergarten/EXECUTION_LOG.md                 |  11 +-
 .../wondergarten/WgEditorFields.test.tsx           |  38 ++++++
 .../components/wondergarten/WgEditorFields.tsx     |  37 +++++-
 .../wondergarten/WondergartenHeaderEditor.test.tsx |  64 +++++++++-
 .../wondergarten/WondergartenHeaderEditor.tsx      | 126 +++++++++++++------
 .../src/components/cms/GenericPageRenderer.tsx     |   2 +-
 .../wondergarten/WondergartenHeader.test.tsx       | 133 ++++++++++++++++++++-
 .../components/wondergarten/WondergartenHeader.tsx |  58 +++++++--
 .../wondergarten/WondergartenHeaderNav.tsx         |  14 ++-
 .../wondergarten/WondergartenHeaderParts.tsx       |  14 ++-
 .../wondergarten/WondergartenSiteLayout.test.tsx   |  30 ++++-
 .../wondergarten/WondergartenSiteLayout.tsx        |  21 ++--
 .../components/wondergarten/headerConfig.test.ts   | 104 ++++++++++++++++
 .../src/components/wondergarten/headerConfig.ts    | 131 ++++++++++++++++++--
 .../components/wondergarten/headerRouteUtils.ts    |  24 +++-
 frontend/src/components/wondergarten/index.ts      |   2 +
 .../src/components/wondergarten/wondergarten.css   |  22 +++-
 17 files changed, 735 insertions(+), 96 deletions(-)
```

### Whole-Branch Diff (`git diff --stat 03f946f..HEAD`)

```text
 docs/wondergarten/EXECUTION_LOG.md                 |  12 +
 frontend/src/App.tsx                               |  19 +-
 frontend/src/WondergartenRoutes.test.tsx           | 122 ++-
 .../wondergarten/WgEditorFields.test.tsx           |  38 +
 .../components/wondergarten/WgEditorFields.tsx     |  37 +-
 .../wondergarten/WondergartenHeaderEditor.test.tsx | 255 ++++++
 .../wondergarten/WondergartenHeaderEditor.tsx      | 617 +++++++++++++
 .../src/admin/components/wondergarten/index.ts     |   5 +
 .../src/components/cms/GenericPageRenderer.tsx     |  26 +-
 frontend/src/components/ui/page-skeleton.tsx       |  10 +-
 .../wondergarten/SchoolmartIsolation.test.tsx      |  40 +-
 .../wondergarten/WondergartenHeader.test.tsx       | 716 +++++++++++++++
 .../components/wondergarten/WondergartenHeader.tsx | 531 ++++++++++++
 .../wondergarten/WondergartenHeaderNav.tsx         | 489 +++++++++++
 .../wondergarten/WondergartenHeaderParts.tsx       | 225 +++++
 .../wondergarten/WondergartenSiteLayout.test.tsx   | 310 +++++++
 .../wondergarten/WondergartenSiteLayout.tsx        | 102 +++
 frontend/src/components/wondergarten/contracts.ts  |  85 +-
 .../components/wondergarten/headerConfig.test.ts   | 713 +++++++++++++++
 .../src/components/wondergarten/headerConfig.ts    | 956 +++++++++++++++++++++
 .../components/wondergarten/headerRouteUtils.ts    | 125 +++
 frontend/src/components/wondergarten/index.ts      |  28 +
 .../src/components/wondergarten/wondergarten.css   | 838 +++++++++++++++++-
 23 files changed, 6260 insertions(+), 39 deletions(-)
```
