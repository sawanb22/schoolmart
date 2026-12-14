# Task 2 Implementation Report: Wondergarten Header, Mega Menu, Search, Mobile Drawer, Scoped CSS & Admin Editor

- **Status:** DONE
- **Commit:** `32e4e20` (`T2: Build WondergartenHeader, mega menu, search, mobile drawer, and editor`)
- **Worktree / Branch:** `D:\schoolmart-wg-07` (`feature/wg-07-header-mega-menu`)
- **Base Commit:** `ad80586`

## Summary of Changes

1. **Public Header, Mega Menu, Search & Modal Mobile Drawer (`frontend/src/components/wondergarten/WondergartenHeader.tsx`):**
   - Implemented `WondergartenHeader` (`WondergartenHeaderProps`) rendering `<header className="wg-header" data-wg-header>` containing `.wg-header-bar > .wg-container` and the modal `<dialog className="wg-nav-drawer">` inside `.wg-shell`.
   - Built `HeaderDestinationLink` backed by `resolveWgDestination` so Wondergarten routes render React Router `<Link to>` on Wondergarten origins, shared Schoolmart `mainOrigin` routes (`/furniture`, `/request-quote`, `/contact-us`, `/catalogues`, `/completed-projects`, etc.) render same-tab `<a href>` links (unless `openInNewTab: true`), and external links open with `target="_blank" rel="noopener noreferrer"`. Also safe via `useInRouterContext()` when rendered outside a `<Router>`.
   - Rendered the brand home link (`aria-label={`${brandTitle} home`}`, `aria-current="page"` on `/`) with an inline 4-petal clover SVG (`aria-hidden="true"`) or CMS `brandLogo.src` image with automatic fallback to the clover mark + title on `onError`.
   - Built desktop `<nav aria-label="Primary">` using native `<button type="button" aria-expanded aria-controls>` triggers immediately followed in DOM order by `<div id={panelId} hidden={!isOpen} className="wg-mega-panel">` disclosures (zero `role="menubar"`, `role="menu"`, `role="menuitem"`, `aria-haspopup="menu"`, or `<details>/<summary>`), plus direct links for zero-item groups with valid `group.href`.
   - Gated desktop hover preview behind `window.matchMedia('(hover: hover)').matches && event.pointerType !== 'touch'`, upgraded hover previews to click-pinned when clicked, closed only hover-previews on `pointerleave` (with `::before` pointer bridge), closed on focus moving outside `<li>`, closed on outside `<header>` click, and restored focus to the opening trigger `<button>` on `Escape`.
   - Implemented expandable `<search aria-label="Search site">` with `<label htmlFor>` search input, live `filterHeaderSearchSuggestions` results, `Escape` focus return to the search toggle, and query submission building clean `?search=` URLs via `resolveWgDestination` (supporting `onSearchSubmit`, Router navigation, and `window.location.assign`).
   - Implemented modal `<dialog className="wg-nav-drawer">` mobile drawer (`aria-label="Site menu"`, `closedby="any"`) with jsdom-safe `showModal?.()` / `close?.()` guards, single-close `onCancel`/`onClose` handling, outside-sheet pointer/backdrop dismissal, focus restoration to `Open menu`, mobile `<search>`, `<button aria-expanded aria-controls>` group accordions, and sticky bottom `Get a Quote` CTA.

2. **Strictly Scoped CSS (`frontend/src/components/wondergarten/wondergarten.css`):**
   - Added responsive desktop, tablet (`<= 1023px`), mobile (`<= 639px`), coarse pointer (`>= 44px` tap targets), `prefers-reduced-motion: no-preference`, and `@media (forced-colors: active)` header/mega-menu/search/drawer rules, with every top-level selector strictly prefixed by `:where([data-site="wondergarten"], .wg-shell, .kg-page)`.
   - Configured `overflow-wrap: anywhere` / `white-space: normal` / `min-inline-size: 0` across brand text, nav triggers, mega menu cards, search suggestions, and drawer items so `>120`-character titles wrap cleanly with zero horizontal overflow.

3. **Admin CMS Header Editor (`frontend/src/admin/components/wondergarten/WondergartenHeaderEditor.tsx`):**
   - Implemented `WondergartenHeaderEditor` (`value`, `onChange`) consuming `WG_HEADER_EDITOR_SCHEMA`, `DEFAULT_WG_HEADER_CONFIG`, `isCleanNavigationPath`, and all reusable `@/admin/components/wondergarten` primitives (`WgEditorSection`, `WgTextField`, `WgMediaPickerField`, `WgLinkFieldEditor`, `WgRepeatableListEditor`).
   - Supports full CRUD + reordering + per-item visibility toggling for navigation groups and collapsible per-group sub-link panels (keeping emitted `WgHeaderLinkItem` clean without internal UI IDs), inline `/p/` and unsafe-URL validation errors, search/CTA visibility toggles, and `Reset to Defaults`.

4. **Barrel Re-exports:**
   - Re-exported `WondergartenHeader` and `WondergartenHeaderProps` in `frontend/src/components/wondergarten/index.ts`.
   - Re-exported `WondergartenHeaderEditor` and `WondergartenHeaderEditorProps` in `frontend/src/admin/components/wondergarten/index.ts`.

## Strict TDD & Verification Evidence

### 1. RED Phase (`WondergartenHeader.test.tsx` & `WondergartenHeaderEditor.test.tsx` before implementation)
Command:
```powershell
npx.cmd vitest run src/components/wondergarten/WondergartenHeader.test.tsx src/admin/components/wondergarten/WondergartenHeaderEditor.test.tsx
```
Output excerpt:
```text
 FAIL  src/components/wondergarten/WondergartenHeader.test.tsx [ src/components/wondergarten/WondergartenHeader.test.tsx ]
Error: Failed to resolve import "./WondergartenHeader" from "src/components/wondergarten/WondergartenHeader.test.tsx". Does the file exist?
 FAIL  src/admin/components/wondergarten/WondergartenHeaderEditor.test.tsx [ src/admin/components/wondergarten/WondergartenHeaderEditor.test.tsx ]
Error: Failed to resolve import "./WondergartenHeaderEditor" from "src/admin/components/wondergarten/WondergartenHeaderEditor.test.tsx". Does the file exist?
 Test Files  2 failed (2)
```

### 2. GREEN Phase (Vitest, TypeScript, ESLint)
Commands & observed results after final edit:
- `npx.cmd vitest run src/components/wondergarten/WondergartenHeader.test.tsx src/admin/components/wondergarten/WondergartenHeaderEditor.test.tsx src/components/wondergarten/SchoolmartIsolation.test.tsx src/components/wondergarten/WondergartenLayout.test.tsx src/admin/components/wondergarten/WgEditorFields.test.tsx src/components/wondergarten/headerConfig.test.ts src/components/wondergarten/contracts.test.ts`:
  - `src/components/wondergarten/WondergartenHeader.test.tsx`: **9 passed (9)**
  - `src/admin/components/wondergarten/WondergartenHeaderEditor.test.tsx`: **4 passed (4)**
  - `src/components/wondergarten/SchoolmartIsolation.test.tsx`: **5 passed (5)**
  - `src/components/wondergarten/WondergartenLayout.test.tsx`: **10 passed (10)**
  - `src/admin/components/wondergarten/WgEditorFields.test.tsx`: **9 passed (9)**
  - `src/components/wondergarten/headerConfig.test.ts`: **16 passed (16)**
  - `src/components/wondergarten/contracts.test.ts`: **12 passed (12)**
  - Total: **7 test files passed, 65 passed (65)** (zero React `act()` or hook warnings; one jsdom-26 `<search>` `HTMLUnknownElement` stderr notice because jsdom 26 has not yet added `<search>` to its HTML tag table).
- `npx.cmd tsc -p tsconfig.app.json --noEmit`: exited `0` (clean)
- `npx.cmd eslint src/components/wondergarten src/admin/components/wondergarten`: exited `0` (clean)

## Git Diff Stat

Command: `git diff --stat ad80586..HEAD`
```text
 .../wondergarten/WondergartenHeaderEditor.test.tsx |  199 ++++
 .../wondergarten/WondergartenHeaderEditor.tsx      |  567 +++++++++
 .../src/admin/components/wondergarten/index.ts     |    5 +
 .../wondergarten/WondergartenHeader.test.tsx       |  588 ++++++++++
 .../components/wondergarten/WondergartenHeader.tsx | 1202 ++++++++++++++++++++
 frontend/src/components/wondergarten/index.ts      |    5 +
 .../src/components/wondergarten/wondergarten.css   |  805 ++++++++++++-
 7 files changed, 3370 insertions(+), 1 deletion(-)
```

---

## Fix Round 1 (`ca8be04`)

- **Commit:** `ca8be04` (`T2: Fix hover bridge, remove prohibited aria-labelledby, and modularize header`)

### Fixes Applied

1. **Desktop Hover Bridge Elimination (`frontend/src/components/wondergarten/wondergarten.css`):**
   - Set `.wg-header-inner` to `align-items: stretch; padding-block: 0;` (with `.wg-header-brand` and `.wg-header-actions` keeping `align-self: center; padding-block: 0.45rem;`).
   - Stretched `.wg-header-nav` and `.wg-nav-list` (`align-items: stretch`) and `.wg-nav-item` (`display: flex; align-items: center; padding-block: 0.45rem;`) so `<li class="wg-nav-item">` reaches the bottom edge of `.wg-header-inner`.
   - Sized `.wg-mega-panel::before` to `block-size: 0.6rem` so it overlaps `~0.25rem` into the bottom edge of `<li>` (leaving `~10px` clear below adjacent 44px triggers) and bridges the `0.35rem` margin gap to `.wg-mega-panel` with zero dead zone.

2. **Removed Prohibited `aria-labelledby` on Mega Menu `<div>` (`WondergartenHeaderNav.tsx` & `WondergartenHeader.test.tsx`):**
   - Removed `aria-labelledby={triggerId}` from `<div id={panelId} hidden={!isOpen} className={...}>` (the trigger `<button aria-controls={panelId}>` already establishes the disclosure relationship without triggering WAI-ARIA 1.2 `aria-prohibited-attr`).
   - Added a regression assertion in `WondergartenHeader.test.tsx` verifying `expect(nextEl).not.toHaveAttribute('aria-labelledby')`.

3. **Modularized Header Helpers & Eliminated Duplication (`WondergartenHeader.tsx`, `WondergartenHeaderNav.tsx`, `WondergartenHeaderParts.tsx`, `headerRouteUtils.ts`):**
   - Extracted `HeaderRouteContext` and pure destination/search URL helpers into `headerRouteUtils.ts` (preserving `react-refresh/only-export-components` compliance with zero ESLint suppressions).
   - Extracted shared `HeaderDestinationLink`, `BrandIdentityContent`, and `HeaderSearchContent` into `WondergartenHeaderParts.tsx` so desktop `<search>` and mobile drawer `<search>` share one search form/suggestion implementation and destination links receive `routeCtx` cleanly.
   - Extracted `DesktopMegaNav` and `MobileNavDrawer` into `WondergartenHeaderNav.tsx`, reducing `WondergartenHeader.tsx` from 1,202 lines to 491 lines while preserving all public exports and CSS selectors under `:where([data-site="wondergarten"], .wg-shell, .kg-page)`.

### Fix Round 1 Verification Evidence

- `npx.cmd vitest run src/components/wondergarten/WondergartenHeader.test.tsx src/admin/components/wondergarten/WondergartenHeaderEditor.test.tsx src/components/wondergarten/SchoolmartIsolation.test.tsx src/components/wondergarten/WondergartenLayout.test.tsx src/components/wondergarten/headerConfig.test.ts`:
  - `src/components/wondergarten/headerConfig.test.ts`: **16 passed (16)**
  - `src/components/wondergarten/WondergartenLayout.test.tsx`: **10 passed (10)**
  - `src/components/wondergarten/SchoolmartIsolation.test.tsx`: **5 passed (5)**
  - `src/admin/components/wondergarten/WondergartenHeaderEditor.test.tsx`: **4 passed (4)**
  - `src/components/wondergarten/WondergartenHeader.test.tsx`: **9 passed (9)**
  - Total: **5 test files passed, 44 passed (44)** (zero React `act()` or hook warnings; one expected jsdom-26 `<search>` `HTMLUnknownElement` notice).
- `npx.cmd tsc -p tsconfig.app.json --noEmit`: exited `0` (clean)
- `npx.cmd eslint src/components/wondergarten src/admin/components/wondergarten`: exited `0` (clean)

### Fix Round 1 Diff Stat

Command: `git diff --stat 32e4e20..HEAD`
```text
 .../wondergarten/WondergartenHeader.test.tsx       |   1 +
 .../components/wondergarten/WondergartenHeader.tsx | 883 ++-------------------
 .../wondergarten/WondergartenHeaderNav.tsx         | 481 +++++++++++
 .../wondergarten/WondergartenHeaderParts.tsx       | 215 +++++
 .../components/wondergarten/headerRouteUtils.ts    | 105 +++
 .../src/components/wondergarten/wondergarten.css   |  19 +-
 6 files changed, 901 insertions(+), 803 deletions(-)
```

Command: `git diff --stat ad80586..HEAD`
```text
 .../wondergarten/WondergartenHeaderEditor.test.tsx | 199 +++++
 .../wondergarten/WondergartenHeaderEditor.tsx      | 567 ++++++++++++++
 .../src/admin/components/wondergarten/index.ts     |   5 +
 .../wondergarten/WondergartenHeader.test.tsx       | 589 +++++++++++++++
 .../components/wondergarten/WondergartenHeader.tsx | 491 +++++++++++++
 .../wondergarten/WondergartenHeaderNav.tsx         | 481 ++++++++++++
 .../wondergarten/WondergartenHeaderParts.tsx       | 215 ++++++
 .../components/wondergarten/headerRouteUtils.ts    | 105 +++
 frontend/src/components/wondergarten/index.ts      |   5 +
 .../src/components/wondergarten/wondergarten.css   | 812 ++++++++++++++++++++-
 10 files changed, 3468 insertions(+), 1 deletion(-)
```
