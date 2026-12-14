# WG-23 · Enquiry attribution · GitHub #24

Base 03f946f. The shared browser API attaches an optional attribution object to JSON requests for /contact, /contact/quote and /inquiries. Existing clients, OTP calls and multipart job applications keep their existing payloads. Enquiries in admin show the source, action and available campaign fields. A missing attribution object is valid. Treat attribution as visitor-supplied reporting data, never authorization.

## Handoff to #7 and #29

Use WondergartenLink or mainSiteLink('/request-quote') for main-site forms. The fragment carries the originating path and selected campaign values. It is consumed on arrival. Avoid hardcoded absolute links that bypass this helper. Store no form values in the link. The first eligible UTM set wins per site and tab. Source, medium, campaign, term and content allow 100 ASCII letters, digits, spaces, dots, underscores and hyphens. Eight or more consecutive digits are excluded to reduce phone-like identifiers. Use nonpersonal campaign labels. The source survives login, registration and retries. Unrelated page visits replace it. For #29 use attributionFor with an explicit demo or planner action as needed. Retry attribution is stable. Duplicate submission prevention is separate work in #29.

## Migration and recovery

No migration was run. Before deploying this backend, back up and verify restore on the intended environment. Rehearse on a dedicated disposable PostgreSQL branch with the existing migration history. Review pending migrations and apply 20261214000000_enquiry_attribution via the existing Prisma migration deployment workflow, regenerate the client and deploy backend before frontend. The transaction adds nullable JSONB columns on contactenquiry and quoterequest. No backfill is needed. Verify existing records still load, then check tagged and untagged test leads in the admin with external integrations disabled. Do not deploy a regenerated API against an unmigrated database.

On failure stop rollout and inspect migration state. Confirm both columns before retrying or resolving a failed migration. Roll application code and generated client back together. Leave nullable columns in place so captured campaign records survive. No destructive down migration or data reset.

## Verification

Independent review approved after reproducing and fixing the login and registration source loss. Full frontend suite 286 passed. Focused backend route and database guard suites 14 passed. Types, scoped lint and production build passed. Chrome followed the quote CTA between local origins, verified the cleaned destination and retained source through a simulated sign-in detour. API responses were mocked. Real sign-in, persistence, deployment and external notifications were not exercised.
