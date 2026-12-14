# SDD ledger — plan: D:\schoolmart-wg-07\docs\plans\sdd\wg-06-plan.md

- **Issue:** #7 ([WG-06] Build dedicated header and mega menu)
- **Branch / Worktree:** `feature/wg-07-header-mega-menu` / `D:\schoolmart-wg-07`
- **Base Commit:** `03f946f049dd4bab5b57e594ab59cbfbeee17e15` (`origin/codex/wondergarten`)
- **DB Isolation:** `D:\schoolmart-wg-07\backend\.env` pinned to `NEON_BRANCH=updates-dev` (`br-divine-cherry-bir9cp51`, pooled + unpooled host-verified via Neon CLI), `PORT=3003`, `SITE_URL=http://localhost:5175`, `FRONTEND_URL=http://localhost:5175`.

## Pre-Flight Scan

| Pair / Task | Shared File or Interface | Producer / Consumer Check & Findings | Ruling |
| --- | --- | --- | --- |
| Task 1 <-> Task 2 | `contracts.ts` + `headerConfig.ts` -> `WondergartenHeader.tsx`, `WondergartenHeaderEditor.tsx` | Task 1 exports `WgHeaderContract`, `WG_HEADER_EDITOR_SCHEMA`, `DEFAULT_WG_HEADER_CONFIG`, `resolveWgHeaderConfig`, `resolveWgDestination`, `filterHeaderSearchSuggestions`. `WondergartenLink` forces `target="_blank"` on all `https:` URLs, which breaks same-tab cross-origin hops to `mainOrigin` (`/request-quote`, `/furniture`). | Task 2 must render shared/same-site destinations via a dedicated `HeaderDestinationLink` backed by `resolveWgDestination` (same-tab unless `openInNewTab: true`). `WG_HEADER_EDITOR_SCHEMA` uses existing `WgSectionSchema` & `WgFieldKind` without altering the 7 `WONDERGARTEN_TEMPLATE_KEYS` tested in `contracts.test.ts`. |
| Task 1 <-> Task 3 | `headerConfig.ts` `extractPublishedWgPaths` -> `WondergartenSiteLayout.tsx` | `frontend/src/test/msw/handlers.ts` registers `/api/pages/:slug` returning a single object (`slug: 'published'`), not an array. Passing `new Set()` for non-array fallback would hide every Wondergarten nav destination in route tests. | `extractPublishedWgPaths(payload)` returns `undefined` whenever `!Array.isArray(payload)` (and `WondergartenSiteLayout` passes `undefined` while loading/errored), activating unpublished filtering strictly when a real published-pages array is received. |
| Task 2 <-> Task 3 | `wondergarten.css`, `App.tsx`, `SchoolmartIsolation.test.tsx` | All `wondergarten.css` rules must begin with `:where([data-site="wondergarten"], .wg-shell, .kg-page)`. Placing mobile drawer `<dialog>` outside `.wg-shell` would fail CSS scoping; `SchoolmartIsolation.test.tsx:229` previously disallowed any `@/components/wondergarten` substring in `App.tsx`. | Keep `.wg-nav-drawer` `<dialog>` inside `<WondergartenShell>` (`showModal()` promotes to top layer without escaping DOM scope). Update `App.tsx` ONLY with `lazy(() => import('@/components/wondergarten/WondergartenSiteLayout'))` on the `wondergarten` route branch, and refine `SchoolmartIsolation.test.tsx` to forbid synchronous `import ... from '@/components/wondergarten'` while verifying chunk budget (`<= 170 KB` gzip). |
| Task 1 | `headerConfig.ts`, `contracts.ts`, `index.ts`, `headerConfig.test.ts` | Self-check clean: TDD tests pin `/p/` rejection, `wondergartenNavigation` merge, unpublished filtering, preview/localhost/prod destination mapping, long titles, and search matching. | Proceed with Task 1. |
| Task 2 | `WondergartenHeader.tsx`, `wondergarten.css`, `WondergartenHeaderEditor.tsx`, tests | Self-check clean: uses `Modern Web Guidance` `<button aria-expanded aria-controls>` disclosures + modal `<dialog>` drawer + `<search>` + hover-capable gating (`(hover: hover)` non-touch). | Proceed after Task 1 passes review. |
| Task 3 | `WondergartenSiteLayout.tsx`, `App.tsx`, `GenericPageRenderer.tsx`, route/isolation tests, browser check | Self-check clean: `GenericPageRenderer.tsx` avoids duplicate `<main>` only when `site === 'wondergarten'`, preserving Schoolmart routes and existing `KindergartenPage` tests (`0` `<main>` tags). Live Playwright check runs on `localhost:5175` / `wondergarten.localhost:5175`. | Proceed after Task 2 passes review. |

## Task Status

- [x] Task 1: Header CMS Contracts, Destination Resolver & Mega Menu Config — `Task 1: complete (commits 03f946f..ad80586, review clean)`
  - Minor items deferred for final fix wave:
    1. `headerConfig.ts:486-508` dot-segment `/p/` normalization (`!/^\/p(?:[/?#]|$)/i.test(parsed.pathname)`).
    2. `headerConfig.ts:701-707` `searchTargetPath` restricting to clean internal paths (`/^\/(?!\/)/.test(...)`) while routing via `resolveWgDestination`.
    3. `headerConfig.ts:686-687` harden `brandLogo.src` against protocol-relative `//`, backslashes, and SVG data URIs.
    4. `headerConfig.ts:753-757` `limit === Infinity` in `filterHeaderSearchSuggestions`.
- [x] Task 2: Wondergarten Header, Mega Menu, Search, Mobile Drawer, Scoped CSS & Admin Editor — `Task 2: fix round 1/5 (3 addressed, 0 open — hover bridge gap, prohibited aria-labelledby, header decomposition; commits 32e4e20..ca8be04)` -> `Task 2: complete (commits ad80586..ca8be04, review clean)`
  - Task 2: minor (deferred):
    1. `wondergarten.css:2208-2243` & `WondergartenHeader.tsx` non-modal fallback `<dialog>` `position: fixed; z-index: 60` + `block-size: 100%` on `.wg-nav-drawer-sheet`.
    2. `wondergarten.css:2173-2177` `.wg-search-suggestion-group` wrapping / `max-inline-size` for >120-char group labels.
    3. `WondergartenHeader.tsx` / `WondergartenHeaderNav.tsx` unused `wg-mega-panel--wide` modifier class removal or styling.
    4. `wondergarten.css:2439-2452` & `headerRouteUtils.ts` / `WondergartenHeader.tsx` `.wg-search-input` `44px` coarse-pointer height & external `target="_blank"` handling in `handleSearchSubmit`.
    5. `WondergartenHeader.test.tsx:481` & `WondergartenHeaderEditor.tsx:479-563` drag-from-sheet drawer test + `MemoryRouter basename="/preview/wondergarten"` test + invalid URL indicator on `WondergartenHeaderEditor` / collapsed sections.
    6. `wondergarten.css:1887` multi-row wrapped `.wg-nav-list` row-1 `<li>` bottom gap if nav wraps onto two rows on desktop.
- [x] Task 3: Lazy App Layout Integration, Isolation Verification & Headless Browser Checks — `Task 3: fix round 1/5 (2 addressed, 0 open — PageCardGridSkeleton as="div" single-main fix, WondergartenSiteLayout.test.tsx settled handler waits + loading landmark coverage; commits d5473cd..0b2079a)` -> `Task 3: complete (commits ca8be04..0b2079a, review clean)`
  - Task 3: minor (deferred):
    1. `WondergartenSiteLayout.tsx:83` memoize `resolvedSiteContext` so `routeCtx` stays referentially stable across query state updates.
    2. `GenericPageRenderer.tsx:1099-1103` keep `ref={containerRef}` consistent across `<main>` and Wondergarten `<div>` branches (or remove unused ref).
    3. `WondergartenSiteLayout.tsx:46-73` avoid catching unexpected non-404 errors as fresh `isSuccess` `null` for `staleTime: 60_000`.

## Final Whole-Branch Review (`03f946f..0b2079a`)

- **Verdict:** `Ready to merge? With fixes` (0 Critical, 5 Important, 11 Triaged Minors)
- **Important Findings Routed to Final Fix Wave:**
  1. `headerConfig.ts` dot-segment (`/./p/...`, `/x/../p/...`) & first-party origin (`https://wondergarten.schoolmart.in/p/...`, `https://schoolmart.in/p/...`) `/p/` bypass in `isCleanNavigationPath` / `parseInternalHref` / `resolveWgDestination`.
  2. `searchTargetPath` open-redirect (`headerConfig.ts`, `WondergartenHeader.tsx`, `WondergartenHeaderEditor.tsx`) — enforce internal path `/...` only.
  3. `wondergarten.css` `.wg-search-suggestion-group` >120-char wrapping / zero-overflow constraint.
  4. `WondergartenSiteLayout.tsx` non-404 error propagation (return `null` only on `404` for `wondergarten-home`; rethrow unexpected errors instead of caching `null` as `isSuccess` for 60s).
  5. `headerConfig.ts` `brandLogo.src` hardening (`isSafeBrandLogoSrc`: reject `//`, `\`, `ftp:`, and `data:image/svg+xml` without disturbing `contracts.test.ts`).
- **Triaged Minors Also Addressed in Fix Wave:** Minors #1 (`WgLinkFieldEditor` `error` prop + collapsed section badges), #2 (`.wg-nav-drawer` `position: fixed; z-index: 60` + `block-size: 100%`), #3 (auto-close mobile drawer at `>= 1024px`), #5 (`.wg-search-input` coarse `44px`), #6 (remove unused `.wg-mega-panel--wide`), #7 (`limit === Infinity`), #8 (`resolvedSiteContext` memoization + `GenericPageRenderer` `containerRef` alignment), #9 (non-Router `basename` prefix), #10 (`WondergartenHeader.test.tsx` `basename="/preview/wondergarten"` & drag-from-sheet tests), #11 (`WondergartenHeaderEditor` render-time ref mutation -> `useEffect` / state).
- **Final Fix Wave Scoped Re-Review (`0b2079a..40f551a`):** `All findings addressed, no new Critical/Important breakage` (12/12 addressed across 17 files, 0 new Critical/Important issues; `wg-06-final-fix-report.md`).
- **Ruling (Deferred Minor #4, Post-Review Observation & Declined-to-Judge):**
  - `Ruling: Keep synchronous desktop pointerleave behavior and retain Minor #4 (wrapped 2-row nav hover gap) deferred — adding a setTimeout hover-close grace timer trades deterministic synchronous hover-leave UX/testing for an edge case that does not occur with the wireframe's 4 groups on >=1024px desktop; cost if wrong: hover preview would close cleanly if someone manually wraps >4 top-level groups to 2 rows, while click/Enter remain unaffected.`
  - `Ruling: Benign observation on WondergartenHeader.tsx:160-181 (matchMedia change listener without initial matches check on mount) deferred — mobile menu button is hidden via CSS at >=1024px so drawer cannot be opened while already at desktop widths; cost if wrong: negligible (programmatic drawer opening above 1024px stays open until closed or Escape).`
  - `Ruling: Entry + modulepreload growth (134.04 KB -> 152.32 KB gzip) accepted (declined-to-judge as Rollup/react patch placement; dist/index-*.js contains zero Wondergarten code and stays 17.68 KB below 170 KB budget).`
  - `UnifiedPageEditor.tsx` & `backend/src/lib/site-pages.ts` validation/mounting remain explicitly deferred to Codex #27 per issue coordination.
