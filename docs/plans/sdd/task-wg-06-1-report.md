# Task 1 Implementation Report: Header CMS Contracts, Destination Resolver & Mega Menu Config

- **Status:** DONE
- **Commit:** `ad80586` (`T1: Add Wondergarten header CMS contracts and destination resolver`)
- **Worktree / Branch:** `D:\schoolmart-wg-07` (`feature/wg-07-header-mega-menu`)
- **Base Commit:** `03f946f049dd4bab5b57e594ab59cbfbeee17e15`

## Summary of Changes

1. **Contract Extensions (`frontend/src/components/wondergarten/contracts.ts`):**
   - Kept `WONDERGARTEN_TEMPLATE_KEYS` unchanged at its 7 page templates so `contracts.test.ts` stays untouched and passing.
   - Added `WgHeaderLinkItem extends WgLinkField` (optional `description?: string`), added `description?: string` and `items: WgHeaderLinkItem[]` to `WgNavigationGroupContract`, and extended `WgHeaderContract` with optional `brandTitle`, `brandLogo`, `searchEnabled`, and `searchTargetPath` while preserving full backwards compatibility with `WgFooterContract` and existing contract tests.
   - Exported `WG_HEADER_EDITOR_SCHEMA: WgSectionSchema[]` covering `brand`, `navigation`, `search`, and `cta` sections for `WondergartenHeaderEditor`.

2. **Header Config, Destination Resolver & Publishing Filter (`frontend/src/components/wondergarten/headerConfig.ts`):**
   - Defined `DEFAULT_WG_HEADER_CONFIG` with the 4 wireframe groups (`design-planning`: `Design & Planning`, `learning-spaces`: `Learning Spaces`, `furniture`: `Furniture`, `more`: `More`), `searchEnabled: true`, `searchPlaceholder: 'Search spaces, furniture, planning...'`, `searchTargetPath: '/furniture'`, `cta: { label: 'Get a Quote', href: '/request-quote', visible: true }`, and `brandTitle: 'Wondergarten'`, using clean URLs only (zero `/p/` paths).
   - Implemented `isCleanNavigationPath(rawHref)` rejecting empty values, non-strings, ASCII control characters, backslashes, protocol-relative `//`, `/p/` legacy prefixes (`/^\/p(?:[/?#]|$)/i`), `javascript:`, `vbscript:`, `data:`, userinfo URLs, and non-HTTP(S) schemes while allowing clean `/...` paths and `http(s)://...` URLs via `safeHref`.
   - Implemented `resolveWgDestination(rawHref, siteContext, options)` routing `isSharedPath` paths to `siteUrl(siteContext.mainOrigin, ...)` in the same tab (unless `openInNewTab: true`), Wondergarten routes to React Router `<Link to>` when `siteContext.site === 'wondergarten'` (or `wondergartenUrl(...)` when hosted off-site), and external URLs safely while preserving `?search` and `#hash`.
   - Implemented `extractPublishedWgPaths(pagesPayload)` returning `undefined` whenever `!Array.isArray(pagesPayload)` (so non-array fallback stubs never hide destinations) and otherwise mapping published `wondergarten` CMS slugs via `cmsPageSite` / `cmsPagePath` to normalized clean paths.
   - Implemented `isDestinationPublished(rawHref, publishedPaths)` keeping `/`, external `http(s):` URLs, and `isSharedPath` destinations reachable while gating Wondergarten-only destinations against `publishedPaths`.
   - Implemented `resolveWgHeaderConfig(pageData, options)` normalizing `wondergartenHeader`, merging WG-03's flat `wondergartenNavigation` (updating matching child/group paths or appending new flat links to `More` without duplicating), stripping `visible === false`, `/p/`, and unsafe URLs, preserving long labels (>120 chars), filtering via `publishedPaths`, and omitting empty groups with no published children and no valid published group `href`.
   - Implemented `filterHeaderSearchSuggestions(config, query, limit)` returning deduplicated matches across visible groups and child items sorted by relevance (label prefix before label substring before metadata match).

3. **Barrel Re-exports (`frontend/src/components/wondergarten/index.ts`):**
   - Re-exported `WG_HEADER_EDITOR_SCHEMA`, `type WgHeaderLinkItem`, and all `headerConfig.ts` runtime exports and TypeScript types.

## Strict TDD & Verification Evidence

### 1. RED Phase (`headerConfig.test.ts` before implementation)
Command:
```powershell
npx.cmd vitest run src/components/wondergarten/headerConfig.test.ts
```
Output excerpt:
```text
 FAIL  src/components/wondergarten/headerConfig.test.ts [ src/components/wondergarten/headerConfig.test.ts ]
Error: Failed to resolve import "./headerConfig" from "src/components/wondergarten/headerConfig.test.ts". Does the file exist?
 Test Files  1 failed (1)
```

### 2. GREEN Phase (Focused Tests, TypeScript, ESLint & Regression Suites)
Commands & observed results after final edit:
- `npx.cmd vitest run src/components/wondergarten/headerConfig.test.ts src/components/wondergarten/contracts.test.ts`:
  - `src/components/wondergarten/headerConfig.test.ts`: **16 passed (16)**
  - `src/components/wondergarten/contracts.test.ts`: **12 passed (12)**
  - Total: **28 passed (28)**
- `npx.cmd tsc -p tsconfig.app.json --noEmit`: exited `0` (clean)
- `npx.cmd eslint src/components/wondergarten`: exited `0` (clean)
- Regression check `npx.cmd vitest run src/components/wondergarten/ tests/cms-site.test.ts src/lib/site-routing.test.ts`: **7 test files passed, 68 passed (68)** (`site-routing.test.ts` 3, `headerConfig.test.ts` 16, `cms-site.test.ts` 5, `contracts.test.ts` 12, `WondergartenLayout.test.tsx` 10, `WondergartenPrimitives.test.tsx` 17, `SchoolmartIsolation.test.tsx` 5).

## Git Diff Stat

Command: `git diff --stat 03f946f049dd4bab5b57e594ab59cbfbeee17e15..HEAD`
```text
 frontend/src/components/wondergarten/contracts.ts  |  85 ++-
 .../components/wondergarten/headerConfig.test.ts   | 609 +++++++++++++++
 .../src/components/wondergarten/headerConfig.ts    | 845 +++++++++++++++++++++
 frontend/src/components/wondergarten/index.ts      |  16 +
 4 files changed, 1553 insertions(+), 2 deletions(-)
```
