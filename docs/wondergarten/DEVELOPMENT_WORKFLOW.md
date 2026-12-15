# Working from GitHub

Use [the board](https://github.com/users/sawanb22/projects/2) for status, [the milestone](https://github.com/sawanb22/schoolmart/milestone/1) for scope and [the parent](https://github.com/sawanb22/schoolmart/issues/1) for coordination. WG-01 is GitHub issue #2. Use the exact issue link when handing work to another agent.

For UI-only work on established contracts, use the [short UI workflow](AGY_FAST_WORKFLOW.md). The issue claim serves as the brief and the review comment as the report. Follow the isolation and release rules below.

## Claim and isolate

1. Pick a Ready issue after verifying its blockers. Assign the responsible GitHub user where possible. Comment with agent name, intended files and base SHA. Recheck for another claim and move to In progress. Coordinate edits to App.tsx, the schema and shared editor through their owners.
2. Create a separate worktree and branch such as `codex/wg-08-home` from the reviewed integration tip on `codex/wondergarten`. Preserve other checkouts. Record the scope, tests and acceptance in the task brief required by the repository review rules.
3. Verify the guard from local commit 10795a1 or an equivalent reviewed change before database tests. It was absent from the remote base 520dbf0 at planning time. Never assume a branch switch changes database connections.

| Context | Isolation rule |
| --- | --- |
| Local main and client review | Share the protected Neon production branch. No feature writes, resets or test seeds. |
| Feature work | Verify pooled and direct endpoints against updates-dev, including inherited variables. Keep environment files ignored and local to that worktree. Coordinate mutations or use isolated child branches. |
| Integration tests | Require a separate disposable target, DATABASE_URL_TEST and explicit TEST_DB_CONFIRM under the repository guard. backend/tests/global-setup.ts resets its target. Verify branch identity independently of URL text. |
| Vercel preview | Verify the effective API and media targets. A frontend preview can still write through the shared Render service. Use an isolated API or mocks. |

When uncertain, stop database work. Use mocks. For backend unit tests run `npx vitest run --config vitest.unit.config.mts` from backend after checking isolation. Avoid blanket test commands. Never post connection strings or private fixture data.

## Review and handoff

Use In review for independent review and testing. Return defects to In progress. Leave blocked items in Backlog with the blocking issue linked. Move to Done only after accepted integration. Keep review evidence and the required execution log tied to the issue. GitHub holds current task status.

Post this checkpoint after each meaningful change and before a pause.

- Owner, branch, base and latest commit
- Files changed and decisions
- Tests passed, skipped or failed with reasons
- Database isolation verified without secrets
- Remaining blockers, next action and reviewer
- Where the next agent can access the work

A local commit is unavailable on another computer until the maintainer shares it. Leave pushes, merges and deployment to the maintainer. Report missing access early. Never overwrite concurrent edits.

## Release

Review the changes against the integration branch. Keep main unchanged until approval. Git does not transfer CMS content. Back up the destination, verify restore, review additive migrations and selectively promote approved records and media without replacing client edits. Rehearse on staging and validate DNS, TLS, API origins, canonical URLs and actual sitemap responses before the coordinated cPanel launch. Keep the previous build and a data recovery plan.
