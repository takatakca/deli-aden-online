# Deli Aden — Native publication and verification

## Current target and last verified state

Publish to the **existing Deli Aden application on Coolify VPS2**, using this repository's Dockerfile, port `3000` and health path `/healthz`. Its source is `takatakca/deli-aden-online`, branch `main`. The last native receipt says automatic deployments are disabled. There is no active native deployment caller in this repository's workflows; a successful CI run alone does not publish the application.

The last native deployment receipt is [PR #1, 7 November](https://github.com/takatakca/deli-aden-online/pull/1#issuecomment-6708289945): image revision `bfdd274847d51738d8fd704852aa6581fb47d87b`, read-only preview, accepted on the existing technical hostname. Its image and compose backup were retained privately. That receipt does not attest the current version. Obtain the actual application URL from its existing Coolify settings; the deployment and image identifiers in the old comment are not a hostname.

On 5 December at 22:05 UTC, main `68b935a0b28f4c26185473b16a130b073fad81a6` passed [CI 47574636154](https://github.com/takatakca/deli-aden-online/actions/runs/47574636154): 59 tests, no failures or skips, actual MySQL 8.4 and the native container. Source digest: `2b0f068c9730170e630b78b0ac010a0bc7e28798dcfe948126a04955d8c86d91`. This run predated artifact retention and has no downloadable release archive. The associated MochaHost workflow was skipped.

At 22:06 UTC, public DNS-over-HTTPS returned NXDOMAIN for both `deliaden.ca` and `www.deliaden.ca`. HTTP checks returned a network gateway 503, with no current origin health or revision receipt. Coolify operator authentication remains the current session's physical handoff. The durable payment/refund outbox is merged; deployment and commercial acceptance remain open.

## Retrieve the verified application archive

The CI now retains `deli-aden-native-<full SHA>` for 14 days **after** the existing tests, build and actual-container checks succeed. For publication, select a successful **push to main** run and its full `head_sha`. A PR run can use a temporary merge SHA; its artifact is review evidence, not the final main release.

| File | What it proves or contains |
| --- | --- |
| `deli-aden-<SHA>.tar.gz` | Application files from the container just exercised: `dist/`, `package.json`, `package-lock.json`, `menu-catalog.json`, `server.cjs` and the packaged `server-*.cjs` modules. |
| `deli-aden-<SHA>.manifest.json` | The container's `release-manifest.json`: exact revision, source digest and default mode. The same file is inside `dist/` in the archive. |
| `deli-aden-<SHA>.verification.json` | The successful container HTTP receipt with the revision, source digest and checked route/asset counts. |
| `deli-aden-<SHA>.sha256` | SHA256 checksums for the archive, manifest and verification receipt. |

The archive uses the existing release format and the file list assembled by `scripts/prepare-release.mjs`. It contains no environment file, database directory or `node_modules`. It is an application archive, not a saved Docker image or a database backup. A standalone recovery host still needs the frozen Node 22 runtime dependencies. Native Coolify publication continues to build the repository's Dockerfile.

Download all four files from the same run into one directory. Set `DEPLOY_SHA` to that run's complete 40-character SHA, then check:

```sh
sha256sum -c "deli-aden-${DEPLOY_SHA}.sha256"
tar -tzf "deli-aden-${DEPLOY_SHA}.tar.gz"
```

The manifest and verification receipt must both name that SHA and the same source digest; the receipt must have `passed: true`. Keep the receipt with the deployment record. These checks bind downloaded files to the retained CI result; they are not a receipt from the live host.

## Publish and verify the existing native application

1. Confirm the reviewed main SHA and its successful CI run. In the existing Deli Aden application, confirm the repository, Dockerfile, port and health path above. Preserve its current image, compose/settings and a restorable backup of any persistent database outside the release. Use the existing application and database; do not create a substitute target.
2. Pin the native build to that exact commit and pass its full SHA as the existing `SOURCE_COMMIT` build argument. Keep automatic deployment disabled until a CI-gated native integration has an actual tested receipt. The GitHub artifact upload does not create that integration or trigger a deployment.
3. Apply the payment/outbox rollout sequence in [PAYMENT_OUTBOX.md](PAYMENT_OUTBOX.md) if a live receiver is being replaced: stop old webhook consumers before routing accepted events through the new implementation, preserve all journals and reconcile historical gaps. An older consumer can acknowledge payment without recording the new notification intent.
4. After the native deployment finishes, read `/revision.txt` and `/release-manifest.json` on the actual configured URL and compare the full revision and source digest with the retained CI receipt. Verify the served routes and assets on that host. Record the native deployment identifier, UTC time, URL, observed mode and checks; do not infer them from a green Actions run.
5. Verify DNS, TLS and the same revision on the intended public domains. Complete live database/restore, provider, order, refund, messaging and restaurant acceptance with the actual production configuration before declaring the product finalized. The database/admin/provider credentials remain outside the archive.

The launcher's current default is preview; `DELI_LIVE_ORDERING=true` selects the operational server and its existing credential/persistence guards. This documentation change does not alter that configuration. Distinguish the observed health responses:

| Response | Meaning |
| --- | --- |
| `/healthz` = `preview-ok`; `/api/health` says `mode: preview`, `orderingEnabled: false` | The read-only server is running. It does not load the operational database or providers. |
| `/healthz` = `ok`; `/api/health` reports the operational server with `db.connected: true` | The application can reach its database. Payment settlement, provider delivery and kitchen acceptance still need their own receipts. |

`scripts/verify-preview.mjs` deliberately checks the preview contract. It cannot certify live ordering. Use the operational acceptance records for the requested production launch.

## Historical MochaHost workflow

`.github/workflows/deploy-mochahost.yml` and `README_MOCHAHOST.md` describe the historical host. Its deployment job requires `DELI_DEPLOY_TARGET=mochahost-approved` after a separate host/rollback review. Its old SSH and Supabase variable gates do not configure the current Coolify application. Leave this workflow gated while publishing on the existing native target.

On rollback, preserve every payment/refund/outbox table and receipt. Pause provider intake and workers before crossing the version boundary, and reconcile accepted events as described in [PAYMENT_OUTBOX.md](PAYMENT_OUTBOX.md). An older image does not implement the new notification guarantee. The November image backup is historical; verify the actual rollback image and database compatibility before using it.
