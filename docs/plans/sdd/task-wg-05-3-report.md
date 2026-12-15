# WG-05 T3 Implementation Report: CMS Field & Template Contracts + Reusable Editor Components

- **Task Reference:** `docs/plans/sdd/task-wg-05-3-brief.md` (`docs/plans/sdd/wg-05-plan.md`, Task 3)
- **Worktree:** `D:\schoolmart-wg-06`
- **Branch:** `feature/wg-06-ui-components`
- **Base Commit:** `884dbaff223cea1ed2993ce9f796eafda73f61ba`
- **Commit:** `0e2e136b99e72bb34730327bb209d270a9662262` (`WG-05 T3: Add Wondergarten CMS contracts and reusable editor fields`)
- **Review Diff:** `docs/plans/sdd/task-wg-05-3-review-package.diff`
- **Status:** DONE

## Deliverables
- `frontend/src/components/wondergarten/contracts.ts`:
  - **Base Field Contracts:** `WgLinkField`, `WgMediaField`, `WgHeadingBlock`, `WgSectionBase`.
  - **Repeatable Collection Contracts (reusing existing T2 shapes):** `WgFeatureItem` (reuses `WgIconKey`, `WgTone`), `WgShowcaseItem`, `WgProcessStepItem` (extends `WgStepItem` with `WgStepTone` and required `description`), `WgBeforeAfterItem`, `WgTestimonialItem` (`WgQuoteItem`), and `WgBrochureItem` (`BrochureItem`).
  - **Template & Site-Config Contracts:** `WONDERGARTEN_TEMPLATE_KEYS`, `WgTemplateKey`, `WgCatalogueFilterConfig`, `WgCatalogueFilterState`, `WgProductColorOption`, `WgProductSpecContract`, `WgProjectCaseStudyContract`, `WgPlannerFormContract`, `WgPlannerInputState`, `WgNavigationGroupContract`, `WgHeaderContract`, `WgFooterContactItem`, and `WgFooterContract`.
  - **Declarative Editor Schema Registry:** `WgFieldKind`, `WgFieldDescriptor`, `WgSectionSchema`, and `WG_EDITOR_CONTRACT_REGISTRY` covering all 7 `WgTemplateKey` templates (`wondergarten-home`, `design-planning`, `learning-space`, `furniture-catalogue`, `product-detail`, `project-case-study`, `kindergarten-planner`).
  - **Pure Normalizers & Helpers:** `normalizeWgLink` (reuses `safeHref`, preserves `visible`, falls back safely on unsafe/non-string `href`), `normalizeWgMedia` (accepts plain string URL or `{ src, alt, width, height }` object, guards dangerous URL schemes), `normalizeWgHeading`, `filterVisibleWgItems`, `isWgSectionVisible`, and `deriveWgInitials`.
- `frontend/src/components/wondergarten/index.ts`:
  - Re-exports all contracts, template registry constants, and normalizers from `./contracts`.
- `frontend/src/admin/components/wondergarten/WgEditorFields.tsx`:
  - `WgEditorSection`: Collapsible `<details>` container matching admin panel styling, managing local open state while stopping propagation on the optional `Show ${title} section` checkbox and its label so toggling visibility never collapses/expands `<details>`.
  - `WgTextField`: Explicit `useId()` `<label htmlFor>`, `<input>` or `<textarea>` (`multiline`, `rows`), `aria-describedby` for helper/error text, `aria-invalid={Boolean(error)}`, `maxLength`, `required`, and `disabled`.
  - `WgLinkFieldEditor`: Edits `label`, `href`, optional `visible`, and optional `openInNewTab`, displaying a live `safeHref` classification badge (`Internal link`, `Section anchor`, `External URL`, or `Unsafe or invalid URL`).
  - `WgMediaPickerField`: Wraps `@/admin/components/MediaImageField` for `src` URL/upload handling and adds an accessible `Alt Text` `<input>` (`showAltField` defaults to `true`).
  - `WgDocumentUploadField`: Posts multipart `FormData` (`file`) via `api.post('/pages/upload-document', ...)`, sets `<input accept=".pdf,application/pdf">`, renders decoded filename links via `resolveMediaUrl` with `safeHref` checking and a `try/catch` guard around `decodeURIComponent` for malformed `%` sequences, and surfaces backend error messages.
  - `WgRepeatableListEditor<T extends { id: string; visible?: boolean }>`: Provides Add, Remove, optional Move Up / Move Down (disabled at `0` and `items.length - 1`), optional per-item visibility checkbox, and clean empty state.
- `frontend/src/admin/components/wondergarten/index.ts`:
  - Barrel exports for all `WgEditorFields` components and prop interfaces.
- `frontend/src/components/wondergarten/contracts.test.ts` & `frontend/src/admin/components/wondergarten/WgEditorFields.test.tsx`:
  - 19 new tests (12 in `contracts.test.ts`, 7 in `WgEditorFields.test.tsx`) covering every normalizer, schema registry entry, admin field accessibility contract, MSW PDF upload flow, malformed `%` filename decoding, and repeatable list controls.

## Verification Results

### 1. TDD RED Check (prior to implementation)
Command (in `D:\schoolmart-wg-06\frontend`):
```powershell
npx.cmd vitest run src/components/wondergarten/contracts.test.ts src/admin/components/wondergarten/WgEditorFields.test.tsx
```
Verbatim output:
```text
npm notice run schoolmart-final-workspace@1.0.0 npx
npm notice run ^"vitest^" run src/components/wondergarten/contracts.test.ts src/admin/components/wondergarten/WgEditorFields.test.tsx

 RUN  v5.1.1 D:/schoolmart-wg-06/frontend

 ❯ src/admin/components/wondergarten/WgEditorFields.test.tsx (0 test)
 ❯ src/components/wondergarten/contracts.test.ts (12 tests | 11 failed) 69ms
   ❯ Wondergarten CMS contracts & normalizers (12)
     ❯ normalizeWgLink (3)
       × sanitizes unsafe protocols and non-string hrefs with safe fallback 13ms
       × preserves valid internal paths, section anchors, external URLs, and visible: false 2ms
       × falls back cleanly on non-object input or blank label 3ms
     ❯ normalizeWgMedia (2)
       × accepts plain string URLs and full media objects 2ms
       × falls back safely on empty, malformed, or unsafe sources 2ms
     ❯ normalizeWgHeading (2)
       × merges partial heading overrides while preserving fallback fields 1ms
       × returns fallback on non-object or empty inputs without inventing undefined keys 2ms
     ❯ filterVisibleWgItems & isWgSectionVisible (2)
       × filters out items with visible: false while keeping undefined and true 1ms
       × evaluates section visibility defaulting to true unless explicitly false 2ms
     ❯ deriveWgInitials (1)
       × derives clean 2-letter uppercase initials across full names, honorifics, single words, and empty strings 2ms
     ❯ WG_EDITOR_CONTRACT_REGISTRY & template contract compatibility (2)
       × covers all 7 WgTemplateKey entries with non-empty sections and valid field descriptors 2ms
       ✓ reuses T2 item contracts and validates template/site config contracts 10ms

⎯⎯⎯⎯⎯⎯ Failed Suites 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  src/admin/components/wondergarten/WgEditorFields.test.tsx [ src/admin/components/wondergarten/WgEditorFields.test.tsx ]
Error: Failed to resolve import "./index" from "src/admin/components/wondergarten/WgEditorFields.test.tsx". Does the file exist?
  Plugin: vite:import-analysis
  File: D:/schoolmart-wg-06/frontend/src/admin/components/wondergarten/WgEditorFields.test.tsx:15:7
  13 |    WgRepeatableListEditor,
  14 |    WgTextField
  15 |  } from "./index";
     |          ^
  16 |  describe("WgEditorFields reusable admin components", () => {
  17 |    beforeEach(() => {
 ❯ TransformPluginContext._formatLog ../node_modules/vite/dist/node/chunks/config.js:28998:43
 ❯ TransformPluginContext.error ../node_modules/vite/dist/node/chunks/config.js:28995:14
 ❯ normalizeUrl ../node_modules/vite/dist/node/chunks/config.js:27118:18
 ❯ ../node_modules/vite/dist/node/chunks/config.js:27176:32
 ❯ TransformPluginContext.transform ../node_modules/vite/dist/node/chunks/config.js:27144:4
 ❯ EnvironmentPluginContainer.transform ../node_modules/vite/dist/node/chunks/config.js:28796:14
 ❯ loadAndTransform ../node_modules/vite/dist/node/chunks/config.js:22669:26

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/12]⎯


⎯⎯⎯⎯⎯⎯ Failed Tests 11 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  src/components/wondergarten/contracts.test.ts > Wondergarten CMS contracts & normalizers > normalizeWgLink > sanitizes unsafe protocols and non-string hrefs with safe fallback
TypeError: normalizeWgLink is not a function
...
 Test Files  2 failed (2)
      Tests  11 failed | 1 passed (12)
   Start at  23:43:23
   Duration  6.17s (environment 55%, setup 27%, import 8%, transform 8%, tests 1%, worker 1%)
```

### 2. GREEN Typecheck, ESLint, and Vitest Verification (after final edit)
Commands (in `D:\schoolmart-wg-06\frontend`):
```powershell
npx.cmd tsc -p tsconfig.app.json --noEmit
npx.cmd eslint src/components/wondergarten src/admin/components/wondergarten
npx.cmd vitest run src/components/wondergarten src/admin/components/wondergarten --reporter=verbose
```
Verbatim output:
```text
=== TSC ===
npm notice run schoolmart-final-workspace@1.0.0 npx
npm notice run ^"tsc^" -p tsconfig.app.json --noEmit
tsc exit: 0
=== ESLINT ===
npm notice run schoolmart-final-workspace@1.0.0 npx
npm notice run ^"eslint^" src/components/wondergarten src/admin/components/wondergarten
eslint exit: 0
=== VITEST ===
npm notice run schoolmart-final-workspace@1.0.0 npx
npm notice run ^"vitest^" run src/components/wondergarten src/admin/components/wondergarten --reporter=verbose

 RUN  v5.1.1 D:/schoolmart-wg-06/frontend

 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > Wondergarten design tokens > exports the approved palette, tones, surfaces, breakpoints, and typography 16ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > WondergartenShell > sets data-site="wondergarten", surface class, custom tag, and optional skip link 383ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > SectionBand > returns null when visible is false 13ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > SectionBand > renders semantic section with surface, spacing, decorative backdrop, and ariaLabelledBy 41ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > SectionHeading > renders exact heading tag, eyebrow with line, accentWord with dot, subtitle, alignment, and action 118ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > SectionHeading > does not duplicate accentWord or emit double dots when title or accentWord ends with punctuation 63ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > SplitLayout and ResponsiveGrid > applies SplitLayout ratio, reverseOnDesktop, and min-w-0 columns cleanly 18ms
 ✓ src/components/wondergarten/contracts.test.ts > Wondergarten CMS contracts & normalizers > normalizeWgLink > sanitizes unsafe protocols and non-string hrefs with safe fallback 14ms
 ✓ src/components/wondergarten/contracts.test.ts > Wondergarten CMS contracts & normalizers > normalizeWgLink > preserves valid internal paths, section anchors, external URLs, and visible: false 2ms
 ✓ src/components/wondergarten/contracts.test.ts > Wondergarten CMS contracts & normalizers > normalizeWgLink > falls back cleanly on non-object input or blank label 2ms
 ✓ src/components/wondergarten/contracts.test.ts > Wondergarten CMS contracts & normalizers > normalizeWgMedia > accepts plain string URLs and full media objects 3ms
 ✓ src/components/wondergarten/contracts.test.ts > Wondergarten CMS contracts & normalizers > normalizeWgMedia > falls back safely on empty, malformed, or unsafe sources 4ms
 ✓ src/components/wondergarten/contracts.test.ts > Wondergarten CMS contracts & normalizers > normalizeWgHeading > merges partial heading overrides while preserving fallback fields 2ms
 ✓ src/components/wondergarten/contracts.test.ts > Wondergarten CMS contracts & normalizers > normalizeWgHeading > returns fallback on non-object or empty inputs without inventing undefined keys 1ms
 ✓ src/components/wondergarten/contracts.test.ts > Wondergarten CMS contracts & normalizers > filterVisibleWgItems & isWgSectionVisible > filters out items with visible: false while keeping undefined and true 2ms
 ✓ src/components/wondergarten/contracts.test.ts > Wondergarten CMS contracts & normalizers > filterVisibleWgItems & isWgSectionVisible > evaluates section visibility defaulting to true unless explicitly false 3ms
 ✓ src/components/wondergarten/contracts.test.ts > Wondergarten CMS contracts & normalizers > deriveWgInitials > derives clean 2-letter uppercase initials across full names, honorifics, single words, and empty strings 4ms
 ✓ src/components/wondergarten/contracts.test.ts > Wondergarten CMS contracts & normalizers > WG_EDITOR_CONTRACT_REGISTRY & template contract compatibility > covers all 7 WgTemplateKey entries with non-empty sections and valid field descriptors 33ms
 ✓ src/components/wondergarten/contracts.test.ts > Wondergarten CMS contracts & normalizers > WG_EDITOR_CONTRACT_REGISTRY & template contract compatibility > reuses T2 item contracts and validates template/site config contracts 8ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > SplitLayout and ResponsiveGrid > applies ResponsiveGrid columns, gap, and minItemWidth cleanly 21ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > wondergarten.css isolation and accessibility rules > scopes every selector strictly and includes container queries, focus-visible, reduced-motion, and forced-colors 54ms
 ✓ src/components/wondergarten/WondergartenLayout.test.tsx > wondergarten.css isolation and accessibility rules > flips SplitLayout tracks when reversed and resets navy surface tokens on light surfaces and interactive controls 17ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenActions (links, buttons, circle CTAs, banners) > WondergartenLink enforces safeHref, routing semantics, new-tab attrs, and visible gating 428ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenActions (links, buttons, circle CTAs, banners) > ActionButton handles variants, sizes, disabled links, unsafe hrefs, icons, and keyboard clicks 182ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenActions (links, buttons, circle CTAs, banners) > CircleLinkCta supports safe links, button clicks, and visible gating 110ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenActions (links, buttons, circle CTAs, banners) > CtaBanner renders navy-hill and card variants, visibility gating, and sanitized CTAs 133ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenMedia and ToneIconBadge > covers all WgIconKey entries and falls back safely for unknown keys 42ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenMedia and ToneIconBadge > WondergartenMedia wraps MediaImage for svg, decorative, priority, and broken/empty placeholders 68ms
 ✓ src/admin/components/wondergarten/WgEditorFields.test.tsx > WgEditorFields reusable admin components > WgEditorSection > toggles visibility checkbox without toggling the collapsible <details> open state 677ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenCards and Showcases > FeatureCard supports tile, elevated, arched zone cards, and semantic interactive wrappers 104ms
 ✓ src/admin/components/wondergarten/WgEditorFields.test.tsx > WgEditorFields reusable admin components > WgEditorSection > keeps visibility control accessible when defaultOpen is false 89ms
 ✓ src/admin/components/wondergarten/WgEditorFields.test.tsx > WgEditorFields reusable admin components > WgTextField > wires label htmlFor, aria-invalid, and aria-describedby for helper and error text 131ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenCards and Showcases > MediaCard supports category, project, product (INR price), age-group, and space variants 260ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenCards and Showcases > BeforeAfterShowcase renders split and interactive toggle modes with visible gating 97ms
 ✓ src/admin/components/wondergarten/WgEditorFields.test.tsx > WgEditorFields reusable admin components > WgLinkFieldEditor > classifies internal, anchor, external, and unsafe URLs via safeHref and updates toggles 271ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenCards and Showcases > StepSequence filters visible steps, renders all 3 variants as <ol>, and triggers onStepClick 186ms
 ✓ src/admin/components/wondergarten/WgEditorFields.test.tsx > WgEditorFields reusable admin components > WgMediaPickerField > wraps MediaImageField for src updates while preserving and editing alt text 98ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenCards and Showcases > QuoteCarousel cycles visible testimonials and renders avatar or initials fallback 218ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenCards and Showcases > DetailDialog calls showModal, supports Escape/cancel, backdrop outside click, and close button 201ms
 ✓ src/admin/components/wondergarten/WgEditorFields.test.tsx > WgEditorFields reusable admin components > WgDocumentUploadField > uploads PDF via POST /api/pages/upload-document, safely decodes malformed % filenames, and surfaces errors 311ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenCards and Showcases > BrochureList gates downloads behind login, hides fileUrl when logged out, and attaches token only to /uploads/ 236ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenStates (loading, error, empty) > WondergartenLoadingState renders status outside aria-busy/aria-hidden skeleton grid 21ms
 ✓ src/admin/components/wondergarten/WgEditorFields.test.tsx > WgEditorFields reusable admin components > WgRepeatableListEditor > renders empty state and handles add, remove, move boundaries, and per-item visibility 507ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenStates (loading, error, empty) > WondergartenErrorState renders role="alert" with retry and safe fallback actions 81ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenStates (loading, error, empty) > WondergartenEmptyState renders icon, copy, and interactive actions 90ms
 ✓ src/components/wondergarten/WondergartenPrimitives.test.tsx > WondergartenStates (loading, error, empty) > wondergarten.css provides all Task 2 scoped CSS modifiers and navy-safe StepSequence tokens 188ms

 Test Files  4 passed (4)
      Tests  46 passed (46)
   Start at  23:48:14
   Duration  9.22s (environment 38%, tests 25%, setup 17%, import 15%, transform 5%, worker 1%)

vitest exit: 0
```

## Notes
- `UnifiedPageEditor.tsx`, `App.tsx`, `backend/prisma/schema.prisma`, and `backend/` routes were untouched.
- All existing primitives (`WgIconKey`, `WgTone`, `WgStepTone`, `WgQuoteItem`, `WgStepItem`, `BrochureItem`, `MediaImageField`, `api`, `safeHref`, `resolveMediaUrl`) were reused directly without duplicating shapes or upload helpers.
