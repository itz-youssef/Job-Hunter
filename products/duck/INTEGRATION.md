# Duck — vendored original Resume Matcher

Source: https://github.com/srbhr/Resume-Matcher
Original commit: 959e4587dab33d7ff849d822b8182e11e7669dfc
Original tree: f8f79f7f5e846a8e81b660018a6093b9c276e384
The complete 789-file upstream tree was imported and verified before modifications, including its Apache-2.0 license, backend, frontend, tests, assets and Dockerfile. Original source is now tracked inside this repository at resume-matcher/, not a submodule or runtime clone.

## Native-only Duck workflow (release gated)
- Next.js original workspace under /duck/matcher; existing Duck shell hands over the actual CV Holder PDF/DOCX and selected job description.
- Original parser, JSON resume model, tailoring, diff, ATS, templates and Chromium renderer retained.
- Existing Secret J session is validated by the Cloudflare edge; a short-lived signed assertion identifies the tenant to the backend. The backend binds its original database facade to an account-derived PostgreSQL schema in a dedicated Duck database. The user cannot select a schema.
- Renderer print requests and in-memory draft/progress keys are scoped to the same authenticated account. Sensitive local draft recovery is disabled in integrated mode until durable account-scoped recovery is validated.
- Original LLM operations call an authenticated internal endpoint using the existing GROQ_API_KEY and the shared provider budget ledger, with reserved Botfolio headroom. The runtime receives no provider secret.
- Existing Secret J Application Tracker remains authoritative. Global upstream settings, provider credential mutations and single-user background queue are blocked until their equivalents are integrated.
- Duck has one Generate Tailored CV action. It imports the saved PDF/DOCX into the original parser, binds the JD to that exact account-owned master, auto-starts the original preview pipeline, and retains the native diff review, editable builder and PDF export. An identical ready, unedited master can be reused. The former JavaScript text engine is removed; its old endpoint returns 410.
- Runtime access requires `SECRETJ_DUCK_ORIGINAL_ENABLED=true`. Admin-only validation remains the default. Ordinary members require the additional independent `SECRETJ_DUCK_MEMBER_ENABLED=true` at the edge and provider gateway. Do not set either flag on production until the corresponding deployment and isolation gates pass. Do not expose the backend directly. If the native service is unavailable, Duck shows an explicit error rather than silently using a lower-quality engine.

## Runtime requirements
The native Python/Next/Chromium runtime cannot execute inside the existing static/Worker JavaScript process unchanged. It is built from the vendored directory and deployed internally, with the public UI kept under the existing Secret J domain. A Docker-capable host, dedicated PostgreSQL database, HTTPS reverse proxy to 127.0.0.1:4300 and shared signing secret are required. No new provider key.
On the internal host set DUCK_DATABASE_URL, SECRETJ_DUCK_SIGNING_SECRET, SECRETJ_DUCK_PROVIDER_ORIGIN and DUCK_RUNTIME_HOST, then run docker compose -f products/duck/compose.yml up --build -d.
On the existing site configure SECRETJ_DUCK_RUNTIME_ORIGIN and the same SECRETJ_DUCK_SIGNING_SECRET privately. Keep both SECRETJ_DUCK_ORIGINAL_ENABLED and SECRETJ_DUCK_MEMBER_ENABLED unset until validation. The first flag permits a private admin pilot; the second permits ordinary authenticated members only after the live release checks.

## Release gates outstanding
1. Full build and a real upload -> parse -> tailor -> review -> download PDF end-to-end test. Test original native page-fit and ATS on a real fixture, plus mobile and desktop.
2. Two-account isolation including IDs, preview/drafts, renderer, account switching and data deletion lifecycle; assess schema-per-account DB capacity. Validate frontend base path and all static asset routes.
3. Integrate native queue with tenant scheduling, reconcile original tracker actions with existing tracker, account-owned settings and draft recovery, and finish visual theme parity.
4. Confirm shared AI budget capacity on realistic multi-call operations, deploy runtime, test on existing domain; add equivalent routing for Vercel fallback if required.
The original source remains fully present. Passing a mocked transport/hand-off test or building the container is not proof of a real provider-driven PDF export or a production-ready multi-user release. Production runtime provisioning and actual end-to-end validation are required before promoting the native-only flow to live members.
