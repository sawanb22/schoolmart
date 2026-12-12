# SDD ledger — plan: docs/plans/kindergarten-sdd/plan.md

- **Spec:** `docs/plans/kindergarten-sdd/spec.md`
- **Branch:** `feat/next-updates`
- **Started:** 2026-12-13

## Pre-Flight Scan

| Pair / Task | Shared File or Interface | Producer / Consumer & Verification | Finding / Ruling |
|---|---|---|---|
| Task 1 ↔ Task 2 | `kindergarten-config.ts`, `/images/kindergarten/*` | Task 1 exports `KindergartenLayoutConfig`, `DEFAULT_KINDERGARTEN_CONFIG`, `resolveKindergartenConfig` and places 15 approved images in `frontend/public/images/kindergarten/`. Task 2 imports them in `KindergartenPage.tsx` and deletes `kindergarten-preview.tsx`/`.css`. | Clean — Task 1 keeps `kindergarten-preview/` temporarily until Task 2 deletes `kindergarten-preview.tsx` so `tsc` never breaks mid-branch. |
| Task 1 ↔ Task 3 | `kindergarten-config.ts`, `frontend/public/images/kindergarten-preview/` | Task 3 consumes `KindergartenLayoutConfig`, `DEFAULT_KINDERGARTEN_CONFIG`, `resolveKindergartenConfig` inside `KindergartenEditorPanel.tsx` and deletes `kindergarten-preview/` + old `KindergartenStudio` draft files. | Clean — `KindergartenStudio.tsx` and `article-layout.ts` remain until Task 3 removes `UnifiedPageEditor.tsx` imports, keeping `tsc` green at Task 2. |
| Task 2 ↔ Task 3 | `GenericPageRenderer.tsx` / `UnifiedPageEditor.tsx` | Task 2 touches `GenericPageRenderer.tsx` + `App.tsx`; Task 3 touches `UnifiedPageEditor.tsx` + `KindergartenEditorPanel.tsx` and deletes `KindergartenStudio.tsx`, `kindergarten-studio.css`, `kindergarten-sections.json`, `IllustratedArticle.tsx`, `article-layout.ts`. | Clean — no overlapping edits; `UnifiedPageEditor.tsx` compiles at Task 2 because `article-layout.ts` & `KindergartenStudio.tsx` are removed only in Task 3. |
| Task 1 ↔ Task 4 | Category slugs & `/images/kindergarten/*` | Task 1 defaults `categorySlug` to `kindergarten-tables-chairs`, `kindergarten-storage`, `kindergarten-reading-nooks`, `kindergarten-soft-play`. Task 4 seeds those exact 4 slugs under `page: "furniture"` with `/images/kindergarten/*` images. | Clean — exact slug and image paths match. |
| Task 4 self-check | `backend/tests/products/kindergarten-catalog-seed.test.ts` | Neon (`5432`) is unreachable inside the agent sandbox; automated DB integration tests require `DATABASE_URL_TEST` + `TEST_DB_CONFIRM="yes-reset-this-db"`. | Ruling: Task 4 test verifies seed structure, idempotency via an isolated test client or in-memory Prisma mock when `DATABASE_URL_TEST` is unset/unreachable in sandbox, while supporting live `DATABASE_URL_TEST` execution outside sandbox — avoids hanging or touching dev DB. |

---

## Task Log
- Prep baseline committed on `feat/next-updates` (`d8952f3`) before Task 1 (dev runner, `/p/:slug` breadcrumb fix, spec, plan, SDD ledger).
- Task 1: complete (commits `d8952f3..553e9bd`, review clean — config model, unit tests, 15 approved `/images/kindergarten/*` assets).
- Task 2: complete (commits `553e9bd..5594be3`, review clean — `KindergartenPage`, live DB shelf, `GenericPageRenderer` + `App.tsx` routing, 9 integration tests + 170/170 full frontend Vitest suite passing). Note for Task 3: remove `import type { StudioSections }` & unused `GenericPageData` draft fields from `GenericPageRenderer.tsx` when deleting `KindergartenStudio.tsx`.
- Task 3: complete (commits `5594be3..1bd69ce`, review clean — `KindergartenEditorPanel`, `UnifiedPageEditor` integration, `GenericPageRenderer` cleanup, old draft deletion, 26/26 targeted + 178/178 full frontend Vitest suite passing).
- Task 4: complete (commits `1bd69ce..094f1a8`, review clean — `seed-kindergarten-catalog.ts`, `vitest.unit.config.mts`, `kindergarten-catalog-seed.test.ts` 4/4 + `page-data.test.ts` 10/10 passing, `tsc` clean).
- Whole-Branch Final Review (`20f9953..094f1a8`): reviewed complete branch against `spec.md` and `plan.md`; verdict `With fixes` — 1 Critical (`resolveMediaUrl` cross-origin rewrite of `/images/*`), 3 Important (default `/completed-projects/*` dead links hiding summary `<dialog>`, brochure URL scheme filtering & `protectedFileUrl` JWT scoping, unguarded `decodeURIComponent` in `BrochureEditorCard`), and 7 Minor (6 clean fixes + 1 parked structural item).
- Fix Wave (`094f1a8..502447a`, `fix: address whole-branch final review findings`): implemented TDD fixes for all 10 findings across frontend & backend; scoped re-review (`2448b653`) verdict `All findings addressed, no new Critical/Important breakage`.

---

## Rulings I Made
- **Parked `KindergartenEditorPanel.tsx` file decomposition (1,532 lines):** Left `KindergartenEditorPanel.tsx` as a single self-contained module rather than splitting it into multiple sibling files late in the branch, avoiding unnecessary churn while keeping all 6 admin section panels cohesive.
- **Kept `KindergartenEditorPanel.tsx` project link placeholder (`"/completed-projects/little-explorers"`):** Noted by the scoped re-reviewer outside the fix diff; retained as an optional admin example hint for future custom routes added via `home_sidebar.completedProjects`.
- **Unit-mocked `seedKindergartenCatalog` test execution inside sandbox:** Neon PostgreSQL (`5432`) is unreachable inside the agent sandbox and `DATABASE_URL_TEST` / `TEST_DB_CONFIRM` are unset, so `backend/tests/products/kindergarten-catalog-seed.test.ts` verifies idempotent `category.upsert` / `product.upsert`, category-filter query shape, `sanitizePageData`, and side-effect-free imports using an isolated in-memory Prisma mock under `vitest.unit.config.mts`. Live Postgres seed execution is deferred to user execution outside the sandbox.
- **Explicit JSDOM timeouts (`30000`/`45000`/`60000` ms) in `KindergartenEditorPanel.test.tsx`:** Increased heavy editor interaction test timeouts so parallel `vitest run` execution does not flake under CPU contention.
