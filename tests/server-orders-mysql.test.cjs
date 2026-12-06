"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const readline = require("node:readline");
const mysql = require("mysql2/promise");
const catalogue = require("../menu-catalog.json");

test("MySQL checkout rolls back incomplete orders and serializes parallel receipts", {
  skip: !process.env.DELI_TEST_MYSQL_URL, timeout: 45000,
}, async () => {
  const url = new URL(process.env.DELI_TEST_MYSQL_URL);
  assert.ok(["localhost", "127.0.0.1"].includes(url.hostname));
  assert.equal(url.pathname, "/deli_refund_test");
  const admin = await mysql.createConnection(url.toString());
  const database = "deli_orders_test_" + randomUUID().replaceAll("-", "");
  let child;
  try {
    await admin.query("CREATE DATABASE " + database);
    await admin.query("USE " + database);
    child = spawn(process.execPath, [require.resolve("../server.cjs")], {
      env: {
        PATH: process.env.PATH, NODE_ENV: "production", PORT: "0",
        DB_HOST: url.hostname, DB_PORT: url.port, DB_USER: decodeURIComponent(url.username),
        DB_PASSWORD: decodeURIComponent(url.password), DB_NAME: database,
        ADMIN_PASSWORD: "synthetic-test-admin-only", JWT_SECRET: "synthetic-test-jwt-secret-only-32-characters",
        TAKATAK_ENABLED: "false",
      }, stdio: ["ignore", "pipe", "inherit"],
    });
    const port = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Checkout server startup timeout")), 25000);
      const lines = readline.createInterface({ input: child.stdout });
      lines.on("line", line => {
        const match = line.match(/Server running on port (\d+)/);
        if (match) { clearTimeout(timer); resolve(Number(match[1])); }
      });
      child.once("exit", code => { clearTimeout(timer); reject(new Error("Server exited " + code)); });
    });
    const dish = catalogue.categories.flatMap(c => c.items).find(i => !i.combo && !i.options.length);
    const order = smsOptIn => fetch(`http://127.0.0.1:${port}/api/orders`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customer: { name: "Synthetic Test", phone: "5145550100" }, orderType: "pickup",
        paymentMethod: "pay_at_restaurant", smsOptIn,
        items: [{ itemId: dish.id, quantity: 1, unitPrice: dish.price, options: [], combo: false }],
      }),
    });
    const [[before]] = await admin.query("SELECT value FROM counters WHERE name='order_number'");
    await admin.query("CREATE TRIGGER fail_history BEFORE INSERT ON order_events FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='synthetic history failure'");
    assert.equal((await order(false)).status, 500);
    const [[remaining]] = await admin.query("SELECT COUNT(*) AS n FROM orders");
    assert.equal(remaining.n, 0);
    const [[after]] = await admin.query("SELECT value FROM counters WHERE name='order_number'");
    assert.equal(after.value, before.value);
    await admin.query("DROP TRIGGER fail_history");
    const responses = await Promise.all([order(false), order(true)]);
    assert.deepEqual(responses.map(r => r.status), [200, 200]);
    const receipts = await Promise.all(responses.map(r => r.json()));
    assert.notEqual(receipts[0].orderNumber, receipts[1].orderNumber);
    for (const [index, receipt] of receipts.entries()) {
      const [rows] = await admin.query(
        "SELECT sms_opt_in, event FROM orders JOIN order_events ON order_id=orders.id WHERE orders.id=? AND order_number=?",
        [receipt.id, receipt.orderNumber]
      );
      assert.deepEqual(rows.map(row => [row.sms_opt_in, row.event]), [[index, "created"]]);
    }
  } finally {
    if (child && child.exitCode === null && child.signalCode === null) {
      const stopped = once(child, "exit");
      child.kill("SIGTERM");
      await stopped;
    }
    try { await admin.query("DROP DATABASE IF EXISTS " + database); } finally { await admin.end(); }
  }
});
