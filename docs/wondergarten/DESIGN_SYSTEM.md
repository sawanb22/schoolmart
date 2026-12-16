# Wondergarten design guide

Use the client wireframe for hierarchy, menu and six template types. Use the existing kindergarten implementation and the second visual reference for inner pages only. Source artwork stays in the approved asset channel. If unavailable, record the missing asset on the issue before visual sign-off.

## Home and navigation

Create original homepage visuals. Follow the wireframe order.

1. Dedicated Wondergarten header, hero, primary solutions link and planning action.
2. Eight solution categories, seven featured rooms, teaching approaches and learning sequence.
3. Furniture types, technology and activity groups.
4. Before and after, setup process, age groups, project gallery, differentiators and closing consultation.

Use Design & Planning, Learning Spaces, Furniture, More, search and Get a Quote. Provide keyboard and touch navigation, visible focus, Escape and focus return, and a mobile menu. Use site-specific footer settings with a link back to Schoolmart. Hide unpublished destinations. Avoid the main site's duplicate header and category bar.

## Inner pages

Start with KindergartenPage and KindergartenEditorPanel. Preserve the navy, warm yellow, pastel shapes, rounded photography and clear typography of the approved inner reference. Keep style tokens scoped to the Wondergarten container. Avoid global overrides. Test contrast, especially text on yellow.

| Template | Essential behavior |
| --- | --- |
| Design & Planning | Editorial intro, philosophy, curriculum, layouts, floor plans and visualisation |
| Room | Purpose, gallery, plan, related inventory and activities |
| Catalogue | Accessible filters, results, clear filters and empty state |
| Product | Gallery, variants, available specifications and enquiry |
| Project | Approved location, brief, concept, scope and case study |
| Planner | Six inputs, validation, editable brief and submission feedback |

Reuse existing media fields, CTA links, cards and sections when behavior matches. Editors control content, order, visibility and references. Keep layout and spacing in components. Test at 360, 768 and 1440 px with long headings, failed media, keyboard-only input and reduced motion. Preserve image proportions, meaningful alt text and logical heading order. Check that Schoolmart outside this container looks unchanged.

## Closing CTA banners

All page-ending consultation or quote banners above the Wondergarten footer must use the shared `CtaBanner` component (`src/components/wondergarten/WondergartenActions.tsx`) wrapped inside `<SectionBand surface="canvas" | "warm" | "sky" | "white" spacing="compact">` (unless nested at the bottom of an existing `SectionBand`, as in `/furniture`). Choose a contrasting surface relative to the preceding band so the rounded navy `CtaBanner` has clear breathing room above `WondergartenFooter`.

- Use `variant="navy-hill"` (the default) for all closing banners above the footer; `variant="card"` remains supported for light inline promo cards. Never hand-build `.wg-cta-banner` markup directly inside page views or place a closing banner outside `SectionBand` flush against the footer.
- Preserve CMS controls by passing `visible`, `eyebrow` (with optional `eyebrowIcon`), `title`, `subtitle`, `primaryAction` (`href`, `fallbackHref`, `openInNewTab`, `onClick`, `disabled`), optional `secondaryAction`, and optional `image` + `imageAlt` (`mediaAspect="landscape"` for photography, `"auto"` for studio product cutouts). Empty images and optional sub-copy collapse cleanly to a balanced single-column layout.
- Route internal and enquiry actions cleanly without `/p/` URLs, suppress outbound redirects in editor previews, and coordinate quote/consultation handoff parameters with `useWondergartenEnquiry` / `plannerBrief` (#29). Keep Schoolmart routes (including `KindergartenPage` when `showPlanning` is `false`) unchanged.
