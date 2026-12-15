# Task 3 Brief: Lazy App Layout Integration, Isolation Verification & Headless Browser Checks

- **Base Commit:** Commit produced by Task 2 (verified clean)
- **Plan File:** `docs/plans/sdd/wg-06-plan.md`

## Files
- **Create:** `frontend/src/components/wondergarten/WondergartenSiteLayout.tsx`
- **Create:** `frontend/src/components/wondergarten/WondergartenSiteLayout.test.tsx`
- **Modify:** `frontend/src/components/wondergarten/index.ts`
- **Modify:** `frontend/src/App.tsx` (strictly minimal lazy wrapper for `site.site === 'wondergarten'` routes only; zero change to Schoolmart `<Routes>`)
- **Modify:** `frontend/src/components/cms/GenericPageRenderer.tsx` (use `div` instead of nested `<main>` ONLY when `site === 'wondergarten'`)
- **Modify:** `frontend/src/WondergartenRoutes.test.tsx`
- **Modify:** `frontend/src/components/wondergarten/SchoolmartIsolation.test.tsx`
- **Modify:** `docs/wondergarten/EXECUTION_LOG.md`

## Interfaces
- **Consumes (from Task 1 & Task 2):**
  - `WondergartenShell` from `./WondergartenLayout`
  - `WondergartenHeader` from `./WondergartenHeader`
  - `extractPublishedWgPaths` from `./headerConfig`
  - `fetchPageLegacy` from `@/api/cms`
  - `api` from `@/api/client`
  - `resolveSite` from `@/lib/site-routing`
- **Produces:**
  - Default and named export `WondergartenSiteLayout` (`{ children: ReactNode }`):
    - Fetches `wondergarten-home` pageData (`useQuery({ queryKey: ['wgSiteHeaderConfig'], queryFn: ... })`, resilient to 404/network errors returning `null`, never gating/blocking `{children}` render!) and published page list (`GET /api/pages/published` -> `extractPublishedWgPaths(data)`, which yields `undefined` if the request errors, is pending, or returns a non-array fallback such as default MSW `/api/pages/:slug` stub, and yields the exact `Set<string>` once a real array resolves so unpublished CMS destinations hide automatically!).
    - Wraps `<WondergartenShell skipTargetId="wg-main-content">` -> `<WondergartenHeader ... />` -> `<main id="wg-main-content" tabIndex={-1} className="wg-site-main">{children}</main>`.
  - `App.tsx`:
    - Lazy-loads `WondergartenSiteLayout = lazy(() => import('@/components/wondergarten/WondergartenSiteLayout'))`.
    - Wraps ONLY `site.site === 'wondergarten'` `<Routes>` block inside `<WondergartenSiteLayout>`. Leaves Schoolmart `<Layout>` (`TopBar`, `Header`, `CategoryBar`, `BreadcrumbBar`, `Footer`) and entry bundle 100% unchanged!
  - `SchoolmartIsolation.test.tsx`:
    - Update `App.tsx` sync-import assertion so `@/components/wondergarten` in `App.tsx` is strictly permitted ONLY as a `lazy(() => import('@/components/wondergarten/...'))` dynamic import (never synchronous top-level `import`!) while keeping `index.css` & `KindergartenPage` assertions strict.

## Verification Scope (Required before Reporting)
1. TDD for `WondergartenSiteLayout.test.tsx`:
   - Renders `WondergartenHeader` + single `<main id="wg-main-content">` + skip link (`#wg-main-content`) + `{children}` cleanly even if `/api/pages/wondergarten-home` returns 404.
   - Reads CMS navigation from `wondergarten-home` AND hides unpublished Wondergarten routes when `GET /api/pages/published` returns only published slugs.
2. Extend `WondergartenRoutes.test.tsx` to verify that on `/preview/wondergarten/...` routes, `App.tsx` renders Wondergarten header (Design & Planning, Learning Spaces, Furniture, More, Get a Quote) WITHOUT Schoolmart TopBar/Header/CategoryBar, uses one `<main>`, and keeps Schoolmart routes unaffected.
3. Run full frontend test suite (`npx.cmd vitest run`), TypeScript (`npx.cmd tsc -p tsconfig.app.json --noEmit`), scoped ESLint, and production build + bundle budget (`npm.cmd run build`).
4. Run headless Playwright Chromium check against real Vite dev server on independent port `5175` (with route mocks cleanly simulating `wondergarten.localhost` / `/preview/wondergarten` & `localhost` main Schoolmart):
   - Verify `360x800`, `768x1024`, `1440x900` viewports on Wondergarten route: zero horizontal overflow, clickable mega menu, Tab order, Escape restoring focus to opener, search open & Escape focus return, mobile drawer modal `<dialog>` + accordion toggle + Escape focus return, long title stress check (zero overflow), reduced motion check, and main Schoolmart `http://localhost:5175/` spot check showing unchanged Schoolmart chrome.
   - Clean up any running Vite background server before finishing!
5. Update `docs/wondergarten/EXECUTION_LOG.md` cleanly.
6. Commit with message `T3: Wire lazy WondergartenSiteLayout, tests, and browser checks`, write `docs/plans/sdd/task-wg-06-3-report.md`, and check `git status -s`.
