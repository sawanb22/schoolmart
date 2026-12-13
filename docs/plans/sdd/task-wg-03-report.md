# WG-03 · One CMS for Schoolmart and Wondergarten

Issue #4, based on 5cd1907. Use Pages → Website → Wondergarten → New Page. Choose a predefined address or enter a lowercase, hyphen-separated slug. Save, preview the saved draft in Quick Edit, then publish. Reload and reconcile after an edit conflict. The home editor stores navigation and footer links. Their public rendering belongs to the shared layout work.

## Data and rollback

No migration or data copy. The existing kindergarten-design row serves /design-planning. Fixed pages use the path registry. Additional Wondergarten pages use the internal wondergarten-page- prefix to keep Page.slug unique. For example, /learning-resources resolves independently on both sites. The site-specific public resolver only returns published records. The editor submits the saved version for atomic updates. No shared database was modified.

Before rolling back a release, unpublish new Wondergarten documents and disable specialist traffic. Restore the previous frontend, hosting rules and API together. Keep all content and versions. Older code cannot distinguish the new document keys.

## Clean links

Keep all new links free of the legacy /p/ prefix. The compatibility redirect preserves old bookmarks. None of the 40 tracked legacy targets in frontend/src or backend/scripts match the 59 fixed Schoolmart destinations. If a stored old article has a reserved name like services, /articles/services resolves the original article while /services keeps its own destination. The hosting tests compare the exceptions across Apache, Vercel and React. No stored links were rewritten in the database.

## Verification and release gates

Focused Vitest suites use mocked persistence. The Prisma guard test supplies an empty URL to prevent dotenv from restoring a configured test URL. The actual guard and reset permissions are unchanged. Frontend tests exercise real CMS rendering and canonical URLs. Check both hosting configurations, TypeScript, the production build and loopback refreshes.

Keep #5 and #25 as launch gates. A syntactically valid single-segment CMS address can receive HTTP 200 from a static SPA host even when the API returns 404 and React shows a noindex missing page. Verify document status, per-site discovery, sitemap, GEO, preview exclusion and server-rendered metadata before release. Test the actual cPanel redirects and old stored links in staging. No deployment or database reset is part of this task.

Independent review approved after the collision and canonical fixes. 71 frontend tests, 19 backend tests, 30 independent rechecks, Vercel route compilation, 11 built loopback requests, backend tsc and the frontend build passed.
