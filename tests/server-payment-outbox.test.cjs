"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { mkdtempSync, rmSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const Database = require("better-sqlite3");
const express = require("express");
const Stripe = require("stripe");
const { randomUUID } = require("node:crypto");
const { mountPayments, webhookHandler } = require("../server-payments.cjs");
const { createPaymentOutbox, LEASE_MS } = require("../server-payment-outbox.cjs");
const { createPaymentEventHandlers } = require("../server-payment-handlers.cjs");
const { createTransaction, run } = require("../server-transaction.cjs");
const { provider } = require("./helpers/refund-provider.cjs");

const secret = "whsec_payment_outbox_synthetic_only";
process.env.STRIPE_WEBHOOK_SECRET = secret;
const signer = new Stripe("sk_test_payment_outbox_synthetic_only");
const pi = { id: "pi_refund_test", amount: 1500, amount_received: 1500, currency: "cad",
  latest_charge: "ch_refund_test", metadata: { order_id: "1" } };

async function fixture(t, { filename = ":memory:", handlers, worker = false, clock = { value: Date.now() } } = {}) {
  const db = new Database(filename);
  db.exec("CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY,total REAL,payment_status TEXT,stripe_payment_intent_id TEXT)");
  const fake = provider();
  const app = express();
  app.post("/webhook", express.raw({ type: "application/json" }), webhookHandler());
  app.use(express.json());
  const outbox = await mountPayments(app, { kind: "sqlite", sqliteDb: db, stripeClient: fake.client,
    now: () => clock.value, paymentEventHandlers: handlers, outboxWorker: worker,
    requireAdmin: (q, r, next) => q.header("X-Admin-Password") === "synthetic" ? next() : r.sendStatus(401),
    rateLimit: () => (_q, _r, next) => next(),
  });
  // Stop the timer before requests: worker=true exercises acknowledgement at
  // the durable commit boundary, then a fresh process/service drains the file.
  if (worker) await outbox.stop();
  db.exec("INSERT OR IGNORE INTO orders(id,total,payment_status,stripe_payment_intent_id) VALUES(1,15,'pending','pi_refund_test')");
  db.exec("INSERT OR IGNORE INTO payments(id,order_id,stripe_payment_intent_id,amount_cents,currency,status) VALUES(1,1,'pi_refund_test',1500,'cad','pending')");
  const server = app.listen(0, "127.0.0.1");
  await new Promise(resolve => server.once("listening", resolve));
  const base = "http://127.0.0.1:" + server.address().port;
  let closed = false;
  async function close() {
    if (closed) return;
    closed = true;
    await outbox.stop();
    await new Promise(resolve => { server.close(resolve); server.closeAllConnections(); });
    db.close();
  }
  t.after(close);
  const send = async (type = "payment_intent.succeeded", object = pi) => {
    const payload = JSON.stringify({ id: "evt_" + randomUUID(), type, data: { object } });
    return fetch(base + "/webhook", { method: "POST", headers: { "Content-Type": "application/json",
      "stripe-signature": signer.webhooks.generateTestHeaderString({ payload, secret }) }, body: payload });
  };
  return { db, outbox, fake, send, close, base, clock };
}

test("failure to journal a signed payment rolls back payment, order and history together", async t => {
  const emitted = [];
  const f = await fixture(t, { handlers: { realtime: async e => { emitted.push(e); return { state: "delivered" }; } } });
  f.db.exec("CREATE TRIGGER fail_outbox BEFORE INSERT ON payment_events BEGIN SELECT RAISE(FAIL,'synthetic disk error'); END");
  assert.equal((await f.send()).status, 500);
  assert.equal(f.db.prepare("SELECT payment_status FROM orders").get().payment_status, "pending");
  assert.equal(f.db.prepare("SELECT status FROM payments").get().status, "pending");
  assert.equal(f.db.prepare("SELECT COUNT(*) n FROM order_events").get().n, 0);
  assert.equal(f.db.prepare("SELECT COUNT(*) n FROM payment_events").get().n, 0);
  f.db.exec("DROP TRIGGER fail_outbox");
  assert.equal((await f.send()).status, 200);
  assert.equal((await f.send()).status, 200);
  assert.equal(emitted.length, 1);
  assert.equal(f.db.prepare("SELECT COUNT(*) n FROM order_events").get().n, 1);
  assert.equal((await fetch(f.base + "/api/admin/payments/outbox")).status, 401);
  const diag = await (await fetch(f.base + "/api/admin/payments/outbox", { headers: { "X-Admin-Password": "synthetic" } })).json();
  assert.ok(diag.counts.some(r => r.channel === "realtime" && r.state === "delivered" && r.count === 1));
  assert.ok(!JSON.stringify(diag).includes("pi_refund_test"));
});

test("paid state and pending event survive shutdown before delivery and resume from the same database", async t => {
  const folder = mkdtempSync(join(tmpdir(), "deli-outbox-"));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const filename = join(folder, "orders.sqlite");
  const clock = { value: Date.now() };
  const f = await fixture(t, { filename, worker: true, clock });
  assert.equal((await f.send()).status, 200);
  const saved = f.db.prepare("SELECT * FROM payment_events").get();
  assert.equal(f.db.prepare("SELECT state FROM payment_event_deliveries WHERE channel='realtime'").get().state, "pending");
  await f.close();
  const seen = [];
  const second = await fixture(t, { filename, clock, handlers: { realtime: async e => { seen.push(e); return { state: "delivered" }; } } });
  await second.outbox.flush();
  assert.equal(seen.length, 1);
  assert.equal(seen[0].key, saved.event_key);
  assert.equal(second.db.prepare("SELECT payment_status FROM orders").get().payment_status, "paid");
  assert.equal((await second.send()).status, 200);
  assert.equal(seen.length, 1);
  assert.equal(second.db.prepare("SELECT COUNT(*) n FROM order_events").get().n, 1);
  await second.close();
});

test("notification failure never loses the paid event or requires a second financial request", async t => {
  let calls = 0;
  const clock = { value: Date.now() };
  const keys = [];
  const f = await fixture(t, { clock, handlers: { realtime: async e => {
    keys.push(e.key);
    if (++calls === 1) throw new Error("synthetic disconnected consumer");
    return { state: "delivered" };
  } } });
  assert.equal((await f.send()).status, 200);
  assert.equal(f.db.prepare("SELECT payment_status FROM orders").get().payment_status, "paid");
  assert.equal(f.db.prepare("SELECT state FROM payment_event_deliveries WHERE channel='realtime'").get().state, "pending");
  clock.value += 6000;
  await f.outbox.flush();
  assert.equal(calls, 2);
  assert.equal(keys[0], keys[1]);
  assert.equal(f.db.prepare("SELECT COUNT(*) n FROM order_events").get().n, 1);
});

test("two independent SQLite workers reserve one SMS; an unknown response is never automatically resent", async t => {
  const folder = mkdtempSync(join(tmpdir(), "deli-outbox-workers-"));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const clock = { value: Date.now() };
  const f = await fixture(t, { filename: join(folder, "orders.sqlite"), clock, worker: true });
  await f.send();
  const secondDb = new Database(join(folder, "orders.sqlite"));
  t.after(() => { if (secondDb.open) secondDb.close(); });
  let sends = 0;
  let release;
  const waiting = new Promise(resolve => { release = resolve; });
  const handlers = { sms_customer: async () => { sends++; await waiting; throw new Error("provider accepted but response lost"); } };
  const a = createPaymentOutbox({ kind: "sqlite", sqliteDb: f.db, now: () => clock.value, paymentEventHandlers: handlers });
  const b = createPaymentOutbox({ kind: "sqlite", sqliteDb: secondDb, now: () => clock.value, paymentEventHandlers: handlers });
  const first = a.flush();
  while (!sends) await new Promise(resolve => setImmediate(resolve));
  await b.flush();
  assert.equal(sends, 1);
  release();
  await first;
  clock.value += LEASE_MS * 2;
  await b.flush();
  assert.equal(sends, 1);
  assert.equal(secondDb.prepare("SELECT state FROM payment_event_deliveries WHERE channel='sms_customer'").get().state, "review");
  await a.stop();
  await b.stop();
  secondDb.close();
  await f.close();
});

test("lost database acknowledgement after an SMS receipt leaves review rather than another provider POST", async t => {
  const clock = { value: Date.now() };
  const f = await fixture(t, { worker: true, clock });
  await f.send();
  let sends = 0;
  const handlers = { sms_customer: async () => { sends++; return { state: "delivered", receipt: "SM" + "1".repeat(32) }; } };
  const a = createPaymentOutbox({ kind: "sqlite", sqliteDb: f.db, now: () => clock.value, paymentEventHandlers: handlers });
  f.db.exec("CREATE TRIGGER lose_receipt BEFORE UPDATE ON payment_event_deliveries " +
    "WHEN NEW.channel='sms_customer' AND NEW.state='delivered' BEGIN SELECT RAISE(FAIL,'synthetic receipt storage failure'); END");
  await assert.rejects(a.flush(), /synthetic receipt storage failure/);
  assert.equal(sends, 1);
  f.db.exec("DROP TRIGGER lose_receipt");
  clock.value += LEASE_MS + 1;
  const restarted = createPaymentOutbox({ kind: "sqlite", sqliteDb: f.db, now: () => clock.value, paymentEventHandlers: handlers });
  await restarted.flush();
  assert.equal(sends, 1);
  assert.equal(f.db.prepare("SELECT state FROM payment_event_deliveries WHERE channel='sms_customer'").get().state, "review");
});

test("refund and its event roll back together after provider success, then reconcile without another refund", async t => {
  const f = await fixture(t);
  await f.send();
  f.db.exec("CREATE TRIGGER fail_refund_event BEFORE INSERT ON payment_events WHEN NEW.event_type='refund_created' " +
    "BEGIN SELECT RAISE(FAIL,'synthetic refund event failure'); END");
  const key = randomUUID();
  const refund = () => fetch(f.base + "/api/admin/orders/1/refund", { method: "POST", headers: {
    "Content-Type": "application/json", "X-Admin-Password": "synthetic", "Idempotency-Key": key,
  }, body: JSON.stringify({ amount: 5 }) });
  assert.equal((await refund()).status, 503);
  assert.equal(f.fake.state.effects, 1);
  assert.equal(f.db.prepare("SELECT COUNT(*) n FROM refunds").get().n, 0);
  assert.equal(f.db.prepare("SELECT payment_status FROM orders").get().payment_status, "paid");
  f.db.exec("DROP TRIGGER fail_refund_event");
  assert.equal((await refund()).status, 200);
  assert.equal(f.fake.state.effects, 1);
  assert.equal(f.db.prepare("SELECT COUNT(*) n FROM refunds").get().n, 1);
  const event = f.db.prepare("SELECT payload_json FROM payment_events WHERE event_type='refund_created'").get();
  assert.deepEqual(JSON.parse(event.payload_json), { refunded_cents: 500, amount_cents: 500, status: "partially_refunded" });
});

test("production handlers honor current consent/status, acknowledge providers and expose only public order fields", async () => {
  const row = { id: 1, order_number: "DA-SYNTHETIC", status: "new", payment_status: "paid", sms_opt_in: 0,
    customer_phone: "5145550100", customer_email: "synthetic@example.invalid", stripe_payment_intent_id: "pi_private" };
  const cfg = { enabled: true, configured: true };
  let smsCalls = 0;
  let readUnavailable = true;
  const emitted = [];
  const merchant = [];
  const handlers = createPaymentEventHandlers({ dbApi: { getOrderById: async () => {
    if (readUnavailable) throw new Error("synthetic preflight outage");
    return row;
  } }, rowToOrder: r => r,
    sms: { config: () => cfg, notifyCustomer: async () => { smsCalls++; return { ok: true, sid: "SM" + "2".repeat(32) }; },
      notifyAdmin: async () => { smsCalls++; return { ok: false, error: "synthetic lost response" }; } },
    realtime: { emitAdmin() {}, emitOrder: (...args) => emitted.push(args) },
    takatak: { enqueuePayment: async (...args) => { merchant.push(args); return { state: "handed_off", receipt: "integration_event:1" }; } },
  });
  const event = { key: "stable", orderId: 1, type: "payment_succeeded", payload: { amount_cents: 1500 }, occurredAtMs: 1 };
  assert.equal((await handlers.sms_customer(event)).state, "blocked");
  assert.equal(smsCalls, 0, "a failed read before provider submission is safe to retry");
  readUnavailable = false;
  assert.equal((await handlers.sms_customer(event)).reason, "not_opted_in");
  row.sms_opt_in = 1; cfg.configured = false;
  assert.equal((await handlers.sms_customer(event)).state, "blocked");
  assert.equal(smsCalls, 0);
  cfg.configured = true;
  assert.equal((await handlers.sms_customer(event)).receipt, "SM" + "2".repeat(32));
  assert.equal((await handlers.sms_admin({ ...event, type: "payment_failed" })).reason, "superseded_payment_failure");
  row.payment_status = "failed";
  assert.equal((await handlers.sms_admin({ ...event, type: "payment_failed" })).state, "review");
  row.payment_status = "refunded";
  await handlers.realtime(event);
  assert.equal(emitted[0][2].payment_status, "refunded");
  assert.ok(!JSON.stringify(emitted).includes("pi_private"));
  assert.ok(!JSON.stringify(emitted).includes("5145550100"));
  await handlers.merchant({ ...event, type: "refund_created", payload: { amount_cents: 250, refunded_cents: 1500 } });
  assert.equal(merchant[0][2].refund.amount, 2.5, "relay uses the new refund amount, not the cumulative total");
});

test("event identity collision aborts the surrounding transaction", async t => {
  const f = await fixture(t, { worker: true });
  const db = createTransaction({ kind: "sqlite", sqliteDb: f.db });
  await db(function* () { yield* f.outbox.enqueue({ source: "synthetic", orderId: 1, type: "payment_succeeded", payload: { amount_cents: 100 } }); }, true);
  await assert.rejects(db(function* () {
    yield run("UPDATE orders SET payment_status='paid' WHERE id=1");
    yield* f.outbox.enqueue({ source: "synthetic", orderId: 1, type: "payment_succeeded", payload: { amount_cents: 200 } });
  }, true), /identity conflict/);
  assert.equal(f.db.prepare("SELECT payment_status FROM orders").get().payment_status, "pending");
});
