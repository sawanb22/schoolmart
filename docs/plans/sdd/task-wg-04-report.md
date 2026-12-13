# WG-04 · Publishing and discovery

Issue #5 from adf64c9. Separate branches and offline mocked persistence. No database migration or deployment. Review approved after fixing canonical mismatches for Schoolmart articles that share names with fixed destinations.

## Implementation

- The Express Wondergarten document handler reads the current published record before sending the release shell. Missing or unpublished records return 404. A temporary failure returns 503. Noindex documents remain accessible but are excluded from discovery. The browser replaces initial metadata when React mounts.
- HTML and client navigation use published heading, description and image defaults with editorial overrides. WebPage structured data includes only supported facts. Site routing and canonical parity are covered across the two independently built packages.
- Dynamic XML is generated on demand. On failure the process can serve its last successful copy for that site. The optional file writer runs at startup and after content writes, retries once and replaces each valid output atomically. Stale XML may persist during an outage. Check the logs and verify recovery.
- #4 protects specialist keys from renaming and deletion. Lifecycle tests simulate moved or removed records. Confirm the Schoolmart kindergarten cutover under #10 before enabling a permanent redirect. No established address has been moved by this change.

## Release gates for #25 and #26

1. Ship the matching frontend assets and packaged HTML shell together. Serve Express directly on the Wondergarten host or enable the server-side Apache environment variable WONDERGARTEN_DOCUMENT_PROXY=1 with HTTPS proxy support. Confirm the public host forwards document paths to /_sites/wondergarten/ and XML to /wondergarten/sitemap.xml on the API. Keep the API origin and assets available. Check browser loading, CSP and cross-origin requests.
2. For file-based XML delivery, use different absolute paths. Set SITEMAP_WRITE_PATH to the Schoolmart web root's sitemap.xml and WONDERGARTEN_SITEMAP_WRITE_PATH to wondergarten-sitemap.xml in the web root serving Wondergarten. The host-specific rewrite serves the latter at /sitemap.xml. Verify each robots.txt and XML response, file permissions and freshness. A static-only SPA still returns soft 404s. Require Express document handling for launch.
3. Test publish, edit, override, clear, noindex, unpublish and republish with an isolated fixture. Check GET and HEAD status, returned HTML, rendered head and XML on both hosts. Verify missing pages, deep refresh and an unavailable API. Vercel preview remains a noindex static UI preview and cannot prove production HTTP status.
4. Roll back the matching frontend and API release together and restore prior host rules and sitemap targets. No content rollback is required.

## Verification

28 backend and 77 frontend focused tests passed. The first parallel frontend run timed out on a lazy route. Its isolated rerun and both subsequent runs with three workers passed. Independent review reran document, sitemap and frontend checks. No cPanel, live database or production tests were run.
