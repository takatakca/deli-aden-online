"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const Database = require("better-sqlite3");
const mysql = require("mysql2/promise");
const { randomUUID } = require("node:crypto");

// No external request is sent. Only the durable local handoff is exercised.
process.env.TAKATAK_INTEGRATION_ENABLED = "true";
process.env.TAKATAK_API_BASE_URL = "http://127.0.0.1:9";
process.env.TAKATAK_API_KEY = "synthetic-local-only";
process.env.TAKATAK_MERCHANT_ID = "synthetic-merchant";
process.env.TAKATAK_WORKER_INTERVAL_MS = "600000";
const { createTakatak } = require("../server-takatak.cjs");
const { createPaymentOutbox } = require("../server-payment-outbox.cjs");
const { createTransaction } = require("../server-transaction.cjs");

async function exercise(t, dbApi) {
  const clock = { value: 1796500000000 };
  const relay = createTakatak({ dbApi });
  await relay.init();
  relay.stop();
  t.after(() => relay.stop());
  let lost = true;
  const deps = { kind: dbApi.kind, mysqlPool: dbApi._pool, sqliteDb: dbApi._db, now: () => clock.value,
    paymentEventHandlers: { merchant: async event => {
      const receipt = await relay.enqueuePayment(event, "merchant.payment.succeeded", {
        order: { order_number: "DA-SYNTHETIC", total: 15, customer_phone: "5145550100", customer_email: "synthetic@example.invalid" },
        payment: { amount: 15, status: "succeeded" },
      }, "DA-SYNTHETIC");
      if (lost) { lost = false; throw new Error("synthetic handoff acknowledgement lost"); }
      return receipt;
    } },
  };
  const outbox = createPaymentOutbox(deps);
  await outbox.init();
  const db = createTransaction(deps);
  await db(function* () {
    yield* outbox.enqueue({ source: "payment:synthetic", orderId: 1, type: "payment_succeeded", payload: { amount_cents: 1500 } });
  }, true);
  await outbox.flush();
  clock.value += 6000;
  const restarted = createPaymentOutbox(deps);
  await restarted.flush();
  let events, receipts, deliveries;
  if (dbApi.kind === "mysql") {
    [events] = await dbApi._pool.query("SELECT * FROM integration_events");
    [receipts] = await dbApi._pool.query("SELECT * FROM payment_merchant_handoffs");
    [deliveries] = await dbApi._pool.query("SELECT * FROM payment_event_deliveries WHERE channel='merchant'");
  } else {
    events = dbApi._db.prepare("SELECT * FROM integration_events").all();
    receipts = dbApi._db.prepare("SELECT * FROM payment_merchant_handoffs").all();
    deliveries = dbApi._db.prepare("SELECT * FROM payment_event_deliveries WHERE channel='merchant'").all();
  }
  assert.equal(events.length, 1);
  assert.equal(receipts.length, 1);
  assert.equal(deliveries[0].state, "handed_off");
  assert.equal(deliveries[0].receipt, "integration_event:" + events[0].id);
  assert.equal(events[0].status, "pending", "local queue handoff does not pretend the remote service received it");
  const payload = JSON.parse(events[0].payload_json);
  assert.equal(payload.occurred_at, new Date(1796500000000).toISOString());
  assert.ok(!events[0].payload_json.includes("5145550100"));
  assert.ok(!events[0].payload_json.includes("synthetic@example.invalid"));
}

test("SQLite handoff survives a lost acknowledgement without creating two provider jobs", async t => {
  const db = new Database(":memory:");
  t.after(() => db.close());
  await exercise(t, { kind: "sqlite", _db: db });
});

test("MySQL handoff commits its queue entry and source receipt atomically", { skip: !process.env.DELI_TEST_MYSQL_URL, timeout: 30000 }, async t => {
  const url = new URL(process.env.DELI_TEST_MYSQL_URL);
  assert.ok(["localhost", "127.0.0.1"].includes(url.hostname));
  assert.equal(url.pathname, "/deli_refund_test");
  const admin = await mysql.createConnection(url.toString());
  const database = "deli_handoff_test_" + randomUUID().replaceAll("-", "");
  await admin.query("CREATE DATABASE " + database);
  url.pathname = "/" + database;
  const pool = mysql.createPool({ uri: url.toString(), connectionLimit: 5 });
  t.after(async () => { await pool.end(); await admin.query("DROP DATABASE " + database); await admin.end(); });
  await exercise(t, { kind: "mysql", _pool: pool });
});
