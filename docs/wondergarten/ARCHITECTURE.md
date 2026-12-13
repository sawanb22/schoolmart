# Schoolmart and Wondergarten architecture

## Request to content

Keep one React build, Express API, CMS and PostgreSQL database per environment. Use a small allowlisted registry for site identity, public origin and homepage record. Resolve the site and relative path once. Use the inverse URL builder for menus, previews, breadcrumbs, admin links, canonical URLs and sitemap generation. Never trust a browser hostname as an arbitrary canonical origin.

| Context | Schoolmart | Wondergarten |
| --- | --- | --- |
| Local Vite | localhost | wondergarten.localhost on the same port |
| Vercel review | / | /preview/wondergarten and nested paths |
| Public | schoolmart.in | wondergarten.schoolmart.in |

Enable the preview prefix only on staging. Keep query and fragment on navigation, strip campaign parameters from canonicals. Test deep refreshes, redirects and missing pages. Return a real 404 for unavailable content where the host serves the route. Keep assets, robots and XML outside the SPA fallback. Use full URLs when changing origins. Keep login, admin, wishlist and gated downloads on Schoolmart. Verify a signed-in brochure journey on separate hosts because preview paths share browser storage.

## CMS ownership

Extend Pages with a site filter and visible owner in UnifiedPageEditor. Use one record per page. Page.slug is globally unique in backend/prisma/schema.prisma. Keep that internal key stable and map a unique public path within its site. Existing content defaults to Schoolmart. Explicitly map kindergarten-design after confirming the Design & Planning destination. Preserve the existing editor and data. Resolve public reads by site, path and publication state. Enforce editing permissions on the server. Scope caches by site and path.

Use Page.pageData for editorial settings, ordered sections and references. Reuse structured items for collections, shared Product, Catalogue and project records for commercial content. Scope header and footer to the site. Preserve validation, conflict checks and revision behavior. Verify restore support before promising rollback. Shared products need one preferred detail URL per equivalent page. Record site and campaign separately on enquiries.

## Automatic publishing is part of every page

Extend frontend/src/hooks/usePageSeo.ts and components/seo/Seo.tsx. Resolve editorial overrides first, then the latest published heading, summary and image. Clearing an override restores automatic values. Derive absolute canonical, social and media URLs from approved origins. Check returned HTML and rendered metadata, including social previews. Decide pre-rendering based on those checks.

For GEO, expose concise, accessible facts and useful headings. Generate appropriate structured data from the same visible published fields. No invented prices, reviews, FAQs or guarantees of AI inclusion.

The existing backend/src/services/page-content/after-content-write.ts schedules a sitemap sync. backend/src/services/sitemap.service.ts currently uses one SITE_URL. Extend that path for each site's eligible canonical URLs, including nested items. Serve each host's /sitemap.xml as XML. Verify robots references it. Rebuild after commit, invalidate affected cache entries and retain the previous valid output on failure with a logged retry. Verify delivery on cPanel even without proxy support.

| Change | Required check |
| --- | --- |
| Publish then edit | Current facts and derived tags refresh without a deploy. The sitemap contains one correct URL and accurate modification time. |
| Override then edit | The custom field survives. Other derived fields update. |
| Move or rename | New canonical appears, old entry disappears and any established public link redirects once to its equivalent. |
| Unpublish, delete or noindex | URL leaves search listings in generated XML. Drafts stay private. |
| Preview or personalised brief | No indexing, private data or staging URLs in public output. |

Test the same path on two hosts for leakage. Verify Schoolmart remains unchanged. Extend this contract to AI and Design only after their content maps are approved.
