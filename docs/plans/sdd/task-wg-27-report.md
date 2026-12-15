# WG-27 • Shared catalogue, projects and brochures (#28)

Independent review approved the technical changes on codex/wg-27-catalogue from 2bf5f3e. Integration pending.

- #12 and #23 use useWondergartenCatalogue with URL-backed category, five repeating facets and page. Update filters through update(). Show empty and error states separately. Category candidates are active shared products. Legacy specifications are JSON text. More than 2,000 candidates returns 422 before filtering, including an unfiltered request. Offer category narrowing. Check catalogue size before rollout and use indexed facets for larger inventories.
- useWondergartenProduct(slug) returns null for unavailable records. Link via mainProductUrl. Use #29 selection with kind product, String(id) and label from name. Keep main detail URLs canonical.
- #18 uses useWondergartenProjects(slug) with shared CMS cache. Use project.href for the main case study. No additional indexed routes.
- #20 calls brochureHandoffUrl(publishedCardSlug). Supply the matching main catalogue card slug in the CMS, never a file URL or row ID. Signed-out visitors resume on the selected card and initiate the download themselves.
- Verified 19 focused frontend tests, 4 mocked backend tests, backend types, frontend build and bundle budget. Independent review led to bounded queries, shared cache refresh, consistent slugs and corrected Load More.
- Remaining checks include actual CMS mappings, AGY page wiring, live download permission and #25 integrated regression. No migration. Revert the feature commits together if needed.
