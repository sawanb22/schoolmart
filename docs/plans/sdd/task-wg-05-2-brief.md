# SDD Task Brief: WG-05 T2 – Reusable Actions, Media, Cards, Showcases & State Feedback

- **Plan Reference:** `docs/plans/sdd/wg-05-plan.md` (Task 2)
- **Worktree:** `D:\schoolmart-wg-06`
- **Branch:** `feature/wg-06-ui-components`
- **Base Commit:** Current HEAD after Task 1 approval (`67d5893cb8fc2f339c888dc305671cf9e395f3b0`)
- **Report destination:** `docs/plans/sdd/task-wg-05-2-report.md`
- **Review diff destination:** `docs/plans/sdd/task-wg-05-2-review-package.diff`

## Objective
Implement the reusable Wondergarten UI primitives justified by the website wireframe (D homepage + E.1–E.6 inner templates) and the approved Kindergarten inner reference: safe links/buttons/CTAs, media & icon badges, feature/media/zone cards, before/after showcase, step sequences, quote carousel, native detail dialog, protected brochure list, and loading/error/empty feedback states.

## Exact File Scope
- Modify (only minimal missing CSS modifiers if needed): `frontend/src/components/wondergarten/wondergarten.css`
- Create: `frontend/src/components/wondergarten/WondergartenActions.tsx`
- Create: `frontend/src/components/wondergarten/WondergartenMedia.tsx`
- Create: `frontend/src/components/wondergarten/WondergartenCards.tsx`
- Create: `frontend/src/components/wondergarten/WondergartenStates.tsx`
- Create: `frontend/src/components/wondergarten/index.ts`
- Create: `frontend/src/components/wondergarten/WondergartenPrimitives.test.tsx`

## Design & Technical Contracts
1. **`WondergartenActions.tsx`:**
   - `WondergartenLink`: Uses `safeHref` from `@/lib/richtext-normalizer`. Returns `null` if `visible === false` or URL is invalid/unsafe (`javascript:`, `data:`, empty). Renders `<Link to={valid}>` for internal paths (`/path`, excluding `//`), `<a href={valid}>` for `#anchor`, and `<a href={valid} target="_blank" rel="noopener noreferrer">` for `https?://` or `openInNewTab`.
   - `ActionButton`: Props `{ variant?: 'yellow' | 'navy' | 'outline' | 'ghost' | 'icon-circle', size?: 'sm' | 'md' | 'lg', href?: string | null, fallbackHref?: string, visible?: boolean, icon?: ReactNode, iconPosition?: 'start' | 'end', className?: string, children?: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>`. Renders `.wg-btn` + variant class (or `.wg-btn--icon-circle`). When `href`/`fallbackHref` resolves safely via `safeHref` and `!disabled`, renders `WondergartenLink`; otherwise `<button type={type || 'button'}>`. Returns `null` when `visible === false`.
   - `CircleLinkCta`: Props `{ label: string, href?: string | null, fallbackHref?: string, visible?: boolean, onClick?: () => void, className?: string, icon?: ReactNode }`. Renders `.wg-circle-cta` + `.wg-circle-cta-ring` (`ArrowRight` default). Supports link (`href`) or button (`onClick`).
   - `CtaBanner`: Props `{ title: string, subtitle?: string, primaryAction?: { label: string; href?: string | null; fallbackHref?: string; onClick?: () => void; visible?: boolean }, secondaryAction?: { label: string; href?: string | null; fallbackHref?: string; onClick?: () => void; visible?: boolean }, image?: string | null, imageAlt?: string, variant?: 'navy-hill' | 'card', visible?: boolean, className?: string }`. Returns `null` when `visible === false`. Renders semantic `<div className="wg-cta-banner">` with heading (`<h2>`), subtitle, primary/secondary `ActionButton`s, and optional `WondergartenMedia` visual.

2. **`WondergartenMedia.tsx`:**
   - `WONDERGARTEN_ICON_MAP` & `WgIconKey`: Safe map covering wireframe/inner concepts (`'architecture' | 'environment' | 'furniture' | 'resources' | 'tech' | 'play' | 'safety' | 'setup' | 'creative' | 'reading' | 'discovery' | 'plan' | 'design' | 'install' | 'curriculum' | 'age' | 'award' | 'check'`). Unknown keys fall back to `Sparkles`.
   - `ToneIconBadge`: Props `{ icon?: WgIconKey | ReactNode, tone?: WgTone, size?: 'sm' | 'md' | 'lg', shape?: 'circle' | 'pill', className?: string }`. Decorative icon inside badge carries `aria-hidden="true"`.
   - `WondergartenMedia`: Wraps existing `<MediaImage>` (`@/components/ui/media-image`). Props `{ src?: string | null, alt: string, frame?: 'rounded' | 'blob' | 'arch' | 'circle' | 'plain', aspect?: 'hero-blob' | 'square' | 'landscape' | 'portrait' | 'arch' | 'card' | 'auto', priority?: boolean, decorative?: boolean, fallbackSrc?: string, className?: string, imgClassName?: string }`. Handles `.svg` containment (`object-fit: contain` modifier), passes `alt=""` when `decorative`, sets `priority` when `true` or `loading="lazy"` otherwise.

3. **`WondergartenCards.tsx`:**
   - `FeatureCard`: Supports `variant?: 'tile' | 'elevated' | 'arched'`, `title`, `description?`, `icon?`, `tone?`, `image?`, `imageAlt?`, `href?`, `onClick?`, `visible?`, `className?`. `'arched'` renders the approved Zone arch card (top arch photo + SVG notch + floating circular icon badge + title). Interactive cards render `<WondergartenLink>` or `<button type="button">` (never `<div onClick>`).
   - `MediaCard`: Supports `variant?: 'category' | 'project' | 'product' | 'age-group' | 'space'`, `title`, `subtitle?`, `location?` (renders `MapPin`), `badge?`, `price?` (formatted INR when `> 0`), `code?`, `summary?`, `image?`, `imageAlt?`, `href?`, `onClick?`, `active?`, `ariaExpanded?`, `ariaControls?`, `visible?`, `className?`. Supports `<WondergartenLink>`, `<button type="button">`, or static `<article>` depending on `href`/`onClick`.
   - `BeforeAfterShowcase`: Props `{ beforeLabel?: string, afterLabel?: string, beforeImage?: string | null, beforeAlt?: string, afterImage?: string | null, afterAlt?: string, caption?: string, mode?: 'split' | 'toggle', visible?: boolean, className?: string }`. Returns `null` when `visible === false`. `'split'` shows Before & After side-by-side; `'toggle'` provides accessible `<button aria-pressed>` Before/After switchers.
   - `StepSequence`: Props `{ steps: Array<{ id: string; label: string; description?: string; tone?: 'plan' | 'design' | 'install' | WgTone; stepNumber?: number; visible?: boolean }>, variant?: 'horizontal-badges' | 'horizontal-pills' | 'numbered-grid', ariaLabel?: string, onStepClick?: (step, index) => void, className?: string }`. Filters `visible !== false`, renders semantic `<ol>`.
   - `QuoteCarousel`: Props `{ items: Array<{ id: string; quote: string; author: string; role?: string; avatar?: string; initials: string; visible?: boolean }>, ariaLabel?: string, className?: string }`. Filters `visible !== false`, renders `role="region" aria-roledescription="carousel"`, `aria-live="polite"`, prev/next `ActionButton variant="icon-circle"`, avatar or initials fallback.
   - `DetailDialog`: Props `{ open: boolean, onClose: () => void, badge?: string, title: string, description: string, bullets?: string[], primaryAction?: { label: string; onClick: () => void }, secondaryAction?: { label: string; href?: string | null } }`. Uses native `<dialog>` with `showModal()`, Escape (`onCancel`), pointer-outside backdrop dismiss, `aria-labelledby`, and close `<button autoFocus>`.
   - `BrochureList`: Props `{ brochures: Array<{ id: string; title: string; fileUrl: string; visible?: boolean }>, className?: string }`. Filters `visible !== false` and valid URLs via `safeHref`, wraps `useRequireLogin()` and `protectedFileUrl()`, renders download links for signed-in users and accessible login/signup banner (`aria-live="polite"`) for signed-out visitors.

4. **`WondergartenStates.tsx`:**
   - `WondergartenLoadingState`: Props `{ count?: number, variant?: 'cards' | 'lines', statusLabel?: string, className?: string }`. Renders `<p className="wg-visually-hidden" role="status">{statusLabel}</p>` outside an `aria-busy="true" aria-hidden="true"` `.wg-skeleton-grid` container.
   - `WondergartenErrorState`: Props `{ title?: string, message?: string, onRetry?: () => void, retryLabel?: string, fallbackAction?: { label: string; href: string }, className?: string }`. Renders `role="alert"` with icon + text + retry/fallback `ActionButton`s.
   - `WondergartenEmptyState`: Props `{ icon?: WgIconKey | ReactNode, title: string, description?: string, primaryAction?: { label: string; href?: string; onClick?: () => void }, secondaryAction?: { label: string; href?: string; onClick?: () => void }, className?: string }`.

5. **CSS Additions in `wondergarten.css` (only if missing from T1):**
   - Add only missing modifiers used by T2 (`wg-btn--sm`, `wg-btn--lg`, `wg-media-frame--square`, `wg-media-frame--landscape`, `wg-media-frame--portrait`, `wg-media-frame--auto`, `wg-media-frame--plain`, `wg-media-frame-img--svg`, `wg-feature-tile--interactive`, `wg-step-list--numbered`, `wg-step-pills`, `wg-before-after-tabs`, `wg-zone-arch-notch`) — strictly scoped inside `:where([data-site="wondergarten"], .wg-shell, .kg-page)`.

6. **Tests (`WondergartenPrimitives.test.tsx`):**
   - `WondergartenLink` rejects `javascript:` / `data:` URLs, uses `<Link>` for `/internal`, `rel="noopener noreferrer"` for `https://`, and returns `null` when `visible={false}`.
   - `ActionButton`, `CircleLinkCta`, `CtaBanner` render variants, visibility gating, and keyboard-reachable controls.
   - `WondergartenMedia` & `ToneIconBadge` handle `.svg`, `decorative`, failed/empty images (`role="img"` placeholder), and unknown icon keys safely.
   - `FeatureCard` (tile/elevated/arched), `MediaCard` (category/project/product with INR price), `BeforeAfterShowcase` (split + toggle switch), `StepSequence` (3 variants + click callback), `QuoteCarousel` (prev/next cycling + initials fallback), `DetailDialog` (`showModal`, Escape, close button), and `BrochureList` (logged-out banner + logged-in `protectedFileUrl`).
   - `WondergartenLoadingState` (`aria-busy="true"`, status), `WondergartenErrorState` (`role="alert"`, retry click), `WondergartenEmptyState` (action click).

## Steps
1. Write failing `WondergartenPrimitives.test.tsx`, run `npx.cmd vitest run src/components/wondergarten/WondergartenPrimitives.test.tsx` in `D:\schoolmart-wg-06\frontend` to confirm RED.
2. Implement `WondergartenActions.tsx`, `WondergartenMedia.tsx`, `WondergartenCards.tsx`, `WondergartenStates.tsx`, `index.ts`, and any needed scoped CSS modifiers in `wondergarten.css`.
3. Run `npx.cmd tsc -p tsconfig.app.json --noEmit`, `npx.cmd eslint src/components/wondergarten`, and `npx.cmd vitest run src/components/wondergarten`.
4. Commit on `feature/wg-06-ui-components` with message `WG-05 T2: Add reusable Wondergarten UI primitives and states`.
5. Generate diff `git diff <T1_SHA>..HEAD -- frontend > docs/plans/sdd/task-wg-05-2-review-package.diff` (exclude diff file itself) and write `docs/plans/sdd/task-wg-05-2-report.md`.
6. Report back with status, commit SHA, one-line test summary, and concerns.
