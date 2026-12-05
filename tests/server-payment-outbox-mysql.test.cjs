"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const mysql = require("mysql2/promise");
const express = require("express");
const Stripe = require("stripe");
const { mountPayments, webhookHandler } = require("../server-payments.cjs");
const { createPaymentOutbox, LEASE_MS } = require("../server-payment-outbox.cjs");

test("MySQL payment outbox atomicity and worker claims (disposable service, synthetic providers)", {
  skip: !process.env.DELI_TEST_MYSQL_URL,
  timeout: 30000,
}, async t => {
  const url = new URL(process.env.DELI_TEST_MYSQL_URL);
  assert.ok(["localhost", "127.0.0.1"].includes(url.hostname));
  assert.equal(url.pathname, "/deli_refund_test");
  const admin = await mysql.createConnection(url.toString());
  const database = "deli_outbox_test_" + randomUUID().replaceAll("-", "");
  await admin.query("CREATE DATABASE " + database);
  url.pathname = "/" + database;
  const pool = mysql.createPool({ uri: url.toString(), connectionLimit: 8 });
  t.after(async () => { await pool.end(); await admin.query("DROP DATABASE " + database); await admin.end(); });
  await pool.query("CREATE TABLE orders(id INT PRIMARY KEY,total DECIMAL(10,2),payment_status VARCHAR(30),stripe_payment_intent_id VARCHAR(120)) ENGINE=InnoDB");
  const secret = "whsec_mysql_outbox_synthetic";
  process.env.STRIPE_WEBHOOK_SECRET = secret;
  const stripe = new Stripe("sk_test_mysql_outbox_synthetic");
  const app = express();
  app.post("/webhook", express.raw({ type: "application/json" }), webhookHandler());
  const baseDeps = { kind: "mysql", mysqlPool: pool, stripeClient: stripe,
    requireAdmin: (_q, r) => r.sendStatus(401), rateLimit: () => (_q, _r, next) => next() };
  const mounted = await mountPayments(app, { ...baseDeps, outboxWorker: true });
  await mounted.stop();
  await pool.query("INSERT INTO orders(id,total,payment_status,stripe_payment_intent_id) VALUES(1,15,'pending','pi_mysql_outbox')");
  await pool.query("INSERT INTO payments(order_id,stripe_payment_intent_id,amount_cents,currency,status) VALUES(1,'pi_mysql_outbox',1500,'cad','pending')");
  const server = app.listen(0, "127.0.0.1");
  await new Promise(resolve => server.once("listening", resolve));
  t.after(async () => { await new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }); });
  const send = () => {
    const payload = JSON.stringify({ id: "evt_" + randomUUID(), type: "payment_intent.succeeded", data: { object: {
      id: "pi_mysql_outbox", amount: 1500, amount_received: 1500, currency: "cad", latest_charge: "ch_mysql_outbox", metadata: { order_id: "1" },
    } } });
    return fetch("http://127.0.0.1:" + server.address().port + "/webhook", { method: "POST", headers: {
      "Content-Type": "application/json", "stripe-signature": stripe.webhooks.generateTestHeaderString({ payload, secret }),
    }, body: payload });
  };

  await t.test("a failed journal insert rolls back both locked payment and order", async () => {
    await pool.query("CREATE TRIGGER fail_outbox BEFORE INSERT ON payment_events FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='synthetic outbox failure'");
    assert.equal((await send()).status, 500);
    const [[order]] = await pool.query("SELECT payment_status FROM orders");
    const [[payment]] = await pool.query("SELECT status FROM payments");
    const [[history]] = await pool.query("SELECT COUNT(*) n FROM order_events");
    assert.equal(order.payment_status, "pending");
    assert.equal(payment.status, "pending");
    assert.equal(Number(history.n), 0);
    await pool.query("DROP TRIGGER fail_outbox");
  });

  await t.test("concurrent signed retries commit one event and one history entry", async () => {
    const results = await Promise.all([send(), send(), send()]);
    assert.deepEqual(results.map(r => r.status), [200, 200, 200]);
    for (const table of ["payment_events", "order_events"]) {
      const [[row]] = await pool.query("SELECT COUNT(*) n FROM " + table);
      assert.equal(Number(row.n), 1);
    }
  });

  await t.test("separate workers lease one SMS; expired uncertain claim cannot send again", async () => {
    const clock = { value: Date.now() };
    let sends = 0;
    let release;
    const waiting = new Promise(resolve => { release = resolve; });
    const handlers = { sms_customer: async () => { sends++; await waiting; throw new Error("synthetic lost response"); } };
    const create = () => createPaymentOutbox({ ...baseDeps, now: () => clock.value, paymentEventHandlers: handlers });
    const a = create(); const b = create();
    const first = a.flush();
    while (!sends) await new Promise(resolve => setTimeout(resolve, 2));
    await b.flush();
    assert.equal(sends, 1);
    release();
    await first;
    clock.value += LEASE_MS * 2;
    await create().flush();
    const [[row]] = await pool.query("SELECT state FROM payment_event_deliveries WHERE channel='sms_customer'");
    assert.equal(row.state, "review");
    assert.equal(sends, 1);
    await a.stop(); await b.stop();
  });
});
