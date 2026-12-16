# DELIADEN.CA — Agent handoff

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
