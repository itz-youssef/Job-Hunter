# Duck / Original Resume Matcher — private owner pilot

**Not production-ready, do not expose to multiple users.** The full upstream app is a single-user application without authentication. This integration runs one complete upstream instance and a dedicated owner-only gateway. Do not share its volume or put the upstream port on the public Internet.

Upstream: https://github.com/srbhr/Resume-Matcher
Pinned commit: `959e4587dab33d7ff849d822b8182e11e7669dfc`
License: Apache-2.0 (retained in the upstream checkout). The only upstream code modification is a one-time CV/JD handoff patch in the original Tailor page. All original APIs, templates, ATS analysis, UI, queue, builder and Chromium PDF renderer are built from the full checkout, not reimplemented. This does not promise preservation of the uploaded PDF's original layout.

## Deployment prerequisites
- A dedicated Docker-capable host, Node 22+, Git and Docker Compose; Vercel/Workers static deployment alone cannot run this unchanged container.
- A dedicated HTTPS hostname and reverse proxy forwarding to loopback 127.0.0.1:4100. Do not publish upstream port 3000.
- A single explicitly configured admin account UUID, a fresh random signing secret of at least 32 characters, and the exact Secret J HTTPS origin. Set the same owner UUID, signing secret and pilot HTTPS origin in the Secret J server's private environment and in the gateway's private .env file.
- Set GROQ_API_KEY privately on the Docker host. The pilot's upstream AI calls are not yet integrated with Secret J's shared budget ledger; do not use the production key or enable public users before a shared-budget adapter is tested.

## Setup
Copy .env.example to .env and fill the private values; never commit .env.
Run `sh duck-matcher/prepare.sh` from the repository root. It clones the complete pinned upstream source, applies the handoff patch, then builds and starts the full upstream container plus gateway.
Deploy the Secret J branch to a private staging environment. Set its configured origin to match SECRETJ_ORIGIN. Sign in as the configured admin, open Duck Tailor CV, choose a saved job or enter the JD, consent, and open the original CV builder. The gateway imports the actual PDF/DOCX through the upstream upload endpoint (if selected), hands the JD and resume ID to the original Tailor page, and the original flow performs tailoring, review and native PDF export. Repeated import creates another upstream master; uncheck import if reusing a previously imported master. It does not overwrite the CV Holder file.

## Release gates
- Actual upstream Docker build and successful health check.
- Real PDF/DOCX import, native tailoring, preview, template selection, PDF export, ATS round-trip using synthetic data before using private CVs.
- Gateway authentication, replay, CSRF, origin, proxy URL and private storage tests. The current gateway is a one-owner pilot, not a production multi-tenant authentication solution. Its session is separate and lasts up to 8 hours; sign-out/revocation integration is outstanding.
- Shared provider budget adapter, tenant isolation, account deletion and product design/responsive review before general availability. Do not route general users into a shared upstream database.
- This branch intentionally hides the legacy text print controls in the pilot UI; existing live production behavior is not changed until approved release.
