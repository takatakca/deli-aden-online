# DEFINITIVE STOP — 2026-12-09 17:37 (Matt's decision)

Matt's decision, verbatim: “Délices d'Aden : SUR PAUSE, fermé — le client n'a jamais payé, il n'y aura PAS de site web ; arrêter définitivement tout travail sur ce projet.”

**TERMINAL STATUS: STOPPED / CLOSED / NO WEBSITE.** This is a definitive, permanent stop, not a pause pending follow-up and not a continuation request. The client did not pay; no website will be built. Do not resume this project under any circumstances unless Matt explicitly issues a new, superseding decision.

- Immediately stop all coding, testing, verification, research, CI reruns, infrastructure work and other project tasks.
- Do not merge PR #14. Keep it open/draft/unmerged; do not deploy, publish, pay, change DNS, alter provider/Coolify settings or contact customers/providers.
- Do not send any “TERMINÉ — Délices d'Aden” email. No completion email is authorized or appropriate.
- No further project work or verification is queued. This stop supersedes all earlier continuation instructions and task queues below; older entries are historical only.
- Drive notes could not be updated because the Google Drive connector is administrator-disabled/unavailable. GitHub notes are the authoritative accessible record of this stop until Drive access is restored.

Recorded in GitHub by ChatGPT on the existing PR branch. No application code or production resources changed as part of this stop recording.

---

# DELIADEN.CA — Project status

## Current continuation — 2026-12-09 — PostgreSQL module migration

Active candidate: PR #14, branch `codex/postgres-migration-20261207`, draft and unmerged. Latest code head: `4e906480becf3abd9cc537b4db1df6775ca90ec2`; latest documentation head is newer.

- PostgreSQL runtime slices are committed for drivers, customers, payments/coupons, payment outbox/refunds, inventory and TAKATAK queue/merchant handoff. The transaction helper translates positional placeholders for PostgreSQL.
- Driver flow: secure OTP, atomic one-time consumption, PIN/OTP login, hashed 12-hour sessions, validation/logout, events, assignments and shift state.
- Customer flow: signup/login, hashed revocable sessions, profile, addresses, favorites, order history and admin queries. Password-reset tokens are not logged.
- Payments/refunds/outbox: PostgreSQL data access and row locks, coupon CRUD, durable payment-event delivery states, central refund requests and migration-owned DDL.
- Inventory: suppliers, ingredients, stock transactions, recipes, purchasing, waste, stock adjustments and order inventory timestamps.
- TAKATAK: PostgreSQL queue enqueue, payment merchant handoff with advisory locking/idempotency, pending/retry, delivery status, diagnostics and retry. Tests make no external provider call.
- Central ordered schema versions: v100 core, v110 driver, v111 unique driver session token hash, v120 customer, v130 merchant handoff, v140 payment outbox, v150 refund requests, v160 payments/refunds/coupons, v170 inventory.
- **Verified:** exact code head `4e906480becf3abd9cc537b4db1df6775ca90ec2` passed PostgreSQL integration **12/12** on push run 48324755778 and PR run 48324774688. Coverage includes driver OTP/PIN/session/logout, customer signup/session/address/favorites, payment outbox, coupon CRUD, inventory stock adjustments, TAKATAK queue and idempotent payment handoff, plus transaction commit/rollback.
- **Verified:** general Deli Aden PR CI run 48324774927 completed SUCCESS: install, export, lint, server syntax/security regressions, build, package and native-container exercise all passed. Current PR head at verification: a6fb5e4fad1295fbd52a5331ebc94113a8cb9a16.
- Google Drive connector remains `DISABLED_BY_ADMIN / NOT_AVAILABLE`; no Drive read/write is possible. Administrator must restore access. GitHub project notes are updated; Drive notes remain unchanged.
- **Critical runtime finding (verified by source inspection):** `server.cjs` SHA `3ecd4009f72afe0a4f1f950994e465216810e993` still selects MySQL through `DB_HOST` or SQLite fallback. It does not create/use a PostgreSQL pool, run central migrations, implement PostgreSQL `dbApi` for core orders/settings/drivers, or pass `postgresPool` to customer/payment mounts. The presence of `server-postgres.cjs` and PostgreSQL module branches does not wire the application runtime. Do not enable production or claim DATABASE_URL integration complete.
- Remaining P0: implement the complete PostgreSQL `dbApi` and ordered migration bootstrap in `server.cjs`, pass `postgresPool` to every module, and cover all main route queries with PostgreSQL semantics; then complete checkout/webhook/refund/kitchen/dispatch E2E, safe data migration rehearsal and persistent backup/restore proof.
- Owner-side blockers: authenticated Coolify access, registrar/domain recovery, historical exposed-secret rotation verification, restaurant/provider acceptance. No production database, credentials, DNS, Coolify, provider, payment, customer message or deployment touched.
- PR #14 remains draft/unmerged. Project NOT LIVE / NOT complete. Do not send completion email before all production gates pass.

Production remains blocked. Older checkpoints below are historical.

---

## Current continuation — 2026-12-09 — PostgreSQL module migration

Active candidate: PR #14, branch `codex/postgres-migration-20261207`, draft and unmerged. Latest code head: `4e906480becf3abd9cc537b4db1df6775ca90ec2`.

- PostgreSQL runtime slices are committed for drivers, customers, payments/coupons, payment outbox/refunds, inventory and TAKATAK queue/merchant handoff. The transaction helper translates positional placeholders for PostgreSQL.
- Driver flow: secure OTP, atomic one-time consumption, PIN/OTP login, hashed 12-hour sessions, validation/logout, events, assignments and shift state.
- Customer flow: signup/login, hashed revocable sessions, profile, addresses, favorites, order history and admin queries. Password-reset tokens are not logged.
- Payments/refunds/outbox: PostgreSQL data access and row locks, coupon CRUD, durable payment-event delivery states, central refund requests and migration-owned DDL.
- Inventory: suppliers, ingredients, stock transactions, recipes, purchasing, waste, stock adjustments and order inventory timestamps.
- TAKATAK: PostgreSQL queue enqueue, payment merchant handoff with advisory locking/idempotency, pending/retry, delivery status, diagnostics and retry. Tests use disabled integration or a non-routable example URL and do not contact the provider.
- Central ordered schema versions: v100 core, v110 driver, v111 unique driver session token hash, v120 customer, v130 merchant handoff, v140 payment outbox, v150 refund requests, v160 payments/refunds/coupons, v170 inventory.
- Prior code head `7bf26089532a676fd28b783a3cfbef2c3456c8fd` passed PostgreSQL integration 11/11. The additional TAKATAK payment handoff idempotency test on head `0b71b3393b289ae7a0631efc0e050ae97e0bf481` found an undefined `now()` helper; corrected to `new Date()` on latest head `4e906480becf3abd9cc537b4db1df6775ca90ec2`.
- Exact-head CI on `4e906480becf3abd9cc537b4db1df6775ca90ec2`: push PostgreSQL 48324755778 and push general CI 48324755804 are running; corresponding PR-event runs are pending. Do not claim latest head green until all checks finish.
- Google Drive connector remains `DISABLED_BY_ADMIN / NOT_AVAILABLE`; no Drive read/write is possible. Administrator must restore access. GitHub project notes are updated; Drive notes remain unchanged.
- Remaining P0: wire `server.cjs` to PostgreSQL `DATABASE_URL`, run ordered migrations before mounting modules and fail closed in production; complete full checkout/webhook/refund/kitchen/dispatch E2E; rehearse safe data migration; prove persistent backup/restore.
- Owner-side blockers: authenticated Coolify access, registrar/domain recovery, historical exposed-secret rotation verification, restaurant/provider acceptance. No production database, credentials, DNS, Coolify, provider, payment, customer message or deployment touched.
- PR #14 remains draft/unmerged. Project NOT LIVE / NOT complete. Do not send completion email before all production gates pass.

Production remains blocked. Older checkpoints below are historical.

---

## Current continuation — 2026-12-09 — PostgreSQL module migration

Active candidate: PR #14, branch `codex/postgres-migration-20261207`, draft and unmerged. Latest code head: `0b71b3393b289ae7a0631efc0e050ae97e0bf481`.

- PostgreSQL runtime slices are committed for drivers, customers, payments/coupons, payment outbox/refunds, inventory, and TAKATAK queue/merchant handoff. The transaction helper translates positional placeholders for PostgreSQL.
- Driver flow: secure OTP, atomic one-time consumption, PIN/OTP login, hashed 12-hour sessions, validation/logout, events, assignments and shift state.
- Customer flow: signup/login, hashed revocable sessions, profile, addresses, favorites, order history and admin queries. Password-reset tokens are not logged.
- Payments/refunds/outbox: PostgreSQL data access and row locks, coupon CRUD, durable payment-event delivery states, central refund requests and migration-owned DDL.
- Inventory flow: suppliers, ingredients, stock transactions, recipes, purchasing, waste, stock adjustments and order inventory timestamps.
- TAKATAK flow: PostgreSQL queue enqueue, payment merchant handoff with advisory locking/idempotency, pending/retry, delivery status, diagnostics and retry. CI tests use disabled integration or a non-routable example URL and do not contact the provider.
- Central ordered schema versions: v100 core, v110 driver, v111 unique driver session token hash, v120 customer, v130 merchant handoff, v140 payment outbox, v150 refund requests, v160 payments/refunds/coupons, v170 inventory.
- Real PostgreSQL CI on prior code head `7bf26089532a676fd28b783a3cfbef2c3456c8fd` passed all 11 tests (driver, customer, outbox, coupons, inventory, TAKATAK disabled queue, transaction commit/rollback). A new idempotent TAKATAK payment handoff test was added after that pass.
- Latest exact-head CI on `0b71b3393b289ae7a0631efc0e050ae97e0bf481`: push PostgreSQL 48324461088, push general 48324461150, PR PostgreSQL 48324475207, PR general 48324475156 are running. Await final conclusions, especially the new idempotency test and general build.
- Google Drive connector remains `DISABLED_BY_ADMIN / NOT_AVAILABLE`; no Drive read/write is possible. Administrator must restore access. GitHub project notes are updated; Drive notes remain unchanged.
- Remaining P0: wire `server.cjs` to PostgreSQL `DATABASE_URL`, run ordered migrations before mounting modules and fail closed in production; complete full checkout/webhook/refund/kitchen/dispatch E2E; rehearse safe data migration; prove persistent backup/restore.
- Owner-side blockers: authenticated Coolify access, registrar/domain recovery, historical exposed-secret rotation verification, restaurant/provider acceptance. No production database, credentials, DNS, Coolify, provider, payment, customer message or deployment touched.
- PR #14 remains draft/unmerged. Project NOT LIVE / NOT complete. Do not send completion email before all production gates pass.

Production remains blocked. Older checkpoints below are historical.

---

## Current continuation — 2026-12-09 — PostgreSQL operational modules

Active candidate: PR #14, branch `codex/postgres-migration-20261207`, draft and unmerged. Latest code head: `3408e3a75a666080219be2cbf6f5aa6ef6c8882c`.

- Driver runtime PostgreSQL path: `server-drivers.cjs` supports OTP/PIN login, cryptographically generated OTP, atomic one-time OTP consumption, hashed 12-hour sessions, verification/logout, driver events, assignment lifecycle and shift-online updates.
- Customer runtime PostgreSQL path: `server-customers.cjs` supports signup/login, hashed/revocable sessions, profiles, addresses, favorites, order history and admin customer queries. Password-reset tokens are no longer printed in logs.
- Payment/refund PostgreSQL paths: `server-payments.cjs` supports PostgreSQL data access and coupon CRUD; `server-payment-outbox.cjs` uses central schema and PostgreSQL row locks; `server-refunds.cjs` uses PostgreSQL row locks and central refund request migration.
- Inventory PostgreSQL path: `server-inventory.cjs` supports suppliers, ingredients, stock transactions, recipes, purchasing, waste, stock adjustments and order inventory timestamps.
- TAKATAK PostgreSQL path: `server-takatak.cjs` supports event enqueue, payment merchant handoff, pending/retry selection, delivery updates, diagnostics and retry. CI tests keep integration disabled and do not call an external provider.
- Central ordered schema versions: v100 core, v110 driver, v111 unique driver session token hash, v120 customer, v130 merchant handoff, v140 payment outbox, v150 refund requests, v160 payments/refunds/coupons, v170 inventory.
- Real PostgreSQL tests now cover driver OTP/PIN/session/logout, customer signup/session/address/favorites, payment outbox acknowledgements, coupon persistence, inventory stock adjustments/low stock, and TAKATAK skipped-event persistence.
- Earlier exact-head CI exposed malformed migration-object boundaries; corrected on the latest schema commits. Current exact-head CI on `3408e3a75a666080219be2cbf6f5aa6ef6c8882c`: push PostgreSQL 48323950426 and push general CI 48323950064 were running at checkpoint; corresponding PR-event runs must also be checked. Do not claim success until all exact-head checks complete.
- Google Drive connector remains `DISABLED_BY_ADMIN / NOT_AVAILABLE`; no Drive read/write is possible. Administrator must restore access. GitHub project notes are updated; Drive notes remain unchanged.
- Remaining code P0: wire `server.cjs` to PostgreSQL `DATABASE_URL`, run migrations before mounting modules, and fail closed in production unless PostgreSQL is selected; complete full end-to-end checkout/webhook/refund/kitchen/dispatch/merchant journeys; rehearse safe data migration; prove persistent backup/restore.
- Owner-side blockers: authenticated Coolify access, registrar/domain recovery, historical exposed-secret rotation verification, restaurant and provider acceptance. No production database, credentials, DNS, Coolify, provider, payment, customer message or deployment touched.
- PR #14 remains draft/unmerged. Project NOT LIVE / NOT complete. Do not send completion email before all production gates pass.

Production remains blocked. Older checkpoints below are historical.

---

## Current continuation — 2026-12-09 — PostgreSQL operational modules

Active candidate: PR #14, branch `codex/postgres-migration-20261207`, draft and unmerged. Latest code head: `f3aa04cb9c689b1fe4ef5afff5fe761d70adf2d2`.

- Driver runtime PostgreSQL path: `server-drivers.cjs` supports OTP/PIN login, cryptographically generated OTP, atomic one-time OTP consumption, hashed 12-hour sessions, session verification/logout, driver events, assignment lifecycle and shift-online updates. DDL comes from central migrations.
- Customer runtime PostgreSQL path: `server-customers.cjs` supports signup/login, hashed/revocable sessions, profiles, addresses, favorites, order history and admin customer queries. Password-reset tokens are no longer printed in logs.
- Payments data-access path: `server-payments.cjs` supports PostgreSQL reads/writes, coupon CRUD and locking through PostgreSQL transactions; central schema covers payments, refunds, coupons and payment-related order columns.
- Payment/refund durability: `server-payment-outbox.cjs` and `server-refunds.cjs` use central PostgreSQL schema, PostgreSQL row locks and transaction helper with positional-placeholder translation. Refund request persistence is migration-owned.
- Central ordered schema versions: v100 core, v110 driver tables/columns, v111 unique driver session token hash, v120 customer accounts, v130 merchant handoff, v140 payment outbox, v150 refund requests, v160 payments/refunds/coupons.
- Real PostgreSQL tests added for driver OTP/PIN, OTP replay prevention, hashed sessions and logout; customer signup/session/address/favorites; payment outbox channel acknowledgements; and payment-module coupon persistence.
- Earlier CI on SHA `163c4fe371c21c94356dd51dfa0da56ad1ed0a88` failed due the then-malformed migration array. That array was corrected and ordered. The latest exact-head runs for `f3aa04cb9c689b1fe4ef5afff5fe761d70adf2d2` are still running: push PostgreSQL 48323147946, push general CI 48323147966, PR PostgreSQL 48323173077, PR general CI 48323172959. No success conclusion yet.
- Google Drive connector remains `DISABLED_BY_ADMIN / NOT_AVAILABLE`; no Drive read/write is possible. Administrator must restore access. GitHub project notes are updated; Drive notes remain unchanged.
- Remaining code P0: inventory module/schema; TAKATAK integration event worker/schema; full `server.cjs` PostgreSQL bootstrap using `DATABASE_URL` and fail-closed production selection; end-to-end checkout/webhook/refund/kitchen/dispatch/provider journeys; safe data migration rehearsal; persistent backup/restore.
- Owner-side blockers: authenticated Coolify access, registrar/domain recovery, historical exposed-secret rotation verification, restaurant and provider acceptance. No production database, credentials, DNS, Coolify, provider, payment, customer message or deployment touched.
- PR #14 remains draft/unmerged. Project NOT LIVE / NOT complete. Do not send completion email before all production gates pass.

Production remains blocked. Older checkpoints below are historical.

---

## Current continuation — 2026-12-09 — Driver and customer PostgreSQL runtime slice

Active candidate: PR #14, branch `codex/postgres-migration-20261207`, draft and unmerged. Latest code head before this documentation checkpoint: `5403f59cfd4a3956db2cbedd7ae60c89141564d4`.

- Driver PostgreSQL runtime added in `server-drivers.cjs`: PostgreSQL pool query support and positional placeholder conversion; migrations applied centrally; OTP/PIN authentication; cryptographically generated OTP; atomic one-time OTP consumption; hashed 12-hour sessions; verification and logout/revocation; driver events and assignment lifecycle timestamps; shift-online state.
- Customer PostgreSQL persistence added in `server-customers.cjs`: account signup/login, hashed/revocable sessions, profile, address and favorite CRUD, order history, admin directory queries. PostgreSQL schema is centrally versioned. Password-reset token is no longer printed to application logs.
- Schema migrations are ordered v100 (core), v110 (driver tables/columns), v111 (unique driver session token hash), v120 (customer tables and `orders.customer_id`).
- Added real PostgreSQL integration coverage for driver OTP/PIN login, OTP replay prevention, hashed sessions, auth middleware and logout; customer signup, hashed sessions, address/favorite persistence and logout.
- Previous CI on code head `163c4fe371c21c94356dd51dfa0da56ad1ed0a88` failed because the migration array was malformed while adding v111/v120; general CI also reported the resulting schema parse error. The migration list was corrected and ordered on `6e3bcf76f60d4ab689192bb88c1235d9b8675afc`. A placeholder conversion typo in customer DAL was fixed on `5403f59cfd4a3956db2cbedd7ae60c89141564d4`.
- Exact-head CI/status for `5403f59cfd4a3956db2cbedd7ae60c89141564d4` is not reported by GitHub at this checkpoint (no workflow runs/status checks returned). Do NOT claim these latest module changes are green or verified in CI until exact-head checks complete.
- Google Drive connector remains `DISABLED_BY_ADMIN / NOT_AVAILABLE`; no Drive read/write is possible. Administrator must restore connector availability. GitHub notes are maintained; Drive notes are not updated.
- Remaining code P0: wire `server.cjs` to PostgreSQL `DATABASE_URL` and fail closed unless PostgreSQL is selected; convert payments/refunds/payment outbox, inventory, TAKATAK and every remaining operational query; complete end-to-end flows, safe migration rehearsal and persistent backup/restore.
- Owner-side production blockers: authenticated Coolify access; registrar/domain recovery; owner verification/rotation for historical exposed secrets; restaurant and payment/SMS/email/kitchen/driver/inventory/TAKATAK provider acceptance. No production DB, secret, DNS, Coolify, provider, payment, customer communication or deployment touched.
- PR #14 remains draft/unmerged and must not be merged as complete. Project remains NOT LIVE / NOT complete. Do not send the completion email until all production gates are actually passed.

Production remains blocked. Older checkpoints below are historical.

---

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
