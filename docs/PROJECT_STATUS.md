# DELIADEN.CA — Project status

## Current continuation — 2026-12-09 01:56 America/Toronto — PostgreSQL driver schema slice

The current active candidate is PR #14, branch `codex/postgres-migration-20261207`, draft and unmerged. This checkpoint is a schema increment only, not a production-ready PostgreSQL runtime.

- Previous exact head `a932de744a4af6c22b475854e3c470a139af9ced` passed both PostgreSQL integration and general CI for push and pull-request events (48168520156, 48168520152, 48168526562, 48168526410).
- Added ordered PostgreSQL migration version 110 for driver users, sessions, events, assignment lifecycle columns and driver shift status. Real PostgreSQL CI assertions cover the new tables/columns and rerunning migrations.
- Driver module runtime (`server-drivers.cjs`) remains MySQL/SQLite-only; its SQL has not been ported. Other operational modules and `server.cjs` production wiring remain incomplete.
- Exact new code head before documentation commits: `d5ac5fe9b2d0b8b133e82ddd8667e02e0cdc90f0`. CI on that SHA was still running at checkpoint: push general 48247884717, push PostgreSQL 48247884730, PR general 48247887369, PR PostgreSQL 48247887359. Documentation commits will trigger a newer exact-head CI and must be checked separately.
- Google Drive connector is confirmed `DISABLED_BY_ADMIN / NOT_AVAILABLE`; no Drive read/write performed. GitHub handoff and work log document this blocker. Exact requirement: administrator must restore Google Drive connector access.
- No production DB, credentials, Coolify, DNS, registrar, provider, or customer operation touched. No purchase, payment, outbound message or deployment.
- Still NOT LIVE / NOT complete. Continue PostgreSQL module/runtime conversion, full real-PG end-to-end coverage, safe data migration and backup/restore. Then resolve owner-only Coolify/domain/security/provider/restaurant acceptance gates. Do not merge PR #14 as complete or send the completion email before verified production acceptance.

Production remains blocked. The previous checkpoint below and all older notes remain historical.

---

## Current continuation — 2026-12-05 21:57 America/Toronto — Taktak

Main is `ae0e47e9bdb2238161d9302b18b297e540d467dc` after PR #9. Exact CI [47589247456](https://github.com/takatakca/deli-aden-online/actions/runs/47589247456) passed 61/61 with no skips, MySQL 8.4, build/TypeScript/lint and native preview checks. The exact release archive is [artifact 15961188974](https://github.com/takatakca/deli-aden-online/actions/runs/47589247456/artifacts/15961188974). This is source/CI evidence, not a live deployment.

**Production remains blocked.** Current source uses MySQL/MariaDB or SQLite and has no PostgreSQL driver/adapter. Matt's production rule requires self-hosted PostgreSQL on Coolify; see [issue #10](https://github.com/takatakca/deli-aden-online/issues/10). Do not deploy operational ordering on MySQL or SQLite.

The latest recorded domain check reported NXDOMAIN for apex and www, plus .CA `redemption period`, `pending delete`, and `server hold`; owner/registrar action is required. Coolify redirected to sign-in; no current deployment SHA is attested. See [issue #4](https://github.com/takatakca/deli-aden-online/issues/4).

Commercial acceptance, persistent DB backup/restore, live provider receipts and restaurant operations remain open in [issue #3](https://github.com/takatakca/deli-aden-online/issues/3). Historical public `.env` exposure remains a separate owner-controlled security follow-up; current root file absence does not prove historical secrets were rotated or history purged ([issue #2](https://github.com/takatakca/deli-aden-online/issues/2)).

No purchase, subscription, external send, live transaction, DNS change, secret change, database migration or production deployment occurred in this checkpoint. SMTP only; no MongoDB; preserve all existing Stripe keys.

Signed — Taktak

---

## Current continuation — 2026-12-05

Refund pagination/idempotence is delivered in PR #6 (`84e4e66d`). The new payment/refund transactional outbox and per-channel recovery are described in [PAYMENT_OUTBOX.md](PAYMENT_OUTBOX.md), with the current verification and next step in [AGENT_HANDOFF.md](AGENT_HANDOFF.md). Older checkpoints below are historical; their missing-pagination/outbox statements do not describe this candidate. Production, persistent restore, actual provider transactions and restaurant acceptance remain unverified.


## Current checkpoint — 2026-11-07 — Codex — ChatGPT Work

This checkpoint supersedes older hosting/build assumptions below. PR #1 is being reconciled with main 6baa2a2 while preserving its three newer company-document commits. Actual discovered target: existing Coolify VPS2 Deli Aden app, branch main, port3000, previously restarting on missing ADMIN_PASSWORD, with no persistent mount. Both deliaden.ca and www.deliaden.ca currently fail DNS resolution from that server; no DNS change made.

The release now defaults to a **read-only preview** via server-launch.cjs / server-preview.cjs. It serves the existing SPA and menu, displays an explicit French preview notice, returns preview-ok (not database/live-order readiness), applies noindex and blocks all customer/admin/order/payment/contact/AI API operations. It never loads operational DB/provider modules. DELI_LIVE_ORDERING=true is a separate commercial gate; production additionally requires strong admin/JWT secrets and explicit persistent database configuration. No real credential or provider account was created or changed.

Node22 frozen install, full build/typecheck, lint (0 errors;28 existing warnings), 27 synthetic tests and packaged preview HTTP checks have been run locally. Tests cover server-owned prices/options, signed Stripe webhooks, bound amount/currency/order validation, retryable DB failures, repeated/out-of-order events, anonymous tracking privacy, admin denial, explicit SMS opt-out and a disposable SQLite backup/restore. These are isolated tests, not actual Stripe/Twilio acceptance. Full functional candidate 9bede82ed97bce94de0142a120867a84fe46e173 passed CI42380599466, including the actual Docker build and preview HTTP acceptance. The first container build revealed a localhost address-family mismatch; explicit Vite preview host127.0.0.1 corrected it without skipping prerendering. Final documentation checkpoint CI and native publication receipt are tracked in PR #1.

Source tracing confirms no application serverFn uses the generated Supabase middleware. All real SPA account/order calls target Express. The unused global middleware was detached; build uses no fake credentials, and the unused generated files/project remain untouched. CI now exercises the actual container preview. The old MochaHost workflow is gated off unless DELI_DEPLOY_TARGET=mochahost-approved after separate host review. This is a change of supported deployment mode, not a waiver of commercial launch tests.

Commercial launch remains blocked: genuine restaurant settings/menu/availability, strong owner-managed credentials, persistent DB mount+offsite/restore, payment creation/refund concurrency and reconciliation, real provider tests, SMS/email consent/delivery, kitchen/driver/inventory acceptance and TAKATAK scoped identity/entitlement/event contracts. Outbound TAKATAK stays disabled. Known remaining payment limits include incomplete paginated refund reconciliation and lack of a durable transactional event outbox; do not enable live payments based on these unit/integration tests alone.

Next: verify the final documentation checkpoint CI and main CI, then deploy only the preview and verify exact revision/source digest/assets. Native image/compose and original settings are retained privately; automatic deployment is disabled, explicit Dockerfile/source argument/health check configured. No environment value, DNS, database or provider change. Final deployment receipts belong in PR #1 and the signed deployment journal. Open follow-ups: #2 current/history environment review; #3 commercial launch; #4 DNS and CI-gated automation.

Signed: Codex — ChatGPT Work.


Updated: 2026-10-15 (America/Toronto)
Repository: takatakca/deli-aden-online
Default branch: main. Active migration PR: #1 (codex/direct-github-takatak-migration).

## Confirmed
- Existing Express / React / TanStack application retained, not rewritten.
- PR #1 contains GitHub-native CI and MochaHost deploy workflow, pricing and checkout hardening, and removal of Lovable dependencies.
- CI runs 38843754353 and 38843748257 passed dependency install, catalogue export, ESLint and server syntax; both failed at Supabase browser configuration, so build did not run.
- Commit 9cfe952 separates Prettier formatting from ESLint to expose substantive failures.

## Not verified
- Successful lint, build and deploy for latest SHA.
- Browser environment variables in GitHub Actions; previous validation found all three absent.
- Validated Stripe/Twilio integration, production orders, access controls, database migrations and rollback.
- Live MochaHost revision and health check.

Completion status: NOT production verified. See TASK_QUEUE.md and AGENT_HANDOFF.md.
