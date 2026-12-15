# WG-05 T2 Implementation Report: Reusable Actions, Media, Cards, Showcases & State Feedback

- **Task Reference:** `docs/plans/sdd/task-wg-05-2-brief.md` (`docs/plans/sdd/wg-05-plan.md`, Task 2)
- **Worktree:** `D:\schoolmart-wg-06`
- **Branch:** `feature/wg-06-ui-components`
- **Base Commit:** `67d5893cb8fc2f339c888dc305671cf9e395f3b0`
- **Commit:** `642769399996748b2a655b4d2d731c309f01fcd6` (`WG-05 T2: Add reusable Wondergarten UI primitives and states`)
- **Review Diff:** `docs/plans/sdd/task-wg-05-2-review-package.diff`
- **Status:** DONE

## Deliverables
- `frontend/src/components/wondergarten/WondergartenActions.tsx`:
  - `WondergartenLink`: Validates URLs via `safeHref` (`@/lib/richtext-normalizer`), returns `null` when `visible === false` or unsafe/empty (`javascript:`, `data:`, `vbscript:`, `//`, empty), renders `<Link to={valid}>` for internal paths (`/path`), `<a href={valid}>` for `#anchor` / `mailto:` / `tel:`, and adds `target="_blank"` + `rel="noopener noreferrer"` for `https?://` or `openInNewTab`.
  - `ActionButton`: Supports `yellow | navy | outline | ghost | icon-circle`, `sm | md | lg`, `visible`, `icon` + `iconPosition` (`aria-hidden="true"`), renders `WondergartenLink` when `href`/`fallbackHref` resolves safely and `!disabled`, and falls back to `<button type={type || 'button'}>` otherwise.
  - `CircleLinkCta`: Renders `.wg-circle-cta` + `.wg-circle-cta-ring` (`ArrowRight` default), supporting safe link (`href`/`fallbackHref`), button (`onClick`), and `visible` gating.
  - `CtaBanner`: Renders `navy-hill` and `card` variants with `<h2>`, optional subtitle, sanitized primary/secondary `ActionButton`s, optional `WondergartenMedia` visual, and `visible` gating.
- `frontend/src/components/wondergarten/WondergartenMedia.tsx`:
  - `WONDERGARTEN_ICON_MAP` & `WgIconKey`: Safe lookup across all 18 wireframe/inner concepts (`architecture`, `environment`, `furniture`, `resources`, `tech`, `play`, `safety`, `setup`, `creative`, `reading`, `discovery`, `plan`, `design`, `install`, `curriculum`, `age`, `award`, `check`), falling back to `Sparkles` for unknown keys.
  - `ToneIconBadge`: Tone/size/shape icon badge whose decorative icon carries `aria-hidden="true"`.
  - `WondergartenMedia`: Wraps `@/components/ui/media-image` (`MediaImage`) with `frame` (`rounded | blob | arch | circle | plain`) and `aspect` (`hero-blob | square | landscape | portrait | arch | card | auto`) modifiers, `.wg-media-frame-img--svg` containment for `.svg` assets, `alt=""` when `decorative`, and `priority` (`loading="eager"` + `fetchPriority="high"`) vs `loading="lazy"`.
- `frontend/src/components/wondergarten/WondergartenCards.tsx`:
  - `FeatureCard`: Supports `tile`, `elevated`, and `arched` (Zone card with top arch photo + `.wg-zone-arch-notch` SVG + floating circular icon badge + title), using `<WondergartenLink>`, `<button type="button">`, or `<article>`.
  - `MediaCard`: Supports `category`, `project` (`MapPin` location), `product` (INR formatting via `Intl.NumberFormat('en-IN')` when `price > 0`), `age-group`, and `space` (`code` + `badge`), with `active`, `ariaExpanded`, `ariaControls`, and `visible` gating.
  - `BeforeAfterShowcase`: Renders `'split'` side-by-side panels and `'toggle'` mode with accessible `<button aria-pressed>` switchers plus `visible` gating.
  - `StepSequence`: Filters `visible !== false`, renders semantic `<ol>` across `horizontal-badges`, `horizontal-pills`, and `numbered-grid` variants with optional `onStepClick`.
  - `QuoteCarousel`: Filters `visible !== false`, renders `role="region" aria-roledescription="carousel"` and `aria-live="polite"`, prev/next `ActionButton variant="icon-circle"` controls, and avatar or initials fallback.
  - `DetailDialog`: Wraps native `<dialog>` using `showModal()` (with `open` attribute fallback in non-dialog test environments), `aria-labelledby`, `closedby="any"` + pointer-outside backdrop dismiss (ignoring drag-from-inside or missing coordinates safely), `onCancel` (`Escape`), `onClose` sync, and `<button autoFocus>` close control.
  - `BrochureList`: Filters `visible !== false` and safe `/...` or `https?://` URLs via `safeHref`, wraps `useRequireLogin()` (`@/components/common/LoginGate`) and `protectedFileUrl()` (`@/lib/protected-file-url`) for `/uploads/` PDFs when signed in, hides file URLs from DOM when signed out, and presents an `aria-live="polite"` login/signup prompt banner.
- `frontend/src/components/wondergarten/WondergartenStates.tsx`:
  - `WondergartenLoadingState`: Renders `<p className="wg-visually-hidden" role="status">` outside an `aria-busy="true" aria-hidden="true"` `.wg-skeleton-grid` for `'cards'` and `'lines'`.
  - `WondergartenErrorState`: Renders `role="alert"` with icon, title, message, retry click handler, and safe fallback `ActionButton`.
  - `WondergartenEmptyState`: Renders `ToneIconBadge`, title, description, and primary/secondary `ActionButton`s.
- `frontend/src/components/wondergarten/index.ts`: Barrel exports for tokens, layout primitives, actions, media, cards/showcases, and state components.
- `frontend/src/components/wondergarten/wondergarten.css`: Added minimal scoped Task 2 modifiers and sub-element styles (`wg-btn--sm`, `wg-btn--lg`, `wg-media-frame--square`, `wg-media-frame--landscape`, `wg-media-frame--portrait`, `wg-media-frame--auto`, `wg-media-frame--plain`, `wg-media-frame-img--svg`, `wg-feature-tile--interactive`, `wg-step-list--numbered`, `wg-step-pills`, `wg-before-after-tabs`, `wg-zone-arch-notch`, light-surface token reset on `.wg-cta-banner--card`, navy-safe hover tokens on `.wg-btn--icon-circle`, brochure login banner layout, and `@media (prefers-reduced-motion: no-preference)` / `@media (forced-colors: active)` coverage), all strictly scoped under `:where([data-site="wondergarten"], .wg-shell, .kg-page)`.
- `frontend/src/components/wondergarten/WondergartenPrimitives.test.tsx`: Comprehensive TDD test suite covering 17 test cases across all Task 2 components, accessibility semantics, URL safety, login-gated brochures, native `<dialog>`, and CSS modifier presence.

## Verification Results

### 1. TDD RED Check (prior to implementation)
Command (in `D:\schoolmart-wg-06\frontend`):
```powershell
npx.cmd vitest run src/components/wondergarten/WondergartenPrimitives.test.tsx
```
Verbatim output:
```text
 RUN  v5.1.1 D:/schoolmart-wg-06/frontend

 ❯ src/components/wondergarten/WondergartenPrimitives.test.tsx (0 test)

⎯⎯⎯⎯⎯⎯ Failed Suites 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  src/components/wondergarten/WondergartenPrimitives.test.tsx [ src/components/wondergarten/WondergartenPrimitives.test.tsx ]
Error: Failed to resolve import "./index" from "src/components/wondergarten/WondergartenPrimitives.test.tsx". Does the file exist?
  Plugin: vite:import-analysis
  File: D:/schoolmart-wg-06/frontend/src/components/wondergarten/WondergartenPrimitives.test.tsx:26:7
  23 |    WondergartenMedia,
  24 |    WondergartenShell
  25 |  } from "./index";
     |          ^
  26 |  function renderWithRouter(ui, initialEntry = "/wondergarten/design") {
  27 |    return render(
 ❯ TransformPluginContext._formatLog ../node_modules/vite/dist/node/chunks/config.js:28998:43
 ❯ TransformPluginContext.error ../node_modules/vite/dist/node/chunks/config.js:28995:14
 ❯ normalizeUrl ../node_modules/vite/dist/node/chunks/config.js:27118:18
 ❯ ../node_modules/vite/dist/node/chunks/config.js:27176:32
 ❯ TransformPluginContext.transform ../node_modules/vite/dist/node/chunks/config.js:27144:4
 ❯ EnvironmentPluginContainer.transform ../node_modules/vite/dist/node/chunks/config.js:28796:14
 ❯ loadAndTransform ../node_modules/vite/dist/node/chunks/config.js:22669:26

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed (1)
      Tests  no tests
   Start at  23:02:20
   Duration  5.50s (environment 65%, setup 33%, transform 1%, worker 1%)
```

### 2. Post-Edit Typecheck, ESLint, and Vitest Verification
Commands (in `D:\schoolmart-wg-06\frontend`):
```powershell
npx.cmd tsc -p tsconfig.app.json --noEmit
npx.cmd eslint src/components/wondergarten
npx.cmd vitest run src/components/wondergarten --reporter=verbose
```
Verbatim output:
```text
=== TSC ===
npm notice run schoolmart-final-workspace@1.0.0 npx
npm notice run ^"tsc^" -p tsconfig.app.json --noEmit
tsc exit: 0
=== ESLINT ===
npm notice run schoolmart-final-workspace@1.0.0 npx
npm notice run ^"eslint^" src/components/wondergarten
eslint exit: 0
=== VITEST ===
npm notice run schoolmart-final-workspace@1.0.0 npx
npm notice run ^"vitest^" run src/components/wondergarten --reporter=verbose

 RUN  v5.1.1 D:/schoolmart-wg-06/frontend

 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > Wondergarten design tokens > exports the approved palette, tones, surfaces, breakpoints, and typography 18ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > WondergartenShell > sets data-site="wondergarten", surface class, custom tag, and optional skip link 427ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > SectionBand > returns null when visible is false 12ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > SectionBand > renders semantic section with surface, spacing, decorative backdrop, and ariaLabelledBy 38ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > SectionHeading > renders exact heading tag, eyebrow with line, accentWord with dot, subtitle, alignment, and action 113ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > SectionHeading > does not duplicate accentWord or emit double dots when title or accentWord ends with punctuation 57ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > SplitLayout and ResponsiveGrid > applies SplitLayout ratio, reverseOnDesktop, and min-w-0 columns cleanly 18ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > SplitLayout and ResponsiveGrid > applies ResponsiveGrid columns, gap, and minItemWidth cleanly 17ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > wondergarten.css isolation and accessibility rules > scopes every selector strictly and includes container queries, focus-visible, reduced-motion, and forced-colors 48ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > wondergarten.css isolation and accessibility rules > flips SplitLayout tracks when reversed and resets navy surface tokens on light surfaces and interactive controls 15ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenActions (links, buttons, circle CTAs, banners) > WondergartenLink enforces safeHref, routing semantics, new-tab attrs, and visible gating 495ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenActions (links, buttons, circle CTAs, banners) > ActionButton handles variants, sizes, disabled links, unsafe hrefs, icons, and keyboard clicks 193ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenActions (links, buttons, circle CTAs, banners) > CircleLinkCta supports safe links, button clicks, and visible gating 111ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenActions (links, buttons, circle CTAs, banners) > CtaBanner renders navy-hill and card variants, visibility gating, and sanitized CTAs 145ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenMedia and ToneIconBadge > covers all WgIconKey entries and falls back safely for unknown keys 23ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenMedia and ToneIconBadge > WondergartenMedia wraps MediaImage for svg, decorative, priority, and broken/empty placeholders 64ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenCards and Showcases > FeatureCard supports tile, elevated, arched zone cards, and semantic interactive wrappers 114ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenCards and Showcases > MediaCard supports category, project, product (INR price), age-group, and space variants 266ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenCards and Showcases > BeforeAfterShowcase renders split and interactive toggle modes with visible gating 119ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenCards and Showcases > StepSequence filters visible steps, renders all 3 variants as <ol>, and triggers onStepClick 175ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenCards and Showcases > QuoteCarousel cycles visible testimonials and renders avatar or initials fallback 234ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenCards and Showcases > DetailDialog calls showModal, supports Escape/cancel, backdrop outside click, and close button 168ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenCards and Showcases > BrochureList gates downloads behind login, hides fileUrl when logged out, and attaches token only to /uploads/ 309ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenStates (loading, error, empty) > WondergartenLoadingState renders status outside aria-busy/aria-hidden skeleton grid 16ms
 ✓ src/components/wondergarten/WondergartenStates (loading, error, empty) > WondergartenErrorState renders role="alert" with retry and safe fallback actions 91ms
 ✓ src/components/wondergarten/WondergartenStates (loading, error, empty) > WondergartenEmptyState renders icon, copy, and interactive actions 97ms
 ✓ src/components/wondergarten/WondergartenStates (loading, error, empty) > wondergarten.css provides all Task 2 scoped CSS modifiers 10ms

 Test Files  2 passed (2)
      Tests  27 passed (27)
   Start at  23:11:23
   Duration  8.99s (environment 37%, tests 26%, setup 18%, import 12%, transform 7%, worker 1%)
```

## Notes
- `.wg-cta-banner-title` and `.wg-cta-banner-copy` were updated in `wondergarten.css` to consume `--wg-heading-color` and `--wg-copy-color` with light-surface resets on `.wg-cta-banner--card` so both `navy-hill` and `card` variants maintain WCAG AA contrast.
- Implementation aligns with Modern Web Guidance patterns for native `<dialog>` light-dismiss and `overscroll-behavior: contain` scroll containment, semantic ARIA landmarks/live regions, and compositor-only opt-in motion under `@media (prefers-reduced-motion: no-preference)`.

---

## Round 1 Review Fixes (`e624f730beed2c35e88b4efaa692e5f595fa5636`)

- **Base Commit:** `642769399996748b2a655b4d2d731c309f01fcd6`
- **Fix Commit:** `e624f730beed2c35e88b4efaa692e5f595fa5636` (`WG-05 T2: Fix StepSequence navy contrast, icon prototype guard, and empty href actions`)
- **Fix Diff:** `docs/plans/sdd/task-wg-05-2-fix1.diff`

### What Changed
1. **`StepSequence` contrast & light-card resets on navy surfaces (`frontend/src/components/wondergarten/wondergarten.css`):**
   - Updated `.wg-step-btn` and `.wg-step-label` to `color: var(--wg-heading-color, var(--wg-ink))`, `.wg-step-desc` to `color: var(--wg-copy-color, var(--wg-ink-body))`, and `.wg-step-connector` to `color: var(--wg-muted-color, var(--wg-ink-muted))` so `horizontal-badges` step labels and connectors inherit accessible light text/icon colors on `.wg-surface--navy` / `.wg-section--navy`.
   - Added `.wg-step-pill` and `.wg-step-numbered-card` to the light-surface custom-property reset block so `horizontal-pills` and `numbered-grid` cards keep dark navy ink (`--wg-ink` / `--wg-ink-body`) on their white backgrounds even inside navy sections, while restoring `--wg-sun` `:focus-visible` outline color on `.wg-step-pill-btn` and `.wg-step-numbered-card--interactive` when placed inside navy surfaces.
2. **Prototype-key guard in `renderWgIcon` (`frontend/src/components/wondergarten/WondergartenMedia.tsx`):**
   - Replaced `WONDERGARTEN_ICON_MAP[icon as WgIconKey] ?? Sparkles` with an own-property check (`Object.prototype.hasOwnProperty.call(WONDERGARTEN_ICON_MAP, icon)`) so keys like `"constructor"`, `"toString"`, and `"valueOf"` safely fall back to `Sparkles`.
3. **Inert button guard for empty/invalid `href` without `onClick` (`frontend/src/components/wondergarten/WondergartenStates.tsx`, `frontend/src/components/wondergarten/WondergartenActions.tsx`):**
   - Added `canRenderStateAction` in `WondergartenEmptyState` and updated `shouldRenderBannerAction` in `CtaBanner` to require `Boolean(action.onClick || safeHref(action.href) || ...)` so empty strings (`href: ""`), unsafe URLs (`javascript:...`), and missing handlers no longer render inert `<button>` elements.
4. **Covering Tests (`frontend/src/components/wondergarten/WondergartenPrimitives.test.tsx`):**
   - Added tests covering `"constructor"` / `"toString"` / `"valueOf"` icon keys falling back to `Sparkles`, empty/invalid/missing-handler actions omitted on `WondergartenEmptyState` and `CtaBanner`, and static CSS + navy-surface render checks for all three `StepSequence` variants.

### Verification Commands & Verbatim Output
Commands (in `D:\schoolmart-wg-06\frontend`):
```powershell
npx.cmd tsc -p tsconfig.app.json --noEmit
npx.cmd eslint src/components/wondergarten
npx.cmd vitest run src/components/wondergarten --reporter=verbose
```
Verbatim output:
```text
=== TSC ===
npm notice run schoolmart-final-workspace@1.0.0 npx
npm notice run ^"tsc^" -p tsconfig.app.json --noEmit
tsc exit: 0
=== ESLINT ===
npm notice run schoolmart-final-workspace@1.0.0 npx
npm notice run ^"eslint^" src/components/wondergarten
eslint exit: 0
=== VITEST ===
npm notice run schoolmart-final-workspace@1.0.0 npx
npm notice run ^"vitest^" run src/components/wondergarten --reporter=verbose

 RUN  v5.1.1 D:/schoolmart-wg-06/frontend

Browserslist: browsers data (caniuse-lite) is 12 months old. Please run:
  npx update-browserslist-db@latest
  Why you should do it regularly: https://github.com/browserslist/update-db#readme
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > Wondergarten design tokens > exports the approved palette, tones, surfaces, breakpoints, and typography 11ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > WondergartenShell > sets data-site="wondergarten", surface class, custom tag, and optional skip link 377ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > SectionBand > returns null when visible is false 14ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > SectionBand > renders semantic section with surface, spacing, decorative backdrop, and ariaLabelledBy 38ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > SectionHeading > renders exact heading tag, eyebrow with line, accentWord with dot, subtitle, alignment, and action 130ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > SectionHeading > does not duplicate accentWord or emit double dots when title or accentWord ends with punctuation 50ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > SplitLayout and ResponsiveGrid > applies SplitLayout ratio, reverseOnDesktop, and min-w-0 columns cleanly 15ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > SplitLayout and ResponsiveGrid > applies ResponsiveGrid columns, gap, and minItemWidth cleanly 16ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > wondergarten.css isolation and accessibility rules > scopes every selector strictly and includes container queries, focus-visible, reduced-motion, and forced-colors 45ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > wondergarten.css isolation and accessibility rules > flips SplitLayout tracks when reversed and resets navy surface tokens on light surfaces and interactive controls 18ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenActions (links, buttons, circle CTAs, banners) > WondergartenLink enforces safeHref, routing semantics, new-tab attrs, and visible gating 447ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenActions (links, buttons, circle CTAs, banners) > ActionButton handles variants, sizes, disabled links, unsafe hrefs, icons, and keyboard clicks 195ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenActions (links, buttons, circle CTAs, banners) > CircleLinkCta supports safe links, button clicks, and visible gating 133ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenActions (links, buttons, circle CTAs, banners) > CtaBanner renders navy-hill and card variants, visibility gating, and sanitized CTAs 123ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenMedia and ToneIconBadge > covers all WgIconKey entries and falls back safely for unknown keys 36ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenMedia and ToneIconBadge > WondergartenMedia wraps MediaImage for svg, decorative, priority, and broken/empty placeholders 48ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenCards and Showcases > FeatureCard supports tile, elevated, arched zone cards, and semantic interactive wrappers 111ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenCards and Showcases > MediaCard supports category, project, product (INR price), age-group, and space variants 221ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenCards and Showcases > BeforeAfterShowcase renders split and interactive toggle modes with visible gating 107ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenCards and Showcases > StepSequence filters visible steps, renders all 3 variants as <ol>, and triggers onStepClick 146ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenCards and Showcases > QuoteCarousel cycles visible testimonials and renders avatar or initials fallback 210ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenCards and Showcases > DetailDialog calls showModal, supports Escape/cancel, backdrop outside click, and close button 209ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenCards and Showcases > BrochureList gates downloads behind login, hides fileUrl when logged out, and attaches token only to /uploads/ 267ms
 ✓ src/components/wondergarten/WondergartenStates (loading, error, empty) > WondergartenLoadingState renders status outside aria-busy/aria-hidden skeleton grid 17ms
 ✓ src/components/wondergarten/WondergartenStates (loading, error, empty) > WondergartenErrorState renders role="alert" with retry and safe fallback actions 63ms
 ✓ src/components/wondergarten/WondergartenStates (loading, error, empty) > WondergartenEmptyState renders icon, copy, and interactive actions 97ms
 ✓ src/components/wondergarten/WondergartenStates (loading, error, empty) > wondergarten.css provides all Task 2 scoped CSS modifiers and navy-safe StepSequence tokens 37ms

 Test Files  2 passed (2)
      Tests  27 passed (27)
   Start at  23:25:20
   Duration  9.41s (environment 32%, tests 26%, setup 15%, transform 15%, import 11%, worker 1%)
```

---

## Round 2 Review Fixes (`884dbaff223cea1ed2993ce9f796eafda73f61ba`)

- **Base Commit:** `e624f730beed2c35e88b4efaa692e5f595fa5636`
- **Fix Commit:** `884dbaff223cea1ed2993ce9f796eafda73f61ba` (`WG-05 T2: Preserve enclosing surface focus ring on StepSequence pills and numbered cards`)
- **Fix Diff:** `docs/plans/sdd/task-wg-05-2-fix2.diff`

### What Changed
1. **Separated `.wg-step-pill` and `.wg-step-numbered-card` text-token resets (`frontend/src/components/wondergarten/wondergarten.css`):**
   - Removed `.wg-step-pill` and `.wg-step-numbered-card` from the full light-container reset block (which sets `--wg-surface-focus-ring: var(--wg-focus-ring)`) and gave them a dedicated text-token reset rule (`--wg-heading-color`, `--wg-copy-color`, `--wg-muted-color` only).
   - Removed the broken descendant `:focus-visible` override lines so interactive pills and numbered cards cleanly inherit `--wg-surface-focus-ring` (`--wg-sun` `#f6cf46` on `.wg-surface--navy` / `.wg-section--navy`; `--wg-focus-ring` `#0057a8` on light surfaces) from their enclosing surface.
2. **Covering Checks (`frontend/src/components/wondergarten/WondergartenPrimitives.test.tsx`):**
   - Asserted that the `.wg-step-pill, .wg-step-numbered-card` CSS rule resets `--wg-heading-color`, `--wg-copy-color`, and `--wg-muted-color` without defining `--wg-surface-focus-ring`, and that no `.wg-surface--navy .wg-step-*` descendant selector remains.
   - Verified interactive `StepSequence` pill and numbered card clicks inside `<WondergartenShell surface="navy">`.

### Verification Commands & Verbatim Output
Commands (in `D:\schoolmart-wg-06\frontend`):
```powershell
npx.cmd tsc -p tsconfig.app.json --noEmit
npx.cmd eslint src/components/wondergarten
npx.cmd vitest run src/components/wondergarten --reporter=verbose
```
Verbatim output:
```text
=== TSC ===
npm notice run schoolmart-final-workspace@1.0.0 npx
npm notice run ^"tsc^" -p tsconfig.app.json --noEmit
tsc exit: 0
=== ESLINT ===
npm notice run schoolmart-final-workspace@1.0.0 npx
npm notice run ^"eslint^" src/components/wondergarten
eslint exit: 0
=== VITEST ===
npm notice run schoolmart-final-workspace@1.0.0 npx
npm notice run ^"vitest^" run src/components/wondergarten --reporter=verbose

 RUN  v5.1.1 D:/schoolmart-wg-06/frontend

Browserslist: browsers data (caniuse-lite) is 12 months old. Please run:
  npx update-browserslist-db@latest
  Why you should do it regularly: https://github.com/browserslist/update-db#readme
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > Wondergarten design tokens > exports the approved palette, tones, surfaces, breakpoints, and typography 11ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > WondergartenShell > sets data-site="wondergarten", surface class, custom tag, and optional skip link 333ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > SectionBand > returns null when visible is false 14ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > SectionBand > renders semantic section with surface, spacing, decorative backdrop, and ariaLabelledBy 33ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > SectionHeading > renders exact heading tag, eyebrow with line, accentWord with dot, subtitle, alignment, and action 102ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > SectionHeading > does not duplicate accentWord or emit double dots when title or accentWord ends with punctuation 47ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > SplitLayout and ResponsiveGrid > applies SplitLayout ratio, reverseOnDesktop, and min-w-0 columns cleanly 14ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > SplitLayout and ResponsiveGrid > applies ResponsiveGrid columns, gap, and minItemWidth cleanly 16ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > wondergarten.css isolation and accessibility rules > scopes every selector strictly and includes container queries, focus-visible, reduced-motion, and forced-colors 43ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > wondergarten.css isolation and accessibility rules > flips SplitLayout tracks when reversed and resets navy surface tokens on light surfaces and interactive controls 18ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenActions (links, buttons, circle CTAs, banners) > WondergartenLink enforces safeHref, routing semantics, new-tab attrs, and visible gating 456ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenActions (links, buttons, circle CTAs, banners) > ActionButton handles variants, sizes, disabled links, unsafe hrefs, icons, and keyboard clicks 207ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenActions (links, buttons, circle CTAs, banners) > CircleLinkCta supports safe links, button clicks, and visible gating 103ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenActions (links, buttons, circle CTAs, banners) > CtaBanner renders navy-hill and card variants, visibility gating, and sanitized CTAs 125ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenMedia and ToneIconBadge > covers all WgIconKey entries and falls back safely for unknown keys 30ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenMedia and ToneIconBadge > WondergartenMedia wraps MediaImage for svg, decorative, priority, and broken/empty placeholders 50ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenCards and Showcases > FeatureCard supports tile, elevated, arched zone cards, and semantic interactive wrappers 111ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenCards and Showcases > MediaCard supports category, project, product (INR price), age-group, and space variants 263ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenCards and Showcases > BeforeAfterShowcase renders split and interactive toggle modes with visible gating 89ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenCards and Showcases > StepSequence filters visible steps, renders all 3 variants as <ol>, and triggers onStepClick 133ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenCards and Showcases > QuoteCarousel cycles visible testimonials and renders avatar or initials fallback 201ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenCards and Showcases > DetailDialog calls showModal, supports Escape/cancel, backdrop outside click, and close button 180ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenCards and Showcases > BrochureList gates downloads behind login, hides fileUrl when logged out, and attaches token only to /uploads/ 256ms
 ✓ src/components/wondergarten/WondergartenStates (loading, error, empty) > WondergartenLoadingState renders status outside aria-busy/aria-hidden skeleton grid 21ms
 ✓ src/components/wondergarten/WondergartenStates (loading, error, empty) > WondergartenErrorState renders role="alert" with retry and safe fallback actions 90ms
 ✓ src/components/wondergarten/WondergartenStates (loading, error, empty) > WondergartenEmptyState renders icon, copy, and interactive actions 123ms
 ✓ src/components/wondergarten/WondergartenStates (loading, error, empty) > wondergarten.css provides all Task 2 scoped CSS modifiers and navy-safe StepSequence tokens 182ms

 Test Files  2 passed (2)
      Tests  27 passed (27)
   Start at  23:34:24
   Duration  9.29s (environment 32%, tests 27%, setup 15%, transform 14%, import 11%, worker 1%)
```
