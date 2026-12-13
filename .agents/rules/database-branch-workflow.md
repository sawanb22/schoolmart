---
trigger: always_on
description: Enforce Neon database branch isolation between `main` (shared live/production DB) and update/feature branches (`updates-dev`).
---

# Database Branch Isolation Policy (`main` vs Update Branches)

1. **`main` = Shared Live Database (`schoolmart_V2` / `production`):**
   - Local `main` and the live Render/Vercel deployment share the same Neon `production` branch (`backend/.env` defaults to `NEON_BRANCH=production`).
   - **NEVER** run destructive SQL, truncations, experimental seeds, schema resets, or DB-mutating automated tests while connected to `production`.
   - Never run `backend/tests` integration suites unless an isolated `DATABASE_URL_TEST` and `TEST_DB_CONFIRM=yes-reset-this-db` are explicitly configured; unit tests must use `npx vitest run --config vitest.unit.config.mts`.

2. **Update / Feature Branches = Isolated Neon Branch (`updates-dev`):**
   - Whenever starting work on any non-`main` branch (e.g. `feat/*`, `updates`), **FIRST** verify `backend/.env` points to the isolated `updates-dev` Neon branch (forked from `production`), **NOT** `production` (`NEON_BRANCH=production`).
   - Do not merge update work into `main` until explicitly approved by the user, and restore `backend/.env` back to `production` when returning to `main` (applying only explicitly approved migrations/data updates to `production`).
