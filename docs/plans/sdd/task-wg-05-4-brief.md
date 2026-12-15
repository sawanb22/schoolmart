# SDD Task Brief: WG-05 T4 – Reuse Integration, Deferred Polish & Schoolmart Isolation Verification

- **Plan Reference:** `docs/plans/sdd/wg-05-plan.md` (Task 4)
- **Worktree:** `D:\schoolmart-wg-06`
- **Branch:** `feature/wg-06-ui-components`
- **Base Commit:** `0e2e136b99e72bb34730327bb209d270a9662262` (Task 3 approved HEAD)
- **Report destination:** `docs/plans/sdd/task-wg-05-4-report.md`
- **Review diff destination:** `docs/plans/sdd/task-wg-05-4-review-package.diff`

## Objective
Integrate the new reusable Wondergarten UI and editor primitives cleanly into `KindergartenPage.tsx`, `kindergarten-page.css`, and `KindergartenEditorPanel.tsx` without breaking any existing `.kg-*` visual styling or tests; resolve key deferred polish items (`WondergartenLink` `target="_blank"` `rel`, `frame="circle"` aspect ratio, interactive card focus-ring on navy surfaces, `forced-colors` disabled/skeleton polish); verify Schoolmart isolation, responsive behavior, keyboard navigation, and bundle budget; and update `docs/wondergarten/EXECUTION_LOG.md`.

## Exact File Scope
- Modify: `frontend/src/components/cms/KindergartenPage.tsx` (reuse `WondergartenLink`, `DetailDialog`, `BrochureList`, `WondergartenLoadingState`, `WondergartenErrorState`, `WondergartenEmptyState`, and `deriveWgInitials` where behavior matches identically, preserving all `.kg-page` / `.kg-*` classes and existing tests)
- Modify: `frontend/src/components/cms/kindergarten-page.css` (import `../wondergarten/wondergarten.css` and consume `--wg-*` tokens inside `.kg-page` without altering `.kg-*` selectors or visual metrics)
- Modify: `frontend/src/admin/components/KindergartenEditorPanel.tsx` (reuse `WgEditorSection`, `WgTextField`, and `WgDocumentUploadField` cleanly while preserving all existing labels, `aria` attributes, and `KindergartenEditorPanel.test.tsx` assertions)
- Modify (targeted polish from T1/T2 ledger): `frontend/src/components/wondergarten/wondergarten.css`, `WondergartenActions.tsx`, `WondergartenCards.tsx`, `WondergartenLayout.test.tsx`, `WondergartenPrimitives.test.tsx`
- Create: `frontend/src/components/wondergarten/SchoolmartIsolation.test.tsx`
- Modify: `docs/wondergarten/EXECUTION_LOG.md`

*(Strictly do NOT touch `UnifiedPageEditor.tsx`, `App.tsx`, `backend/prisma/schema.prisma`, or `backend/` routes.)*

## Design & Technical Contracts
1. **Reuse in `KindergartenPage.tsx` & `kindergarten-page.css`:**
   - Replace local `KindergartenLink`, inline `<dialog>`, brochure download/login-banner logic, and shelf loading/error/empty blocks with `WondergartenLink`, `DetailDialog`, `BrochureList`, `WondergartenLoadingState`, `WondergartenErrorState`, and `WondergartenEmptyState` (passing `className` / wrapper `.kg-*` styling or verifying zero regression in `KindergartenPage.test.tsx`!).
   - Keep `article.kg-page` root, 0 `<main>` elements, exact headings, exact `.kg-*` classes, and all 14 tests in `KindergartenPage.test.tsx` passing untouched!
   - In `kindergarten-page.css`, `@import '../wondergarten/wondergarten.css';` and alias `--kg-*` tokens cleanly to `var(--wg-*)` inside `.kg-page` without breaking any Schoolmart route.
2. **Reuse in `KindergartenEditorPanel.tsx`:**
   - Replace duplicate local `CollapsibleSection`, `LabeledInput`, and PDF upload handler with `WgEditorSection`, `WgTextField`, and `WgDocumentUploadField` from `@/admin/components/wondergarten` while preserving every existing label, placeholder, `data-testid` / role / text expectation in `KindergartenEditorPanel.test.tsx` (11/11 tests)!
3. **Resolve Deferred T1/T2 Polish Items:**
   - Split interactive outer card containers (`.wg-card`, `.wg-feature-tile`, `.wg-zone-card`) so when interactive (`<a>`/`<button>`), their outer focus ring inherits `--wg-surface-focus-ring` from the enclosing surface (so navy-surface cards keep `#f6cf46` focus outlines), while inner focusable controls inside `.wg-card` still get dark `#0057a8` focus outlines on white (`--wg-inner-focus-ring`).
   - `WondergartenLink`: include `target === '_blank'` in `useNewTab` so `rel="noopener noreferrer"` is always applied when opening a new tab.
   - `wondergarten.css`: give `.wg-media-frame--circle` `aspect-ratio: 1 / 1` higher cascade priority than `.wg-media-frame--card` (or avoid emitting `.wg-media-frame--card` when `frame === 'circle'` and `aspect` wasn't explicitly overridden), add `.wg-skeleton-line` and `.wg-btn:disabled` (`GrayText`) to `@media (forced-colors: active)`, and refine `.wg-skip-link:focus` + `.wg-brochure-btn` wrapping (`max-inline-size: 100%; overflow-wrap: anywhere`).
4. **Schoolmart Isolation & Responsive/A11y Verification (`SchoolmartIsolation.test.tsx`):**
   - Render Schoolmart components (e.g. `Home` or `Header` / `Footer` / `Button` / `Card` from `@/components/ui/*` + `GenericPageRenderer` with non-kindergarten page) alongside Wondergarten components and assert:
     - Schoolmart root elements do NOT have `data-site="wondergarten"` or `.wg-shell` / `.kg-page`.
     - Importing `wondergarten.css` introduces zero global rules (`:root`, `body`, `html`, `*`) and `App.tsx` does NOT synchronously import `@/components/wondergarten` (preserving Schoolmart entry bundle budget).
     - Interactive primitives (`ActionButton`, `FeatureCard`, `MediaCard`, `StepSequence`, `BeforeAfterShowcase`, `QuoteCarousel`, `DetailDialog`) work cleanly via keyboard navigation and have non-empty accessible names.
5. **Full Build & Bundle Verification:**
   - Run `npx.cmd tsc -p tsconfig.app.json --noEmit` in `D:\schoolmart-wg-06\frontend`.
   - Run `npx.cmd eslint src/components/wondergarten src/admin/components/wondergarten src/components/cms/KindergartenPage.tsx src/admin/components/KindergartenEditorPanel.tsx`.
   - Run full frontend Vitest suite (`npx.cmd vitest run`).
   - Run `npm run build` in `D:\schoolmart-wg-06\frontend` (runs `typecheck && node build.js && node scripts/check-bundle-budget.mjs`) to verify production bundle compiles cleanly and stays under the `170 KB` gzip entry budget!

## Steps
1. Write failing `SchoolmartIsolation.test.tsx` (testing isolation, bundle import boundary, and deferred fixes), verify RED.
2. Apply Task 4 edits across `KindergartenPage.tsx`, `kindergarten-page.css`, `KindergartenEditorPanel.tsx`, deferred T1/T2 polish fixes, and `docs/wondergarten/EXECUTION_LOG.md`.
3. Run `tsc`, `eslint`, full `vitest run`, and `npm run build` (including bundle budget check) in `D:\schoolmart-wg-06\frontend`.
4. Commit locally on `feature/wg-06-ui-components` (`WG-05 T4: Integrate reusable primitives into Kindergarten page and editor`).
5. Generate diff `git diff <T3_APPROVED_SHA>..HEAD -- frontend docs/wondergarten > docs/plans/sdd/task-wg-05-4-review-package.diff` (exclude diff file itself) and write `docs/plans/sdd/task-wg-05-4-report.md`.
6. Report back with status, commit SHA, one-line test & bundle summary, and report path.
