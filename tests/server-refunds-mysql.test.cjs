"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const express = require("express");
const mysql = require("mysql2/promise");
const { mountPayments } = require("../server-payments.cjs");
const { createRefundService } = require("../server-refunds.cjs");
const { provider } = require("./helpers/refund-provider.cjs");

test("MySQL refund reservations and durable replay (disposable local service, synthetic Stripe)", {
  skip: !process.env.DELI_TEST_MYSQL_URL,
  timeout: 30000,
}, async t => {
  const url = new URL(process.env.DELI_TEST_MYSQL_URL);
  assert.ok(["localhost", "127.0.0.1"].includes(url.hostname), "test must never connect to a remote database");
  assert.equal(url.pathname, "/deli_refund_test", "test database name is explicit");
  const admin = await mysql.createConnection(url.toString());
  const database = "deli_refund_test_" + randomUUID().replaceAll("-", "");
  await admin.query("CREATE DATABASE " + database);
  url.pathname = "/" + database;
  const pool = mysql.createPool({ uri: url.toString(), connectionLimit: 8 });
  t.after(async () => {
    await pool.end();
    await admin.query("DROP DATABASE " + database);
    await admin.end();
  });
  await pool.query("CREATE TABLE orders(id INT PRIMARY KEY,total DECIMAL(10,2),payment_status VARCHAR(30),stripe_payment_intent_id VARCHAR(120))");
  const fake = provider();
  await mountPayments(express(), {
    kind: "mysql", mysqlPool: pool, stripeClient: fake.client,
    requireAdmin: (_q, _r, next) => next(),
    rateLimit: () => (_q, _r, next) => next(),
  });
  await pool.query("INSERT INTO orders(id,total,payment_status,stripe_payment_intent_id) VALUES(1,15,'paid','pi_refund_test')");
  await pool.query("INSERT INTO payments(id,order_id,stripe_payment_intent_id,stripe_charge_id,amount_cents,currency,status) VALUES(1,1,'pi_refund_test','ch_refund_test',1500,'cad','succeeded')");
  const newService = () => createRefundService({ kind: "mysql", mysqlPool: pool, getStripe: () => fake.client });
  const serviceA = newService();
  const serviceB = newService();
  const send = (service, key, amount) => service.refundOrder({ orderId: 1, requestId: key, amount, reason: "synthetic reason" });

  await t.test("independent service instances replay one attempt then allow a separate equal partial", async () => {
    const key = randomUUID();
    const results = await Promise.all([send(serviceA, key, 2), send(serviceB, key, 2)]);
    assert.equal(results[0].refund_id, results[1].refund_id);
    assert.equal(fake.state.effects, 1);
    const second = await send(serviceB, randomUUID(), 2);
    assert.notEqual(second.refund_id, results[0].refund_id);
    assert.equal(fake.state.effects, 2);
  });

  await t.test("row locks serialize competing reservations before Stripe is called", async () => {
    const results = await Promise.allSettled([send(serviceA, randomUUID(), 8), send(serviceB, randomUUID(), 8)]);
    assert.equal(results.filter(r => r.status === "fulfilled").length, 1);
    const rejected = results.find(r => r.status === "rejected");
    assert.equal(rejected.reason.code, "REFUND_NOT_STARTED");
    assert.equal(fake.state.effects, 3);
    const [[total]] = await pool.query("SELECT SUM(amount_cents) AS amount FROM refunds");
    assert.equal(Number(total.amount), 1200);
  });

  await t.test("a lost provider response survives a new service instance without a duplicate refund", async () => {
    const key = randomUUID();
    fake.state.loseResponse = true;
    await assert.rejects(send(serviceA, key, 3), /response lost/);
    assert.equal(fake.state.effects, 4);
    const replay = await send(newService(), key, 3);
    assert.equal(replay.status, "refunded");
    assert.equal(fake.state.effects, 4);
    const [[total]] = await pool.query("SELECT SUM(amount_cents) AS amount FROM refunds");
    assert.equal(Number(total.amount), 1500);
    assert.equal(fake.state.posts.filter(p => p.params.metadata.deli_refund_request === key).length, 1);
  });
});

