# Work log

- 2026-12-08 | ChatGPT — Taktak | codex/postgres-migration-20261207 → PR #14 | security review | Inspected docs/PROJECT_STATUS.md on main and active PostgreSQL branch; neither contains a PostgreSQL connection URI or embedded credentials. Also checked WORKLOG.md, docs/AGENT_HANDOFF.md, docs/TASK_QUEUE.md and docs/COMPETITOR_SQUARE_ONLINE.md; no postgres URI found. Status documentation must refer only to the environment variable name DATABASE_URL; never record connection strings, usernames or passwords. No URI was present in the current status file to remove. Runtime migration and production acceptance remain incomplete; continue only with sanitized documentation and no secret exposure.

- 2026-12-08 16:35 EST | ChatGPT — Taktak | codex/postgres-migration-20261207 → PR #14 | partial; exact-head CI green; NOT LIVE | Verified PR #14 head f5efcafda718eba6fb67bfbd316c425b31acd454; PostgreSQL integration push 48000082687 and PR 48000088340 SUCCESS; general Deli Aden CI push 48000082745 and PR 48000088647 SUCCESS. Main push run 47735265680 SUCCESS. PostgreSQL pool/migration/transaction foundation, nine-table base schema and SMS PostgreSQL persistence exist, but server.cjs still not wired and remaining operational modules/schema, full PostgreSQL end-to-end suite and backup/restore remain incomplete. PR #14 remains draft/unmerged; PR #12 fail-closed LIVE guard remains open. Google Drive connector is disabled by admin (not available), so no Drive read/write performed this turn. No Coolify/DNS/registrar/provider/secret/database changes, purchase, customer send, payment or deployment. Competitor: Square Online Canada already audited; visitor-initiated menu sharing merged in PR #13. Next: complete PostgreSQL conversion and proof, then owner-only domain/Coolify/security/provider/restaurant acceptance; do not declare 100% or send completion email until verified.

- 2026-12-08 | Taktak | codex/postgres-migration-20261207 → PR #14 | partial | Prior head d174eef5 CI 47994812668/47994812672 green; SMS PostgreSQL persistence branch added 19a67829 and real log test added; runtime still not wired | Next: verify CI, migrate remaining modules and runtime; no merge/deploy/send

- 2026-12-08 00:29 EST | Taktak — ChatGPT | codex/postgres-migration-20261207 → PR #14 | partial; CI foundation green; Drive checkpoint written | Verified PR head 390da07a; PostgreSQL integration push 47911320879 and PR 47911332073 SUCCESS; general push 47911320875 and PR 47911332031 SUCCESS. Drive journal created and read back. Runtime server.cjs and seven modules still MySQL/SQLite; only nine core tables migrated; no production changes | Next: migrate all operational schemas/modules, wire PostgreSQL runtime, run full app tests and backup/restore, update CI; PR remains draft and unmerged

- 2026-12-07 21:58 EST | Taktak | codex/postgres-migration-20261207 → PR #14 | partial | Previous head 33b72540 PostgreSQL and general CI green; core nine-table schema and concurrent counter test committed | Next: verify new CI, port operational schemas and runtime queries; no merge or production changes

- 2026-12-07 15:25 EST | Taktak — ChatGPT | codex/postgres-migration-20261207 → PR #14 | partial | pg 8.16.3 and lockfile verified; workflow 47885048747 green; added pool, migration runner and real PostgreSQL 16 CI tests | Next: verify integration CI, port actual schemas and all runtime modules; no production changes

- 2026-12-07 12:25 EST | Taktak — ChatGPT | codex/postgres-migration-20261207 → PR #14 | partial | Local npm DNS EAI_AGAIN; branch-only lockfile workflow committed at 77a364e1; no successful run observed yet | Next: verify generated pg lockfile and then migrate schemas/modules and real PostgreSQL CI; no production changes

- 2026-12-07 | Taktak — ChatGPT | codex/postgres-migration-20261207 | partial | Native PostgreSQL transaction executor and mocked commit/rollback tests committed; no runtime wiring or production changes | Next: pg dependency and lockfile, schema and all operational modules, real PostgreSQL CI; do not merge as complete

- 2026-12-06 | ChatGPT — TAKATAK | codex/deli-menu-share-20261206 → new PR | code pushed; exact-head CI pending | Verified main CI green and PR #12 green; added visitor-initiated native menu sharing with clipboard fallback, compared Square Online and documented gaps | Next: verify lint/build/container CI; keep PostgreSQL and Coolify LIVE/registrar/provider acceptance as hard blockers; no paid action or external send

- 2026-12-05 | Taktak — ChatGPT | codex/deli-aden-live-handoff-20261205 → PR #11 | active; docs handoff CI pending | Reconciled main after PR #8/#9; exact main CI 47589247456 passed 61/61 and its release archive is retained. Rechecked production, DNS and commercial blockers; discovered the current persistence layer is MySQL/SQLite, not the required Coolify PostgreSQL | Next: implement and verify PostgreSQL production support before any deployment; then complete authorized Coolify, DNS, provider and restaurant acceptance. No deployment, external message, payment or provider change

- 2026-12-05 | Codex — Taktak | codex/atomic-order-creation-20261205 | code complete, production blocked | Commit checkout, consent and history atomically in SQLite and MySQL. Regression checks cover rollback and parallel receipts | Verify branch and main CI. Public apex and www returned NXDOMAIN. Existing Coolify target requires sign-in

- 2026-12-05 | Taktak Codex Deli publication @ Work | codex/retain-native-release-evidence-20261205 → PR on same branch | code complete; actual CI artifact receipt tracked in PR | Preserve the verified native application archive with SHA256, manifest and exact revision; clarify the existing Coolify publication path | Next: coordination review/merge, then exact main artifact and native operator handoff; no host, secret, database or commercial setting changed

- 2026-12-05 | Taktak Codex Deli outbox @ Work | codex/durable-payment-outbox-20261205 → PR #7 | done; merged as 68b935a0, main CI 47574636154 passed 59/59 tests without skips | Commit payment/refund state and notification intent atomically; durable per-channel recovery, deduplicated merchant handoff, no blind SMS retries | Next: exact native publication and live acceptance; main CI passes but no current live SHA is attested

- 2026-12-05 | Taktak Codex remboursements @ Work | codex/refund-reconciliation-20261205 → PR #6 | PR #6; CI/review pending | Paginated reconciliation, durable refund attempts, browser restart/tab coordination and persistent late-status review; Node22 build/lint and 41 local tests pass | Next: final-head MySQL/container CI and coordination review before merge; commercial gate remains closed

- 2026-11-07 | Codex — ChatGPT Work | codex/native-healthcheck-20261107 | code complete; CI/native verification pending | Repair native Coolify healthcheck: image built successfully but platform curl/wget probe failed because runtime tools are absent | Next: add curl, prove the platform probe in container CI, merge and verify pinned native preview; commercial gates stay closed

- 2026-11-07 | Codex — ChatGPT Work | codex/direct-github-takatak-migration → PR #1 | done (source; release receipt in PR #1) | Reconciled main; frozen Node22 build/typecheck/lint,27 regressions and actual Docker preview pass CI42380599466; fixed prerender loopback | Next: require final checkpoint/main CI, native preview verification and signed PR #1 receipt; keep #2/#3/#4 open

- 2026-10-28 | ChatGPT | codex/direct-github-takatak-migration → PR #1 | code pushed; CI pending | Added security regression tests for server-owned prices/options and moved CI compile/typecheck before the real Supabase release gate using CI-only placeholders | Next: review Actions for this SHA; add genuine approved Supabase variables, create verified lockfile, stage checkout and MochaHost deployment before merge

- 2026-10-15 | ChatGPT | codex/direct-github-takatak-migration → PR #1 | CI improvement pushed; deployment blocked | Confirmed run 38609926578 failed at browser env validation (all three Supabase variables absent); reordered CI to execute lint and server syntax checks before required browser configuration gate | Next: review new CI results, configure existing Supabase project variables and MochaHost secrets, validate build and payments in staging before merge

- 2026-10-14 | ChatGPT | codex/direct-github-takatak-migration → PR #1 | code pushed; CI/deploy blocked | Server-priced checkout with verified options, strict Stripe webhook signatures, catalogue included in releases, privacy-limited public tracking and private order tokens for online/offline checkout | Next: supply Supabase variables and MochaHost secrets, validate Node 22 build, staging payments/ordering, then merge and verify live revision

- 2026-10-14 | ChatGPT | codex/direct-github-takatak-migration → PR #1 | code complete; validation pending | Hardened corrupted cart recovery and delegated Express errors after headers sent; strengthened GitHub artifact SHA-256 and app-root protection | Next: confirm CI variables, runtime dependencies, mobile cart, build, rollback and production gates with Codex

- 2026-10-14 | ChatGPT | codex/direct-github-takatak-migration → PR #1 | code complete, untested | Added DB-backed /healthz, static SPA shell normalization, checksum verification, dedicated path/runtime guards, trusted-proxy rate limiting, menu/cart fixes, and removal of Lovable MCP manifest | Codex: configure variables, generate lockfile, verify build and checkout in staging, then review release gates

- 2026-10-14 | ChatGPT | codex/direct-github-takatak-migration → PR #1 | code complete; tests deferred | Fixed Express 5 SPA fallback order, included all server modules in release, strengthened server rollback and CI-only production trigger | Codex: run build/integration tests and validate SSH/production gates


- 2026-10-10 | Codex | codex/direct-github-takatak-migration → PR #1 | blocked: CI needs GitHub Actions repository variables and MochaHost deployment secrets | Removed Lovable-specific build/runtime integration and added direct GitHub CI/deployment path | Add the required repository variables/secrets, rerun CI, then merge/deploy

Newest first, one line per piece of work. Rule: `AGENTS.md` › Work log rule.
Format: `YYYY-MM-DD | agent | branch → PR | status | what | next step`

- 2026-10-08 | claude (owner setup) | default branch | done | Added the work log rule, this log and the stop reminder | every agent follows AGENTS.md › Work log rule
