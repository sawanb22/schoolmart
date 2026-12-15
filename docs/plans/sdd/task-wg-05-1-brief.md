# SDD Task Brief: WG-05 T1 – Scoped Wondergarten Tokens, Typography & Layout Primitives

- **Plan Reference:** `docs/plans/sdd/wg-05-plan.md` (Task 1)
- **Worktree:** `D:\schoolmart-wg-06`
- **Branch:** `feature/wg-06-ui-components`
- **Base Commit:** `5cd1907227515d84892da364054c4a7f3e324ac2`
- **Report destination:** `docs/plans/sdd/task-wg-05-1-report.md`
- **Review diff destination:** `docs/plans/sdd/task-wg-05-1-review-package.diff`

## Objective
Create the scoped Wondergarten design tokens (`wondergarten.css` + `tokens.ts`) and core layout/heading primitives (`WondergartenShell`, `SectionBand`, `SplitLayout`, `ResponsiveGrid`, `SectionHeading`) aligned to the approved Kindergarten inner design (`#fbfbf9`, `#1a2b49`, `#f6cf46`, `#dceaf7`, `#d4ebe0`, `#e6eaf0`) and the Wondergarten website wireframe grids/layouts, strictly isolated from Schoolmart global styles.

## Exact File Scope
- Create: `frontend/src/components/wondergarten/tokens.ts`
- Create: `frontend/src/components/wondergarten/wondergarten.css`
- Create: `frontend/src/components/wondergarten/WondergartenLayout.tsx`
- Create: `frontend/src/components/wondergarten/WondergartenLayout.test.tsx`

## Design & Technical Contracts
1. **`tokens.ts`:**
   - Export `WONDERGARTEN_COLORS` (`canvas: '#fbfbf9'`, `surface: '#ffffff'`, `surfaceWarm: '#f6f4ee'`, `surfaceStudio: '#f6f6f4'`, `ink: '#1a2b49'`, `inkBody: '#525f75'`, `inkMuted: '#5a667a'`, `sun: '#f6cf46'`, `sunHover: '#ecc12e'`, `sky: '#dceaf7'`, `skySoft: '#e6f1fb'`, `mint: '#d4ebe0'`, `lavender: '#e6eaf0'`, `focusRing: '#0057a8'`, `danger: '#b91c1c'`). Note `#5a667a` ensures >= 4.5:1 contrast for small muted/eyebrow labels on `#fbfbf9` and `#f6f4ee`.
   - Export `WONDERGARTEN_TONES` (`'sun' | 'sky' | 'mint' | 'lavender' | 'navy' | 'surface'`) and `WONDERGARTEN_SURFACES` (`'canvas' | 'warm' | 'sky' | 'navy' | 'white'`).
   - Export `WONDERGARTEN_BREAKPOINTS` (`mobile: 360`, `tablet: 768`, `desktop: 1440`) and `WONDERGARTEN_TYPOGRAPHY` (`bodyFont`, `headingFont`).
2. **`wondergarten.css`:**
   - Scope EVERY rule strictly inside `:where([data-site="wondergarten"], .wg-shell, .kg-page)` (or `.wg-*` selectors nested inside `:where([data-site="wondergarten"], .wg-shell, .kg-page)`). ZERO `:root`, `body`, `*`, or unscoped element selectors.
   - Define `--wg-*` tokens for palette, typography (`Plus Jakarta Sans` body, `Poppins` headings), `rem`/`clamp()` fluid scale (`max <= 2.5 * min` so 200% zoom never clips), spacing, radii, shadows, container max width (`min(100% - 2.5rem, 1220px)` on desktop, `min(100% - 1.75rem, 1220px)` on narrow mobile), and focus ring (`outline: 3px solid var(--wg-focus-ring); outline-offset: 3px`).
   - Use `@container` (`container-type: inline-size`) on `.wg-grid` / `.wg-split` wrappers and responsive `@media` rules so 2..8 column grids adapt cleanly across `1440px`, `768px`, and `360px` without horizontal overflow (`overflow-x: clip`, `min-inline-size: 0` on grid/flex children).
   - Default to static state and opt into spatial transitions/animations ONLY inside `@media (prefers-reduced-motion: no-preference)`. Include `@media (forced-colors: active)` border/button/focus fallbacks.
   - Add base classes for layout (`wg-shell`, `wg-container`, `wg-section`, `wg-section--*`, `wg-split`, `wg-grid`, `wg-grid--cols-*`, `wg-eyebrow`, `wg-eyebrow-line`, `wg-section-title`, `wg-section-copy`, `wg-visually-hidden`, `wg-cloud-backdrop`, `wg-glow-backdrop`) AND primitives that Task 2 will render (`wg-btn`, `wg-btn--yellow`, `wg-btn--navy`, `wg-btn--outline`, `wg-btn--ghost`, `wg-btn--icon-circle`, `wg-circle-cta`, `wg-card`, `wg-feature-tile`, `wg-zone-card`, `wg-media-frame`, `wg-tone-badge`, `wg-step-*`, `wg-before-after*`, `wg-quote-*`, `wg-cta-banner*`, `wg-dialog*`, `wg-state-*`, `wg-skeleton*`, `wg-brochure*`).
3. **`WondergartenLayout.tsx`:**
   - `WondergartenShell`: Props `{ children, as?: 'div' | 'article' | 'section', surface?: WgSurface, className?: string, id?: string, skipTargetId?: string }`. Sets `data-site="wondergarten"` and class `wg-shell`. If `skipTargetId` is provided, renders an accessible `.wg-visually-hidden` skip link `<a href={`#${skipTargetId}`}>Skip to main content</a>`.
   - `SectionBand`: Props `{ id?: string, surface?: WgSurface, decorativeShape?: 'none' | 'sky-cloud' | 'warm-glow', visible?: boolean, spacing?: 'compact' | 'default' | 'hero', className?: string, ariaLabelledBy?: string, children: ReactNode }`. Returns `null` when `visible === false`. Renders semantic `<section>` with optional decorative backdrop (`aria-hidden="true"`) inside `.wg-container`.
   - `SplitLayout`: Props `{ intro: ReactNode, children: ReactNode, ratio?: 'sidebar-wide' | 'even' | 'hero', reverseOnDesktop?: boolean, className?: string }`. Ensures `min-w-0` / `.wg-split-col` so carousels/grids never blow out narrow containers.
   - `ResponsiveGrid`: Props `{ columns?: 2 | 3 | 4 | 5 | 6 | 7 | 8 | 'auto', minItemWidth?: string, gap?: 'sm' | 'md' | 'lg', className?: string, children: ReactNode }`. Uses CSS grid tracks matching wireframe densities (`2x4` 8-card, 7-room showcase, 5-up inner cards, 6-up differentiators, 3-col catalogue, 4-col products/zones/ages).
   - `SectionHeading`: Props `{ eyebrow?: string, showEyebrowLine?: boolean, title: string, accentWord?: string, subtitle?: string, as?: 'h1' | 'h2' | 'h3', align?: 'start' | 'center', action?: ReactNode, id?: string, className?: string }`. Renders semantic `<h1>`/`<h2>`/`<h3>` (never skipped levels when composed properly, `text-wrap: balance`, optional `.wg-accent-dot` after `accentWord`), optional subtitle (`text-wrap: pretty`), and optional action slot.
4. **Tests (`WondergartenLayout.test.tsx`):**
   - Renders `WondergartenShell` with `data-site="wondergarten"` and optional skip link.
   - `SectionBand` respects `visible={false}` (renders nothing), `surface`, `decorativeShape` (`aria-hidden="true"`), and `ariaLabelledBy`.
   - `SectionHeading` renders exact `as` tag (`h1`/`h2`/`h3`), eyebrow, accent word + dot, subtitle, centered vs start alignment, and action slot.
   - `ResponsiveGrid` and `SplitLayout` apply column/ratio classes cleanly.
   - Static CSS isolation check: reads `wondergarten.css` in Vitest (`fs.readFileSync`) and asserts zero unscoped `:root`, `body`, `html`, or `*` rules, presence of `prefers-reduced-motion: no-preference`, `forced-colors: active`, `@container`, and `:focus-visible`.

## Steps
1. Write failing `WondergartenLayout.test.tsx` and run `npx.cmd vitest run src/components/wondergarten/WondergartenLayout.test.tsx` from `D:\schoolmart-wg-06\frontend` to confirm failure.
2. Implement `tokens.ts`, `wondergarten.css`, and `WondergartenLayout.tsx`.
3. Run `npx.cmd tsc -p tsconfig.app.json --noEmit` and `npx.cmd vitest run src/components/wondergarten/WondergartenLayout.test.tsx`.
4. Commit on `feature/wg-06-ui-components` with message `WG-05 T1: Add scoped Wondergarten design tokens and layout primitives`.
5. Generate `docs/plans/sdd/task-wg-05-1-review-package.diff` (`git diff 5cd1907..HEAD > docs/plans/sdd/task-wg-05-1-review-package.diff`) and write `docs/plans/sdd/task-wg-05-1-report.md`.
6. Report back to controller with status (`DONE`), commit SHA, and test output. Do NOT spawn sub-subagents or push to remote.

## Acceptance Criteria
- [ ] `wondergarten.css` has zero global `:root`/`body`/`*` overrides and includes `@container`, `:focus-visible`, `prefers-reduced-motion: no-preference`, and `forced-colors: active`.
- [ ] Contrast-safe tokens (`--wg-ink-muted: #5a667a`, `#1a2b49` on `#f6cf46` sun yellow).
- [ ] `tsc -p tsconfig.app.json --noEmit` and `WondergartenLayout.test.tsx` pass cleanly.
- [ ] Committed locally on `feature/wg-06-ui-components` with report and review diff generated.
