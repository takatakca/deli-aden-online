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

## Checkpoint — 2026-12-09 16:39 EST — general CI green; production startup still NOT PostgreSQL-backed

- PR #14 is open, draft and unmerged; verified head: a6fb5e4fad1295fbd52a5331ebc94113a8cb9a16.
- General PR CI run 48324774927 completed SUCCESS. All install/export/lint/security-syntax/build/package/native-container steps succeeded.
- PostgreSQL integration remains 12/12 on code head 4e906480becf3abd9cc537b4db1df6775ca90ec2 (push 48324755778; PR 48324774688).
- Inspected server.cjs SHA 3ecd4009f72afe0a4f1f950994e465216810e993. It still chooses MySQL via DB_HOST or SQLite fallback; it has no PostgreSQL pool, no ordered central migrations at startup, no PostgreSQL core dbApi, and passes no postgresPool to the customer/payment modules. The new server-postgres.cjs factory/migration runner is not integrated. Core order/settings/driver queries and route-specific SQL remain MySQL/SQLite. Therefore runtime is NOT PostgreSQL-backed and DATABASE_URL wiring is NOT done. Do not launch or enable production based on module CI alone.
- Next P0: implement PostgreSQL core dbApi and all route SQL with PostgreSQL placeholders/RETURNING/transaction semantics; run central ordered migrations before module initialization; pass postgresPool to all modules; add real-PostgreSQL route-level E2E for checkout, customer/driver, Stripe/webhook, refund/outbox, inventory, kitchen/dispatch and TAKATAK; prove safe data migration and persistent backup/restore.
- Google Drive connector remains unavailable/administrator-disabled; no Drive read/write could be performed this turn. The previous Drive journal checkpoint is historical and has not been updated.
- No merge, deployment, payment, DNS, Coolify/provider change, credential exposure, customer/provider message or completion email. PR #14 remains draft/unmerged; project NOT LIVE.

---

# DELIADEN.CA — Agent handoff

## Checkpoint — 2026-12-09 09:37 EST — PostgreSQL module CI

- Current PR #14 head: 15a08d5ebd6dcbe8a8b0bfa26f3e4d30ce3a6847; draft, open, unmerged.
- At the earlier module code head 4e906480, PostgreSQL integration passed 12/12 and general CI was pending. Current head run verification: PostgreSQL integration 48325170677 SUCCESS; general Deli Aden CI 48325164420 SUCCESS (Frozen build, security tests and native preview job).
- Module files currently contain PostgreSQL branches: server-customers.cjs, server-payments.cjs, server-refunds.cjs, server-sms.cjs, server-drivers.cjs, server-inventory.cjs, server-takatak.cjs. Central schema includes versions 100, 110, 111, 120, 130, 140, 150, 160, 170. Existing PG CI includes 12 integration scenarios as documented in the earlier checkpoint.
- CRITICAL remaining blocker: server.cjs SHA 3ecd4009 is unchanged and still selects MySQL when DB_HOST exists or better-sqlite3 otherwise. It does not create/use PostgreSQL pool, run central migrations or pass kind/postgres + pool to modules. Therefore app runtime is NOT PostgreSQL-backed, no production-readiness claim.
- Need integrate server-postgres.cjs + migration set into server.cjs startup, implement PostgreSQL dbApi methods with proper $n/RETURNING and atomic order checkout/consent/history semantics; ensure module initializers all receive postgresPool and dbApi. Run complete PG real-service route tests, checkout/webhook/refund/outbox/inventory/kitchen/dispatch/merchant workflows. Add backup/restore and non-destructive data migration rehearsal. Rerun CI on exact final PR head.
- Google Drive journal is at https://docs.google.com/document/d/1-2zDCuJSU22dGNhmpsg9StpQt8Rggf0z7DP0xqtSNcU/edit. Drive connector was accessible in this session; read its existing status. Latest update to be appended.
- No PR merge, Coolify deploy, domain/DNS or Stripe key action. No real customer/provider send, purchase or production database migration.
- PR #14 remains draft/unmerged; completion email must not be sent until runtime and all release gates verified.

Signed — Taktak

---


## Checkpoint — 2026-12-09 — PostgreSQL module conversion and test results

- Re-read `AGENTS.md`, `WORKLOG.md`, `docs/PROJECT_STATUS.md`, `docs/TASK_QUEUE.md` and this handoff. PR #14 remains open, draft, unmerged.
- Latest code head: `4e906480becf3abd9cc537b4db1df6775ca90ec2`.
- Drivers, customers, payments/coupons, outbox/refunds, inventory and TAKATAK have PostgreSQL runtime slices and central migrations v100, v110, v111, v120, v130, v140, v150, v160, v170.
- PostgreSQL integration passed **12/12** on both push run 48324755778 and PR run 48324774688. Tests cover core migration/idempotency, SMS log persistence, driver OTP/PIN/session/logout, customer signup/session/address/favorites, payment outbox acknowledgements, coupon CRUD, inventory stock adjustment/low stock, TAKATAK queue persistence and idempotent payment handoff, and transaction commit/rollback.
- General Deli Aden CI PR run 48324774927 is being rerun after earlier workflow concurrency cancellation; await final build/syntax/security/native-preview result.
- Google Drive connector remains `DISABLED_BY_ADMIN / NOT_AVAILABLE`; no Drive read/write route. Administrator must restore it. GitHub notes are current.
- Remaining: production bootstrap in `server.cjs` using `DATABASE_URL`, ordered migrations before module initialization and fail-closed PostgreSQL-only production; full real-PG checkout/webhook/idempotency/refund/outbox/inventory/kitchen/dispatch/merchant E2E; safe data migration rehearsal and persistent backup/restore proof.
- Production blockers: authenticated Coolify and registrar/domain access, owner verification of historical secret rotation, restaurant/provider acceptance. No production DB/credentials, DNS, provider, payments, customer communication or deployment touched.
- PR #14 remains draft/unmerged; project NOT LIVE. Do not send completion email until all release gates pass.

Signed — ChatGPT for Taktak

---

## Checkpoint — 2026-12-09 — PostgreSQL modules and TAKATAK idempotency

- Re-read `AGENTS.md`, `WORKLOG.md`, `docs/PROJECT_STATUS.md`, `docs/TASK_QUEUE.md` and this handoff. PR #14 remains open, draft, unmerged.
- Latest code head: `4e906480becf3abd9cc537b4db1df6775ca90ec2`.
- Driver, customer, payment/coupon, outbox/refund, inventory and TAKATAK modules have PostgreSQL code slices and central schema versions v100, v110, v111, v120, v130, v140, v150, v160, v170.
- PostgreSQL integration on prior head `7bf26089532a676fd28b783a3cfbef2c3456c8fd` passed 11/11 tests. Added a 12th test for TAKATAK payment handoff idempotency; its first run exposed undefined `now()` in handoff timestamp. Fixed to `new Date().toISOString()` on latest code head `4e906480becf3abd9cc537b4db1df6775ca90ec2`. Current CI must verify this test.
- Exact-head runs: push PostgreSQL 48324755778, push general CI 48324755804 running; PR event workflows not yet returned. Check all results before claiming success.
- Google Drive connector remains `DISABLED_BY_ADMIN / NOT_AVAILABLE`; no Drive read/write route. Administrator must restore it. GitHub notes are current.
- Remaining: production bootstrap in `server.cjs` using `DATABASE_URL`, ordered migrations before module initialization and fail-closed PostgreSQL-only production; full real-PG checkout/webhook/idempotency/refund/outbox/inventory/kitchen/dispatch/merchant E2E; safe data migration rehearsal and persistent backup/restore proof.
- Production blockers: authenticated Coolify and registrar/domain access, owner verification of historical secret rotation, restaurant/provider acceptance. No production DB/credentials, DNS, provider, payments, customer communication or deployment touched.
- PR #14 remains draft/unmerged; project NOT LIVE. Do not send completion email until all release gates pass.

Signed — ChatGPT for Taktak

---

## Checkpoint — 2026-12-09 — PostgreSQL operational modules and current CI

- Re-read `AGENTS.md`, `WORKLOG.md`, `docs/PROJECT_STATUS.md`, `docs/TASK_QUEUE.md` and this handoff. PR #14 remains open, draft, unmerged.
- Latest code head: `0b71b3393b289ae7a0631efc0e050ae97e0bf481`.
- Drivers, customers, payments/coupons, outbox/refunds, inventory and TAKATAK now have PostgreSQL code slices and ordered schema migrations v100, v110, v111, v120, v130, v140, v150, v160, v170.
- Driver tests cover OTP/PIN, atomic OTP replay prevention, hashed sessions, auth and logout. Customer tests cover signup, sessions, address/favorite. Outbox tests cover channel persistence/acknowledgement. Coupon CRUD, inventory stock adjustments/low stock and TAKATAK skipped queue are also covered.
- Prior exact code head `7bf26089532a676fd28b783a3cfbef2c3456c8fd`: PostgreSQL integration passed 11/11 tests on push and PR. New test on current head covers idempotent TAKATAK payment handoff under PostgreSQL advisory lock; current exact-head CI is still running.
- Current runs for `0b71b3393b289ae7a0631efc0e050ae97e0bf481`: push PostgreSQL 48324461088, push general CI 48324461150, PR PostgreSQL 48324475207, PR general CI 48324475156. Verify all four results before calling current head green.
- Google Drive connector remains `DISABLED_BY_ADMIN / NOT_AVAILABLE`; no Drive read/write route. Administrator must restore it. GitHub notes are updated.
- Remaining: production bootstrap in `server.cjs` using `DATABASE_URL`, migrations before module initialization and fail-closed PostgreSQL-only production; complete real-PG checkout/webhook/idempotency/refund/outbox/inventory/kitchen/dispatch/merchant E2E; safe data migration rehearsal and persistent backup/restore proof.
- Production blockers: authenticated Coolify and registrar/domain access, owner verification of historical secret rotation, restaurant/provider acceptance. No production DB/credentials, DNS, provider, payments, customer communication or deployment touched.
- PR #14 remains draft/unmerged; project NOT LIVE. Do not send completion email until all release gates pass.

Signed — ChatGPT for Taktak

---

## Checkpoint — 2026-12-09 — PostgreSQL operational module expansion

- Re-read `AGENTS.md`, `WORKLOG.md`, `docs/PROJECT_STATUS.md`, `docs/TASK_QUEUE.md` and this handoff. PR #14 remains open, draft, unmerged.
- Latest code head: `3408e3a75a666080219be2cbf6f5aa6ef6c8882c`.
- Driver: PostgreSQL auth/PIN/OTP, secure OTP generation and atomic single-use consumption, hashed sessions, verify/logout, driver events, assignments and shift.
- Customer: PostgreSQL signup/login, hashed revocable sessions, profile, addresses, favorites, order history and admin queries. Reset token no longer logged.
- Payments/refunds/outbox: PostgreSQL query helpers, transaction locks, coupon CRUD, central payments/refunds/coupons schema, refund request table and payment event delivery tables. `server-transaction.cjs` translates positional placeholders to native PostgreSQL parameters.
- Inventory: PostgreSQL query DAL, identity RETURNING ids, timestamp and date expressions, central schema for suppliers/ingredients/transactions/recipes/purchase orders/items/waste and order deduction/restoration timestamps.
- TAKATAK: PostgreSQL queue enqueue, transactional payment handoff (advisory lock and row lock), pending/retry reads, sent/failure updates, diagnostics, recent events and retry. Integration remains disabled in tests; no external calls.
- Central schema versions ordered 100, 110, 111, 120, 130, 140, 150, 160, 170. Real-PG tests cover driver, customer, payment outbox, coupon, inventory and TAKATAK queue flows.
- Exact-head CI on `3408e3a75a666080219be2cbf6f5aa6ef6c8882c`: push PostgreSQL 48323950426 and general CI 48323950064 running at checkpoint. Check PR-event workflows and final conclusions; do not claim green yet.
- Google Drive connector is `DISABLED_BY_ADMIN / NOT_AVAILABLE`; no read/write route. Administrator must restore it. GitHub notes are current.
- Remaining code: production bootstrap in `server.cjs` using `DATABASE_URL`, ordered migrations before module mounting and fail-closed PostgreSQL-only production; full real-PG E2E for checkout, webhooks/idempotency, refunds, inventory deductions, kitchen/dispatch and merchant handoff; safe data migration rehearsal and persistent backup/restore.
- Production blockers: authenticated Coolify and registrar/domain access, owner-controlled historical secret rotation verification, restaurant/provider acceptance. No production DB/credentials, DNS, provider, payments, customer messages or deployment touched.
- PR #14 remains draft/unmerged; project is NOT LIVE. Do not send completion email until all release gates pass.

Signed — ChatGPT for Taktak

---

## Checkpoint — 2026-12-09 — PostgreSQL drivers, customers, payments and outbox

- Re-read `AGENTS.md`, `WORKLOG.md`, `docs/PROJECT_STATUS.md`, `docs/TASK_QUEUE.md` and this handoff before work. PR #14 remains open, draft, unmerged.
- Latest code head: `f3aa04cb9c689b1fe4ef5afff5fe761d70adf2d2`.
- PostgreSQL driver runtime: auth/PIN/OTP, secure OTP generation, atomic single-use consumption, hashed sessions, verification/revocation, assignment/shift/event queries.
- PostgreSQL customer runtime: signup/login, session storage/revocation, profile/address/favorites/order-history/admin queries. Removed password-reset token value from console logs.
- PostgreSQL payment/refund path: `server-payments.cjs` DB helpers and coupon CRUD, `server-payment-outbox.cjs` central schema and PG row locks, `server-refunds.cjs` PG row locks and central refund request migration. `server-transaction.cjs` now translates positional `?` parameters to PostgreSQL `$n`.
- Central schema versions ordered: 100, 110, 111, 120, 130, 140, 150, 160. Real-PG tests cover driver, customer, outbox and coupon paths.
- Exact-head CI is running on `f3aa04cb9c689b1fe4ef5afff5fe761d70adf2d2`: push PostgreSQL 48323147946, push general 48323147966, PR PostgreSQL 48323173077, PR general 48323172959. Recheck; do not claim green until all complete. Earlier CI failure at `163c4fe` was caused by a malformed migration array, since corrected.
- Google Drive connector is `DISABLED_BY_ADMIN / NOT_AVAILABLE`; cannot read or update Drive. Administrator must restore connector. GitHub notes have been updated.
- Remaining: inventory schema/runtime, TAKATAK queue schema/runtime, production bootstrap in `server.cjs` with `DATABASE_URL` and fail-closed PG selection, full E2E (checkout, Stripe webhook/idempotency, refunds, inventory, kitchen, driver dispatch, merchant relay), data migration rehearsal, persistent backup/restore.
- Production remains blocked by authenticated Coolify/registrar access, owner verification of historical secret rotation, restaurant/provider acceptance. No production DB/credentials, DNS, provider, payment, customer message or deployment touched.
- PR #14 remains draft/unmerged. No completion email until genuinely LIVE and all release gates pass.

Signed — ChatGPT for Taktak

---

## Checkpoint — 2026-12-09 — Driver and customer PostgreSQL runtime slice

- Re-read `AGENTS.md`, `WORKLOG.md`, `docs/PROJECT_STATUS.md`, `docs/TASK_QUEUE.md` and this handoff before work. PR #14 is open, draft, unmerged.
- Latest code head: `5403f59cfd4a3956db2cbedd7ae60c89141564d4`. Documentation checkpoints are committed separately; fetch PR head before next code change.
- Driver module: PostgreSQL branch in `server-drivers.cjs`; positional placeholders correctly converted to native PostgreSQL parameters; schema init relies on central migrations; OTP generation uses crypto.randomInt; OTP is consumed atomically; PIN/OTP login creates hashed 12-hour sessions; auth validates persisted session; new logout revokes session; assignment and shift updates use PostgreSQL-compatible timestamps/queries.
- Customer module: `server-customers.cjs` has PostgreSQL query/insert DAL; inserts use RETURNING id; schema init relies on central migrations; signup/login, customer sessions, profile, addresses, favorites and order-history queries use PostgreSQL. Password-reset token logging was removed.
- Central schema versions now ordered 100, 110, 111, 120. Real-PG tests added for driver OTP/PIN/session/logout and customer signup/session/address/favorite flows.
- CI caveat: code SHA `163c4fe371c21c94356dd51dfa0da56ad1ed0a88` failed PostgreSQL integration because schema JS was malformed; general CI's only reported error was the corresponding parse error at `server-postgres-schema.cjs`. Migration list was repaired and ordered; customer placeholder regex was corrected. Exact-head CI for `5403f59cfd4a3956db2cbedd7ae60c89141564d4` has no workflow/status result reported yet. Recheck and fix any failures before claiming success.
- Google Drive rechecked: `DISABLED_BY_ADMIN / NOT_AVAILABLE`; no read/write route. Exact access requirement: administrator re-enables Google Drive connector. GitHub notes are updated; Drive notes remain unchanged.
- Remaining code: convert `server.cjs` bootstrap to `DATABASE_URL` and fail closed; migrate payments/refunds/outbox, inventory, TAKATAK and remaining operational modules; add real PostgreSQL E2E tests for checkout, webhook idempotency, refunds, workers, inventory, kitchen/dispatch and provider handoff; rehearse safe data migration; prove persistent backup/restore.
- Production blockers: authenticated Coolify and registrar/domain recovery; owner-controlled verification/rotation of historical exposed secrets; restaurant/provider acceptance and real production receipts. No production data/credentials, DNS, provider, payment, customer message or deployment touched.
- PR #14 remains draft/unmerged. Project NOT LIVE. Do not send completion email before all production release gates pass.

Signed — ChatGPT for Taktak

---

## Checkpoint — 2026-12-09 01:56 EST — PostgreSQL driver schema slice

- Re-read `AGENTS.md`, top of `WORKLOG.md`, `docs/PROJECT_STATUS.md`, `docs/TASK_QUEUE.md`, and this handoff before continuing. Active PR #14 remains draft/unmerged; exact head after this slice: `d5ac5fe9b2d0b8b133e82ddd8667e02e0cdc90f0`.
- Exact previous head `a932de744a4af6c22b475854e3c470a139af9ced`: PostgreSQL integration and general Deli Aden CI both SUCCESS on push and PR events (runs 48168520156, 48168520152, 48168526562, 48168526410).
- New code slice adds ordered PostgreSQL migration version 110 for `driver_users`, `driver_sessions`, `driver_events`, driver assignment lifecycle timestamps/status, and driver shift-online state. Real PostgreSQL integration assertions now check those tables/columns and migration idempotence. Schema-only increment; `server-drivers.cjs` still contains MySQL/SQLite SQL and is NOT runtime PostgreSQL-ready.
- New exact-head CI is running: push general 48247884717, push PostgreSQL 48247884730, PR general 48247887369, PR PostgreSQL 48247887359. No pass/fail conclusion yet.
- Security review: latest committed source slice does not add credentials or connection URIs; production connection remains environment variable `DATABASE_URL`. Do not put URI/user/password in repository notes.
- Google Drive rechecked via plugin discovery: connector status `DISABLED_BY_ADMIN / NOT_AVAILABLE`; no authorized Drive read or write route is available. Therefore Drive notes were NOT updated. Exact access blocker: administrator-disabled Google Drive connector; cannot enable/install it from this session.
- Remaining P0: port driver runtime SQL, then customers/payments/refunds/inventory/TAKATAK and every server query; wire `server.cjs` to PostgreSQL-only production selection; complete schema, real end-to-end flows, safe data migration, persistent backup/restore. PR #14 remains partial and must not be merged as complete.
- Other hard blockers remain owner-side: authenticated Coolify access and registrar/domain recovery (issue #4); restaurant/provider acceptance (issue #3); verification of historical public `.env` secret rotation and any history rewrite (issue #2). No production credentials, DB, DNS, provider, purchase, customer message, or deployment touched.
- Do not send completion email to takatak@muse.ai until production is genuinely LIVE and all release gates pass.
- Next: await exact-head CI; fix any failures; continue driver runtime port and add real PostgreSQL driver-session/OTP workflow tests before moving to the next module.

Signed — ChatGPT for Taktak

---

## Checkpoint — 2026-12-08 16:35 EST — Finalisation resume

- Main remains `a1062a0431fd315cd8b65de81e01d2a545ab46cf`; latest verified main push CI run `47735265680` SUCCESS. The later main run `47856990353` is CANCELLED, not a new passing release receipt.
- Active PostgreSQL migration PR #14 remains DRAFT and UNMERGED. Exact head `f5efcafda718eba6fb67bfbd316c425b31acd454`.
- Exact-head PostgreSQL integration CI: push `48000082687` SUCCESS and PR `48000088340` SUCCESS. Exact-head general Deli Aden CI: push `48000082745` SUCCESS and PR `48000088647` SUCCESS. These are passing checks for the current partial candidate, not proof of complete runtime PostgreSQL parity.
- Delivered source increments visible on PR #14: `pg` dependency/lockfile, PostgreSQL pool and ordered migration runner, transaction executor, initial core schema (nine table families), real PostgreSQL 16 integration tests for foundation/counter and SMS log persistence, plus PostgreSQL branches for SMS persistence. Existing MySQL/SQLite runtime paths remain.
- Still incomplete and release-blocking: `server.cjs` runtime selection/wiring to PostgreSQL `DATABASE_URL`; complete schema/migrations for every operational table; port every query in customers, payments, refunds, SMS, drivers, inventory and TAKATAK modules; remove legacy production MySQL/SQLite dialect paths; run full real PostgreSQL checkout, consent, idempotent webhooks, refund, outbox, sessions/OTP, workers, kitchen/dispatch and inventory coverage; prove non-destructive data migration, backup and restore. PR #14 explicitly says partial; do not merge as complete.
- PR #12 remains open as the temporary fail-closed guard against production LIVE ordering before PostgreSQL is ready. No operational production deployment.
- Existing hard owner blockers remain: issue #4 registrar/domain status and authenticated Coolify operator access; issue #3 restaurant settings and real Stripe/SMTP/SMS/kitchen/driver/inventory/TAKATAK acceptance; issue #2 historical public .env exposure rotation status and owner-approved history cleanup. Never reveal secret values, alter existing Stripe keys, buy/renew domain, change DNS or providers, or send customer/provider messages without Matt's item-specific approval.
- Competitor parity: Square Online Canada audit is in `docs/COMPETITOR_SQUARE_ONLINE.md`; customer reorder/favorites already existed and menu sharing was added/merged in PR #13. QR table ordering, POS sync, loyalty and social ordering remain absent/unverified and should not be faked.
- Google Drive connector lookup returned Google Drive as DISABLED_BY_ADMIN / NOT_AVAILABLE. No Drive project note could be read or updated during this turn. Earlier Drive journal link is retained in the historical checkpoint below; do not state that Drive was updated now. Need restore an authorized Drive route before dual-writing.
- No DNS, registrar, Coolify, production database, provider, secret or commercial setting changed. No purchase, subscription, payment, live customer order, outbound message or deployment performed.
- Completion email to takatak@muse.ai is intentionally NOT sent: user specified it as the completion signal, and the project is not complete or LIVE. Send only after all production gates and live receipts pass.
- Next sequence: finish PostgreSQL end-to-end conversion and restore proof on PR #14; review and merge only after complete CI; obtain owner/registrar and Coolify access; resolve secret exposure with owner-controlled procedure; perform per-item provider/restaurant acceptance; publish exact reviewed main SHA and verify revision/digest, database persistence, DNS/TLS and real customer journey. Then update Drive + GitHub notes and send the requested completion email.

Signed — ChatGPT for Taktak

---

# DELIADEN.CA — Agent handoff

## Checkpoint — 2026-12-08 00:29 EST — PostgreSQL foundation CI

- PR #14 current head at checkpoint: 390da07a591bd01ee5bb520940badfb83d7df8e8; remains draft and unmerged.
- PostgreSQL integration push 47911320879 and PR run 47911332073 both SUCCESS (job postgres). General Deli Aden push 47911320875 and PR run 47911332031 both SUCCESS. These runs validate the PostgreSQL foundation/test job, not full runtime module parity.
- pg 8.16.3 and package-lock are integrated. Pool/migration runner, native transaction executor, core nine-table schema and PostgreSQL test files exist.
- Important incomplete state: server.cjs still selects MySQL/SQLite and still uses MySQL/SQLite SQL dialect. New pool/schema are not wired into runtime. server-customers.cjs, server-payments.cjs, server-refunds.cjs, server-sms.cjs, server-drivers.cjs, server-inventory.cjs and server-takatak.cjs remain unported. Core schema does not yet cover all module tables. No full app workflow or backup/restore validation.
- Drive journal created and read back: https://docs.google.com/document/d/1-2zDCuJSU22dGNhmpsg9StpQt8Rggf0z7DP0xqtSNcU/edit
- No merge, deployment, DNS, Stripe or Coolify changes. No customer/provider send or purchase.
- Next: port every operational schema/query to PostgreSQL ($n, RETURNING, row locks, concurrency semantics); wire server.cjs to DATABASE_URL; real PG integration for all modules and checkout/refund/outbox; backup/restore and non-destructive migration tests; final CI. Do not claim complete or send completion email before these pass.

Signed — Taktak

---


## Checkpoint — 2026-12-06 — Square Online competitor and menu-sharing increment

- Verified main HEAD `bf4a70fb28b14498f25d7595c80b904234fa2133` and successful CI run 47653528391. PR #1 merged Nov 7; PR #11 merged; PR #12 still open and its exact-head CI 47661155258 succeeded. Supabase's October missing variables are not the active blocker.
- Direct Google Drive folder `DELIADEN.CA` inspected: currently shows only `Comptabilite` child folder. No product handoff found inside that direct folder. An older cross-project Drive document `TAKATAK_Codex_Sequential_Deployments_20261107.md` was also read; its DELI ADEN section records the historic Coolify VPS2 discovery, absent ADMIN_PASSWORD, missing persistent mount and earlier native checks. This is historical evidence, not a current LIVE receipt. GitHub handoff, issues and docs remain current operational notes. A generic Drive journal named `00 — JOURNAL — État en direct` belongs to other portfolio tasks, not an authoritative Deli Aden implementation note.
- Compared one direct competitor, **Square Online Canada**, against the repository; see `docs/COMPETITOR_SQUARE_ONLINE.md`. Existing reorder/favorites verified in `src/components/customer/panels.tsx`. Added menu-native visitor-initiated share with clipboard fallback in `src/routes/menu.tsx`. Does not send messages as an agent or integrate social/checkout providers. Exact-head CI on this change must be checked; no live deployment claim.
- Production blockers are unchanged: issue #10 PostgreSQL migration (MySQL/SQLite cannot be used for LIVE), issue #4 domain/registrar/Coolify authentication, issue #3 owner-controlled commerce acceptance, issue #2 historical secret exposure.
- External DNS/RDAP direct attempts from container on 2026-12-06 FAILED because the execution environment cannot resolve even `dns.google` or `rdap.ca.fury.ca`. Thus no new live domain/RDAP finding can be reported. Last **historical** documented issue #4: NXDOMAIN and `redemption period` / `pending delete` / `server hold`. Never construe this tool failure as proof of current domain status.
- No purchases, external customer/provider sends, DNS changes, credential changes, migrations, live checkout, production deployment or release proof in this session.
- Last code SHA: `7c82cd8b24f46434046fb76582adf199a31f9fe6`; follow-up docs commits recorded in history. Next: inspect exact-head CI, fix observed errors, then continue issue #10 in an independent migration branch with review and no live migration until owner-approved restore receipts.

---

## Current checkpoint — 2026-12-05 21:57 America/Toronto — Taktak / ChatGPT

This checkpoint supersedes the older publication-only continuation below.

### Source and CI state

- Current main: `ae0e47e9bdb2238161d9302b18b297e540d467dc` (PR #9 merged).
- PR #8 (native release artifact retention) and PR #9 (atomic order creation) are merged. Before this documentation update, no application PR remained open; this handoff is tracked in docs-only PR #11.
- Exact main CI [47589247456](https://github.com/takatakca/deli-aden-online/actions/runs/47589247456) succeeded: 61/61 tests, no skips; MySQL 8.4 service tests; build, TypeScript and lint (0 errors, 28 existing warnings); native preview container accepted 5 routes and 8 assets.
- Exact-head archive [artifact 15961188974](https://github.com/takatakca/deli-aden-online/actions/runs/47589247456/artifacts/15961188974) is retained. ZIP SHA256: `016dd1f89b240a3a6c9a2ec9933473f6ea0bfc3709e8a0a693c8712037f77030`.
- PR #9 also exercised an isolated SQLite synthetic pickup order DA-1001 through new → accepted → preparing → ready → completed. This was not a live customer order, provider transaction, kitchen acceptance or restaurant inventory proof. The run logged `recipe_missing`; recipe quantities and real stock still require restaurant validation.

### Hard architecture blocker — PostgreSQL

The repository does **not** currently meet Matt's permanent backend rule. At this main SHA, `server.cjs` selects MySQL/MariaDB when `DB_HOST` is set and otherwise falls back to SQLite; `package.json` contains `mysql2` and `better-sqlite3`, but no PostgreSQL `pg` driver. The transaction helper and operational modules explicitly branch between MySQL and SQLite. There is no PostgreSQL adapter/migration path verified in this repository.

Do not deploy the operational server against MySQL or SQLite as a substitute. Next engineering lot: add PostgreSQL as the sole production persistence target on the existing Coolify-managed PostgreSQL service, migrate every operational module/schema/transaction/worker path, preserve existing order/payment/refund/outbox semantics, add disposable PostgreSQL CI coverage, and document a safe data migration/backup/restore. Do not connect to MongoDB; it is prohibited. Do not assume an existing production database can be discarded or replaced.

### Publication, DNS and live acceptance

- Existing native target documented in [DEPLOYMENT.md](DEPLOYMENT.md): Deli Aden app on Coolify VPS2, repository `takatakca/deli-aden-online`, branch `main`, Dockerfile, port 3000, health path `/healthz`.
- The Coolify controller redirected to sign-in during the latest handoff; no authenticated operator session or deployment receipt was available. No deployment of `ae0e47e9...` to VPS2 is attested.
- The last recorded DNS/RDAP check in PR #9: A lookups for `deliaden.ca` and `www.deliaden.ca` returned NXDOMAIN; the .CA record was reported as `redemption period`, `pending delete`, and `server hold`. No DNS, registrar, purchase or renewal action was taken. Owner must contact the registrar immediately to determine whether restoration is still possible. Do not claim the domain was recovered.
- The app's default remains read-only preview. CI preview and a healthy container do not prove the operational DB, live checkout or commercial acceptance.
- Before live ordering: verify persistent PostgreSQL storage and offsite backup/restore; restaurant-owned address, hours, menu, availability, recipe quantities and inventory; actual Stripe checkout/refund/webhook reconciliation; SMTP delivery; SMS consent and provider acceptance; kitchen/driver workflow; and the TAKATAK tenant/identity/ingestion contract. No real customer transaction or external message has been performed by this checkpoint.

### Security and operating rules

- Drive's 2026-12-05 security journal reports the root `.env` absent and only `.env.example` present. The historical public commit of a 685-byte `.env` was previously documented in issue #2/M-15. Absence from current main does not prove exposed historical secrets were rotated or the Git history was purged. Do not read or reproduce secret values. Rotation and any history rewrite require the appropriate owner/provider action and a coordinated, verified procedure.
- No purchase or subscription. No external email/SMS/customer/provider send without Matt's explicit approval for that individual item. Email transport is SMTP only.
- Never delete, expire, rotate or renew an existing Stripe key. Never use MongoDB. Do not switch the project to test credentials or a test deployment to represent production.
- Keep notes before/during/after and sign them as Taktak. Preserve payment/refund/outbox rows and receipts during any future migration or rollback.

### Immediate sequence

1. PostgreSQL production adapter + schema/migration path + full module conversion + PostgreSQL CI/backup/restore evidence.
2. Reconcile the historical .env exposure without exposing values; confirm rotation status and owner-authorized history cleanup.
3. Owner/registrar resolution for the .CA domain and authenticated session to the existing Coolify application.
4. Deploy the exact reviewed main SHA to the existing app only after PostgreSQL and backup/restore are ready; verify full revision, source digest, database readiness and persistent storage.
5. Obtain restaurant/provider acceptance item by item; only then enable live ordering and verify a real authorized end-to-end customer journey.

Signed — Taktak

---

## Current checkpoint — 2026-12-05 — Taktak Codex native release evidence

PR #7 is merged in main `68b935a0b28f4c26185473b16a130b073fad81a6`. [CI 47574636154](https://github.com/takatakca/deli-aden-online/actions/runs/47574636154) passed all 59 tests, including actual MySQL 8.4, and the native container (5 routes, 8 assets). Source digest `2b0f068c9730170e630b78b0ac010a0bc7e28798dcfe948126a04955d8c86d91`. The final receipt is [PR #7 comment 7446369686](https://github.com/takatakca/deli-aden-online/pull/7#issuecomment-7446369686).

Publication investigation found no retained CI artifact and no active native deployment workflow; the historical MochaHost CD was skipped. Public DNS returned NXDOMAIN for apex/www at 22:06 UTC. Coolify authentication is still with the owner. No current live SHA, deployment or commercial acceptance is claimed.

The bounded continuation [claim 7446370155](https://github.com/takatakca/foodhubca/issues/105#issuecomment-7446370155) retains the application archive directly from the container already verified by CI, with its SHA256 checksums, manifest and HTTP receipt. The explicit release list excludes environment files, database state and dependencies. See [DEPLOYMENT.md](DEPLOYMENT.md) for the artifact, existing native target, exact-commit publication and mode-aware live checks. No host, secret, database or commercial setting changes.

Next: exact candidate CI with the artifact actually uploaded, coordination review/merge, then the resulting main artifact and authorized native publication after the operator handoff. No new synthetic tests are needed for this workflow-only change; the existing real container job is the verification gate.

## Historical implementation checkpoint — 2026-12-05 — Taktak Codex payment outbox

Continuation claim: [foodhubca #105, comment 7445933269](https://github.com/takatakca/foodhubca/issues/105#issuecomment-7445933269). PR #6 is merged at `84e4e66d`; main and open PRs were rechecked before work. Payment/refund state, audit history and per-channel delivery intentions now commit together. The operational worker resumes persisted events, separates realtime/merchant/SMS receipts, deduplicates merchant handoff and keeps uncertain SMS outcomes in review without an automatic second send. See [PAYMENT_OUTBOX.md](PAYMENT_OUTBOX.md) for semantics, rollout and historical reconciliation.

Local Node22 build/TypeScript and lint pass (0 errors, 28 existing warnings). The full suite has 50 passing tests and three MySQL suites skipped locally because MySQL/Docker is unavailable. The existing CI MySQL8.4 service must run all of them, together with the actual packaged container, on the final candidate. No real provider calls, live ordering activation or production publication occurred. The live application, persistent DB/restore, actual provider subscriptions/transactions, restaurant operations, general order-event messaging and TAKATAK identity/ingestion contract still require their own receipts.

Next: exact-head CI, coordination review, merge and receipt of the deployed revision; no commercial finalization claim from this implementation alone.

## Historical checkpoint — 2026-12-05 06:45 UTC — Taktak Codex remboursements — ChatGPT Work

This checkpoint updates only refunds on main `bfdd274847d51738d8fd704852aa6581fb47d87b`. The coordination claim is [foodhubca #105, comment 7433239718](https://github.com/takatakca/foodhubca/issues/105#issuecomment-7433239718). No other Deli PR or matching active claim was found before this work. No real refund, provider setting, database, DNS or commercial activation was performed.

`server-refunds.cjs` now retrieves every Stripe refund page before reconciling, validates payment/charge/currency/amount bindings, and records successful receipts transactionally. A malformed or unavailable later page leaves the ledger unchanged. SQLite transactions remain synchronous; MySQL pins one connection and locks the payment/order rows. Each administrator intention has a durable `refund_requests` row before the provider POST, a separate random idempotency key, fixed amount/reason, and a balance reservation. Replays recover by provider metadata or stored refund ID. Separate later partial refunds of the same amount retain different IDs. Unresolved attempts stop blind POST retries after 23 hours, before Stripe's API-v1 key-retention boundary.

The browser persists an uncertain intention in localStorage, explicitly offers its amount/reason after reopening, and uses Web Locks to serialize tabs. Tabs already waiting replay the completed intention; a later deliberate request can create another. Unavailable storage or Web Locks blocks submission. A later pre-submission error cannot erase uncertainty about an earlier response loss. An external Stripe refund still pending/requiring action also blocks a new intention before reservation or POST.

A successful refund is a historical receipt, not an irrevocable bank settlement. Signed `refund.created`, `refund.updated`, `refund.failed` and `charge.refunded` handling reads current provider status. If that contradicts a previously successful receipt, the order becomes `refund_review` and further refund POSTs are blocked. The review flag is deliberately persistent; neither a later snapshot nor a concurrent response silently clears it. Historical amounts are preserved for an explicit operational reconciliation. The admin badge reads “Remboursement à vérifier”. Before live activation, confirm the actual Stripe endpoint subscribes to the three refund events; no provider configuration was changed here.

Local Node22 checks: frozen install, build with TypeScript and lint (0 errors, 28 existing warnings) pass. The full suite passes 41 synthetic tests; one MySQL service suite is skipped locally because there is no local MySQL/Docker. Regressions cover pagination beyond 10 refunds, later-page rollback, response loss, database failure after provider success, application/browser restart, concurrent requests/tabs, equal partial amounts, external pending refunds, late provider failure and stale webhooks. CI now supplies a disposable MySQL8.4 service for actual cross-instance replay, locking and lost-response tests, in addition to the existing native container preview checks. Exact-head CI must pass before merge.

Next: [PR #6](https://github.com/takatakca/deli-aden-online/pull/6) review with coordination, exact-head MySQL/container CI, then merge only after that review and verify the resulting main revision. Deployment remains a read-only preview unless the separate launch gates are fulfilled. Current code fixes the former pagination/idempotence gap; it does not close the durable notification outbox, owner-approved settings/menu/availability, persistent DB and offsite restore, actual provider acceptance, messaging consent/delivery, kitchen/driver/inventory acceptance or TAKATAK scoped identity/entitlement/event-contract gates. No production receipt is claimed by these synthetic tests.

Provider references: [pagination](https://docs.stripe.com/api/refunds/list), [idempotency and key expiry](https://docs.stripe.com/api/idempotent_requests), [refund lifecycle and events](https://docs.stripe.com/refunds).

## Current checkpoint — 2026-11-07 — Codex — ChatGPT Work

This checkpoint supersedes older hosting/build assumptions below. PR #1 is being reconciled with main 6baa2a2 while preserving its three newer company-document commits. Actual discovered target: existing Coolify VPS2 Deli Aden app, branch main, port3000, previously restarting on missing ADMIN_PASSWORD, with no persistent mount. Both deliaden.ca and www.deliaden.ca currently fail DNS resolution from that server; no DNS change made.

The release now defaults to a **read-only preview** via server-launch.cjs / server-preview.cjs. It serves the existing SPA and menu, displays an explicit French preview notice, returns preview-ok (not database/live-order readiness), applies noindex and blocks all customer/admin/order/payment/contact/AI API operations. It never loads operational DB/provider modules. DELI_LIVE_ORDERING=true is a separate commercial gate; production additionally requires strong admin/JWT secrets and explicit persistent database configuration. No real credential or provider account was created or changed.

Node22 frozen install, full build/typecheck, lint (0 errors;28 existing warnings), 27 synthetic tests and packaged preview HTTP checks have been run locally. Tests cover server-owned prices/options, signed Stripe webhooks, bound amount/currency/order validation, retryable DB failures, repeated/out-of-order events, anonymous tracking privacy, admin denial, explicit SMS opt-out and a disposable SQLite backup/restore. These are isolated tests, not actual Stripe/Twilio acceptance. Full functional candidate 9bede82ed97bce94de0142a120867a84fe46e173 passed CI42380599466, including the actual Docker build and preview HTTP acceptance. The first container build revealed a localhost address-family mismatch; explicit Vite preview host127.0.0.1 corrected it without skipping prerendering. Final documentation checkpoint CI and native publication receipt are tracked in PR #1.

Source tracing confirms no application serverFn uses the generated Supabase middleware. All real SPA account/order calls target Express. The unused global middleware was detached; build uses no fake credentials, and the unused generated files/project remain untouched. CI now exercises the actual container preview. The old MochaHost workflow is gated off unless DELI_DEPLOY_TARGET=mochahost-approved after separate host review. This is a change of supported deployment mode, not a waiver of commercial launch tests.

Commercial launch remains blocked: genuine restaurant settings/menu/availability, strong owner-managed credentials, persistent DB mount+offsite/restore, payment creation/refund concurrency and reconciliation, real provider tests, SMS/email consent/delivery, kitchen/driver/inventory acceptance and TAKATAK scoped identity/entitlement/event contracts. Outbound TAKATAK stays disabled. Known remaining payment limits include incomplete paginated refund reconciliation and lack of a durable transactional event outbox; do not enable live payments based on these unit/integration tests alone.

Next: verify the final documentation checkpoint CI and main CI, then deploy only the preview and verify exact revision/source digest/assets. Native image/compose and original settings are retained privately; automatic deployment is disabled, explicit Dockerfile/source argument/health check configured. No environment value, DNS, database or provider change. Final deployment receipts belong in PR #1 and the signed deployment journal. Open follow-ups: #2 current/history environment review; #3 commercial launch; #4 DNS and CI-gated automation.

Signed: Codex — ChatGPT Work.


Updated: 2026-10-16 America/Toronto

## Update 2026-10-28 — diagnostic compilation and pricing tests
- Added `node --test tests/server-pricing.test.cjs` to CI: genuine catalogue prices, forged prices, required choices, combo premiums, unavailable products, stale overrides and limits.
- CI now attempts the actual `npm run build` (Vite + TypeScript) with explicitly fake compile-only Supabase values **only if** repository variables are absent. Its build artifacts are not production artifacts.
- The real GitHub variable check is still mandatory, now **after** compilation. Missing any of the three real variables MUST fail the overall job; the production `workflow_run` remains gated on success. The independent deploy workflow rebuilds with the approved real variables.
- Lockfile, MochaHost credentials, staging checkout, real payment and live deployment remain unverified. Do not merge or deploy just because the diagnostic build passes.

## Last completed task
Confirmed CI runs 38843754353 and 38843748257 PASS dependency install, catalogue export, lint and server syntax; both FAIL only at Validate browser configuration (Supabase vars missing). No build executed. Confirmed package-lock.json is absent on PR branch. Production deploy workflow remains conditional on success of main CI.

Fixed seven substantive ESLint errors identified in CI run 38843570100 (empty catch handling, const assignment, admin menu loop), commits a50ae116, e15bb59a, 9a1ff44d and 1c40cbda.

Diagnosed PR #1 CI failure: run 38843409163 succeeded at npm dependency install and menu export, then failed lint (2118 findings, mainly formatting). Updated eslint.config.js to remove Prettier's presentation-only rules from substantive ESLint checks.

## Current task
Create/commit reproducible npm lockfile against the actual dependency tree, configure repository variables for the approved existing Supabase project, and run a real build before production merge.

## Files modified in this session
- eslint.config.js (9cfe952)
- src/lib/cart-store.ts, src/lib/realtime.ts, src/routes/admin.board.tsx, src/routes/admin.menu.tsx
- docs/PROJECT_STATUS.md, docs/TASK_QUEUE.md, docs/AGENT_HANDOFF.md, docs/DEPLOYMENT.md, docs/DECISIONS.md (documentation commits following 9cfe952)

## Last pushed commit
1c40cbdad6f8208f0e6f8107621ecd41a403b0e1 is last verified application-code commit before this handoff update. Verify branch HEAD before continuing.

## Commands / checks executed
- GitHub repository metadata, PR #1 metadata, docs directory and workflow run inspection via GitHub connector.
- Fetched GitHub Actions jobs and logs from run 38843409163; lint failed with 2094 errors, 24 warnings.
- Pushed ESLint config change. Subsequent run 38843570100 reported seven actual errors and 28 warnings; four code files patched. Post-fix CI remains to be checked.

## Known errors and blockers
- Supabase GitHub Actions variables were empty at previously inspected run 38609926578: VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY, VITE_SUPABASE_PROJECT_ID.
- package-lock.json confirmed missing on migration branch. CI installs with npm install rather than npm ci; reproducibility not achieved. Native SQLite/Node 22 compatibility and runtime artifact installation not proven.
- Staging payments, Twilio consent, DB health and deployment rollback unverified.

## Deployment status
NOT VERIFIED. No successful production deploy has been confirmed during this session. PR #1 remains open; main remains the default branch.

## Required access, no secret contents
Repository GitHub Actions variables above, MochaHost SSH host/user/app-root/private-key/known-hosts secrets and access to authorized staging payment/messaging systems. Never print or commit secret values.

## Exact next action
Generate package-lock.json using npm install --package-lock-only --legacy-peer-deps with Node 22, commit it, switch CI to npm ci, then populate the three GitHub Actions variables from the approved pre-existing Supabase project and rerun CI. Next verify staged checkout and MochaHost runtime before production merge.

<!-- notes PR #12 (union append-only, 2026-12-16) -->
## Checkpoint — 2026-12-06 — CI and domain evidence reconciliation
- GitHub current main is `bf4a70fb28b14498f25d7595c80b904234fa2133` (PR #11 merged), NOT the October checkpoint. PR #1 was merged 2026-11-07, not open. Current main CI run [47653528391](https://github.com/takatakca/deli-aden-online/actions/runs/47653528391) succeeded; historical Supabase CI variable failure no longer blocks main.
- PR #12 exact-head CI [47615069006](https://github.com/takatakca/deli-aden-online/actions/runs/47615069006) failed in server regression tests: 62 passed, two failed because integration fixtures launched the legacy MySQL/SQLite server with `NODE_ENV=production` and were correctly refused by the PostgreSQL LIVE guard. Corrected only synthetic fixture env to `NODE_ENV=test` in `tests/server-orders-mysql.test.cjs` and `tests/server-orders.test.cjs`; retain the fail-closed production guard and dedicated production-startup tests. Post-fix exact-head CI must be verified; no claim of success yet.
- Domain evidence provenance: GitHub issue [#4](https://github.com/takatakca/deli-aden-online/issues/4) last updated 2026-12-06 03:01 UTC records public apex/www A lookups as NXDOMAIN and cites PR #9's RDAP receipt with statuses `redemption period`, `pending delete`, `server hold`. **These are the last documented observations, not independently reverified live in this session.** Current authoritative registry RDAP endpoint `https://rdap.ca.fury.ca/rdap/domain/deliaden.ca` and Google DNS HTTPS endpoint could not be retrieved in this session (web reader returned inaccessible; outbound container DNS failed). Current registrar restoration eligibility, deadlines and status remain unverified. CIRA documents that .CA redemption can be requested through the registrar during the redemption window; pending-delete may indicate release scheduling. Do not state restoration is possible without a current registrar response.
- NO domain purchase, renewal, registrar contact, external send, payment, provider action, secret or LIVE deployment was executed. Continue respecting Matt's per-item approval rule.
**Last completed:** updated isolated tests to stop exercising commercial production mode against legacy persistence. **In progress:** obtain green exact-head PR #12 CI. **Changed:** the two server-orders tests and this handoff, in addition to previous PR #12 changes. **Last code commit:** `72a4160a76d392b3176418aec9faeb626e352825`; check new docs HEAD before resuming. **Next action:** examine CI for the final PR #12 SHA, correct only verified code/test failures, keep PR draft and LIVE operations blocked until issue #10 PostgreSQL migration and authorized registrar/operator action.
## Current checkpoint — 2026-12-06 — LIVE PostgreSQL fail-closed guard
Main verified at `ae0e47e9bdb2238161d9302b18b297e540d467dc` before this branch; main CI run 47589247456 passed 61/61 with a native container and MySQL 8.4. Open PR #11 is a separate documentation-only coordination PR. This branch was created independently from main to avoid altering another agent's work. Google Drive search found folder DELIADEN.CA (only an accounting child folder visible), but no current operational handoff document under that folder; GitHub handoff remains authoritative.
**Last task completed:** added `server-live-database-gate.cjs`, integrated it before `server.cjs` loads in `server-launch.cjs` and at the top of `server.cjs` itself (direct-entry bypass closed including a direct launch without DELI_LIVE_ORDERING=true), added `tests/live-database-gate.test.cjs` with subprocess entrypoint checks, including the direct-server flag-absent path. Production `DELI_LIVE_ORDERING=true` fails closed rather than silently using MySQL/SQLite or trusting a configured `DATABASE_URL` before the PostgreSQL adapter exists. Non-operational preview and development behavior remain unchanged. This is a temporary blocker, not PostgreSQL implementation.
**Current task:** get exact-head CI evidence for the new PR, then implement issue #10 PostgreSQL driver, migrations and full transactional behavior on a separately reviewed increment.
**Files modified:** `server-live-database-gate.cjs`, `server-launch.cjs`, `server.cjs`, `tests/live-database-gate.test.cjs`, `WORKLOG.md`, `docs/AGENT_HANDOFF.md`.
**Last verified code SHA:** `b59c40a2c4076fde6acf6715dc8468d40355aad7` (pushed, CI not yet attested). Later docs commits: see branch HEAD in GitHub. No merge or production deployment performed.
**Checks:** read GitHub main, commits, PR #11, Actions run 47589247456, issue #10, server launch/transaction and package manifest, plus Google Drive DELIADEN.CA folder search. New branch CI pending. No live provider calls, external sends, purchases, payments, DNS changes, secret changes or host access. No claim of deployed LIVE revision.
**Known blockers:** PostgreSQL persistence is not implemented across orders, payments, refunds, sessions, SMS, drivers, inventory, outbox; no versioned PostgreSQL migrations or verified restore. Existing Coolify VPS2 authentication needs the owner; public deliaden.ca DNS reported registrar hold/NXDOMAIN in the last recorded investigation; no current live revision receipt. Live restaurant/provider acceptance and historical .env secret rotation remain outstanding.
**Required access:** existing Coolify app and its existing PostgreSQL service, backup/restore capability, registrar access, live providers subject to Matt's approval **per individual external send/action**. Do not request new billable services. No credentials in GitHub.
**Exact next action:** inspect the new PR's CI and fix failures, then incrementally implement/test PostgreSQL persistence without touching live data; preserve current fail-closed gate until the PostgreSQL acceptance criteria in issue #10 are met and Matt authorizes each external action. LIVE only, no staging deployment or simulated success claims.
