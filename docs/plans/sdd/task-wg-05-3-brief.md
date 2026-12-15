# SDD Task Brief: WG-05 T3 – CMS Field & Template Contracts + Reusable Editor Components

- **Plan Reference:** `docs/plans/sdd/wg-05-plan.md` (Task 3)
- **Worktree:** `D:\schoolmart-wg-06`
- **Branch:** `feature/wg-06-ui-components`
- **Base Commit:** Current HEAD after Task 2 approval (`884dbaff223cea1ed2993ce9f796eafda73f61ba`)
- **Report destination:** `docs/plans/sdd/task-wg-05-3-report.md`
- **Review diff destination:** `docs/plans/sdd/task-wg-05-3-review-package.diff`

## Objective
Define typed CMS field, section, and template contracts for Wondergarten (`contracts.ts`) and build reusable, accessible Wondergarten admin editor primitives (`WgEditorFields.tsx`) reusing existing `MediaImageField` and `/api/pages/upload-document` without duplicating CMS backend infrastructure or touching `UnifiedPageEditor.tsx` (owned in parallel by #4).

## Exact File Scope
- Create: `frontend/src/components/wondergarten/contracts.ts`
- Create: `frontend/src/components/wondergarten/contracts.test.ts`
- Modify: `frontend/src/components/wondergarten/index.ts` (re-export `contracts.ts` types and normalizers)
- Create: `frontend/src/admin/components/wondergarten/WgEditorFields.tsx`
- Create: `frontend/src/admin/components/wondergarten/index.ts`
- Create: `frontend/src/admin/components/wondergarten/WgEditorFields.test.tsx`

*(Strictly do NOT touch `UnifiedPageEditor.tsx`, `App.tsx`, `backend/prisma/schema.prisma`, or `backend/` routes.)*

## Design & Technical Contracts
1. **`frontend/src/components/wondergarten/contracts.ts`:**
   - **Base Field Contracts:**
     - `WgLinkField`: `{ label: string; href: string; openInNewTab?: boolean; visible?: boolean }`
     - `WgMediaField`: `{ src: string; alt: string; width?: number; height?: number }`
     - `WgHeadingBlock`: `{ eyebrow?: string; title: string; subtitle?: string; accentWord?: string }`
     - `WgSectionBase`: `{ id: string; visible: boolean; heading: WgHeadingBlock; cta?: WgLinkField }`
   - **Repeatable Collection Contracts (aligned with T2 UI props + Wireframe D/E):**
     - `WgFeatureItem`: `{ id: string; title: string; description?: string; icon?: WgIconKey; image?: string; alt?: string; href?: string; visible?: boolean }`
     - `WgShowcaseItem`: `{ id: string; title: string; subtitle?: string; badge?: string; location?: string; image: string; alt?: string; href?: string; categorySlug?: string; highlights?: string[]; visible?: boolean }`
     - `WgProcessStepItem`: `{ id: string; label: string; description: string; tone?: WgStepTone; stepNumber?: number; visible?: boolean }`
     - `WgBeforeAfterItem`: `{ id?: string; label?: string; beforeImage: string; beforeAlt?: string; afterImage: string; afterAlt?: string; caption?: string; visible?: boolean }`
     - `WgTestimonialItem`: `{ id: string; quote: string; author: string; role?: string; avatar?: string; initials: string; visible?: boolean }`
     - `WgBrochureItem`: `{ id: string; title: string; fileUrl: string; visible?: boolean }`
   - **Template & Site-Config Contracts (for Codex `#4` and `#7`–`#23`):**
     - `WgTemplateKey`: `'wondergarten-home' | 'design-planning' | 'learning-space' | 'furniture-catalogue' | 'product-detail' | 'project-case-study' | 'kindergarten-planner'`
     - `WgCatalogueFilterConfig` & `WgCatalogueFilterState`: `{ ageGroups: string[]; productTypes: string[]; materials: string[]; rooms: string[]; learningPurposes: string[] }`
     - `WgProductSpecContract`: `{ code?: string; dimensions?: string; material?: string; ageGroup?: string; colorOptions?: Array<{ name: string; hex?: string }>; gallery?: WgMediaField[] }`
     - `WgProjectCaseStudyContract`: `{ title: string; schoolName?: string; location: string; brief: string; concept: string; scopeOfWork: string[]; heroImage: WgMediaField; gallery?: WgMediaField[]; cta?: WgLinkField }`
     - `WgPlannerFormContract` & `WgPlannerInputState`: `{ projectTypeOptions: string[]; capacityOptions: string[]; floorAreaOptions: string[]; classroomCountOptions: string[]; requiredRoomOptions: string[]; budgetRangeOptions: string[]; submitLabel: string }` and `{ projectType: string; studentCapacity: string; floorArea: string; classroomCount: string; requiredRooms: string[]; budgetRange: string; notes?: string }`
     - `WgNavigationGroupContract`, `WgHeaderContract` (`primaryItems`, `searchPlaceholder`, `cta: WgLinkField`), and `WgFooterContract` (`groups`, `contacts`, `schoolmartReturnLink: WgLinkField`, `legalLinks: WgLinkField[]`)
   - **Declarative Editor Schema Registry (`WG_EDITOR_CONTRACT_REGISTRY`):**
     - `WgFieldKind`: `'text' | 'textarea' | 'richtext' | 'media' | 'link' | 'boolean' | 'select' | 'document' | 'list'`
     - `WgFieldDescriptor`: `{ key: string; label: string; kind: WgFieldKind; required?: boolean; placeholder?: string; helperText?: string; maxLength?: number }`
     - `WgSectionSchema`: `{ id: string; title: string; description?: string; supportsVisibility: boolean; fields: WgFieldDescriptor[] }`
     - `WG_EDITOR_CONTRACT_REGISTRY: Record<WgTemplateKey, WgSectionSchema[]>`
   - **Pure Normalizers & Helpers:**
     - `normalizeWgLink(raw: unknown, fallback?: WgLinkField): WgLinkField` (uses `safeHref`, preserves `visible`, falls back safely on unsafe/non-string `href`)
     - `normalizeWgMedia(raw: unknown, fallback?: WgMediaField): WgMediaField` (accepts either plain string URL or `{ src, alt, width, height }` object)
     - `normalizeWgHeading(raw: unknown, fallback: WgHeadingBlock): WgHeadingBlock`
     - `filterVisibleWgItems<T extends { visible?: boolean }>(items: readonly T[] | null | undefined): T[]`
     - `isWgSectionVisible(section?: { visible?: boolean } | null): boolean`
     - `deriveWgInitials(name: string): string`

2. **`frontend/src/admin/components/wondergarten/WgEditorFields.tsx` & `index.ts`:**
   - Reuse `@/admin/components/MediaImageField`, `api` from `@/admin/api/client`, `safeHref` from `@/lib/richtext-normalizer`, and `resolveMediaUrl` from `@/lib/media-url`.
   - `WgEditorSection`:
     - Props: `{ title: string; subtitle?: string; badge?: string; visible?: boolean; onVisibleChange?: (visible: boolean) => void; defaultOpen?: boolean; children: ReactNode; className?: string }`
     - Collapsible `<details>` block matching existing admin panel visual conventions, with optional checkbox toggle (`aria-label={`Show ${title} section`}`) inside the header controls (outside/stopped propagation so toggling visibility doesn't accidentally toggle `<details>`!).
   - `WgTextField`:
     - Props: `{ label: string; value: string; onChange: (value: string) => void; multiline?: boolean; rows?: number; placeholder?: string; helperText?: string; error?: string; maxLength?: number; required?: boolean; disabled?: boolean }`
     - Explicit `useId()` `<label htmlFor>` + `aria-describedby` for helper/error text + `aria-invalid={Boolean(error)}`.
   - `WgLinkFieldEditor`:
     - Props: `{ label: string; value: WgLinkField; onChange: (next: WgLinkField) => void; showVisibilityToggle?: boolean; showNewTabToggle?: boolean; urlPlaceholder?: string }`
     - Edits `label`, `href`, optional `visible`, optional `openInNewTab`, and displays live `safeHref` classification badge (`Internal link` | `Section anchor` | `External URL` | `Unsafe or invalid URL` when non-empty and rejected by `safeHref`).
   - `WgMediaPickerField`:
     - Props: `{ label: string; value: WgMediaField; onChange: (next: WgMediaField) => void; previewClassName?: string; altPlaceholder?: string; showAltField?: boolean }`
     - Wraps existing `<MediaImageField>` for `src` upload/URL and adds an accessible Alt Text `<input>` for `alt` (default `showAltField = true`).
   - `WgDocumentUploadField`:
     - Props: `{ label: string; value: string; onChange: (url: string) => void; helperText?: string }`
     - Posts multipart `FormData` (`file`) to `/pages/upload-document`, restricts `<input accept=".pdf,application/pdf">`, renders decoded filename link via `resolveMediaUrl` (wrapped in safe `try/catch` for malformed `%` encodings!), and surfaces backend errors.
   - `WgRepeatableListEditor<T extends { id: string; visible?: boolean }>`:
     - Props: `{ title: string; items: T[]; itemLabel: (item: T, index: number) => string; onAdd: () => void; onRemove: (index: number) => void; onMove?: (fromIndex: number, toIndex: number) => void; onToggleVisible?: (index: number, visible: boolean) => void; renderItem: (item: T, index: number) => ReactNode; addLabel?: string; emptyMessage?: string }`
     - Provides Add button, Remove button, Move Up / Move Down buttons (disabled at index `0` / `items.length - 1`), per-item visibility checkbox when `onToggleVisible` is passed, and clean empty state when `items.length === 0`.

3. **Tests (`contracts.test.ts` & `WgEditorFields.test.tsx`):**
   - `contracts.test.ts`:
     - Tests `normalizeWgLink` (sanitizes `javascript:`, preserves `/design-planning`, `#products`, `https://...`, `visible: false`), `normalizeWgMedia` (string + object + empty fallback), `normalizeWgHeading`, `filterVisibleWgItems`, `isWgSectionVisible`, `deriveWgInitials`, and validates `WG_EDITOR_CONTRACT_REGISTRY` covers all 7 `WgTemplateKey` entries with non-empty fields.
   - `WgEditorFields.test.tsx`:
     - Tests `WgEditorSection` visibility toggle without collapsing `<details>`.
     - Tests `WgTextField` label association, `aria-invalid`, and `aria-describedby`.
     - Tests `WgLinkFieldEditor` internal/anchor/external classification and unsafe `javascript:` warning + visibility toggle.
     - Tests `WgMediaPickerField` delegates image updates to `MediaImageField` and preserves `alt` text edits.
     - Tests `WgDocumentUploadField` `.pdf` upload via MSW (`POST */api/pages/upload-document`), safe filename decoding for malformed `%`, and backend error display.
     - Tests `WgRepeatableListEditor` empty state, Add, Remove, Move Up/Down boundary disablement & callbacks, and per-item visibility toggle.

## Steps
1. Write failing `contracts.test.ts` and `WgEditorFields.test.tsx`, run `npx.cmd vitest run src/components/wondergarten/contracts.test.ts src/admin/components/wondergarten/WgEditorFields.test.tsx` to verify RED.
2. Implement `contracts.ts`, update `frontend/src/components/wondergarten/index.ts`, and implement `WgEditorFields.tsx` + `frontend/src/admin/components/wondergarten/index.ts`.
3. Run `npx.cmd tsc -p tsconfig.app.json --noEmit`, `npx.cmd eslint src/components/wondergarten src/admin/components/wondergarten`, and `npx.cmd vitest run src/components/wondergarten src/admin/components/wondergarten`.
4. Commit locally on `feature/wg-06-ui-components` (`WG-05 T3: Add Wondergarten CMS contracts and reusable editor fields`).
5. Generate diff `git diff <T2_APPROVED_SHA>..HEAD -- frontend > docs/plans/sdd/task-wg-05-3-review-package.diff` (exclude diff file itself) and write `docs/plans/sdd/task-wg-05-3-report.md`.
6. Report back with status, commit SHA, one-line test summary, and report path.
