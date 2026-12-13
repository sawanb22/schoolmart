# WG-05 Wondergarten UI & Editor Components Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `subagent-driven-development` task-by-task with an independent reviewer gate per task.

**Goal:** Deliver scoped Wondergarten design tokens, layout primitives, reusable UI cards/CTAs/media/state-feedback components, and typed CMS editor field/collection contracts (reused in existing `KindergartenPage` and `KindergartenEditorPanel`) without touching Schoolmart styling or overlapping with `#4` (`UnifiedPageEditor.tsx`, `App.tsx`, `backend/`).

**Architecture:**
- Scoped CSS tokens (`--wg-*`) and component classes live in `frontend/src/components/wondergarten/wondergarten.css` under `:where([data-site="wondergarten"], .wg-shell, .kg-page)` so global Schoolmart styles (`:root`, `body`, `*`) remain unchanged and lazy-loading preserves the 170 KB entry bundle budget.
- Reusable Wondergarten layout, heading, CTA/link, media, card, showcase, and state-feedback primitives wrap existing Schoolmart utilities (`MediaImage`, `safeHref`, `useRequireLogin`, `protectedFileUrl`) rather than duplicating them.
- Typed CMS contracts (`contracts.ts`) + reusable editor fields (`WgEditorFields.tsx`) formalize editable headings, copy, media + alt, links, visibility toggles, repeatable lists, catalogue filters, planner fields, navigation/footer config, and backward-compatible `kindergartenLayout` resolution.

**Tech Stack:** React 19, TypeScript, CSS Custom Properties + `@container` queries + `@media (prefers-reduced-motion)` + `@media (forced-colors: active)`, Lucide icons, Vitest, Testing Library.

## Global Constraints
- **Worktree only:** Work strictly in `D:\schoolmart-wg-06` on branch `feature/wg-06-ui-components` (base `5cd1907`). Never modify `main`, `D:\schoolmart-app`, or other worktrees. Never run `git push`, `git merge`, or deployments.
- **Database safety:** Use mocks for all unit/component tests. Never run DB resets, drops, or experimental seeds.
- **No `#4` overlap:** Do NOT modify `UnifiedPageEditor.tsx`, `App.tsx`, `backend/prisma/schema.prisma`, or `backend/` routes.
- **Scope discipline:** Only implement reusable primitives justified by the wireframe (Image 1/2/3) and `DESIGN_SYSTEM.md`. Do NOT build the complete homepage, header, footer, or individual inner pages.
- **Accessibility & Contrast:** WCAG AA contrast (`>= 4.5:1` normal text, `>= 3:1` UI/large text; dark navy `#1a2b49` on `#f6cf46` yellow; `--wg-ink-muted: #5a667a` >= 4.5:1 on `#fbfbf9`/`#f6f4ee`), visible `:focus-visible` ring (`3px solid #0057a8`), `@media (forced-colors: active)` support, `rem`/`clamp()` fluid type (`max <= 2.5 * min`), static default + `@media (prefers-reduced-motion: no-preference)` motion opt-in, keyboard navigation, and mobile reflow (`360px`, `768px`, `1440px`) without horizontal overflow.

## Review Focus
1. CSS leaking outside `.wg-shell` / `.kg-page` / `[data-site="wondergarten"]` onto Schoolmart routes (global `*`, `:root`, `body`, `h1-h6` selectors are forbidden).
2. Unchecked CMS `href` strings (`javascript:`, `data:`, empty string) or missing `safeHref` sanitization in `WondergartenLink`, `ActionButton`, `CircleLinkCta`, `CtaBanner`, `BrochureList`, or `WgLinkFieldEditor`.
3. Text/contrast or fixed-height clipping on buttons, pills, badges, cards, or long titles/URLs at `360px` / 200% zoom.
4. Regression in existing `KindergartenPage.test.tsx`, `KindergartenEditorPanel.test.tsx`, `kindergarten-config.test.ts`, or `WondergartenRoutes.test.tsx`.
5. Motion running when `prefers-reduced-motion: reduce` is set or modal dialogs failing `Escape` / backdrop / focus return.

---

### Task 1: Scoped Wondergarten Tokens, Typography & Layout Primitives
- **Brief:** `docs/plans/sdd/task-wg-05-1-brief.md`
- **Files:** `frontend/src/components/wondergarten/wondergarten.css`, `frontend/src/components/wondergarten/tokens.ts`, `frontend/src/components/wondergarten/WondergartenLayout.tsx`, `frontend/src/components/wondergarten/WondergartenLayout.test.tsx`

### Task 2: Reusable Actions, Media, Cards, Showcases & State Feedback
- **Brief:** `docs/plans/sdd/task-wg-05-2-brief.md`
- **Files:** `frontend/src/components/wondergarten/WondergartenActions.tsx`, `frontend/src/components/wondergarten/WondergartenMedia.tsx`, `frontend/src/components/wondergarten/WondergartenCards.tsx`, `frontend/src/components/wondergarten/WondergartenStates.tsx`, `frontend/src/components/wondergarten/index.ts`, `frontend/src/components/wondergarten/WondergartenPrimitives.test.tsx`

### Task 3: CMS Field & Template Contracts + Reusable Editor Components
- **Brief:** `docs/plans/sdd/task-wg-05-3-brief.md`
- **Files:** `frontend/src/components/wondergarten/contracts.ts`, `frontend/src/components/wondergarten/contracts.test.ts`, `frontend/src/admin/components/wondergarten/WgEditorFields.tsx`, `frontend/src/admin/components/wondergarten/index.ts`, `frontend/src/admin/components/wondergarten/WgEditorFields.test.tsx`

### Task 4: Reuse Integration in KindergartenPage & Editor + Schoolmart Isolation Verification
- **Brief:** `docs/plans/sdd/task-wg-05-4-brief.md`
- **Files:** `frontend/src/components/cms/KindergartenPage.tsx`, `frontend/src/components/cms/kindergarten-page.css`, `frontend/src/admin/components/KindergartenEditorPanel.tsx`, `frontend/src/components/wondergarten/SchoolmartIsolation.test.tsx`, `docs/wondergarten/EXECUTION_LOG.md`
