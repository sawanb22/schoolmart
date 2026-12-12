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
- Prep baseline committed on `feat/next-updates` before Task 1 (dev runner, `/p/:slug` breadcrumb fix, spec, plan, SDD ledger).
