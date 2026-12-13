# WG-05 T4 Implementation Report: Reuse Integration, Deferred Polish & Schoolmart Isolation Verification

- **Task Reference:** `docs/plans/sdd/task-wg-05-4-brief.md` (`docs/plans/sdd/wg-05-plan.md`, Task 4)
- **Worktree:** `D:\schoolmart-wg-06`
- **Branch:** `feature/wg-06-ui-components`
- **Base Commit:** `0e2e136b99e72bb34730327bb209d270a9662262` (Task 3 approved HEAD)
- **Commit:** `31dd09ca275c43414e1bc2edd479144bc5100d0e` (`WG-05 T4: Integrate reusable primitives into Kindergarten page and editor`)
- **Review Diff:** `docs/plans/sdd/task-wg-05-4-review-package.diff` (133,586 bytes)
- **Status:** DONE

## Modified & Created Files (16 files in commit `31dd09c`)
- **Kindergarten Page & Editor Integration:**
  - `frontend/src/components/cms/KindergartenPage.tsx` (modified)
  - `frontend/src/components/cms/kindergarten-page.css` (modified)
  - `frontend/src/admin/components/KindergartenEditorPanel.tsx` (modified)
- **Deferred T1–T3 Polish & Regression Tests:**
  - `frontend/src/components/wondergarten/wondergarten.css` (modified)
  - `frontend/src/components/wondergarten/WondergartenActions.tsx` (modified)
  - `frontend/src/components/wondergarten/WondergartenMedia.tsx` (modified)
  - `frontend/src/components/wondergarten/WondergartenCards.tsx` (modified)
  - `frontend/src/components/wondergarten/WondergartenStates.tsx` (modified)
  - `frontend/src/components/wondergarten/contracts.ts` (modified)
  - `frontend/src/admin/components/wondergarten/WgEditorFields.tsx` (modified)
  - `frontend/src/components/wondergarten/WondergartenLayout.test.tsx` (modified)
  - `frontend/src/components/wondergarten/WondergartenPrimitives.test.tsx` (modified)
  - `frontend/src/components/wondergarten/contracts.test.ts` (modified)
  - `frontend/src/admin/components/wondergarten/WgEditorFields.test.tsx` (modified)
- **Schoolmart Isolation & Accessibility Suite:**
  - `frontend/src/components/wondergarten/SchoolmartIsolation.test.tsx` (created)
- **Execution Log:**
  - `docs/wondergarten/EXECUTION_LOG.md` (modified)

*(Untouched outside scope: `UnifiedPageEditor.tsx`, `App.tsx`, `backend/prisma/schema.prisma`, and all `backend/` files.)*

## Summary of Integration & Deferred Fixes Completed

### 1. Reuse Integration (`KindergartenPage.tsx`, `kindergarten-page.css`, `KindergartenEditorPanel.tsx`)
- **`KindergartenPage.tsx`:** Replaced duplicate local `KindergartenLink`, `ZoneIcon`, `ProcessIcon`, inline `<dialog>`, inline brochure download/login-banner markup, zone arched card markup, process `<ol>` step markup, testimonial carousel markup, and shelf loading/error/empty blocks with `WondergartenShell`, `WondergartenLink`, `FeatureCard` (`variant="arched"`), `StepSequence` (`variant="horizontal-badges"`), `QuoteCarousel`, `DetailDialog`, `BrochureList`, `WondergartenLoadingState` (`statusLabel=""` so the shelf's dedicated `role="status"` live region remains singular), `WondergartenErrorState`, and `WondergartenEmptyState`. Kept `article.kg-page`, 0 `<main>` elements, exact headings, and `.kg-*` classes intact (`KindergartenPage.test.tsx` 14/14 passing).
- **`kindergarten-page.css`:** Imported `../wondergarten/wondergarten.css` and aliased `--kg-*` tokens (`--kg-canvas`, `--kg-surface`, `--kg-surface-warm`, `--kg-surface-studio`, `--kg-ink`, `--kg-ink-body`, `--kg-ink-muted`, `--kg-sun`, `--kg-sun-hover`, `--kg-sky`, `--kg-sky-soft`, `--kg-mint`, `--kg-lavender`, `--kg-border`, `--kg-shadow-card`, `--kg-shadow-hover`, `--kg-container`), `--wg-font-body`, `--wg-font-heading`, and `--wg-focus-ring` inside `.kg-page` without altering `.kg-*` layout metrics or selectors.
- **`KindergartenEditorPanel.tsx`:** Removed duplicate local `CollapsibleSection`, `LabeledInput`, and PDF upload state/logic in `BrochureEditorCard`, replacing them with `WgEditorSection`, `WgTextField`, and `WgDocumentUploadField` from `@/admin/components/wondergarten` while preserving every label, placeholder, select binding, and test contract (`KindergartenEditorPanel.test.tsx` 11/11 passing).

### 2. Deferred T1–T3 Polish Items Resolved
- **Card Outer vs. Inner Focus Ring (`wondergarten.css`):** Removed `.wg-card`, `.wg-feature-tile`, and `.wg-zone-card` from the `--wg-surface-focus-ring` reset block so interactive cards on navy surfaces inherit `#f6cf46` (`var(--wg-sun)`), while keeping `--wg-inner-focus-ring: var(--wg-focus-ring)` (`#0057a8`) for focusable descendants inside cards and step cards/pills.
- **`WondergartenLink` `target="_blank"` Guard (`WondergartenActions.tsx`):** Added `target === '_blank'` to `useNewTab` so `rel="noopener noreferrer"` is always merged when `target="_blank"` is passed.
- **`WondergartenMedia` Circle Aspect Priority (`WondergartenMedia.tsx`, `wondergarten.css`):** Defaulted `aspect` to `'square'` when `frame === 'circle'` (avoiding emitting `.wg-media-frame--card`) and placed `.wg-media-frame--circle` (`aspect-ratio: 1 / 1`) after `.wg-media-frame--card` in `wondergarten.css`.
- **High Contrast, Typography, Skip Link & Brochure Wrapping (`wondergarten.css`):** Added `:disabled` / `[aria-disabled='true']` (`GrayText`), `.wg-skeleton-line`, and `.wg-zone-arch-notch path { fill: Canvas; }` inside `@media (forced-colors: active)`; updated `.wg-skip-link:focus`; aligned `.wg-section-title--h1`, `.wg-cta-banner-title`, and `.wg-quote-avatar` weights to `700` matching loaded `Poppins:wght@400;600;700`; and added `min-block-size: 40px`, `max-inline-size: 100%`, and `overflow-wrap: anywhere` to `.wg-brochure-btn`.
- **`FeatureCard`, `BeforeAfterShowcase`, `DetailDialog` (`WondergartenCards.tsx`, `WondergartenPrimitives.test.tsx`):** Extracted shared `BeforeAfterPanel` helper; updated arched notch SVG fill to `var(--wg-surface, #ffffff)` and explicit `resolvedTone` handling; added `cancelNotifiedRef` / `closedBy` guards to prevent double `onClose` calls and restored `HTMLDialogElement.prototype` descriptors in `try/finally`; added `.wg-section--navy .wg-step-` guard.
- **Test CSS Parser & Editor/Contract Polish (`WondergartenLayout.test.tsx`, `WgEditorFields.tsx`, `contracts.ts`):** Added quote/escape-aware string-literal guards to CSS test helpers; added `latestValueRef` in `WgMediaPickerField` to prevent stale `alt` overwrites during async uploads; wired `unsafeErrorId` into `WgDocumentUploadField`'s `aria-describedby` and aligned its relative-`/` or `https?://` validation message; added `Item #${index + 1}` fallback for blank `itemLabel` in `WgRepeatableListEditor`; stripped ASCII control chars in `sanitizeMediaSrc`; and changed `design-planning` `brochures` descriptor `kind` to `'list'`.

### 3. Schoolmart Isolation & Accessibility (`SchoolmartIsolation.test.tsx`)
- Verifies Schoolmart `Header`, `Footer`, `Card`, `Button`, and non-kindergarten `GenericPageRenderer` routes remain free of `data-site="wondergarten"`, `.wg-shell`, `.kg-page`, and extra `<main>` landmarks when rendered alongside Wondergarten components.
- Verifies `wondergarten.css` scopes every rule under `:where([data-site="wondergarten"], .wg-shell, .kg-page)` with zero `:root`/`body`/`html`/`*` rules, `kindergarten-page.css` scopes every rule under `.kg-page`, `index.css` does not import Wondergarten CSS, and `App.tsx` keeps `GenericPageRenderer` lazy-loaded with zero synchronous `@/components/wondergarten` or `KindergartenPage` imports.
- Verifies keyboard navigation (`Enter`/Space) and non-empty accessible names across `ActionButton`, `FeatureCard`, `MediaCard`, `StepSequence`, `BeforeAfterShowcase`, `QuoteCarousel`, and `DetailDialog`.

## Verification Results (Run in `D:\schoolmart-wg-06\frontend`)

### 1. Database Isolation Check
- Command: `Select-String -Path D:\schoolmart-wg-06\backend\.env -Pattern '^(NEON_BRANCH|PORT|SITE_URL)='`
- Output:
  ```text
  D:\schoolmart-wg-06\backend\.env:3:NEON_BRANCH=updates-dev
  D:\schoolmart-wg-06\backend\.env:5:PORT=3002
  D:\schoolmart-wg-06\backend\.env:6:SITE_URL=http://localhost:5174
  ```
- Zero database commands or schema migrations executed.

### 2. TypeScript Typecheck
- Command: `npx.cmd tsc -p tsconfig.app.json --noEmit`
- Output: `TSC_EXIT:0` (0 errors).

### 3. ESLint
- **Targeted Wondergarten + Kindergarten scope:**
  - Command: `npx.cmd eslint src/components/wondergarten src/admin/components/wondergarten src/components/cms/KindergartenPage.tsx src/components/cms/KindergartenPage.test.tsx src/components/cms/kindergarten-config.ts src/admin/components/KindergartenEditorPanel.tsx`
  - Output: `TARGETED_ESLINT_EXIT:0` (0 errors, 0 warnings).
- **Full `src/components/cms` directory scan (broad check):**
  - Command: `npx.cmd eslint src/components/wondergarten src/admin/components/wondergarten src/components/cms src/admin/components/KindergartenEditorPanel.tsx`
  - Output: `ESLINT_EXIT:1` — `✖ 29 problems (28 errors, 1 warning)` **exclusively in pre-existing untouched Schoolmart files** (`GenericPageRenderer.tsx`: 4 errors + 1 warning; `ServiceDetailPage.tsx`: 6 errors; `ServicePageRenderer.tsx`: 5 errors; `SolutionPageRenderer.tsx`: 5 errors; `UniversalArticleDetail.tsx`: 5 errors; `article-view-model.ts`: 3 errors). Zero issues in any Wondergarten or Kindergarten file.

### 4. Full Frontend Vitest Suite
- Command: `npx.cmd vitest run`
- Output:
  ```text
   Test Files  44 passed (44)
        Tests  252 passed (252)
     Start at  03:59:03
     Duration  59.09s (tests 41%, environment 28%, setup 16%, import 12%, transform 2%, worker 1%)
  VITEST_EXIT:0
  ```
- Key suites included in the 44/44 pass:
  - `src/components/cms/KindergartenPage.test.tsx`: 14 passed
  - `src/admin/components/KindergartenEditorPanel.test.tsx`: 11 passed
  - `src/components/wondergarten/WondergartenLayout.test.tsx`: 10 passed
  - `src/components/wondergarten/WondergartenPrimitives.test.tsx`: 17 passed
  - `src/components/wondergarten/contracts.test.ts`: 12 passed
  - `src/admin/components/wondergarten/WgEditorFields.test.tsx`: 9 passed
  - `src/components/wondergarten/SchoolmartIsolation.test.tsx`: 4 passed
  - `src/components/cms/kindergarten-config.test.ts`: 6 passed
  - `src/WondergartenRoutes.test.tsx`: 5 passed

### 5. Production Build & Bundle Budget Check
- Command: `npm.cmd run build` (`npm run typecheck && node build.js && node scripts/check-bundle-budget.mjs`)
- Output:
  ```text
  ✓ 2029 modules transformed.
  dist/index.html                                           1.74 kB │ gzip:  0.76 kB
  dist/assets/GenericPageRenderer-Bopc4qin.css             80.56 kB │ gzip: 11.30 kB
  dist/assets/index-C6DVXXyj.css                          211.53 kB │ gzip: 31.64 kB
  ...
  dist/assets/GenericPageRenderer-B8cM8Dob.js              52.88 kB │ gzip: 14.20 kB
  dist/assets/index-B5qh38bo.js                           136.59 kB │ gzip: 39.36 kB
  ...
  ✓ built in 8.17s
  📄 Copied public/.htaccess to dist/.htaccess
  ✅ Frontend Vite build completed successfully!

  🔍 Checking Bundle Budget (Target: <= 170.00 KB Gzip)
  ======================================================================
  Asset / Chunk                                 |   Raw (KB) |  Gzip (KB)
  ----------------------------------------------------------------------
  assets/index-B5qh38bo.js                      |  133.39 KB |   38.44 KB
  assets/react-BxC0uF9A.js                      |  188.38 KB |   59.09 KB
  assets/query-DVfpKq88.js                      |   36.28 KB |   10.84 KB
  assets/icons-CMt9-J2M.js                      |   38.31 KB |   12.87 KB
  assets/router-C_V8mDb_.js                     |   35.46 KB |   12.80 KB
  ======================================================================
  TOTAL (Entry + Modulepreloads)                |  431.82 KB |  134.04 KB

  ✅ BUNDLE BUDGET PASSED!
  Total Gzip size is 134.04 KB, which is within the 170 KB budget (35.96 KB under budget).
  BUILD_EXIT:0
  ```

## Caveats & Notes
- **Pre-existing ESLint debt in `src/components/cms`:** Running ESLint across the entire `src/components/cms` directory exits `1` due to 28 pre-existing errors and 1 warning in untouched Schoolmart files (`GenericPageRenderer.tsx`, `ServiceDetailPage.tsx`, `ServicePageRenderer.tsx`, `SolutionPageRenderer.tsx`, `UniversalArticleDetail.tsx`, `article-view-model.ts`). All Wondergarten and Kindergarten source/test files pass ESLint with 0 errors and 0 warnings.
- **`kindergarten-config.ts` compatibility:** `kindergarten-config.ts` was left untouched (per Task 4 scope) so its existing `deriveInitials` `'SM'` fallback remains unchanged for legacy configs, while `deriveWgInitials` (`'WG'` fallback + honorific stripping) is exported from `frontend/src/components/wondergarten/contracts.ts` for Wondergarten templates.
- **Uncommitted SDD artifacts:** Per Task 4 instructions, `docs/plans/sdd/*` files remain untracked in `D:\schoolmart-wg-06` and were excluded from commit `31dd09c`.
