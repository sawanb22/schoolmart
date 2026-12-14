# Issue 27 draft addresses

The page manager detects occupied Wondergarten fixed, custom and room slugs from the full loaded list before posting. It displays an inline warning and disables creation. The same key can be used for a different address namespace. Existing reserved name checks remain.

Eight mocked page manager tests passed, including occupied draft and published addresses hidden by filtering and valid addresses in separate namespaces. This is a client-side convenience check. Concurrent changes and stale data still rely on the existing server-side uniqueness constraint. No database access or changes.
