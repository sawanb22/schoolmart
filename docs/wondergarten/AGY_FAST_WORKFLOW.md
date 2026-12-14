# Wondergarten UI workflow

Use this path for one UI issue that consumes existing contracts. It applies to AGY and other implementers. Classify by work, not issue number. A footer that reads existing navigation qualifies. Changing how the API decides which links are published requires the standard engineering workflow.

## Start

1. Check the issue, prerequisites and latest handoff. Confirm the integration SHA is available locally. If the remote is behind, use the verified local commit. Claim the issue with scope, base and worktree. Keep each issue on its own branch.
2. Read AGENTS.md, safety rules, relevant design guidance and the components and tests you need. Reuse existing hooks, CMS fields and styles. Keep one short plan in the issue. Use the package cache and isolated dependencies.
3. Use mocked API responses and synthetic data. Skip database setup. Keep credentials out of worktrees and handoffs.

## Build and check

- Implement one cohesive change. Keep clean URLs, correct host links, scoped CSS, keyboard access and the main Schoolmart layout intact. Include CMS empty, draft and error states. Check SEO, GEO and sitemap behavior where affected.
- Run focused tests, frontend type checking and lint on the affected files. Check the rendered UI at 360, 768 and 1440 pixels, keyboard focus and overflow. Record the results. Recheck affected behavior after fixes.
- If the work requires routing rules, shared data contracts, authentication, API, database, hosting or changes to shared application behavior, identify the dependency on GitHub and hand it to the engineering owner under the standard rules. Continue independent UI work.

## Handoff

Commit locally. Move to In review with one comment covering base and head SHA, files, checks, mock usage, gaps and next owner. No separate diff packages, per-component review loops or duplicate reports. Update GitHub earlier if blocked or changing scope.

Codex or another independent reviewer checks the full issue diff against acceptance criteria and reruns relevant tests. Consolidate findings and recheck fixes until blockers are resolved. The integration owner verifies the combined checkout with the full frontend suite, production build and bundle budget, plus relevant backend and browser checks. Reuse evidence for unchanged code. Record the verdict and integration SHA in the execution log and GitHub. Keep the issue open until accepted.

The repository rules for database isolation, publishing, merges and deployments always apply.
