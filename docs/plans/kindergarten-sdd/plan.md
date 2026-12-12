# Kindergarten Page Live Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the older uncommitted `KindergartenStudio` draft on `feat/next-updates` with the approved Kindergarten Solutions live page at `/kindergarten-design` and `/p/kindergarten-design`, integrated into SchoolMart's `<Layout>`, live PostgreSQL `Page`/`Product`/`Category` records, PDF brochure protection, and focused Admin editing.

**Architecture:** `GenericPageRenderer.tsx` delegates `page.slug === 'kindergarten-design'` to a self-contained `KindergartenPage` component backed by `resolveKindergartenConfig(pageData)` (`pageData.kindergartenLayout` merged over built-in visual defaults). The `#products` showcase cards map by `Category.slug` under `page: "furniture"` to live `GET /api/products?category=<slug>` queries inside an inline expandable shelf (with `View All Products` routing to `/furniture`), while `UnifiedPageEditor.tsx` embeds a modular `KindergartenEditorPanel` for refreshing category mappings, uploading PDF brochures, and editing key sections.

**Tech Stack:** React 19, TypeScript, TanStack Query, React Router v7, Vitest + Testing Library + MSW, Express + Prisma 6 + PostgreSQL.

**Spec:** `docs/plans/kindergarten-sdd/spec.md`

## Global Constraints
- All commits remain on branch `feat/next-updates`; never run `git push` and never merge into `main`.
- Do not modify DB schema (`schema.prisma`); `kindergarten-design` remains `contentModel: "document"`, `template: "article"`.
- Render inside SchoolMart's `<Layout>` (`TopBar`, `Header`, `CategoryBar`, `BreadcrumbBar`, `Footer`) without nesting a second `<main>`.
- Do not overwrite `kindergartenLayout` hero/section defaults with legacy flat keys (`heroTitle: "KINDERGARTEN DESIGN"`).
- PDF brochure downloads must respect `useRequireLogin()` + `protectedFileUrl()`.
- Automated DB tests must run only against `DATABASE_URL_TEST` with explicit confirmation (`TEST_DB_CONFIRM="yes-reset-this-db"`).

## Review Focus
1. Legacy DB `Page(slug="kindergarten-design")` contains `heroTitle: "KINDERGARTEN DESIGN"` and `ctaTitle: "Designing an Inspiring Early Childhood Learning Space?"` — `resolveKindergartenConfig` must keep `"Play. Learn. Grow."` when `pageData.kindergartenLayout` is absent or partial.
2. Live `GET /api/products?category=<slug>` returns `0` products (before admin populates prod) or `1` product — shelf must render exact results cleanly (never fake items or crash on empty array).
3. Logged-out visitor clicking a Kindergarten PDF brochure link — must trigger login gate prompt instead of linking straight to an unauthenticated PDF URL.
4. `MediaImage` / DB product image URL missing or malformed — card layout must remain intact without overflow or broken-image collapse.
5. Admin saving `kindergartenLayout` via `UnifiedPageEditor` -> `PUT /api/pages/:id` (`sanitizePageData`) — nested `kindergartenLayout` fields, categories, and PDF URLs must round-trip cleanly without being stripped.

---

### Task 1: Kindergarten Config Model, Resolver & Approved Asset Migration

**Files:**
- Create: `frontend/src/components/cms/kindergarten-config.ts`
- Test: `frontend/src/components/cms/kindergarten-config.test.ts`
- Move/Replace Assets: Copy all 15 approved assets from `frontend/public/images/kindergarten-preview/` into `frontend/public/images/kindergarten/`, removing superseded old assets (`play-studio.webp`, `activity-room.webp`, `reading-room.webp`, `timber-table.webp`, `cloud-table.webp`, `storage-island.webp`).

**Interfaces:**
- Produces:
  - `KindergartenProductCardConfig`, `KindergartenBrochureConfig`, `KindergartenProjectConfig`, `KindergartenZoneConfig`, `KindergartenProcessStepConfig`, `KindergartenTestimonialConfig`, `KindergartenLayoutConfig`
  - `DEFAULT_KINDERGARTEN_CONFIG: KindergartenLayoutConfig`
  - `resolveKindergartenConfig(pageData?: Record<string, unknown> | null): KindergartenLayoutConfig`

- [ ] **Step 1: Write the failing tests in `frontend/src/components/cms/kindergarten-config.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { DEFAULT_KINDERGARTEN_CONFIG, resolveKindergartenConfig } from './kindergarten-config';

describe('resolveKindergartenConfig', () => {
  it('ignores legacy flat article keys when kindergartenLayout is missing', () => {
    const cfg = resolveKindergartenConfig({
      heroTitle: 'KINDERGARTEN DESIGN',
      heroImage: '/uploads/old.png',
      ctaTitle: 'Designing an Inspiring Early Childhood Learning Space?',
    });
    expect(cfg.hero.headlineLine1).toBe('Play. Learn.');
    expect(cfg.hero.headlineAccentWord).toBe('Grow');
    expect(cfg.productsSection.viewAllHref).toBe('/furniture');
    expect(cfg.productsSection.categories).toHaveLength(4);
  });

  it('merges partial kindergartenLayout overrides while preserving untouched defaults', () => {
    const cfg = resolveKindergartenConfig({
      kindergartenLayout: {
        hero: { headlineAccentWord: 'Thrive' },
        productsSection: {
          categories: [{ id: 'custom-1', title: 'Kids Desks', image: '/img.jpg', categorySlug: 'kindergarten-tables-chairs' }],
        },
      },
    });
    expect(cfg.hero.headlineLine1).toBe('Play. Learn.');
    expect(cfg.hero.headlineAccentWord).toBe('Thrive');
    expect(cfg.productsSection.categories).toHaveLength(1);
    expect(cfg.productsSection.categories[0].categorySlug).toBe('kindergarten-tables-chairs');
    expect(cfg.zonesSection.items).toHaveLength(DEFAULT_KINDERGARTEN_CONFIG.zonesSection.items.length);
  });

  it('preserves explicit empty brochures or testimonials and filters malformed items', () => {
    const cfg = resolveKindergartenConfig({
      kindergartenLayout: {
        productsSection: {
          brochures: [null as unknown, { id: 'b1', title: '2026 Brochure', fileUrl: '/uploads/documents/k.pdf' }],
        },
        testimonialsSection: { items: [] },
      },
    });
    expect(cfg.productsSection.brochures).toHaveLength(1);
    expect(cfg.testimonialsSection.items).toEqual([]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `Set-Location frontend; npx.cmd vitest run src/components/cms/kindergarten-config.test.ts`
Expected: FAIL with missing module `./kindergarten-config`.

- [ ] **Step 3: Migrate approved images into `frontend/public/images/kindergarten/` and implement `kindergarten-config.ts`**
  - Replace `frontend/public/images/kindergarten/` contents with the 15 approved images from `frontend/public/images/kindergarten-preview/` (keep `kindergarten-preview/` temporarily until Task 2 retires `kindergarten-preview.tsx` so `tsc`/build stays valid).
  - Implement `DEFAULT_KINDERGARTEN_CONFIG` pointing to `/images/kindergarten/*` (with the 4 default category slugs: `kindergarten-tables-chairs`, `kindergarten-storage`, `kindergarten-reading-nooks`, `kindergarten-soft-play`, and `viewAllHref: '/furniture'`) and `resolveKindergartenConfig(pageData)` with safe per-section merging and array item validation.

- [ ] **Step 4: Run test and frontend typecheck**

Run: `Set-Location frontend; npx.cmd vitest run src/components/cms/kindergarten-config.test.ts; npx.cmd tsc -p tsconfig.app.json --noEmit`
Expected: PASS (3/3 tests) and exit 0 on typecheck.

- [ ] **Step 5: Commit**

```powershell
git add frontend/public/images/kindergarten frontend/src/components/cms/kindergarten-config.ts frontend/src/components/cms/kindergarten-config.test.ts
git commit -m "T1: Add Kindergarten layout config model and approved assets"
```

---

### Task 2: Live `KindergartenPage`, Expandable DB Products Shelf & Public Route Integration

**Files:**
- Create: `frontend/src/components/cms/KindergartenPage.tsx`
- Create: `frontend/src/components/cms/kindergarten-page.css`
- Test: `frontend/src/components/cms/KindergartenPage.test.tsx`
- Modify: `frontend/src/components/cms/GenericPageRenderer.tsx:1-3,444-456`
- Modify: `frontend/src/App.tsx:33-36,209-212`
- Delete: `frontend/src/pages/kindergarten-preview.tsx`, `frontend/src/pages/kindergarten-preview.css`

**Interfaces:**
- Consumes: `resolveKindergartenConfig`, `KindergartenLayoutConfig` from `./kindergarten-config`, `useRequireLogin` from `@/components/common/LoginGate`, `protectedFileUrl` from `@/lib/protected-file-url`, `MediaImage` from `@/components/ui/media-image`, `api` from `@/api/client`.
- Produces:
  - `export interface KindergartenPageProps { page?: { id?: number; title: string; slug: string; template?: string | null }; pageData?: GenericPageData; adminEditUrl?: string }`
  - `export default function KindergartenPage(props: KindergartenPageProps)`

- [ ] **Step 1: Write failing tests in `frontend/src/components/cms/KindergartenPage.test.tsx`**

```tsx
// Tests using MemoryRouter + QueryClientProvider + MSW server.use(...):
// 1. Renders all 7 bands with Play. Learn. Grow. inside <article class="kg-page"> (no nested <main>) and links View All Products to /furniture.
// 2. Clicking a Product Category card fetches GET /api/products?category=kindergarten-tables-chairs and renders exact 1-item result linking to /product/<slug>.
// 3. Clicking a Product Category card whose live DB response has 0 products renders clean empty state with /furniture and /request-quote links.
// 4. Refresh Items button triggers a fresh GET /api/products request.
// 5. Clicking a Kindergarten PDF brochure when logged out opens LoginGate prompt instead of navigating to an unauthenticated PDF URL.
// 6. Broken product imageUrl renders without crashing and keeps card link operable.
```

- [ ] **Step 2: Run test to verify it fails**

Run: `Set-Location frontend; npx.cmd vitest run src/components/cms/KindergartenPage.test.tsx`
Expected: FAIL with missing module `./KindergartenPage`.

- [ ] **Step 3: Implement `KindergartenPage.tsx`, `kindergarten-page.css`, and wire `GenericPageRenderer.tsx` + `App.tsx`**
  - Port the approved 7-band layout into `KindergartenPage.tsx` + `kindergarten-page.css` (without any standalone header or `<main>` tag).
  - Add inline expandable **Live Kindergarten Catalogue Shelf** directly inside `#products` when any category card is selected:
    - Category filter pills matching `config.productsSection.categories` + `Refresh Items` button (`refetch()`).
    - TanStack Query (`queryKey: ['kindergarten-products', selectedCategorySlug]`) calling `api.get('/products', { params: { category: selectedCategorySlug, limit: 48 } })`.
    - Exact rendering of `0`, `1`, or `N` products (each linking to `/product/${product.slug}` with `MediaImage`).
    - Optional Kindergarten PDF Brochures bar using `useRequireLogin()` + `protectedFileUrl()` + `<LoginGate>` modal on click when logged out.
  - Keep `View All Products` as `<Link to={config.productsSection.viewAllHref || '/furniture'}>`.
  - Add subtle admin quick-edit link when `isAdminSession()` and `adminEditUrl` are present.
  - Update `GenericPageRenderer.tsx` (`if (page?.slug === 'kindergarten-design')` -> `<><Seo {...seoProps} /><KindergartenPage page={page} pageData={pageData} adminEditUrl={adminEditUrl} /></>`) and remove `KindergartenStudio` / `IllustratedArticle` / `articleLayoutData` imports from `GenericPageRenderer.tsx`.
  - In `App.tsx`, replace `<KindergartenPreview />` at `/kindergarten-preview` with `<Navigate to="/kindergarten-design" replace />` and delete `kindergarten-preview.tsx` / `.css`.

- [ ] **Step 4: Run unit tests and frontend typecheck**

Run: `Set-Location frontend; Remove-Item env:VITE_API_URL, env:VITE_MEDIA_BASE_URL, env:VITE_SITE_URL -ErrorAction SilentlyContinue; npx.cmd vitest run src/components/cms/KindergartenPage.test.tsx src/components/cms/kindergarten-config.test.ts; npx.cmd tsc -p tsconfig.app.json --noEmit`
Expected: PASS all tests and exit 0 on `tsc`.

- [ ] **Step 5: Commit**

```powershell
git add frontend/src/components/cms/KindergartenPage.tsx frontend/src/components/cms/kindergarten-page.css frontend/src/components/cms/KindergartenPage.test.tsx frontend/src/components/cms/GenericPageRenderer.tsx frontend/src/App.tsx
git rm -f frontend/src/pages/kindergarten-preview.tsx frontend/src/pages/kindergarten-preview.css
git commit -m "T2: Implement live KindergartenPage with DB product shelf and route integration"
```

---

### Task 3: Focused Admin Editor (`KindergartenEditorPanel`) & Draft Cleanup

**Files:**
- Create: `frontend/src/admin/components/KindergartenEditorPanel.tsx`
- Test: `frontend/src/admin/components/KindergartenEditorPanel.test.tsx`
- Modify: `frontend/src/admin/components/UnifiedPageEditor.tsx:1-2,798-812,2048-2111`
- Delete: `frontend/src/components/cms/KindergartenStudio.tsx`, `frontend/src/components/cms/kindergarten-studio.css`, `frontend/src/components/cms/kindergarten-sections.json`, `frontend/src/components/cms/IllustratedArticle.tsx`, `frontend/src/components/cms/article-layout.ts`, `frontend/public/images/kindergarten-preview/`

**Interfaces:**
- Consumes: `resolveKindergartenConfig`, `DEFAULT_KINDERGARTEN_CONFIG`, `KindergartenLayoutConfig` from `@/components/cms/kindergarten-config`, `MediaImageField` & `DocumentUploadField` (exported/reused cleanly from `UnifiedPageEditor.tsx` or passed via props/shared component).
- Produces:
  - `export default function KindergartenEditorPanel(props: { pageData: Record<string, any>; onChange: (nextLayout: KindergartenLayoutConfig) => void; FieldComponent: ...; MediaFieldComponent: ...; DocumentFieldComponent: ... })` (clean prop-injection or small shared field imports so no circular imports occur).

- [ ] **Step 1: Write failing tests in `frontend/src/admin/components/KindergartenEditorPanel.test.tsx`**

```tsx
// Tests with QueryClientProvider + MemoryRouter + MSW:
// 1. Loads furniture categories from GET /api/categories?page=furniture and renders category selector options for the 4 product showcase cards.
// 2. Changing a card's categorySlug or Hero headline calls onChange with updated KindergartenLayoutConfig.
// 3. Clicking "Refresh Live Products" triggers GET /api/products?category=<slug>&limit=1 and displays live product count badge.
// 4. Adding/removing a PDF brochure updates productsSection.brochures in KindergartenLayoutConfig.
// 5. Clicking "Reset to Default Design" restores DEFAULT_KINDERGARTEN_CONFIG.
```

- [ ] **Step 2: Run test to verify it fails**

Run: `Set-Location frontend; npx.cmd vitest run src/admin/components/KindergartenEditorPanel.test.tsx`
Expected: FAIL with missing module `./KindergartenEditorPanel`.

- [ ] **Step 3: Implement `KindergartenEditorPanel.tsx`, wire into `UnifiedPageEditor.tsx`, and delete old draft files**
  - Build `KindergartenEditorPanel.tsx` with focused collapsible `<details>` panels: Hero, Product Categories & Live Sync + PDF Brochures, Projects, Learning Zones, Process & Testimonials, Bottom Consultation CTA, and Reset button.
  - Note: Check `UnifiedPageEditor.tsx` save handler to confirm `data.kindergartenLayout` is passed straight into `PUT /api/pages/:id` (`pageData`) without being dropped!
  - In `UnifiedPageEditor.tsx`:
    - Remove `KindergartenStudio`, `article-layout`, and old `articleLayout` / `studioSections` / `IllustratedArticle` draft controls.
    - When `page.slug === 'kindergarten-design'`, render `<KindergartenEditorPanel ... />` inside the article editor section instead of the generic body/starter blocks (keeping SEO tab active).
  - Delete `KindergartenStudio.tsx`, `kindergarten-studio.css`, `kindergarten-sections.json`, `IllustratedArticle.tsx`, `article-layout.ts`, and `frontend/public/images/kindergarten-preview/`.

- [ ] **Step 4: Run all Kindergarten tests, backend sanitize contract test, and frontend typecheck**

Run: `Set-Location frontend; Remove-Item env:VITE_API_URL, env:VITE_MEDIA_BASE_URL, env:VITE_SITE_URL -ErrorAction SilentlyContinue; npx.cmd vitest run src/components/cms/kindergarten-config.test.ts src/components/cms/KindergartenPage.test.tsx src/admin/components/KindergartenEditorPanel.test.tsx; npx.cmd tsc -p tsconfig.app.json --noEmit`
Expected: PASS all tests and exit 0 on `tsc`.

- [ ] **Step 5: Commit**

```powershell
git add frontend/src/admin/components/KindergartenEditorPanel.tsx frontend/src/admin/components/KindergartenEditorPanel.test.tsx frontend/src/admin/components/UnifiedPageEditor.tsx
git rm -rf frontend/public/images/kindergarten-preview frontend/src/components/cms/KindergartenStudio.tsx frontend/src/components/cms/kindergarten-studio.css frontend/src/components/cms/kindergarten-sections.json frontend/src/components/cms/IllustratedArticle.tsx frontend/src/components/cms/article-layout.ts
git commit -m "T3: Add Kindergarten admin section editor and remove superseded draft"
```

---

### Task 4: Traditional DB Categories & Sample Products Seed Script + Verification

**Files:**
- Create: `backend/scripts/seed-kindergarten-catalog.ts`
- Create: `backend/tests/products/kindergarten-catalog-seed.test.ts`

**Interfaces:**
- Produces:
  - `KINDERGARTEN_SEED_CATEGORIES` & `KINDERGARTEN_SEED_PRODUCTS`
  - `seedKindergartenCatalog(prismaClient: PrismaClient): Promise<{ categoriesUpserted: number; productsUpserted: number }>` (idempotent upsert by `Category.slug` and `Product.slug`).

- [ ] **Step 1: Write failing backend integration test in `backend/tests/products/kindergarten-catalog-seed.test.ts`**

```ts
// Guarded against DATABASE_URL_TEST (never touches dev DB):
// 1. Calls seedKindergartenCatalog(prisma) twice to verify idempotency (same 4 categories under page: 'furniture', exact seeded product count with no duplicates).
// 2. Verifies each seeded category slug ('kindergarten-tables-chairs', 'kindergarten-storage', 'kindergarten-reading-nooks', 'kindergarten-soft-play') returns its active products via the same Prisma query shape used by GET /api/products?category=<slug>.
// 3. Verifies sanitizePageData preserves kindergartenLayout nested structure cleanly.
```

- [ ] **Step 2: Run test to verify it fails**

Run: `Set-Location backend; npx.cmd vitest run tests/products/kindergarten-catalog-seed.test.ts`
Expected: FAIL with missing module `../../scripts/seed-kindergarten-catalog`.

- [ ] **Step 3: Implement `backend/scripts/seed-kindergarten-catalog.ts`**
  - Export `seedKindergartenCatalog(prismaClient)` using `prisma.category.upsert` (`page: 'furniture'`) and `prisma.product.upsert` (unique `slug`, valid `imageUrl` under `/images/kindergarten/...`, realistic descriptions & prices, `active: true`, `stock: 25`), plus CLI runner (`if (require.main === module)`) importing `dotenv/config` and `../src/lib/prisma` (which already sets `dns.setDefaultResultOrder('ipv4first')`).

- [ ] **Step 4: Run backend typecheck + targeted test (or unit-mocked check if Neon test DB is unreachable in sandbox; run live against `DATABASE_URL_TEST` when network available)**

Run: `Set-Location backend; npx.cmd tsc --noEmit; npx.cmd vitest run tests/products/kindergarten-catalog-seed.test.ts`
Expected: `tsc --noEmit` exits 0; tests pass against `DATABASE_URL_TEST` (and note clearly if sandbox blocks outbound `5432` to Neon so the user/local terminal executes it cleanly).

- [ ] **Step 5: Commit**

```powershell
git add backend/scripts/seed-kindergarten-catalog.ts backend/tests/products/kindergarten-catalog-seed.test.ts
git commit -m "T4: Add idempotent Kindergarten furniture categories and sample products seed"
```
