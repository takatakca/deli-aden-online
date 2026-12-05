# Payment and refund notification recovery

Updated 2026-12-05. This change follows refund reconciliation PR #6 on main `84e4e66dbcebea7ce02daae2e8eeab09a8805584`. It does not enable live ordering, alter provider credentials, publish a deployment, or claim a real payment or SMS was received.

## What commits together

A verified Stripe payment updates the bound payment and order, writes its `order_events` audit entry, and writes one immutable `payment_events` record with per-channel `payment_event_deliveries`, in one database transaction. Refund reconciliation writes its newly observed refund receipts, order state and event in the same transaction. A database failure at any of those steps rolls everything local back and leaves the webhook retryable. Refund provider requests retain the durable intention and idempotency behavior from PR #6.

SQLite uses a synchronous immediate transaction. MySQL uses a pinned connection and locks the bound payment/order rows. No provider request occurs inside either transaction. Each source event has a stable identity. Duplicate webhook delivery creates neither another audit entry nor another notification intention. A conflicting identity aborts the transaction.

In the operational server, the webhook acknowledges after the transaction. A background worker checks persisted delivery intentions every five seconds and resumes after restart. Each channel has a separate receipt; failure of the merchant relay does not repeat a customer SMS. Failed safe operations back off from five seconds to one hour. The admin endpoint `GET /api/admin/payments/outbox` requires the existing admin authentication and shows counts, unresolved deliveries and historical succeeded payments without an event. It contains no customer contacts, provider credentials or raw payment events.

## What each receipt means

| Channel | Successful state | Meaning and recovery |
| --- | --- | --- |
| Realtime | `published` | The server emitted a current-state refresh with a stable `event_key`. A retry can emit it again. This does not prove a connected browser saw it; existing polling still reads durable order state. |
| TAKATAK merchant relay | `handed_off` | `integration_events` and `payment_merchant_handoffs` were committed together. A restart or lost handoff acknowledgement reuses that same integration event and provider idempotency key. It does not prove the remote merchant service accepted the event; its existing diagnostics track that next hop. |
| Customer/admin SMS | `accepted` | The provider returned a message SID which was persisted by the outbox. This proves provider acceptance, not handset delivery. Delivery confirmation and provider-side reconciliation remain operational acceptance work. |

SMS consent is read again at delivery time. An opted-out customer is `skipped`. A failure notification superseded by a later successful payment is also skipped. Missing integration/SMS configuration stays `blocked` and can resume when that configuration is supplied; the worker never fabricates credentials or marks configuration failure as delivery.

An SMS claim is durable before the provider call. A lost response, failed receipt write, or process death during the call can leave the result unknown. That channel enters `review`; the worker never automatically resends it. A five-minute expired SMS claim is likewise classified as unknown. A late receipt from the original claim may complete that exact claim. Review requires checking the actual provider record and recording an explicit reconciliation; do not delete its row, reset it to pending, or create a new message merely to clear the counter.

Safe channels use a five-minute lease and may retry after expiry. Realtime can repeat a status refresh. The merchant handoff is deduplicated transactionally before its existing provider queue, including a lost local acknowledgement. Refund merchant events contain the newly observed amount, separate from the cumulative refunded amount.

## Rollout, historical data and rollback

New tables are additive and created at operational startup. No historical order, refund or provider event is deleted, rewritten or automatically replayed. A payment accepted by an older version may have no durable notification record; its original sends are unknown. `historical_payments_without_event` exposes this gap for reconciliation rather than sending historical customers new messages.

Before switching a live receiver, preserve a database backup and stop old payment-webhook consumers from acknowledging new events. Verify the new application revision and its database tables before routing those events. Running the older implementation alongside the new one can let the older process mark an order paid without an outbox event. Before rollback, pause provider intake and workers, preserve every table/receipt, and reconcile any accepted event that crosses the version boundary. The older version cannot provide the new notification guarantee.

The existing commercial gate remains closed. This lot covers payment/refund events; order creation, general order-status emails, kitchen/driver/inventory processes, live receipt monitoring and the remote TAKATAK ingestion contract are separate work. A queued event, a container preview and a successful CI run are not live commercial acceptance.

## Verification

Synthetic HTTP tests use real Stripe signature verification and real isolated SQLite transactions. They cover a failed journal insert rolling back financial state, duplicate webhook delivery, restart from a database file before delivery, retries after callback failure, two independent workers, lost SMS response/receipt, refund reconciliation after an outbox write fails, consent and stale-failure guards, protected diagnostics and public payload privacy.

The existing CI MySQL 8.4 service also exercises actual transaction rollback, concurrent signed webhook delivery, worker claims, uncertain SMS recovery and durable merchant handoff. These tests only accept an explicit loopback test-database URL; they never connect to a customer database or send a real provider request. Exact-head build, TypeScript, lint, the full suite and packaged container checks must pass before merge. Actual deployment and provider receipts belong in the PR discussion after publication.
