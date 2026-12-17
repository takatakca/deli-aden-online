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

# DELIADEN.CA — Task queue

## Current continuation — 2026-12-09 — PostgreSQL production release

1. **DONE — General PR CI** run 48324774927 completed SUCCESS (install, export, lint, syntax/security regressions, build, packaging and native-container exercise).
2. **P0 — Production bootstrap**: wire `server.cjs` to PostgreSQL `DATABASE_URL`; fail closed unless PostgreSQL is selected; apply ordered migrations before module initialization; ensure every runtime query uses the PostgreSQL pool.
3. **P0 — Full E2E**: checkout/customer sessions; Stripe intent/webhook idempotency; refunds/outbox retry; inventory recipe deductions/restoration; kitchen/dispatch/driver sessions; TAKATAK merchant handoff. Exercise concurrency, retries and rollback against real PostgreSQL.
4. **P0 — Data safety**: rehearse non-destructive data migration; verify persistent Coolify PostgreSQL backups and perform a restore proof.
5. **P0 — Production acceptance**: restore authenticated Coolify and registrar/domain access; owner verifies historical exposed-secret rotation; restaurant/provider acceptance for payments, email/SMS, kitchen, drivers, inventory and TAKATAK.
6. **P1 — Release**: only after gates pass, review/merge PR #14, deploy exact reviewed SHA, verify DNS/TLS, revision/digest, durable persistence and an authorized real order. Keep PR #12 fail-closed guard until PostgreSQL production gates pass.

Current status: PostgreSQL integration passed 12/12 on code head 4e906480 and general PR CI 48324774927 passed. Critical blocker remains: server.cjs is still MySQL/SQLite only, not wired to DATABASE_URL or central migrations. Google Drive unavailable/admin-disabled. PR #14 remains draft/unmerged; project NOT LIVE.

---

## Current continuation — 2026-12-09 — PostgreSQL production release

1. **P0 — Verify exact-head CI** for `4e906480becf3abd9cc537b4db1df6775ca90ec2`: push and PR PostgreSQL integration plus general Deli Aden CI; ensure TAKATAK payment-handoff idempotency test passes.
2. **P0 — Production bootstrap**: wire `server.cjs` to PostgreSQL `DATABASE_URL`; fail closed unless PostgreSQL is selected; apply ordered migrations before module initialization; ensure every runtime query uses the PostgreSQL pool.
3. **P0 — Full E2E**: checkout/customer sessions; Stripe intent/webhook idempotency; refunds/outbox retry; inventory recipe deductions/restoration; kitchen/dispatch/driver sessions; TAKATAK merchant handoff. Exercise concurrency, retries and rollback against real PostgreSQL.
4. **P0 — Data safety**: rehearse non-destructive data migration; verify persistent Coolify PostgreSQL backups and perform a restore proof.
5. **P0 — Production acceptance**: restore authenticated Coolify and registrar/domain access; owner verifies historical exposed-secret rotation; restaurant/provider acceptance for payments, email/SMS, kitchen, drivers, inventory and TAKATAK.
6. **P1 — Release**: only after gates pass, review/merge PR #14, deploy exact reviewed SHA, verify DNS/TLS, revision/digest, durable persistence and an authorized real order. Keep PR #12 fail-closed guard until PostgreSQL production gates pass.

Current status: prior PostgreSQL suite passed 11/11; a new TAKATAK handoff test exposed a timestamp helper error, now fixed and awaiting exact-head CI. Google Drive remains administrator-disabled. PR #14 remains draft/unmerged; project NOT LIVE.

---

## Current continuation — 2026-12-09 — PostgreSQL production release

1. **P0 — Verify exact-head CI** for `0b71b3393b289ae7a0631efc0e050ae97e0bf481`: push and PR PostgreSQL integration plus general Deli Aden CI; confirm idempotent TAKATAK payment handoff test.
2. **P0 — Production bootstrap**: wire `server.cjs` to PostgreSQL `DATABASE_URL`; fail closed unless PostgreSQL is selected; apply ordered migrations before module initialization; ensure every runtime query uses the PostgreSQL pool.
3. **P0 — Full E2E**: checkout/customer sessions; Stripe intent/webhook idempotency; refunds/outbox retry; inventory recipe deductions/restoration; kitchen/dispatch/driver sessions; TAKATAK merchant handoff. Exercise concurrency, retries and rollback against real PostgreSQL.
4. **P0 — Data safety**: rehearse non-destructive data migration; verify persistent Coolify PostgreSQL backups and perform a restore proof.
5. **P0 — Production acceptance**: restore authenticated Coolify and registrar/domain access; owner verifies historical exposed-secret rotation; restaurant/provider acceptance for payments, email/SMS, kitchen, drivers, inventory and TAKATAK.
6. **P1 — Release**: only after gates pass, review/merge PR #14, deploy exact reviewed SHA, verify DNS/TLS, revision/digest, durable persistence and an authorized real order. Keep PR #12 fail-closed guard until PostgreSQL release gates pass.

Current status: PostgreSQL integration passed 11/11 on prior code head; latest exact-head CI is running. Google Drive remains administrator-disabled. PR #14 remains draft/unmerged; project NOT LIVE.

---

## Current continuation — 2026-12-09 — PostgreSQL production release

1. **P0 — Verify exact-head CI** for `3408e3a75a666080219be2cbf6f5aa6ef6c8882c`: push and PR PostgreSQL integration plus general Deli Aden CI. Fix every failure before merge.
2. **P0 — Production bootstrap**: wire `server.cjs` to PostgreSQL `DATABASE_URL`; fail closed unless PostgreSQL is selected; apply ordered migrations before module initialization; ensure all operational query paths use the PostgreSQL pool.
3. **P0 — Full E2E**: checkout and customer sessions; Stripe intent/webhook idempotency; refunds and outbox recovery; inventory recipe deductions/restoration; kitchen/dispatch/driver sessions; TAKATAK merchant handoff. Exercise concurrency, retries and rollback against real PostgreSQL.
4. **P0 — Data safety**: rehearse a non-destructive data migration; verify persistent Coolify PostgreSQL backups and perform a restore proof.
5. **P0 — Production acceptance**: restore authenticated Coolify and registrar/domain access; owner verifies historical exposed-secret rotation; restaurant/provider acceptance for payments, email/SMS, kitchen, drivers, inventory and TAKATAK.
6. **P1 — Release**: only after gates pass, review/merge PR #14, deploy exact reviewed SHA, verify DNS/TLS, revision/digest, persistence and an authorized real order. Keep PR #12 fail-closed guard until PostgreSQL production gates pass.

Current status: driver, customer, payment/refund/outbox, inventory and TAKATAK PostgreSQL slices committed; exact-head CI running. Google Drive remains administrator-disabled. PR #14 remains draft/unmerged; project NOT LIVE.

---

## Current continuation — 2026-12-09 — PostgreSQL production parity

1. **P0 — Verify current exact-head CI** for `f3aa04cb9c689b1fe4ef5afff5fe761d70adf2d2`: PostgreSQL and general CI for both push and PR events. Fix any failures before adding further code.
2. **P0 — Inventory**: add central PostgreSQL schema migration for suppliers, ingredients, inventory transactions, recipes, purchase orders/items, waste logs and order deduction/restoration columns; port runtime DAL and add real-PG stock/recipe/receiving/waste tests.
3. **P0 — TAKATAK integration**: migrate integration event and merchant handoff tables; port queue enqueue/claim/retry/diagnostics and worker; test without external provider calls.
4. **P0 — Runtime bootstrap**: wire `server.cjs` to PostgreSQL `DATABASE_URL`; run ordered migrations before modules mount; fail closed in production unless PostgreSQL is selected.
5. **P0 — E2E/data safety**: checkout, customer and driver sessions, Stripe webhook idempotency, refunds/outbox, inventory deductions, kitchen/dispatch, merchant handoff; safe migration rehearsal and persistent backup/restore proof.
6. **P0 — Production acceptance**: restore authenticated Coolify and registrar/domain access; owner verifies historical exposed-secret rotation; restaurant/provider acceptance for payment, email/SMS, kitchen, driver, inventory and TAKATAK.
7. **P1 — Release**: only after gates pass, review/merge PR #14, deploy exact reviewed SHA, verify DNS/TLS, revision/digest, durable persistence and an authorized real order. Keep PR #12 fail-closed guard until PostgreSQL production gates pass.

Current status: driver/customer/payment/refund/outbox PostgreSQL slices committed; exact-head CI in progress. Google Drive remains administrator-disabled. PR #14 stays draft/unmerged; project NOT LIVE.

---

## Current continuation — 2026-12-09 — PostgreSQL production parity

1. **P0 — Runtime bootstrap**: wire `server.cjs` to PostgreSQL pool using `DATABASE_URL`; refuse production startup without PostgreSQL; run ordered migrations before mounting modules. No production deployment until proven.
2. **P0 — Remaining modules**: port payments/refunds/payment outbox, inventory, TAKATAK and every remaining SQL path to PostgreSQL; ensure all module DDL is versioned in `server-postgres-schema.cjs`.
3. **P0 — End-to-end proof**: real PostgreSQL tests for checkout, customer/driver auth, Stripe webhook idempotency, refund/outbox delivery, inventory deductions, kitchen/dispatch and merchant handoff; verify transaction atomicity and concurrency.
4. **P0 — Data safety**: rehearse non-destructive data migration, then verify persistent Coolify PostgreSQL backup and restore.
5. **P0 — Production acceptance**: obtain authenticated Coolify and registrar/domain access; owner verifies historical exposed-secret rotation; restaurant/provider acceptance for payments, email/SMS, kitchen, drivers, inventory and TAKATAK.
6. **P1 — Release**: after all above, review/merge PR #14, deploy exact reviewed SHA, verify DNS/TLS, revision/digest, durable writes and a real authorized order journey. Keep PR #12 fail-closed guard until PostgreSQL release gates pass.

Current status: driver and customer runtime slices committed; exact-head CI not yet reported; Google Drive connector remains administrator-disabled. PR #14 stays draft/unmerged; NOT LIVE.

---

## Current continuation — 2026-12-05 21:57 America/Toronto — Taktak

1. **P0 — PostgreSQL production adapter/migration** ([issue #10](https://github.com/takatakca/deli-aden-online/issues/10)): convert all operational persistence paths from MySQL/SQLite to Coolify PostgreSQL; versioned migrations; concurrency/rollback/refund/outbox/session/OTP/inventory coverage; backup/restore and safe migration plan. No operational deployment until green.
2. **P0 — Domain recovery and native publication** ([issue #4](https://github.com/takatakca/deli-aden-online/issues/4)): owner/registrar must establish whether `deliaden.ca` is restorable; obtain authenticated access to the existing Coolify VPS2 app; preserve existing state; publish exact reviewed SHA only after PostgreSQL and restore gates pass.
3. **P0 — Live commercial acceptance** ([issue #3](https://github.com/takatakca/deli-aden-online/issues/3)): restaurant settings/menu/availability/recipe/stock; live Stripe checkout/refund/webhooks; SMTP delivery; consent-checked SMS; kitchen/driver/inventory; TAKATAK integration. Each external send or provider action requires Matt's per-item approval.
4. **P1 — Historical secret exposure** ([issue #2](https://github.com/takatakca/deli-aden-online/issues/2)): confirm provider-side rotation without reading/printing values; history purge only after verified rotation and Matt's explicit approval.
5. **Release proof:** exact main CI/artifact, native deployment identifier, `/revision.txt`, `/release-manifest.json`, DB readiness, persistent-volume backup/restore, public DNS/TLS and real owner-authorized end-to-end acceptance.

Completed and verified work must not be repeated: PRs #6–#9 are merged; latest main CI is 61/61. CI preview is not production.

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


Priority and evidence-driven queue, 2026-10-15.

1. DONE — Substantive ESLint errors and server syntax checks passed in previous CI. Added server-pricing regression tests and CI diagnostic compilation (commit pending; confirm new CI evidence). Missing real Supabase variables still fail the release gate.
2. P0 — Establish lockfile reproducibility; replace npm install in CI with npm ci only after committed package-lock consistency is verified.
3. P0 — Configure existing non-billable Supabase project GitHub Actions variables VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY, VITE_SUPABASE_PROJECT_ID; do not create a new billable project or commit keys.
4. P0 — Run production-like build and confirm packaged static shell, all server modules and database persistence exclusions.
5. P0 — Confirm MochaHost deployment secrets and Node runtime, then safely test staging deployment, /healthz, rollback and checksum.
6. P0 — End-to-end authorized tests: pricing and discounts, Stripe webhook signature, cash/offline checkout, protected admin, kitchen, driver, inventory, Twilio consent and public order tracking.
7. P1 — Review TAKATAK identity/entitlement contracts and strictly tenant-scoped integration; leave unverified outbound events disabled.
8. P1 — Review PR #1, merge only after gates pass, verify deployed commit SHA and rollback path.
9. P2 — Format code separately with Prettier in a scoped reviewable change, preserving code behavior.

Never mark complete without logs, release SHA or reproducible results.
