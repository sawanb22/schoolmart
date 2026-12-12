# Kindergarten Page Live Integration Design

**Branch:** `feat/next-updates`
**Target Route(s):** `/kindergarten-design` and `/p/kindergarten-design` (existing CMS page record `slug: "kindergarten-design"`, linked from the site footer)
**Status:** Design Specification (awaiting approval before implementation)

---

## 1. Intent & Why

Replace the older uncommitted `KindergartenStudio` draft on `feat/next-updates` with the approved Kindergarten Solutions visual design, integrated into the live SchoolMart website and database so:
1. Visitors see the new design inside SchoolMart's real site shell (`TopBar`, `Header`, `CategoryBar`, `BreadcrumbBar`, `Footer`), starting immediately below the breadcrumbs.
2. Product sections and catalogues render live records from PostgreSQL (`Product`, `Category`, `Catalogue`), while page sections (`Hero`, `Our Products` cards, `Our Projects`, `Design by Zones`, `Our Process`, `Testimonials`, `Bottom CTA`) load from and save to `Page.pageData` with clean visual fallbacks.
3. The admin can update key text, images, projects, testimonials, and category/catalogue links in `/admin` without bloated forms or needing developer deploys for content refreshes.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- Render the approved 7-band Kindergarten layout on `/kindergarten-design` and `/p/kindergarten-design` via `GenericPageRenderer.tsx`.
- Wire `Our Products` cards and an inline expandable **Live Kindergarten Products & Catalogue** shelf directly to traditional `Category` + `Product` rows (`GET /api/products?category=<slug>`) under `page: "furniture"`, with `View All Products` navigating to `/furniture`.
- Allow the admin in `UnifiedPageEditor.tsx` to map each of the 4 product showcase cards to a DB product category, upload Kindergarten PDF brochures directly via the existing PDF uploader (`POST /api/pages/upload-document`), and update key page sections (Hero, Projects, Zones, Process, Testimonials, CTA).
- Seed clean Kindergarten sub-categories (`kindergarten-tables-chairs`, `kindergarten-storage`, `kindergarten-reading-nooks`, `kindergarten-soft-play`) under `page: "furniture"` with dummy sample products in the dev database using the standard Prisma schema (without altering legacy products).
- Cleanly remove the superseded uncommitted `KindergartenStudio` / `IllustratedArticle` draft files and promote preview assets into `frontend/public/images/kindergarten/`.

### Non-Goals
- No database schema changes or Prisma migrations (`kindergarten-design` remains `contentModel: "document"`, `template: "article"`).
- No conversion of `kindergarten-design` into a `structured` hybrid-CMS hub (`PageItem` / `PageCategory`).
- No editing of global `TopBar`, `Header`, `CategoryBar`, `BreadcrumbBar`, or `Footer` structure.
- No remote push (`git push`) or merge into `main`.

### Anti-Goals
- Do not overwrite `kindergartenLayout` fields with legacy CMS `heroTitle: "KINDERGARTEN DESIGN"` when `kindergartenLayout` has not yet been customized by an admin.
- Do not overload the Admin editor with low-value per-pixel style controls (colors, border radii, blob coordinates).
- Do not break existing `ProductDetail` (`/product/:slug`), `CompletedProjectDetail` (`/completed-projects/:slug`), or `/catalogues` flows.

---

## 3. Approaches Considered

- **Approach A — Dedicated `KindergartenPage` Driven by Live DB (`Page` + `Product` + `Catalogue`) *(Chosen)***
  Render a dedicated `KindergartenPage` component inside `GenericPageRenderer.tsx` when `page?.slug === 'kindergarten-design'`. Store structured section overrides under `pageData.kindergartenLayout` (falling back to the approved defaults), query live `Product` and `Catalogue` rows on the page, and provide focused section controls in `UnifiedPageEditor.tsx`.
- **Approach B — Code-First Page Template with Live Product/Catalogue Queries**
  Register `kindergarten-design` in `App.tsx` `PageTemplates` fetching live products/catalogues but keeping section content hardcoded. Rejected because admin edits to projects, zones, testimonials, or hero copy would require code changes.
- **Approach C — Full Relational Hybrid-CMS (`contentModel: "structured"`)**
  Migrate `kindergarten-design` into `pageitem`/`pagecategory` tables. Rejected as unnecessary complexity when `Product` + `Page.pageData` already cover catalogue items and page sections cleanly.

---

## 4. Architecture & Data Design

### 4.1 Routing & Page Shell
- Keep `<Layout>` in `App.tsx` wrapping `DynamicPageRoute` (which covers `/kindergarten-design` and `/p/kindergarten-design`).
- In `GenericPageRenderer.tsx`, before the generic article branch, check `if (page?.slug === 'kindergarten-design')` and return:
  - `<Seo {...seoProps} />` using existing `usePageSeo`
  - `<KindergartenPage page={page} pageData={pageData} adminEditUrl={adminEditUrl} />`
- Remove `/kindergarten-preview` or replace it with `<Navigate to="/kindergarten-design" replace />` in `App.tsx` (leaving `/kindergarten-design` as the canonical URL).
- Do not render a nested `<main>` inside `KindergartenPage` because `<Layout>` already provides `<main className="flex-1">` (use `<article className="kg-page">`).

### 4.2 Data Model (`pageData.kindergartenLayout`)
Store Kindergarten-specific content inside `pageData.kindergartenLayout` on the `kindergarten-design` `Page` record (`contentModel: "document"`). Existing `PUT /api/pages/:id` (`backend/src/routes/pages.routes.ts`) already persists arbitrary JSON in `pageData`, runs `sanitizePageData` recursively, and creates `PageRevision` entries automatically.

```ts
export interface KindergartenLayoutConfig {
  hero: {
    eyebrow: string;
    headlineLine1: string;
    headlineAccentWord: string; // e.g. "Grow" with yellow trailing dot
    subtitle: string;
    ctaLabel: string;
    ctaHref: string;
    image: string;
  };
  productsSection: {
    eyebrow: string;
    title: string;
    subtitle: string;
    viewAllLabel: string;
    viewAllHref: string; // defaults to "/furniture"
    categories: Array<{
      id: string;
      title: string;
      image: string;
      categorySlug: string; // maps to a real DB Category.slug under page: "furniture"
    }>;
    brochures: Array<{
      id: string;
      title: string;
      fileUrl: string;
    }>;
  };
  projectsSection: {
    eyebrow: string;
    title: string;
    subtitle: string;
    ctaLabel: string;
    ctaHref: string;
    items: Array<{
      id: string;
      name: string;
      city: string;
      image: string;
      href?: string;
      summary: string;
    }>;
  };
  zonesSection: {
    eyebrow: string;
    title: string;
    subtitle: string;
    ctaLabel: string;
    ctaHref: string;
    items: Array<{
      id: string;
      title: string;
      icon: 'play' | 'creative' | 'reading' | 'discovery';
      image: string;
      href?: string;
      highlights: string[];
    }>;
  };
  processSection: {
    eyebrow: string;
    title: string;
    subtitle: string;
    ctaLabel: string;
    ctaHref: string;
    image: string;
    steps: Array<{
      id: string;
      label: string;
      tone: 'plan' | 'design' | 'install';
      description: string;
    }>;
  };
  testimonialsSection: {
    eyebrow: string;
    title: string;
    items: Array<{
      id: string;
      quote: string;
      author: string;
      role: string;
      avatar?: string;
      initials: string;
    }>;
  };
  bottomCta: {
    title: string;
    subtitle: string;
    buttonLabel: string;
    buttonHref: string;
    image: string;
  };
}
```

A shared normalizer `resolveKindergartenConfig(pageData?: GenericPageData): KindergartenLayoutConfig` merges saved `pageData.kindergartenLayout` deeply with built-in defaults (filtering out any incomplete entries safely) so:
- First load on live DB with empty `kindergartenLayout` renders the full visual design immediately.
- Legacy `pageData` keys (`heroTitle: "KINDERGARTEN DESIGN"`, `heroImage`) do not overwrite the new `hero` defaults; SEO continues reading `seoTitle`, `seoDescription`, `ogImage`, and `noindex`.

### 4.3 Live Products & Catalogue Integration
- **Traditional DB Product Categories (`Category` + `Product`):**
  - Use an idempotent dev seed script (`backend/scripts/seed-kindergarten-catalog.cjs` or `.ts`) to create 4 standard product categories under `page: "furniture"` (while keeping existing `kindergarten` intact):
    1. `Kindergarten Tables & Chairs` (`slug: "kindergarten-tables-chairs"`)
    2. `Kindergarten Storage Solutions` (`slug: "kindergarten-storage"`)
    3. `Kindergarten Reading Nooks` (`slug: "kindergarten-reading-nooks"`)
    4. `Kindergarten Soft Play` (`slug: "kindergarten-soft-play"`)
  - Seed 1–2 clean dummy `Product` rows per category in the dev database (referencing local `/images/kindergarten/...` images) so the live system can be verified end-to-end without touching production data.
- **On-page `#products` Showcase:**
  - Initial render matches the 4-card visual layout (`Tables & Chairs`, `Storage Solutions`, `Reading Nooks`, `Soft Play`), with the **`View All Products`** CTA routing directly to **`/furniture`** (`productsSection.viewAllHref`).
  - **Interaction:** Clicking any of the 4 cards opens/switches an **inline expandable Live Products Shelf** right below the 4-card grid, fetching `GET /api/products?category=<selectedCard.categorySlug>&limit=48` (plus a `Refresh Items` button that invalidates/refetches the product query).
  - Render **exact** active products returned by that DB category — whether there are `1`, `3`, or `12` items (no artificial padding or keyword guesswork). If a category has `0` active products, render a clean empty-state message with a `Browse Furniture` (`/furniture`) and `Request a Quote` (`/request-quote`) link.
  - Each product card in the shelf uses `MediaImage` (`resolveMediaUrl`), shows title, category name, price (when > 0), and links to `/product/:slug`.
  - **Kindergarten PDF Brochures (`productsSection.brochures`):** If the admin uploads one or more Kindergarten PDF catalogues in `UnifiedPageEditor`, display them in a compact brochure bar inside the products section using existing `useRequireLogin()` + `protectedFileUrl()` protection (matching `catalogues.tsx`).
- **Backend Note (`products.routes.ts`):**
  - Keep existing `GET /api/products?category=<slug>` behavior untouched (`active: true` for public users, category slug match, lean fields `id`, `name`, `slug`, `price`, `imageUrl`, `category`). No backend API changes required for product queries.

### 4.4 Live Projects & Zones Integration
- **Our Projects (`#projects`):** Renders `projectsSection.items` in the accessible CSS scroll-snap carousel (`aria-roledescription="carousel"`, prev/next buttons, live status region). If `home_sidebar.completedProjects` has kindergarten-tagged items in `SiteContent` and the admin has not overridden `projectsSection.items`, optionally merge or keep CMS-editable `projectsSection.items` as primary source of truth. Clicking a project navigates to `item.href` (e.g. `/completed-projects/:slug`) if configured, or opens a lightweight detail `<dialog>`.
- **Design by Zones (`#zones`):** Renders the 4 arched zone cards (`Active Play`, `Creative Zone`, `Reading Corner`, `Discovery Lab`) over the sky-blue cloud wave. Clicking a card navigates to `zone.href` if set, or opens the clean zone highlights `<dialog>` with a button jumping to the matching `#products` catalogue filter.

### 4.5 Focused Admin Editor (`UnifiedPageEditor.tsx`)
When editing `page.slug === 'kindergarten-design'` in `UnifiedPageEditor.tsx`:
- Replace the old `articleLayout` (`classic` / `illustrated` / `studio`) controls with a clean **"Kindergarten Page Sections"** panel organized into collapsible `<details>` groups covering only what admins actually refresh:
  1. **Hero & Top CTA:** Eyebrow, Headline Line 1, Highlighted Word, Subtitle, CTA Label & Href, Hero Image (`MediaImageField`), plus a `"Reset to Default Design"` helper button.
  2. **Product Categories & Kindergarten PDF Brochures:** Edit the 4 showcase cards (Title, Image, Linked DB Product Category dropdown populated from `GET /api/categories?page=furniture` — so admins map any card to any furniture category in the DB), a **"Refresh Live Products"** button showing the current product count per mapped category + quick link to `/admin/products`, and an optional **Kindergarten PDF Brochures** list using the existing `Upload PDF` field (`POST /api/pages/upload-document`).
  3. **Projects Showcase:** Add / edit / remove projects (Name, City, Image, Link, Summary).
  4. **Learning Zones:** Edit the 4 zones (Title, Image, Link, Highlights).
  5. **Process & Testimonials:** Edit the 3 process steps (`Plan`, `Design`, `Install`) + right-side image, and add / edit / remove client testimonials.
  6. **Bottom Consultation CTA:** Edit Title, Subtitle, Button Label, Button Href, and Chair Image.
- Standard SEO tab (`seoTitle`, `seoDescription`, `ogImage`, `noindex`) continues working untouched.

### 4.6 Cleanup of Superseded Draft Files
- Delete uncommitted old draft files on `feat/next-updates`:
  - `frontend/src/components/cms/KindergartenStudio.tsx`
  - `frontend/src/components/cms/kindergarten-studio.css`
  - `frontend/src/components/cms/kindergarten-sections.json`
  - `frontend/src/components/cms/IllustratedArticle.tsx`
  - `frontend/src/components/cms/article-layout.ts`
  - Old watermarked/unused files in `frontend/public/images/kindergarten/`
- Move approved preview images from `frontend/public/images/kindergarten-preview/` to `frontend/public/images/kindergarten/` and update references accordingly.

---

## 5. Verification Plan

1. **Automated Checks (Isolated Test DB / Unit / Typecheck):**
   - `cd backend; npx tsc --noEmit` (0 errors)
   - `cd frontend; npx tsc -p tsconfig.app.json --noEmit` (0 errors)
   - Targeted unit/component tests for `resolveKindergartenConfig`, live product category filtering, and `KindergartenPage` rendering inside `MemoryRouter` + `QueryClientProvider`.
2. **Live Full-Stack Verification (`scripts/dev.mjs`):**
   - Verify `/kindergarten-design` and `/p/kindergarten-design` render inside `<Layout>` (`TopBar`, `Header`, `CategoryBar`, `BreadcrumbBar`, `Footer`), load live DB products (`Kindergarten & Early Years` etc.) in the expandable catalogue shelf, persist admin updates from `/admin` -> Pages Manager, and pass desktop (`1440×900`) and mobile (`390×844`) browser checks with zero console errors or horizontal overflow.
3. **Git Safety Rules:**
   - All commits stay on `feat/next-updates`.
   - Zero `git push` and zero merge into `main`.
