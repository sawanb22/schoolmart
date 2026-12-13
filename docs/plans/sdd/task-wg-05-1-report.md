# WG-05 T1 Implementation Report: Scoped Wondergarten Tokens, Typography & Layout Primitives

- **Task Reference:** `docs/plans/sdd/task-wg-05-1-brief.md` (`docs/plans/sdd/wg-05-plan.md`, Task 1)
- **Worktree:** `D:\schoolmart-wg-06`
- **Branch:** `feature/wg-06-ui-components`
- **Base Commit:** `5cd1907227515d84892da364054c4a7f3e324ac2`
- **Commit:** `b146a5cae84800951fe02a5dfc867a9cb1fc2f25` (`WG-05 T1: Add scoped Wondergarten design tokens and layout primitives`)
- **Review Diff:** `docs/plans/sdd/task-wg-05-1-review-package.diff`
- **Status:** DONE

## Deliverables
- `frontend/src/components/wondergarten/tokens.ts`: Exports `WONDERGARTEN_COLORS` (including `#fbfbf9`, `#1a2b49`, `#525f75`, `#5a667a` contrast-safe muted ink, `#f6cf46`, `#ecc12e`, `#dceaf7`, `#e6f1fb`, `#d4ebe0`, `#e6eaf0`, `#0057a8`, `#b91c1c`), `WONDERGARTEN_TONES` (`WgTone`), `WONDERGARTEN_SURFACES` (`WgSurface`), `WONDERGARTEN_BREAKPOINTS` (`360`, `768`, `1440`), and `WONDERGARTEN_TYPOGRAPHY` (`Plus Jakarta Sans`, `Poppins`).
- `frontend/src/components/wondergarten/wondergarten.css`: Strictly scoped `--wg-*` design tokens and styles inside `:where([data-site="wondergarten"], .wg-shell, .kg-page)` with zero global `:root`, `body`, `html`, or `*` rules; fluid `clamp()` typography (`max <= 2.5 * min`); `@container` (`container-type: inline-size`) rules on `.wg-split-wrap` and `.wg-grid-wrap` plus `@media` responsive rules (`360px`/`768px`/`1440px`) with `overflow-x: clip` and `min-inline-size: 0`; `:focus-visible` indicator (`3px solid var(--wg-focus-ring)`); static default rules with spatial transitions/animations gated behind `@media (prefers-reduced-motion: no-preference)`; `@media (forced-colors: active)` fallbacks; and base primitive classes for Task 1 and Task 2.
- `frontend/src/components/wondergarten/WondergartenLayout.tsx`: Implements `WondergartenShell` (with `data-site="wondergarten"` and optional `.wg-visually-hidden` skip link), `SectionBand` (with `visible={false}` guard, surfaces, spacing variants, and `aria-hidden="true"` decorative backdrops), `SplitLayout` (`sidebar-wide`, `even`, `hero`, `reverseOnDesktop`, `min-w-0` columns), `ResponsiveGrid` (`2`–`8` and `'auto'` columns, `minItemWidth`, `gap` variants), and `SectionHeading` (`h1`–`h3`, eyebrow + optional line, `accentWord` + `.wg-accent-dot`, subtitle, `start`/`center` alignment, and `action` slot), reusing `@/lib/utils` (`cn`).
- `frontend/src/components/wondergarten/WondergartenLayout.test.tsx`: TDD test suite verifying design tokens, all layout/heading component contracts, and static CSS isolation/accessibility invariants via `node:fs` (`readFileSync`).

## Verification Results
1. **TDD RED check:** `npx.cmd vitest run src/components/wondergarten/WondergartenLayout.test.tsx` in `D:\schoolmart-wg-06\frontend` failed prior to implementation with `Failed to resolve import "./tokens"`.
2. **Targeted Vitest run:** `npx.cmd vitest run src/components/wondergarten/WondergartenLayout.test.tsx` — **1 test file passed, 8/8 tests passed**.
3. **ESLint check:** `npx.cmd eslint src/components/wondergarten` — **passed (0 errors, 0 warnings)**.
4. **TypeScript typecheck:** `npx.cmd tsc -p tsconfig.app.json --noEmit` — **passed (0 errors)**.
5. **Full frontend Vitest suite:** `npx.cmd vitest run` — **40 test files passed (40), 208 tests passed (208)**, including `KindergartenPage.test.tsx` (14/14), `KindergartenEditorPanel.test.tsx` (11/11), `WondergartenRoutes.test.tsx` (5/5), and `kindergarten-config.test.ts` (6/6).

## Notes
- In `WondergartenLayout.test.tsx`, `node:fs`, `node:path`, and `node:process` are dynamically imported with `/* @vite-ignore */` so `fs.readFileSync` runs cleanly under Vitest without adding `@types/node` globals into the browser `tsconfig.app.json` compilation unit.
- Implementation aligns with Modern Web Guidance patterns for CSS container queries, fluid `clamp()` typography, compositor-only opt-in motion, `forced-colors` fallbacks, and accessible `:focus-visible` / skip-link styling.

---

## Round 1 Review Fixes (`67d5893cb8fc2f339c888dc305671cf9e395f3b0`)

- **Base Commit:** `b146a5cae84800951fe02a5dfc867a9cb1fc2f25`
- **Fix Commit:** `67d5893cb8fc2f339c888dc305671cf9e395f3b0` (`WG-05 T1: Fix reversed SplitLayout tracks, navy surface contrast, and SectionHeading accent punctuation`)
- **Fix Diff:** `docs/plans/sdd/task-wg-05-1-fix1.diff`

### What Changed
1. **Reversed `SplitLayout` tracks (`frontend/src/components/wondergarten/wondergarten.css`):**
   - Parameterized `.wg-split` via `--wg-split-cols` (`grid-template-columns: var(--wg-split-cols)`) and flipped column tracks using zero-specificity `:where(.wg-split--reverse)` selectors:
     - `.wg-split--sidebar-wide:where(.wg-split--reverse)` -> `minmax(0, 1fr) minmax(230px, 0.35fr)`
     - `.wg-split--hero:where(.wg-split--reverse)` -> `minmax(0, 1.12fr) minmax(0, 0.88fr)`
   - Preserved `(0, 1, 0)` selector specificity so `@container wg-split (max-width: 780px)` and `@media (max-width: 900px)` collapse cleanly back to `minmax(0, 1fr)`.
2. **Navy surface custom-property resets and contrast-safe interactive controls (`frontend/src/components/wondergarten/wondergarten.css`):**
   - Reset `--wg-heading-color`, `--wg-copy-color`, `--wg-muted-color`, `--wg-ghost-color`, `--wg-ghost-hover`, `--wg-circle-ring-border`, `--wg-circle-ring-hover-bg`, `--wg-circle-ring-hover-ink`, and `--wg-surface-focus-ring` across all light surfaces (`.wg-surface--canvas/warm/sky/white`, `.wg-section--canvas/warm/sky/white`) and light container elements (`.wg-card`, `.wg-feature-tile`, `.wg-zone-card`, `.wg-quote-card`, `.wg-before-after-panel`, `.wg-dialog`, `.wg-state-box`, `.wg-brochures`).
   - Added dark-surface token overrides (`--wg-ghost-color: #ffffff`, `--wg-ghost-hover: rgba(255, 255, 255, 0.14)`, `--wg-circle-ring-border: rgba(255, 255, 255, 0.65)`, `--wg-circle-ring-hover-bg: var(--wg-sun)`, `--wg-circle-ring-hover-ink: var(--wg-ink)`, `--wg-surface-focus-ring: var(--wg-sun)`) on `.wg-surface--navy`, `.wg-section--navy`, and `.wg-cta-banner-hill`, and wired `.wg-btn--ghost`, `.wg-circle-cta-ring`, and `:focus-visible` to consume those variables.
3. **`SectionHeading` trailing punctuation handling (`frontend/src/components/wondergarten/WondergartenLayout.tsx`):**
   - Updated `renderHeadingTitle` to strip trailing periods from both `accentWord` and `title` before matching at word/dot boundaries, preventing duplicate `accentWord` rendering (e.g., `title="Play. Learn. Grow."`, `accentWord="Grow"`) and double dots (`".."`).
4. **Covering Tests (`frontend/src/components/wondergarten/WondergartenLayout.test.tsx`):**
   - Added unit coverage for `SectionHeading` with `title="Play. Learn. Grow."` + `accentWord="Grow"`, `title="Play. Learn."` + `accentWord="Grow."`, and `title="Play. Learn. Grow."` + `accentWord="Grow."`.
   - Added static CSS rule inspection verifying reversed `SplitLayout` track flips, light surface/container variable resets, and navy surface token usage on `.wg-btn--ghost`, `.wg-circle-cta-ring`, and `:focus-visible`.

### Verification Commands & Verbatim Output
- `npx.cmd tsc -p tsconfig.app.json --noEmit` (in `D:\schoolmart-wg-06\frontend`): **Command exited with code 0** (0 errors).
- `npx.cmd eslint src/components/wondergarten` (in `D:\schoolmart-wg-06\frontend`): **Command exited with code 0** (0 errors, 0 warnings).
- `npx.cmd vitest run` (in `D:\schoolmart-wg-06\frontend`): **Test Files 40 passed (40), Tests 210 passed (210)**.
- `npx.cmd vitest run src/components/wondergarten/WondergartenLayout.test.tsx --reporter=verbose` (in `D:\schoolmart-wg-06\frontend`):

```text
 RUN  v5.1.1 D:/schoolmart-wg-06/frontend

 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > Wondergarten design tokens > exports the approved palette, tones, surfaces, breakpoints, and typography 13ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > WondergartenShell > sets data-site="wondergarten", surface class, custom tag, and optional skip link 349ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > SectionBand > returns null when visible is false 14ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > SectionBand > renders semantic section with surface, spacing, decorative backdrop, and ariaLabelledBy 38ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > SectionHeading > renders exact heading tag, eyebrow with line, accentWord with dot, subtitle, alignment, and action 105ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > SectionHeading > does not duplicate accentWord or emit double dots when title or accentWord ends with punctuation 61ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > SplitLayout and ResponsiveGrid > applies SplitLayout ratio, reverseOnDesktop, and min-w-0 columns cleanly 16ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > SplitLayout and ResponsiveGrid > applies ResponsiveGrid columns, gap, and minItemWidth cleanly 12ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > wondergarten.css isolation and accessibility rules > scopes every selector strictly and includes container queries, focus-visible, reduced-motion, and forced-colors 33ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > wondergarten.css isolation and accessibility rules > flips SplitLayout tracks when reversed and resets navy surface tokens on light surfaces and interactive controls 16ms

 Test Files  1 passed (1)
      Tests  10 passed (10)
   Start at  22:52:51
   Duration  6.53s (environment 50%, setup 23%, tests 15%, import 9%, transform 2%, worker 1%)
```
