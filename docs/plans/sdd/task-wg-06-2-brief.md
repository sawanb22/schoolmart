# Task 2 Brief: Wondergarten Header, Mega Menu, Search, Mobile Drawer, Scoped CSS & Admin Editor

- **Base Commit:** Commit produced by Task 1 (verified clean)
- **Plan File:** `docs/plans/sdd/wg-06-plan.md`

## Files
- **Create:** `frontend/src/components/wondergarten/WondergartenHeader.tsx`
- **Create:** `frontend/src/components/wondergarten/WondergartenHeader.test.tsx`
- **Create:** `frontend/src/admin/components/wondergarten/WondergartenHeaderEditor.tsx`
- **Create:** `frontend/src/admin/components/wondergarten/WondergartenHeaderEditor.test.tsx`
- **Modify:** `frontend/src/components/wondergarten/wondergarten.css`
- **Modify:** `frontend/src/components/wondergarten/index.ts`
- **Modify:** `frontend/src/admin/components/wondergarten/index.ts`

## Interfaces
- **Consumes (from Task 1 & existing primitives):**
  - `DEFAULT_WG_HEADER_CONFIG`, `WG_HEADER_EDITOR_SCHEMA`, `WgHeaderContract`, `WgHeaderLinkItem`, `WgNavigationGroupContract`, `filterHeaderSearchSuggestions`, `resolveWgDestination`, `resolveWgHeaderConfig` from `./headerConfig` & `./contracts`
  - `resolveSite` from `@/lib/site-routing`
  - `ActionButton` / `WondergartenMedia` styling classes (`.wg-btn`, `.wg-btn--yellow`, `--wg-surface-focus-ring`, tokens) — Note: DO NOT use `<WondergartenLink>` for same-site Schoolmart `mainOrigin` hops because `WondergartenLink` forces `target="_blank"` on all `http:`/`https:` URLs; use a dedicated internal `<HeaderDestinationLink>` powered by `resolveWgDestination` so cross-site `mainOrigin` links stay in the same tab unless `openInNewTab: true`!
  - Admin fields (`WgEditorSection`, `WgTextField`, `WgMediaPickerField`, `WgLinkFieldEditor`, `WgRepeatableListEditor`) from `@/admin/components/wondergarten`
- **Produces:**
  - `WondergartenHeader` (`WondergartenHeaderProps`):
    - `pageData?: Record<string, unknown> | null`
    - `publishedPaths?: ReadonlySet<string>`
    - `siteContext?: SiteContext`
    - `onSearchSubmit?: (query: string, targetHref: string) => void`
    - `className?: string`
  - `WondergartenHeaderEditor` (`WondergartenHeaderEditorProps`):
    - `value?: Partial<WgHeaderContract> | null`
    - `onChange: (next: WgHeaderContract) => void`
    - Uses `DEFAULT_WG_HEADER_CONFIG` fallback/reset + `WG_HEADER_EDITOR_SCHEMA` descriptions.

## Technical Requirements
1. **CSS Scoping:** Every rule added to `frontend/src/components/wondergarten/wondergarten.css` MUST start with `:where([data-site="wondergarten"], .wg-shell, .kg-page)` (verified cleanly against `cssTestHelpers.ts`!). Do NOT add any rule outside the `.wg-shell` selector scope (keep mobile `<dialog className="wg-nav-drawer">` inside `<header className="wg-header">` inside `<WondergartenShell>`!).
2. **Markup & Accessibility (`modern-web-guidance` `navbar`, `navigation-drawer`, `html`, `accessibility`, `icons`):**
   - Root `<header className="wg-header" data-wg-header>` inside `.wg-header-bar > .wg-container`.
   - Logo link (`<HeaderDestinationLink href="/" ... aria-label={`${brandTitle} home`} className="wg-header-brand">`): inline colorful 4-petal Wondergarten clover mark SVG (`aria-hidden="true"`) + brand title text, OR CMS `brandLogo.src` image when supplied. Sets `aria-current="page"` when active at `/`.
   - Desktop `<nav aria-label="Primary">` (do NOT include word "navigation" in `aria-label`):
     - Do NOT set `role="menubar"`, `role="menu"`, `role="menuitem"`, `aria-haspopup="menu"`, or `<details>/<summary>`.
     - Groups with visible items render `<button type="button" id={btnId} aria-expanded={isOpen} aria-controls={panelId} className="wg-nav-trigger">`, followed immediately in `<li>` by `<div id={panelId} hidden={!isOpen} className="wg-mega-panel" ...>`.
     - Inside open Mega Panel: optional intro/overview card linking `group.href` ("Overview" / `group.label` when `group.href` is valid) + responsive multi-column `<ul>` grid of sub-links supporting long wrapped titles (`overflow-wrap: anywhere`, `white-space: normal`, zero truncation/clipping, `::before` pointer hover bridge across margin gap!).
     - Groups with 0 visible items and a valid `group.href` render as a direct navigation `<HeaderDestinationLink className="wg-nav-link">` supporting `aria-current="page"`.
     - Hover preview ONLY on desktop non-touch pointers (`window.matchMedia?.('(hover: hover)')?.matches` && `e.pointerType !== 'touch'`); click pins/toggles open; `pointerleave` closes ONLY if hover-previewed (not click-pinned); `onBlur` closes when focus moves outside `<li>`; clicking outside `<header>` closes desktop mega-menu & search; `Escape` inside an item or panel closes it and calls `triggerButtonRef.current?.focus()`.
   - Expandable Search (`<search aria-label="Search site">`):
     - Icon toggle `<button type="button" aria-label="Search" aria-expanded={searchOpen} aria-controls={searchPanelId}>`.
     - Opening opens `<div id={searchPanelId} className="wg-search-panel">` and focuses the `<input type="search" id={searchInputId}>` paired with explicit `<label htmlFor={searchInputId}>`.
     - Displays instant live matches from `filterHeaderSearchSuggestions(config, searchQuery)` while typing; `submit` invokes `onSearchSubmit` if provided, or navigates cleanly via `resolveWgDestination` (`window.location.assign(dest.href)` for `anchor` / React Router `navigate(dest.href)` for `router-link`).
     - Pressing `Escape` inside `<search>` closes it and returns focus to the search toggle `<button>`.
   - Quote CTA: `<HeaderDestinationLink href={config.cta.href} className="wg-btn wg-btn--yellow wg-btn--sm wg-header-cta">` (hidden if `cta.visible === false` or CTA link invalid/unpublished).
   - Mobile Drawer (`< 1024px`, `min-block-size: 44px` trigger button):
     - Hamburger `<button type="button" aria-label="Open menu" aria-expanded={drawerOpen} aria-controls={drawerId} className="wg-mobile-menu-btn">`.
     - Native modal `<dialog ref={drawerRef} id={drawerId} className="wg-nav-drawer" aria-label="Site menu" closedby="any">` containing `.wg-nav-drawer-sheet`:
       - Top row: logo link + explicit Close `<button type="button" ref={drawerCloseBtnRef} aria-label="Close menu">`.
       - Mobile `<search>` block + instant matches.
       - Group accordion `<button type="button" aria-expanded={expanded} aria-controls={sectionId}>` (no `<details>`) + collapsible `<ul>` list of group overview + sub-links (clicking any link closes drawer cleanly!).
       - Bottom sticky `Get a Quote` CTA button.
       - Safe jsdom support for `dialog.showModal?.()` / `dialog.close?.()` (falling back smoothly to `open` attribute + single-close guard matching `DetailDialog` pattern so `onCancel` Escape & backdrop outside click always close and return focus to `mobileBtnRef.current`!).
   - Reduced motion & forced colors: wrap transitions in `@media (prefers-reduced-motion: no-preference)` or zero them cleanly under `reduce`; preserve crisp Borders & Focus outlines under `@media (forced-colors: active)`.

## Steps (TDD Required)
- [ ] **Step 1:** Write failing component tests in `frontend/src/components/wondergarten/WondergartenHeader.test.tsx` (testing CMS config override & default wireframe groups, logo home link, host destination URLs for `wondergarten.localhost` / `wondergarten.schoolmart.in` / `/preview/wondergarten`, `/p/` rejection, unpublished hiding, keyboard Tab flow, Escape focus restoration from mega-menu & search & mobile `<dialog>` drawer, touch pointer non-closing tap, long menu titles `>120` chars, mobile accordion expand/collapse, search filter + submit) and `frontend/src/admin/components/wondergarten/WondergartenHeaderEditor.test.tsx`.
- [ ] **Step 2:** Run `npx.cmd vitest run src/components/wondergarten/WondergartenHeader.test.tsx src/admin/components/wondergarten/WondergartenHeaderEditor.test.tsx` and confirm `RED` failures.
- [ ] **Step 3:** Implement `WondergartenHeader.tsx`, scoped CSS additions in `wondergarten.css`, `WondergartenHeaderEditor.tsx`, and barrel exports.
- [ ] **Step 4:** Re-run focused tests + `SchoolmartIsolation.test.tsx` + `WondergartenLayout.test.tsx` + `tsc` + scoped `eslint` and confirm `GREEN` (zero warnings/errors).
- [ ] **Step 5:** Commit with message `T2: Build WondergartenHeader, mega menu, search, mobile drawer, and editor`, write `docs/plans/sdd/task-wg-06-2-report.md`, and verify `git status -s`.
