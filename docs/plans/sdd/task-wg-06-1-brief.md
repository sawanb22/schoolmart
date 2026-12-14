# Task 1 Brief: Header CMS Contracts, Destination Resolver & Mega Menu Config

- **Base Commit:** `03f946f049dd4bab5b57e594ab59cbfbeee17e15`
- **Plan File:** `docs/plans/sdd/wg-06-plan.md`

## Files
- **Modify:** `frontend/src/components/wondergarten/contracts.ts`
- **Modify:** `frontend/src/components/wondergarten/index.ts`
- **Create:** `frontend/src/components/wondergarten/headerConfig.ts`
- **Create:** `frontend/src/components/wondergarten/headerConfig.test.ts`

## Interfaces
- **Consumes (Existing):**
  - `SiteContext`, `resolveSite`, `siteUrl`, `wondergartenUrl` from `@/lib/site-routing`
  - `isSharedPath` from `@/lib/site-paths`
  - `cmsPagePath`, `cmsPageSite` from `@/lib/cms-site`
  - `safeHref` from `@/lib/richtext-normalizer`
  - `WgLinkField`, `WgMediaField`, `WgNavigationGroupContract`, `WgHeaderContract`, `normalizeWgLink`, `normalizeWgMedia`, `filterVisibleWgItems` from `./contracts`
- **Produces:**
  - In `contracts.ts` (keep `WONDERGARTEN_TEMPLATE_KEYS` unchanged at its 7 page templates so `contracts.test.ts` stays untouched!):
    - Extend `WgLinkField` with no breaking required fields (or define `WgHeaderLinkItem extends WgLinkField { description?: string }`), extend `WgNavigationGroupContract` with optional `description?: string`, and extend `WgHeaderContract` with optional fields: `brandTitle?: string`, `brandLogo?: WgMediaField`, `searchEnabled?: boolean`, `searchTargetPath?: string`, `primaryItems: Array<WgNavigationGroupContract & { items: WgHeaderLinkItem[] }>` (backward compatible with existing `WgLinkField[]`).
    - Export `WG_HEADER_EDITOR_SCHEMA: WgSectionSchema[]` describing editable brand, search, CTA, and navigation group fields for `WondergartenHeaderEditor`.
  - In `headerConfig.ts`:
    - `DEFAULT_WG_HEADER_CONFIG: WgHeaderContract` containing the wireframe's 4 groups (`design-planning`: `Design & Planning`, `learning-spaces`: `Learning Spaces`, `furniture`: `Furniture`, `more`: `More`), `searchEnabled: true`, `searchPlaceholder: 'Search spaces, furniture, planning...'`, `searchTargetPath: '/furniture'`, `cta: { label: 'Get a Quote', href: '/request-quote', visible: true }`, `brandTitle: 'Wondergarten'`. Use ONLY clean URLs (never `/p/`). Sub-items under `Design & Planning`: `/design-planning#<section>`; `Learning Spaces`: `/learning-spaces/wonder-room` and `/learning-spaces/<room>`; `Furniture`: `/furniture?category=<slug>`; `More`: `/learning-resources`, `/technology`, `/play-solutions`, `/complete-setup`, `/age-wise-solutions`, `/kindergarten-planner`, `/completed-projects`, `/catalogues`, `/resources`, `/about-us`, `/contact-us`.
    - `isCleanNavigationPath(rawHref: unknown): boolean` — rejects empty, control chars, `\\`, `//`, `/p/` legacy prefixes (`/^\/p(?:\/|$)/i`), `javascript:`, `vbscript:`, `data:`; permits clean `/...` paths and `http(s)://...` URLs via `safeHref`.
    - `ResolvedWgDestination = { kind: 'router-link' | 'anchor'; href: string; isShared: boolean; pathname: string; target?: '_blank'; rel?: string }`
    - `resolveWgDestination(rawHref: unknown, siteContext: SiteContext, options?: { openInNewTab?: boolean; currentLocation?: { hostname: string; protocol: string; port: string } }): ResolvedWgDestination | null`
    - `extractPublishedWgPaths(pagesPayload: unknown): Set<string> | undefined` — returns `undefined` if `pagesPayload` is not an array (so non-array fallback payloads never hide everything by accident); when an array is passed, returns a `Set<string>` mapping each `published === true` page record whose `cmsPageSite(slug) === 'wondergarten'` to its normalized clean path (`/`, `/design-planning`, `/learning-spaces/wonder-room`, custom `/${slugWithoutPrefix}`).
    - `isDestinationPublished(rawHref: string, publishedPaths?: ReadonlySet<string>): boolean` — returns `false` for invalid or `/p/` URLs; `true` when `publishedPaths === undefined` (unconstrained mode), external `http(s):` URL, `'/'`, or `isSharedPath(pathname)`; otherwise checks `publishedPaths.has(normalizedPathname)`.
    - `resolveWgHeaderConfig(pageData?: Record<string, unknown> | null, options?: { publishedPaths?: ReadonlySet<string> }): WgHeaderContract` — normalizes `pageData?.wondergartenHeader`, merges WG-03's flat `pageData?.wondergartenNavigation` items cleanly (updating matching paths or appending new flat links into `More` without duplicating), strips `visible === false`, invalid `/p/` or unsafe URLs, filters via `publishedPaths`, and omits groups that have 0 visible published child items AND no valid published group `href`.
    - `filterHeaderSearchSuggestions(config: WgHeaderContract, query: string, limit?: number): Array<{ label: string; href: string; groupLabel: string }>` — deduplicated matches across visible groups & child items sorted by relevance (prefix match before substring match).

## Steps (TDD Required)
- [ ] **Step 1:** Write failing unit tests in `frontend/src/components/wondergarten/headerConfig.test.ts` covering: wireframe default structure, rejecting `/p/` & `javascript:` & `//evil.test` links, merging flat `wondergartenNavigation` links alongside/without `wondergartenHeader`, hiding unpublished Wondergarten routes & dropping empty groups when `publishedPaths` is provided while keeping `SHARED_PATHS` (`/furniture`, `/request-quote`, `/contact-us`, `/completed-projects`, `/catalogues`), cross-site resolution across `wondergarten.localhost`, `wondergarten.schoolmart.in`, and `/preview/wondergarten/...` preserving `?search=`/`#hash`, long title preservation (>120 chars), and `filterHeaderSearchSuggestions` matching & deduplication.
- [ ] **Step 2:** Run `npx.cmd vitest run src/components/wondergarten/headerConfig.test.ts` from `D:\schoolmart-wg-07\frontend` and verify it fails as expected (`RED`).
- [ ] **Step 3:** Implement contract extensions in `contracts.ts`, `headerConfig.ts`, and re-exports in `index.ts`.
- [ ] **Step 4:** Re-run focused tests (`headerConfig.test.ts` + `contracts.test.ts`), `npx.cmd tsc -p tsconfig.app.json --noEmit`, and `npx.cmd eslint src/components/wondergarten`.
- [ ] **Step 5:** Commit with message `T1: Add Wondergarten header CMS contracts and destination resolver`, write `docs/plans/sdd/task-wg-06-1-report.md` (with RED/GREEN evidence & git diff stat), and verify `git status -s`.
