# WG-01 isolation brief

Base d264753. Bring the five backend files from 10795a1 into the issue branch. Harden backend/src/lib/test-db-guard.ts and backend/tests/lib/test-db-guard.test.ts against pooled aliases, invalid targets and accidental shared endpoint selection. Inspect backend/tests/global-setup.ts and helpers. Test offline via vitest.unit.config.mts. Verify ignored environment targets through Neon metadata without logging secrets. No SQL or reset tests. Record blockers and independent review.
