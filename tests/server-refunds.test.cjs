"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { mkdtempSync, rmSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const express = require("express");
const Database = require("better-sqlite3");
const Stripe = require("stripe");
const { mountPayments, webhookHandler } = require("../server-payments.cjs");

const signingSecret = "whsec_refund_regression_synthetic_only";
const signer = new Stripe("sk_test_refund_regression_synthetic_only");
process.env.STRIPE_WEBHOOK_SECRET = signingSecret;

const { provider } = require("./helpers/refund-provider.cjs");

async function appFor(t, fake = provider(), filename = ":memory:") {
  const db = new Database(filename);
  db.exec("CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY,total REAL,payment_status TEXT,stripe_payment_intent_id TEXT)");
  const app = express();
  app.post("/webhook", express.raw({ type: "application/json" }), webhookHandler());
  app.use(express.json());
  const emitted = [];
  await mountPayments(app, {
    kind: "sqlite", sqliteDb: db, stripeClient: fake.client,
    requireAdmin: (q, r, next) => q.header("X-Admin-Password") === "synthetic-admin" ? next() : r.sendStatus(401),
    rateLimit: () => (_q, _r, next) => next(),
    emitOrderById: async (...args) => emitted.push(args),
  });
  db.exec("INSERT OR IGNORE INTO orders(id,total,payment_status,stripe_payment_intent_id) VALUES(1,15,'paid','pi_refund_test')");
  db.exec("INSERT OR IGNORE INTO payments(id,order_id,stripe_payment_intent_id,stripe_charge_id,amount_cents,currency,status) VALUES(1,1,'pi_refund_test','ch_refund_test',1500,'cad','succeeded')");
  const server = app.listen(0, "127.0.0.1");
  await new Promise(resolve => server.once("listening", resolve));
  let closed = false;
  const close = async () => {
    if (closed) return;
    closed = true;
    await new Promise(resolve => { server.close(resolve); server.closeAllConnections(); });
    db.close();
  };
  t.after(close);
  const base = "http://127.0.0.1:" + server.address().port;
  const refund = async (key, amount = 5, reason = "synthetic reason", admin = true) => {
    const response = await fetch(base + "/api/admin/orders/1/refund", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": key, ...(admin ? { "X-Admin-Password": "synthetic-admin" } : {}) },
      body: JSON.stringify({ amount, reason }),
    });
    const text = await response.text();
    let body;
    try { body = JSON.parse(text); } catch { body = text; }
    return { status: response.status, body };
  };
  const webhook = async (object, type = "charge.refunded") => {
    const payload = JSON.stringify({ id: "evt_" + randomUUID(), type, data: { object } });
    return fetch(base + "/webhook", { method: "POST", headers: {
      "Content-Type": "application/json",
      "stripe-signature": signer.webhooks.generateTestHeaderString({ payload, secret: signingSecret }),
    }, body: payload });
  };
  const total = () => db.prepare("SELECT COALESCE(SUM(amount_cents),0) AS n FROM refunds").get().n;
  return { db, fake, refund, webhook, total, close, emitted };
}

function charge(data = [], hasMore = true) {
  return { id: "ch_refund_test", payment_intent: "pi_refund_test", amount: 1500, currency: "cad", refunds: { data, has_more: hasMore } };
}
function externalRefund(i, amount = 125) {
  return { id: "re_page_" + String(i).padStart(3, "0"), amount, currency: "cad", payment_intent: "pi_refund_test",
    charge: "ch_refund_test", status: "succeeded", metadata: {}, reason: null };
}

test("refund pagination includes older pages, validates before commit and safely replays signed delivery", async t => {
  const f = await appFor(t);
  const all = Array.from({ length: 12 }, (_, i) => externalRefund(i));
  let failSecond = true;
  f.fake.state.listOverride = params => {
    assert.equal(params.charge, "ch_refund_test");
    if (params.starting_after) {
      assert.equal(params.starting_after, all[9].id);
      if (failSecond) throw new Error("synthetic page two unavailable");
      return { data: all.slice(10), has_more: false };
    }
    return { data: all.slice(0, 10), has_more: true };
  };
  assert.equal((await f.webhook(charge(all.slice(0, 10)))).status, 500);
  assert.equal(f.total(), 0, "no partial ledger on pagination failure");
  failSecond = false;
  assert.equal((await f.webhook(charge(all.slice(0, 10)))).status, 200);
  assert.equal(f.total(), 1500);
  assert.equal(f.db.prepare("SELECT payment_status AS s FROM orders").get().s, "refunded");
  assert.equal((await f.webhook(charge(all.slice(0, 10)))).status, 200);
  assert.equal(f.db.prepare("SELECT COUNT(*) AS n FROM refunds").get().n, 12);
  assert.equal(f.emitted.length, 1);
  assert.equal(f.fake.state.posts.length, 0);
});

test("repeated pagination cursor and wrong later-page binding are retryable without partial writes", async t => {
  const f = await appFor(t);
  f.fake.state.listOverride = () => ({ data: [externalRefund(1)], has_more: true });
  assert.equal((await f.webhook(charge())).status, 500);
  assert.equal(f.fake.state.listCalls.length, 2);
  assert.equal(f.total(), 0);
  f.fake.state.listOverride = params => params.starting_after
    ? { data: [{ ...externalRefund(2), currency: "usd" }], has_more: false }
    : { data: [externalRefund(1)], has_more: true };
  assert.equal((await f.webhook(charge())).status, 500);
  assert.equal(f.total(), 0);
});

test("provider success with lost response reuses the durable attempt and Stripe key", async t => {
  const f = await appFor(t);
  const key = randomUUID();
  f.fake.state.loseResponse = true;
  assert.equal((await f.refund(key)).status, 503);
  assert.equal(f.fake.state.effects, 1);
  assert.equal(f.total(), 0);
  const retried = await f.refund(key);
  assert.equal(retried.status, 200);
  assert.equal(retried.body.refund_status, "succeeded");
  assert.equal(f.total(), 500);
  assert.equal(f.fake.state.effects, 1);
  assert.equal(new Set(f.fake.state.posts.map(p => p.options.idempotencyKey)).size, 1);
  assert.equal((await f.refund(key)).body.refund_id, retried.body.refund_id);
  assert.equal(f.fake.state.posts.length, 1, "current provider read repairs the receipt without another POST");
});

test("database failure after provider success rolls back local receipt and is repairable", async t => {
  const f = await appFor(t);
  const key = randomUUID();
  f.db.exec("CREATE TRIGGER fail_refund BEFORE INSERT ON refunds BEGIN SELECT RAISE(FAIL,'synthetic write failure'); END");
  assert.equal((await f.refund(key)).status, 503);
  assert.equal(f.fake.state.effects, 1);
  assert.equal(f.total(), 0);
  assert.equal(f.db.prepare("SELECT state FROM refund_requests").get().state, "reserved");
  f.db.exec("DROP TRIGGER fail_refund");
  assert.equal((await f.refund(key)).status, 200);
  assert.equal(f.fake.state.effects, 1);
  assert.equal(f.total(), 500);
});

test("completed attempt survives application restart and does not need provider idempotency retention", async t => {
  const dir = mkdtempSync(join(tmpdir(), "deli-refund-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const filename = join(dir, "orders.sqlite");
  const fake = provider();
  let f = await appFor(t, fake, filename);
  const key = randomUUID();
  const original = await f.refund(key);
  await f.close();
  fake.state.keys.clear(); // simulate expiry of provider-side keys
  f = await appFor(t, fake, filename);
  const replay = await f.refund(key);
  assert.equal(replay.status, 200);
  assert.equal(replay.body.refund_id, original.body.refund_id);
  assert.equal(fake.state.posts.length, 1);
  assert.equal(f.total(), 500);
});

test("concurrent same-attempt requests create one refund; different equal partials stay distinct", async t => {
  const f = await appFor(t);
  const key = randomUUID();
  const same = await Promise.all([f.refund(key), f.refund(key)]);
  assert.deepEqual(same.map(r => r.status), [200, 200]);
  assert.equal(same[0].body.refund_id, same[1].body.refund_id);
  assert.equal(f.fake.state.effects, 1);
  const second = await f.refund(randomUUID());
  assert.equal(second.status, 200);
  assert.notEqual(second.body.refund_id, same[0].body.refund_id);
  assert.equal(f.fake.state.effects, 2);
  assert.equal(f.total(), 1000);
});

test("reuse with different parameters is refused and concurrent reservations cannot exceed remaining funds", async t => {
  const f = await appFor(t);
  const key = randomUUID();
  assert.equal((await f.refund(key, 2)).status, 200);
  const changed = await f.refund(key, 3);
  assert.equal(changed.status, 409);
  assert.equal(changed.body.code, "REFUND_REQUEST_CONFLICT");
  const competing = await Promise.all([f.refund(randomUUID(), 10), f.refund(randomUUID(), 10)]);
  assert.deepEqual(competing.map(r => r.status).sort(), [200, 409]);
  assert.equal(f.fake.state.effects, 2);
  assert.equal(f.total(), 1200);
});

test("pending provider refund reserves money without claiming success and later uses retrieval only", async t => {
  const f = await appFor(t);
  const key = randomUUID();
  f.fake.state.nextStatus = "pending";
  const pending = await f.refund(key, 10);
  assert.equal(pending.status, 200);
  assert.equal(pending.body.refund_status, "pending");
  assert.equal(pending.body.status, "paid");
  assert.equal(f.total(), 0);
  assert.equal((await f.refund(randomUUID(), 10)).status, 409);
  f.fake.state.records[0].status = "succeeded";
  const settled = await f.refund(key, 10);
  assert.equal(settled.body.refund_status, "succeeded");
  assert.equal(f.total(), 1000);
  assert.equal(f.fake.state.posts.length, 1);
});

test("old ambiguous attempt reconciles by metadata and never blindly sends another POST", async t => {
  const f = await appFor(t);
  const key = randomUUID();
  f.fake.state.loseResponse = true;
  assert.equal((await f.refund(key)).status, 503);
  f.db.prepare("UPDATE refund_requests SET created_at_ms = ?").run(Date.now() - 25 * 60 * 60 * 1000);
  f.fake.state.keys.clear();
  const replay = await f.refund(key);
  assert.equal(replay.status, 200);
  assert.equal(f.fake.state.posts.length, 1);
  assert.equal(f.total(), 500);
  const missingKey = randomUUID();
  f.fake.state.failBeforeCreate = true;
  assert.equal((await f.refund(missingKey)).status, 503);
  f.db.prepare("UPDATE refund_requests SET created_at_ms = ? WHERE request_id = ?").run(Date.now() - 25 * 60 * 60 * 1000, missingKey);
  const blocked = await f.refund(missingKey);
  assert.equal(blocked.status, 409);
  assert.equal(blocked.body.code, "REFUND_RECONCILIATION_REQUIRED");
  assert.equal(f.fake.state.posts.length, 2);
  assert.equal(f.fake.state.effects, 1);
});

test("unauthenticated and malformed attempts never reach a financial POST", async t => {
  const f = await appFor(t);
  assert.equal((await f.refund(randomUUID(), 5, "", false)).status, 401);
  assert.equal((await f.refund("short", 5)).status, 400);
  assert.equal((await f.refund(randomUUID(), 0.001)).status, 400);
  assert.equal((await f.refund(randomUUID().toUpperCase(), 5)).status, 400);
  assert.equal(f.fake.state.posts.length, 0);
  assert.equal(f.db.prepare("SELECT COUNT(*) n FROM refund_requests").get().n, 0);
});

test("browser keeps an uncertain attempt across reload and permits a separate identical partial only after a receipt", async () => {
  const { prepareRefundAttempt, finishRefundAttempt } = await import("../src/lib/refund-attempt.ts");
  const data = new Map();
  const storage = { getItem: k => data.get(k) || null, setItem: (k, v) => data.set(k, v), removeItem: k => data.delete(k) };
  const first = prepareRefundAttempt(storage, 1, 5, "reason", randomUUID);
  const afterLostResponse = prepareRefundAttempt(storage, 1, 5, "reason", randomUUID);
  assert.equal(first.id, afterLostResponse.id);
  assert.throws(() => prepareRefundAttempt(storage, 1, 6, "reason", randomUUID), /reste à confirmer/);
  finishRefundAttempt(storage, 1, first.id);
  const deliberateSecond = prepareRefundAttempt(storage, 1, 5, "reason", randomUUID);
  assert.notEqual(deliberateSecond.id, first.id);
  assert.throws(() => prepareRefundAttempt({ ...storage, setItem() {}, getItem: () => null }, 2, 5, "", randomUUID), /Aucun nouveau remboursement envoyé/);
});

test("an external pending refund blocks a new intention before a provider POST or local reservation", async t => {
  const f = await appFor(t);
  f.fake.state.records.push({ ...externalRefund(50, 1000), status: "pending" });
  const result = await f.refund(randomUUID(), 5);
  assert.equal(result.status, 409);
  assert.equal(result.body.code, "REFUND_NOT_STARTED");
  assert.equal(f.fake.state.posts.length, 0);
  assert.equal(f.db.prepare("SELECT COUNT(*) n FROM refund_requests").get().n, 0);
});

test("late provider status changes require review; stale signed events cannot restore a success claim", async t => {
  const f = await appFor(t);
  const key = randomUUID();
  assert.equal((await f.refund(key, 5)).status, 200);
  const original = structuredClone(f.fake.state.records[0]);
  f.fake.state.records[0].status = "requires_action";
  assert.equal((await f.webhook(f.fake.state.records[0], "refund.updated")).status, 200);
  assert.equal(f.db.prepare("SELECT payment_status s FROM orders").get().s, "refund_review");
  assert.equal(f.db.prepare("SELECT state FROM refund_requests").get().state, "review");
  assert.equal((await f.webhook(charge([original], false))).status, 200);
  assert.equal(f.db.prepare("SELECT payment_status s FROM orders").get().s, "refund_review");
  f.fake.state.records[0].status = "failed";
  assert.equal((await f.webhook(f.fake.state.records[0], "refund.failed")).status, 200);
  const replay = await f.refund(key, 5);
  assert.equal(replay.status, 409);
  assert.equal(replay.body.code, "REFUND_RECONCILIATION_REQUIRED");
  assert.equal((await f.refund(randomUUID(), 5)).status, 409);
  assert.equal(f.fake.state.posts.length, 1);
  assert.equal(f.total(), 500, "historical receipt is preserved until reconciliation, never silently rewritten");
  f.fake.state.records[0].status = "succeeded";
  assert.equal((await f.webhook(original, "refund.updated")).status, 200);
  assert.equal(f.db.prepare("SELECT payment_status s FROM orders").get().s, "refund_review",
    "a later success snapshot cannot silently clear a persisted reconciliation requirement");
  assert.equal((await f.refund(randomUUID(), 5)).status, 409);
  assert.equal(f.fake.state.posts.length, 1);
});

function browserStorage(data) {
  return { getItem: k => data.get(k) || null, setItem: (k, v) => data.set(k, v), removeItem: k => data.delete(k) };
}
function browserLocks() {
  const tails = new Map();
  return { request(name, _options, work) {
    const result = (tails.get(name) || Promise.resolve()).then(work);
    tails.set(name, result.catch(() => {}));
    return result;
  } };
}

test("durable browser restart resumes an uncertain operation and concurrent tabs share their waiting intention", async () => {
  const { coordinateRefundAttempt } = await import("../src/lib/refund-attempt.ts");
  const data = new Map();
  const effects = new Map();
  let loseResponse = true;
  const send = async attempt => {
    effects.set(attempt.id, true);
    if (loseResponse) { loseResponse = false; throw new Error("response lost after processing"); }
    return { refund_status: "succeeded", id: attempt.id };
  };
  await assert.rejects(coordinateRefundAttempt(browserStorage(data), browserLocks(), 1, 5, "reason", send, randomUUID), /response lost/);
  await assert.rejects(coordinateRefundAttempt(browserStorage(data), browserLocks(), 1, 5, "reason", async () => {
    throw Object.assign(new Error("provider temporarily unavailable before this retry"), { code: "REFUND_NOT_STARTED" });
  }, randomUUID), /temporarily unavailable/);
  // New JS objects represent a closed and reopened browser, with persistent localStorage.
  const resumed = await coordinateRefundAttempt(browserStorage(data), browserLocks(), 1, 5, "reason", send, randomUUID);
  assert.equal(effects.size, 1);
  assert.ok(effects.has(resumed.id));

  const sharedLocks = browserLocks();
  const tab1 = coordinateRefundAttempt(browserStorage(data), sharedLocks, 1, 5, "reason", send, randomUUID);
  const tab2 = coordinateRefundAttempt(browserStorage(data), sharedLocks, 1, 5, "reason", send, randomUUID);
  const simultaneous = await Promise.all([tab1, tab2]);
  assert.equal(simultaneous[0].id, simultaneous[1].id);
  assert.equal(effects.size, 2, "one new intention across the waiting tabs");
  const deliberateNext = await coordinateRefundAttempt(browserStorage(data), sharedLocks, 1, 5, "reason", send, randomUUID);
  assert.notEqual(deliberateNext.id, simultaneous[0].id);
  assert.equal(effects.size, 3, "a later intentional equal partial remains possible");
  await assert.rejects(coordinateRefundAttempt(browserStorage(data), undefined, 2, 5, "", send, randomUUID), /Aucun remboursement envoyé/);
  assert.equal(effects.size, 3, "no Web Locks means no financial request");
});

