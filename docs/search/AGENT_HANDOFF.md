# Conversational search handoff

Use only your assigned codex/search-* worktree. Verify branch and status first. Follow AGENTS.md safety guidance. This is local parallel work. No real database, .env files, credentials, provider requests, deployment, GitHub changes, other worktree edits or extra agents. Use mocks and synthetic fixtures. D:/campussmart is a read-only reference. Reuse relevant behavior with Schoolmart conventions. Leave shared types, finder-query.ts and frontend/src/api/finder.ts unchanged. Report contract gaps. Commit scoped files locally and return SHA, test results and blockers. No push or merge.

## Shared behavior

Read FinderQuery and FinderReply in backend/src/services/solutions-finder/types/solutions-search.types.ts. Both UIs use findSolutions, refineSearch and loadMoreProducts from frontend/src/api/finder.ts. Mock those API responses in tests. POST /solutions-finder/search returns FinderReply directly. POST /solutions-finder/products accepts site, token, offset and returns ProductRecommendationsDto. Offset counts direct matches already shown. No more than 12 per batch.

Try “20 chairs for nursery” then “make that 30, wooden only”. Preserve context, supersede the old count, show a short natural summary, direct matches with reasons, clearly separate alternatives and optional extras, relevant planning links and suggested refinements. Ask a specific question if ambiguous. Never invent inventory or present unavailable service as zero matches. Support start over. Keep messages in memory, out of URLs and logs. Submit explicitly, cancel stale requests. No generated HTML, unsafe links or /p/ URLs. Use existing CMS content, account and enquiry flows. Results are noindex and excluded from sitemap.

## AGY Schoolmart

Own frontend/src/components/sections/search-bar.tsx, frontend/src/pages/FindSolutions.tsx and dedicated new Schoolmart results components and tests only. Adapt corresponding CampusMart UI for site main. Preserve current filters, legacy entry links and navigation. Handle empty, waiting, error, retry, follow-up, saved products, more products and quote. Keep reusable result components free of host-specific assumptions. Check keyboard, desktop and mobile using local mocked browser on port 5196. No shared router changes.

## AGY Wondergarten

Own Wondergarten header search and dedicated results page under frontend/src/components/wondergarten, related tests, frontend/src/App.tsx and frontend/src/lib/site-paths.ts only. Keep site wondergarten. Reserve /find-solutions before CMS catchall, remove main-only redirection for this route, support /preview/wondergarten/find-solutions and production hosts. Keep Schoolmart routing unchanged. Use Wondergarten styling, existing ProductHeart, account flow and local planner/contact. Preserve useful quick links. Keep the new UI focused on the Wondergarten shell and actions so common results rendering can be shared at integration. Check keyboard, desktop and mobile using mocked browser on port 5197, including empty/error and back navigation.

## CC Engine

Own backend solutions-finder route and services and focused unit tests. Adapt D:/campussmart backend solutions-finder catalog recommendations, page suggestions, intent scoring and local NLP. Maintain legacy search callers. Use parseFinderQuery and finderPagePath. Return 400 for invalid input. Scope before retrieval, AI and caching. Validate active product IDs, slugs, prices, product visibility per products.routes.ts and published visible pages per site including nested rooms. Keep recommendations grounded in database records. Use configured AI with validated output, timeout and deterministic local fallback. Filter private data from prompts and logs. Respect existing rate limits. Bind expiring signed continuation to site and result context, validate offsets and avoid rerunning AI. Test precedence, isolation, invalid continuation, provider failure and legacy callers. Run backend vitest.unit.config.mts focused tests and tsc. No schema edits.

## CC Review

Only after integration on a fresh checkout of the combined search commit. Read-only independent review of the three changes against the shared behavior. Check site isolation, unpublished content, auth and saved items, stale requests, fallback, query privacy, navigation and continuation. Return only reproducible findings with severity, file and line, plus untested areas. No edits.
