# WG-28 • Planner and enquiry handling (#29)

Independent technical review on codex/wg-28-enquiry from 2bf5f3e. Integration pending.

- #19 and #22 use useWondergartenEnquiry(options, initialInput). Keep the hook mounted, disable inputs during submitting, show status and error, call submit() again on retry, reset() for a new enquiry. Remount per selection. Use plannerBrief for a preview. Consent must be explicit.
- For #7, #9, #14–16, #18 and #23 use intent contact, quote, consultation, demo or planner. Optional selection takes kind product, project, package or solution, a string id, and a label. Pass details in memory and POST only. Use #24 mainSiteLink for main-site CTAs.
- On auth-required render the existing Login component with onAuthenticated={form.onAuthenticated} inside the form page, outside any form tag. Keep registration and verification on the same origin. Require confirmation after login. See WondergartenEnquiryLogin.test.tsx. No shared token across subdomains.
- Submitted drafts are kept in sessionStorage for recovery in the same tab. Restore checks a 15-minute expiry and known account ID. Success or reset removes the entry. Expired entries are removed on next access. Private mode may only preserve in-memory state.
- Backend binds request IDs to verified user and normalized enquiry fingerprint. Identical retries return success without a second spreadsheet sync. A conflict returns 409. Existing callers retain the legacy path.
- Verified 24 focused frontend tests, 9 mocked backend tests, backend types, frontend build and budget. Review covered conflicting retries, inline sign-in, sign-up and verification.
- Pending release work includes #24 attribution migration then 20261214010000_inquiry_request_id before new API traffic. Both are unapplied here. Verify migrations on an isolated DB, admin attribution, real auth/CORS and spreadsheet delivery before rollout. For rollback restore previous application versions and leave nullable columns in place to preserve data. AGY owns actual page wiring and feedback.
