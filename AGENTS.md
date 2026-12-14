# Schoolmart agent guide

Use clean CMS URLs such as `/learning-resources` on every site. Never generate `/p/<slug>` in routes, menus, seeds, previews, metadata or sitemaps. Only legacy input handling and redirect tests may use that prefix.

Start at the [Wondergarten tracker](https://github.com/sawanb22/schoolmart/issues/1) and [board](https://github.com/users/sawanb22/projects/2). Issues hold the current owner, dependencies, decisions and progress. These documents describe the intended implementation.

For Wondergarten UI work using existing contracts, follow the [short UI workflow](docs/wondergarten/AGY_FAST_WORKFLOW.md). It replaces the per-task subagent protocol and duplicate reports for that scope only. Keep all safety rules and independent review.

1. Read the issue, its latest handoff, [database rules](.agents/rules/database-branch-workflow.md), [review rules](.agents/rules/subagent-workflow-and-safety.md) and [workflow](docs/wondergarten/DEVELOPMENT_WORKFLOW.md). Use a dedicated branch and worktree off `codex/wondergarten`. Leave main untouched.
2. Start with [WG-01](https://github.com/sawanb22/schoolmart/issues/2). Verify effective endpoints before any process that can write. Keep the shared review database and feature database out of reset-based tests. Unknown target means offline work only.
3. Follow the [architecture](docs/wondergarten/ARCHITECTURE.md) and [design](docs/wondergarten/DESIGN_SYSTEM.md). Reuse existing editor, queries and UI. Keep site resolution, data access and rendering separate. Add only interfaces with a current consumer. Avoid unrelated cleanup and speculative frameworks.
4. Own one issue at a time. Reserve shared files before editing. Include tests for the change and unchanged Schoolmart behavior. Every page includes CMS, SEO, GEO and sitemap acceptance. Request independent review and leave integration to the maintainer.
5. Record a checkpoint before switching agents or exhausting a session. Never publish credentials, customer data, private assets or local environment files. Do not push, merge, change hosting or deploy autonomously.

Postman CLI is available for API work. Use verified isolated targets only.
