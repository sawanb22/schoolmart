# Wondergarten Header & Mega Menu (WG-06 / Issue #7) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver the CMS-driven Wondergarten dedicated header, mega menu (`Design & Planning`, `Learning Spaces`, `Furniture`, `More`), accessible site search, and `Get a Quote` action with mobile drawer, clean URLs (no `/p/`), cross-site host resolution, unpublished-destination hiding, and lazy integration on Wondergarten routes without affecting Schoolmart.

**Architecture:**
1. Extend Wondergarten contracts and build a pure header configuration/routing resolver (`headerConfig.ts`) that reads `wondergartenHeader` (`WgHeaderContract`) with additive merge fallback for WG-03's flat `wondergartenNavigation`, filters out unpublished Wondergarten routes and `/p/` URLs, and maps shared Schoolmart paths (`/furniture`, `/request-quote`, `/contact-us`, `/catalogues`, `/completed-projects`, etc.) to `mainOrigin` while keeping Wondergarten routes on Wondergarten (`/` or `/preview/wondergarten`).
2. Build `WondergartenHeader.tsx` (following Modern Web Guidance `navbar`, `navigation-drawer`, `accessibility`, `html`, and `icons` guides) with semantic `<header>`, `<nav aria-label="Primary">`, native `<button aria-expanded aria-controls>` mega-menu disclosures, hover preview gated to `(hover: hover)` non-touch pointers, `Escape` close with focus return, expandable `<search>` panel with instant nav suggestions and form submit, same-tab cross-origin `Get a Quote` CTA, and modal `<dialog>` mobile drawer with collapsible accordions, plus `WondergartenHeaderEditor.tsx` for CMS editing under `@/admin/components/wondergarten`.
3. Mount a lazy `WondergartenSiteLayout.tsx` around `site.site === 'wondergarten'` routes in `App.tsx`, keep `wondergarten.css` strictly scoped under `:where([data-site="wondergarten"], .wg-shell, .kg-page)` (within the `170 KB` gzip entry budget), and verify with Vitest unit/route/isolation suites, `tsc`, `eslint`, Vite build, and headless Playwright Chromium across `360px`, `768px`, and `1440px`.

**Tech Stack:** React 19, TypeScript, React Router DOM 7, TanStack Query, Lucide React, Native HTML (`<dialog>`, `<search>`, `inert`, ARIA disclosures), Scoped CSS Custom Properties, Vitest + Testing Library + MSW, Playwright Chromium.

**Spec:** GitHub Issue `#7` (`[WG-06] Build dedicated header and mega menu`), `docs/wondergarten/DESIGN_SYSTEM.md`, `docs/wondergarten/ARCHITECTURE.md`, `AGENTS.md`, Wireframe Section B & D.

## Global Constraints

- **Isolated Scoped CSS:** Every rule in `frontend/src/components/wondergarten/wondergarten.css` MUST begin with `:where([data-site="wondergarten"], .wg-shell, .kg-page)` (zero global `:root`, `body`, `html`, `*`, or `@font-face` rules; never imported by `frontend/src/index.css`).
- **Clean URLs Without `/p/`:** Reject `/p/<slug>` everywhere in header config normalization and destination rendering (`isCleanNavigationPath`).
- **Cross-Site Routing:** Shared paths matching `isSharedPath(pathname)` from `@/lib/site-paths` resolve via `siteUrl(siteContext.mainOrigin, pathWithSearchAndHash)` and render as `<a href>` in the same tab (unless `openInNewTab: true`), never inside `/preview/wondergarten/*`. Wondergarten destinations render as React Router `<Link to>` when `siteContext.site === 'wondergarten'` (or `wondergartenUrl(...)` when hosted off-site).
- **Hide Unpublished Destinations:** When `publishedPaths` is supplied, Wondergarten-only destinations missing from `publishedPaths` (`!`isSharedPath` and path !== `'/'` and not in `publishedPaths`) MUST be omitted; if a group loses all published items AND lacks a published group `href`, hide the group.
- **No Duplicate Landmarks or Schoolmart Headers:** Wondergarten pages MUST NOT render Schoolmart `TopBar`, `Header`, `CategoryBar`, or `BreadcrumbBar`, and MUST expose at most one `<header>`, one `<nav aria-label="Primary">` (do not include the word "navigation" in `aria-label`), and one `<main>` per page.
- **ARIA Site Navigation (Not App Menu):** Do NOT use `role="menubar"`, `role="menu"`, `role="menuitem"`, `aria-haspopup="menu"`, or `<details>/<summary>` for primary site nav or accordions. Use `<button type="button" aria-expanded={...} aria-controls={...}>` with disclosure panels immediately following their trigger in natural DOM `Tab` order.
- **Escape & Focus Return:** Pressing `Escape` inside an open desktop mega-menu panel, desktop `<search>` popover, or mobile `<dialog>` drawer MUST close it and return focus to its opening control.
- **Responsive Touch & Long-Title Safety:** Support `360px`, `768px`, and `1440px` viewports and 200% zoom cleanly with zero horizontal overflow, wrapping long menu titles (`> 100 chars`) cleanly (`min-block-size: 44px` tap targets), >= `3:1` focus rings / indicator contrast, WCAG AA ink contrast, `prefers-reduced-motion`, and `forced-colors: active`.
- **Entry Bundle Budget & No Backend/Editor Overlap:** `frontend/src/App.tsx` MUST only load Wondergarten UI lazily via `lazy(() => import(...))` so entry + modulepreloads stay `<= 170 KB` gzip. Do NOT modify `UnifiedPageEditor.tsx` or `backend/` files.

## Review Focus

- **Unpublished & Partial CMS Data:** When CMS returns draft/missing `wondergarten-home` OR only `kindergarten-design` published, logo `/` and shared routes (`/furniture`, `/request-quote`, `/contact-us`) still work while unpublished sub-items and empty groups vanish cleanly instead of rendering dead 404 menus.
- **Preview Basename Cross-Site Escape:** On `https://demo.vercel.app/preview/wondergarten/design-planning`, clicking `Get a Quote` or `Furniture` MUST target `https://demo.vercel.app/request-quote` / `/furniture` (escaping `/preview/wondergarten`), while clicking logo `/` or `Design & Planning` stays inside `/preview/wondergarten`.
- **Focus Trap & Escape Restoration:** Opening mega menu or search via keyboard (`Enter`/`Space`), tabbing into sub-links, and hitting `Escape` closes the overlay and focuses the exact originating `<button>` (not lost on `<body>`); mobile `<dialog>` uses `showModal()`/`close()` cleanly in both Chromium and jsdom without double-close crashes.
- **Touch vs Hover Preview Interference:** On touch/non-hover environments (`pointerType: 'touch'` or `(hover: none)`), pointer events MUST NOT swallow tap-to-toggle or immediately close the submenu after tap.
- **Long & Malicious CMS Menu Titles:** Unbroken 140-character menu labels wrap inside grid/drawer columns without horizontal page scroll (`scrollWidth <= innerWidth`), and `javascript:`, `//evil.com`, or `/p/foo` entries are dropped safely at normalization time.

---

### Task 1: Header CMS Contracts, Destination Resolver & Mega Menu Config
See `docs/plans/sdd/task-wg-06-1-brief.md`

### Task 2: Wondergarten Header, Mega Menu, Search, Mobile Drawer, Scoped CSS & Admin Editor
See `docs/plans/sdd/task-wg-06-2-brief.md`

### Task 3: Lazy App Layout Integration, Isolation Verification & Headless Browser Checks
See `docs/plans/sdd/task-wg-06-3-brief.md`
