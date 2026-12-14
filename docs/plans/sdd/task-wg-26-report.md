# #27 · CMS integration · First increment

Branch codex/wg-26-cms-integration from 2bf5f3e. No schema changes. No deployment or database activity. AGY's #7 branch stays separate.

## Layout handoff for #7 and #8

- Call useWondergartenNavigation from @/hooks/useWondergartenNavigation inside the Wondergarten layout. Both consumers share the React Query request to GET /api/pages/wondergarten/navigation. Use the returned pageData and publishedPaths Set to filter internal destinations. The initial list is empty. The API includes only supported published paths and the published home’s valid navigation settings. Shared destinations are resolved separately. Never infer publication from the presence of a link.
- Use wondergartenSearchUrl(term) for main-site /find-solutions?q= submission, with full navigation. Keep local suggestions scoped to visible links. Use mainSiteLink for contact and quote actions so #24 attribution survives the handoff.
- The home editor discovers named WondergartenHeaderEditor and WondergartenFooterEditor exports in the corresponding .tsx modules under frontend/src/admin/components/wondergarten. Each accepts value and onChange. The settings keys are wondergartenHeader and wondergartenFooter. Legacy flat settings stay editable. Once both UI modules are integrated, replace optional discovery with direct imports. Do not copy AGY’s unfinished source into this branch.
- At combined review reconcile App.tsx imports and preserve the #24 EnquiryVisit, shared redirect, fixed routes and new /learning-spaces/:room route inside the layout. Confirm the real UI reads the scoped endpoint, uses the search helper and renders only published links. Verify structured editor save, reload and preview after #7 and #8 land.

## Page map and verification

| GitHub issue | Public path | CMS key |
| --- | --- | --- |
| #9 | / | wondergarten-home |
| #10 | /design-planning | kindergarten-design |
| #11 | /learning-spaces | wondergarten-page-learning-spaces |
| #11 | /learning-spaces/wonder-room | wondergarten-wonder-room |
| #11 | /learning-spaces/<key> | wondergarten-room-<key> |
| #13 | /learning-resources | wondergarten-page-learning-resources |
| #14 | /technology | wondergarten-page-technology |
| #15 | /play-solutions | wondergarten-page-play-solutions |
| #16 | /complete-setup | wondergarten-page-complete-setup |
| #17 | /age-wise-solutions | wondergarten-page-age-wise-solutions |
| #21 | /about-us | wondergarten-page-about-us |

Use New Page under Wondergarten and choose Learning room for nested routes. Fixed records retain their existing keys. Use the generic saved draft preview until the corresponding page UI is integrated. No page records were created. For each page validate editor round-trip, previews, published content, missing data, canonical/structured metadata, sitemap and removal after unpublishing. Keep #27 open for those incremental checks. Revert code and hosting rules together if needed, preserve all content.

## Checks

Independent review covered the first increment. Scoped suites exercise multiple draft rooms, invalid keys, current Kindergarten and Wonder Room routes, navigation response scope, search, document status, canonical and sitemap mapping. The real GenericPageRenderer is preloaded in route tests so cold module compilation is outside the timed assertions. Both Vercel rewrite configurations compiled. AGY’s current named header editor export and four-group default header passed a read-only compatibility check. This does not exercise the unmerged layout. Production bundle passed at 136.34 KB gzip.

The mounted navigation query refreshes once per minute while active and on focus when stale. A failed refresh can retain previously cached destinations. Server document and API checks remain authoritative for unpublished pages. 37 mocked backend checks and 49 focused frontend checks passed including the active refresh regression.
