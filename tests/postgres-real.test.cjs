"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createPostgresPool, migratePostgres } = require("../server-postgres.cjs");
const { createTransaction, get, run } = require("../server-transaction.cjs");

test("real PostgreSQL migration and atomic writes", { skip: !process.env.DELI_PG_TEST_HOST }, async () => {
  const pool = createPostgresPool({ PGHOST: process.env.DELI_PG_TEST_HOST, PGPORT: process.env.DELI_PG_TEST_PORT, PGDATABASE: process.env.DELI_PG_TEST_DATABASE });
  try {
    const migrations = [{ version: 1, sql: "CREATE TABLE deli_pg_probe (id INTEGER PRIMARY KEY, value TEXT NOT NULL)" }];
    await migratePostgres(pool, migrations);
    await migratePostgres(pool, migrations);
    const db = createTransaction({ kind: "postgres", postgresPool: pool });
    await db(function* () { yield run("INSERT INTO deli_pg_probe VALUES ($1, $2)", [1, "ready"]); }, true);
    await assert.rejects(db(function* () {
      yield run("UPDATE deli_pg_probe SET value = $1 WHERE id = $2", ["changed", 1]);
      yield run("INSERT INTO deli_pg_probe VALUES ($1, $2)", [1, "duplicate"]);
    }, true));
    const row = await db(function* () { return yield get("SELECT value FROM deli_pg_probe WHERE id = $1", [1]); });
    assert.equal(row.value, "ready");
  } finally { await pool.end(); }
});

test("core application schema and concurrent counter allocation", { skip: !process.env.DELI_PG_TEST_HOST }, async () => {
  const pool = createPostgresPool({ PGHOST: process.env.DELI_PG_TEST_HOST, PGPORT: process.env.DELI_PG_TEST_PORT, PGUSER: process.env.DELI_PG_TEST_USER, PGDATABASE: process.env.DELI_PG_TEST_DATABASE });
  try {
    const migrations = require("../server-postgres-schema.cjs");
    await migratePostgres(pool, migrations);
    await migratePostgres(pool, migrations);
    const result = await pool.query("SELECT table_name FROM information_schema.tables WHERE table_schema = current_schema()");
    const tables = new Set(result.rows.map(row => row.table_name));
    for (const name of ["orders", "order_events", "contact_messages", "email_logs", "settings", "menu_overrides", "counters", "drivers", "driver_assignments", "driver_users", "driver_sessions", "driver_events"]) {
      assert.ok(tables.has(name), name);
    }
    const driverColumns = await pool.query("SELECT column_name FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'driver_assignments'");
    const driverColumnNames = new Set(driverColumns.rows.map(row => row.column_name));
    for (const name of ["driver_status", "driver_accepted_at", "picked_up_at"]) assert.ok(driverColumnNames.has(name), name);
    const driverTableColumns = await pool.query("SELECT column_name FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'drivers'");
    assert.ok(driverTableColumns.rows.some(row => row.column_name === "shift_online"));
    const values = await Promise.all(Array.from({ length: 8 }, async () => {
      const result = await pool.query("UPDATE counters SET value = value + 1 WHERE name = $1 RETURNING value", ["order_number"]);
      return result.rows[0].value;
    }));
    assert.equal(new Set(values).size, 8);
  } finally { await pool.end(); }
});

test("PostgreSQL SMS log persistence without external send", { skip: !process.env.DELI_PG_TEST_HOST }, async () => {
  const pool = createPostgresPool({ PGHOST: process.env.DELI_PG_TEST_HOST, PGPORT: process.env.DELI_PG_TEST_PORT, PGUSER: process.env.DELI_PG_TEST_USER, PGDATABASE: process.env.DELI_PG_TEST_DATABASE });
  try {
    await migratePostgres(pool, require("../server-postgres-schema.cjs"));
    const { createSms } = require("../server-sms.cjs");
    const sms = createSms({ kind: "postgres", _pool: pool });
    await sms.init();
    const result = await sms.send({ to: "", type: "pg_probe", body: "local only" });
    assert.equal(result.reason, "invalid_phone");
    const logs = await sms.listLogs({ status: "skipped" });
    const row = logs.find(item => item.message_type === "pg_probe");
    assert.ok(row);
    assert.equal((await sms.getLog(row.id)).error, "invalid_phone");
  } finally { await pool.end(); }
});


test("PostgreSQL driver OTP, PIN login, one-time OTP and hashed sessions", { skip: !process.env.DELI_PG_TEST_HOST }, async () => {
  const pool = createPostgresPool({
    PGHOST: process.env.DELI_PG_TEST_HOST,
    PGPORT: process.env.DELI_PG_TEST_PORT,
    PGDATABASE: process.env.DELI_PG_TEST_DATABASE,
  });
  let driverId;
  try {
    await migratePostgres(pool, require("../server-postgres-schema.cjs"));
    const phone = "+1555" + String(Date.now()).slice(-7);
    const inserted = await pool.query(
      "INSERT INTO drivers (name, phone, active) VALUES ($1,$2,1) RETURNING id",
      ["Postgres Driver Test", phone]
    );
    driverId = inserted.rows[0].id;

    const routes = new Map();
    const app = {
      post(path, ...handlers) { routes.set("POST " + path, handlers); },
      get(path, ...handlers) { routes.set("GET " + path, handlers); },
    };
    let otpBody = "";
    const sms = {
      normalizePhone(value) { return String(value || "").replace(/[^0-9+]/g, "") || null; },
      config() { return { enabled: true, configured: true }; },
      send(message) { otpBody = message.body; return Promise.resolve({ ok: true }); },
      notifyCustomer() {},
    };
    const realtime = { emitOrder() {}, emitAdmin() {} };
    const { createDrivers } = require("../server-drivers.cjs");
    const drivers = createDrivers({ dbApi: { kind: "postgres", _pool: pool }, sms, realtime });
    await drivers.init();
    drivers.mount(app, { requireAdmin(_req, _res, next) { next(); } });

    function response() {
      return {
        statusCode: 200,
        status(code) { this.statusCode = code; return this; },
        json(body) { this.body = body; return this; },
      };
    }
    const otpRequest = response();
    await routes.get("POST /api/driver/request-otp").at(-1)({ body: { phone } }, otpRequest);
    assert.equal(otpRequest.statusCode, 200);
    assert.equal(otpRequest.body.ok, true);
    const match = otpBody.match(/Code livreur: (\d{6})/);
    assert.ok(match, "SMS stub received a six-digit OTP");
    const otp = match[1];

    const otpLogin = response();
    await routes.get("POST /api/driver/login").at(-1)({ body: { phone, code: otp } }, otpLogin);
    assert.equal(otpLogin.statusCode, 200);
    assert.equal(otpLogin.body.ok, true);
    const token = otpLogin.body.token;
    assert.ok(token && token.length >= 40);
    const session = await pool.query("SELECT token_hash, expires_at FROM driver_sessions WHERE driver_id=$1 ORDER BY id DESC LIMIT 1", [driverId]);
    assert.equal(session.rows.length, 1);
    assert.notEqual(session.rows[0].token_hash, token, "only a token hash is persisted");
    assert.ok(new Date(session.rows[0].expires_at).getTime() > Date.now());

    const verified = await drivers.verifySessionToken(token);
    assert.equal(verified.driver.id, driverId);
    const authReq = { header(name) { return name === "authorization" ? "Bearer " + token : ""; }, query: {} };
    const authRes = response();
    let nextCalled = false;
    await new Promise((resolve, reject) => {
      routes.get("GET /api/driver/me")[0](authReq, authRes, () => { nextCalled = true; resolve(); });
      setTimeout(() => reject(new Error("driver auth middleware timed out")), 1000);
    });
    assert.equal(nextCalled, true);
    assert.equal(authReq.driver.id, driverId);
    const logout = response();
    await routes.get("POST /api/driver/logout").at(-1)(authReq, logout);
    assert.equal(logout.body.ok, true);
    assert.equal(await drivers.verifySessionToken(token), null, "logout revokes the persisted session");

    const replay = response();
    await routes.get("POST /api/driver/login").at(-1)({ body: { phone, code: otp } }, replay);
    assert.equal(replay.statusCode, 401, "OTP cannot be reused");

    const pinSet = response();
    await routes.get("POST /api/admin/drivers/:id/pin").at(-1)({ params: { id: String(driverId) }, body: { pin: "4567" } }, pinSet);
    assert.equal(pinSet.statusCode, 200);
    const pinLogin = response();
    await routes.get("POST /api/driver/login").at(-1)({ body: { phone, code: "4567" } }, pinLogin);
    assert.equal(pinLogin.statusCode, 200);
    assert.equal(pinLogin.body.ok, true);
  } finally {
    if (driverId) {
      await pool.query("DELETE FROM driver_sessions WHERE driver_id=$1", [driverId]);
      await pool.query("DELETE FROM driver_events WHERE driver_id=$1", [driverId]);
      await pool.query("DELETE FROM driver_users WHERE driver_id=$1", [driverId]);
      await pool.query("DELETE FROM drivers WHERE id=$1", [driverId]);
    }
    await pool.end();
  }
});


test("PostgreSQL customer signup, sessions, addresses and favorites", { skip: !process.env.DELI_PG_TEST_HOST }, async () => {
  const pool = createPostgresPool({
    PGHOST: process.env.DELI_PG_TEST_HOST,
    PGPORT: process.env.DELI_PG_TEST_PORT,
    PGDATABASE: process.env.DELI_PG_TEST_DATABASE,
  });
  let customerId;
  try {
    await migratePostgres(pool, require("../server-postgres-schema.cjs"));
    const routes = new Map();
    const app = {
      post(path, ...handlers) { routes.set("POST " + path, handlers); },
      get(path, ...handlers) { routes.set("GET " + path, handlers); },
      patch(path, ...handlers) { routes.set("PATCH " + path, handlers); },
      delete(path, ...handlers) { routes.set("DELETE " + path, handlers); },
    };
    const passThroughLimit = () => (_req, _res, next) => next();
    const { mountCustomers } = require("../server-customers.cjs");
    await mountCustomers(app, {
      kind: "postgres",
      postgresPool: pool,
      rateLimit: passThroughLimit,
      requireAdmin(_req, _res, next) { next(); },
    });
    function response() {
      return {
        statusCode: 200,
        status(code) { this.statusCode = code; return this; },
        json(body) { this.body = body; return this; },
      };
    }
    const email = "pg-customer-" + Date.now() + "@example.test";
    const signup = response();
    await routes.get("POST /api/customers/signup").at(-1)(
      { body: { email, password: "test-password-456", name: "Postgres Customer", phone: "+15551234567" }, header: () => "integration-test" },
      signup
    );
    assert.equal(signup.statusCode, 200);
    assert.ok(signup.body.token);
    customerId = signup.body.customer.id;
    const session = await pool.query("SELECT token_hash, expires_at FROM customer_sessions WHERE customer_id=$1", [customerId]);
    assert.equal(session.rows.length, 1);
    assert.notEqual(session.rows[0].token_hash, signup.body.token);
    assert.ok(new Date(session.rows[0].expires_at).getTime() > Date.now());

    const auth = routes.get("GET /api/customers/me")[0];
    const req = { body: {}, params: {}, query: {}, header(name) { return name === "authorization" ? "Bearer " + signup.body.token : ""; } };
    const me = response();
    await new Promise((resolve, reject) => {
      auth(req, me, resolve).catch(reject);
    });
    assert.equal(req.customerId, customerId);

    const address = response();
    await routes.get("POST /api/customers/me/addresses").at(-1)(
      { ...req, body: { address: "100 Test Street", label: "Test", is_default: true } },
      address
    );
    assert.equal(address.statusCode, 200);
    assert.ok(address.body.id);
    const savedAddress = await pool.query("SELECT address, is_default FROM customer_addresses WHERE id=$1", [address.body.id]);
    assert.equal(savedAddress.rows[0].address, "100 Test Street");
    assert.equal(Number(savedAddress.rows[0].is_default), 1);

    const favorite = response();
    await routes.get("POST /api/customers/me/favorites").at(-1)(
      { ...req, body: { label: "Test favorite", items: [{ itemId: "test-item", quantity: 1 }] } },
      favorite
    );
    assert.equal(favorite.statusCode, 200);
    const savedFavorite = await pool.query("SELECT label, items_json FROM customer_favorites WHERE id=$1", [favorite.body.id]);
    assert.equal(savedFavorite.rows[0].label, "Test favorite");
    assert.equal(JSON.parse(savedFavorite.rows[0].items_json)[0].itemId, "test-item");

    const logout = response();
    await routes.get("POST /api/customers/logout").at(-1)({ ...req }, logout);
    assert.equal(logout.body.ok, true);
    const revoked = await pool.query("SELECT id FROM customer_sessions WHERE customer_id=$1", [customerId]);
    assert.equal(revoked.rows.length, 0);
  } finally {
    if (customerId) {
      await pool.query("DELETE FROM customer_addresses WHERE customer_id=$1", [customerId]);
      await pool.query("DELETE FROM customer_favorites WHERE customer_id=$1", [customerId]);
      await pool.query("DELETE FROM customer_sessions WHERE customer_id=$1", [customerId]);
      await pool.query("DELETE FROM customers WHERE id=$1", [customerId]);
    }
    await pool.end();
  }
});


test("PostgreSQL payment outbox persists and acknowledges all channel deliveries", { skip: !process.env.DELI_PG_TEST_HOST }, async () => {
  const pool = createPostgresPool({
    PGHOST: process.env.DELI_PG_TEST_HOST,
    PGPORT: process.env.DELI_PG_TEST_PORT,
    PGDATABASE: process.env.DELI_PG_TEST_DATABASE,
  });
  let eventKey;
  try {
    await migratePostgres(pool, require("../server-postgres-schema.cjs"));
    const { createPaymentOutbox } = require("../server-payment-outbox.cjs");
    const { createTransaction } = require("../server-transaction.cjs");
    const handlers = Object.fromEntries(["realtime", "merchant", "sms_customer", "sms_admin"].map(channel => [
      channel, async () => ({ state: "published", receipt: "ci:" + channel }),
    ]));
    const deps = { kind: "postgres", postgresPool: pool, paymentEventHandlers: handlers };
    const outbox = createPaymentOutbox(deps);
    await outbox.init();
    const db = createTransaction(deps);
    eventKey = await db(function* () {
      return yield* outbox.enqueue({
        source: "postgres-ci-payment-event-" + Date.now(),
        orderId: 987654,
        type: "payment_succeeded",
        payload: { test: true },
      });
    }, true);
    assert.ok(eventKey);
    const stored = await pool.query("SELECT event_type, payload_json FROM payment_events WHERE event_key=$1", [eventKey]);
    assert.equal(stored.rows[0].event_type, "payment_succeeded");
    assert.equal(JSON.parse(stored.rows[0].payload_json).test, true);
    const queued = await pool.query("SELECT COUNT(*)::int AS count FROM payment_event_deliveries WHERE event_key=$1", [eventKey]);
    assert.equal(queued.rows[0].count, 4);

    await outbox.flush();
    const deliveries = await pool.query("SELECT state FROM payment_event_deliveries WHERE event_key=$1", [eventKey]);
    assert.equal(deliveries.rows.length, 4);
    assert.equal(deliveries.rows.filter(row => row.state === "published").length, 3);
    assert.ok(deliveries.rows.some(row => row.state === "not_applicable"));
  } finally {
    if (eventKey) {
      await pool.query("DELETE FROM payment_event_deliveries WHERE event_key=$1", [eventKey]);
      await pool.query("DELETE FROM payment_events WHERE event_key=$1", [eventKey]);
    }
    await pool.end();
  }
});


test("PostgreSQL payments module mounts and persists coupon administration", { skip: !process.env.DELI_PG_TEST_HOST }, async () => {
  const pool = createPostgresPool({
    PGHOST: process.env.DELI_PG_TEST_HOST,
    PGPORT: process.env.DELI_PG_TEST_PORT,
    PGDATABASE: process.env.DELI_PG_TEST_DATABASE,
  });
  let couponId;
  try {
    await migratePostgres(pool, require("../server-postgres-schema.cjs"));
    const routes = new Map();
    const app = {
      post(path, ...handlers) { routes.set("POST " + path, handlers); },
      get(path, ...handlers) { routes.set("GET " + path, handlers); },
      patch(path, ...handlers) { routes.set("PATCH " + path, handlers); },
      delete(path, ...handlers) { routes.set("DELETE " + path, handlers); },
    };
    const { mountPayments } = require("../server-payments.cjs");
    await mountPayments(app, {
      kind: "postgres",
      postgresPool: pool,
      rateLimit: () => (_req, _res, next) => next(),
      requireAdmin(_req, _res, next) { next(); },
      paymentEventHandlers: {},
      outboxWorker: false,
      emitAdmin() {},
    });
    function response() {
      return {
        statusCode: 200,
        status(code) { this.statusCode = code; return this; },
        json(body) { this.body = body; return this; },
      };
    }
    const code = "PGCI" + String(Date.now()).slice(-6);
    const created = response();
    await routes.get("POST /api/admin/coupons").at(-1)(
      { body: { code, kind: "percent", value: 15, min_subtotal: 20, max_uses: 5 } },
      created
    );
    assert.equal(created.statusCode, 200);
    assert.ok(created.body.id);
    couponId = created.body.id;
    const saved = await pool.query("SELECT code, value, min_subtotal, max_uses FROM coupons WHERE id=$1", [couponId]);
    assert.equal(saved.rows[0].code, code);
    assert.equal(Number(saved.rows[0].value), 15);
    assert.equal(Number(saved.rows[0].min_subtotal), 20);
    assert.equal(saved.rows[0].max_uses, 5);

    const list = response();
    await routes.get("GET /api/admin/coupons").at(-1)({}, list);
    assert.ok(list.body.coupons.some(row => row.id === couponId));
    const removed = response();
    await routes.get("DELETE /api/admin/coupons/:id").at(-1)({ params: { id: String(couponId) } }, removed);
    assert.equal(removed.body.ok, true);
    couponId = null;
  } finally {
    if (couponId) await pool.query("DELETE FROM coupons WHERE id=$1", [couponId]);
    await pool.end();
  }
});


test("PostgreSQL inventory module creates ingredients and records stock adjustments", { skip: !process.env.DELI_PG_TEST_HOST }, async () => {
  const pool = createPostgresPool({
    PGHOST: process.env.DELI_PG_TEST_HOST,
    PGPORT: process.env.DELI_PG_TEST_PORT,
    PGDATABASE: process.env.DELI_PG_TEST_DATABASE,
  });
  let ingredientId;
  try {
    await migratePostgres(pool, require("../server-postgres-schema.cjs"));
    const routes = new Map();
    const app = {
      post(path, ...handlers) { routes.set("POST " + path, handlers); },
      get(path, ...handlers) { routes.set("GET " + path, handlers); },
      patch(path, ...handlers) { routes.set("PATCH " + path, handlers); },
      delete(path, ...handlers) { routes.set("DELETE " + path, handlers); },
    };
    const { createInventory } = require("../server-inventory.cjs");
    const inventory = createInventory({
      dbApi: { kind: "postgres", _pool: pool },
      realtime: { emitAdmin() {} },
    });
    await inventory.init();
    inventory.mount(app, { requireAdmin(_req, _res, next) { next(); } });
    function response() {
      return {
        statusCode: 200,
        status(code) { this.statusCode = code; return this; },
        json(body) { this.body = body; return this; },
      };
    }
    const created = response();
    await routes.get("POST /api/admin/inventory/ingredients").at(-1)(
      { body: { name: "PG Test Ingredient", unit: "kg", current_stock: 10, minimum_stock: 2, average_unit_cost: 1.5 } },
      created
    );
    assert.equal(created.statusCode, 200);
    ingredientId = created.body.id;
    assert.ok(ingredientId);

    const adjustment = response();
    await routes.get("POST /api/admin/inventory/ingredients/:id/adjust").at(-1)(
      { params: { id: String(ingredientId) }, body: { quantity: 3, transaction_type: "manual_remove", note: "CI adjustment" } },
      adjustment
    );
    assert.equal(adjustment.statusCode, 200);
    assert.equal(Number(adjustment.body.current_stock), 7);
    const stored = await pool.query("SELECT current_stock FROM ingredients WHERE id=$1", [ingredientId]);
    assert.equal(Number(stored.rows[0].current_stock), 7);
    const transactions = await pool.query("SELECT transaction_type, quantity FROM inventory_transactions WHERE ingredient_id=$1", [ingredientId]);
    assert.equal(transactions.rows.length, 1);
    assert.equal(transactions.rows[0].transaction_type, "manual_remove");
    assert.equal(Number(transactions.rows[0].quantity), -3);

    const low = await inventory.lowStock();
    assert.ok(!low.some(row => row.id === ingredientId));
    const depleted = response();
    await routes.get("POST /api/admin/inventory/ingredients/:id/adjust").at(-1)(
      { params: { id: String(ingredientId) }, body: { quantity: 6, transaction_type: "manual_remove" } },
      depleted
    );
    assert.equal(Number(depleted.body.current_stock), 1);
    assert.ok((await inventory.lowStock()).some(row => row.id === ingredientId));
    const metrics = await inventory.metrics();
    assert.ok(Number(metrics.ingredient_count) >= 1);
  } finally {
    if (ingredientId) {
      await pool.query("DELETE FROM inventory_transactions WHERE ingredient_id=$1", [ingredientId]);
      await pool.query("DELETE FROM ingredients WHERE id=$1", [ingredientId]);
    }
    await pool.end();
  }
});


test("PostgreSQL TAKATAK queue persists skipped events without external delivery", { skip: !process.env.DELI_PG_TEST_HOST }, async () => {
  const pool = createPostgresPool({
    PGHOST: process.env.DELI_PG_TEST_HOST,
    PGPORT: process.env.DELI_PG_TEST_PORT,
    PGDATABASE: process.env.DELI_PG_TEST_DATABASE,
  });
  const previousEnabled = process.env.TAKATAK_INTEGRATION_ENABLED;
  process.env.TAKATAK_INTEGRATION_ENABLED = "false";
  const externalId = "pg-ci-" + Date.now();
  try {
    await migratePostgres(pool, require("../server-postgres-schema.cjs"));
    const { createTakatak } = require("../server-takatak.cjs");
    const takatak = createTakatak({ dbApi: { kind: "postgres", _pool: pool } });
    await takatak.init();
    const routes = new Map();
    const app = { get(path, ...handlers) { routes.set("GET " + path, handlers); }, post(path, ...handlers) { routes.set("POST " + path, handlers); } };
    takatak.mount(app, { requireAdmin(_req, _res, next) { next(); } });
    await takatak.enqueue("merchant.order.created", {
      order: { id: 987654, order_number: externalId, status: "new", total: 12.5 },
    }, externalId);
    const diagnostics = await takatak.diagnostics();
    assert.equal(diagnostics.enabled, false);
    assert.equal(diagnostics.skipped_events, 1);
    const res = { json(body) { this.body = body; } };
    await routes.get("GET /api/admin/integrations/takatak").at(-1)({}, res);
    assert.ok(res.body.recent.some(row => row.external_id === externalId && row.status === "skipped"));
    takatak.stop();
  } finally {
    await pool.query("DELETE FROM integration_events WHERE provider='takatak' AND external_id=$1", [externalId]);
    if (previousEnabled === undefined) delete process.env.TAKATAK_INTEGRATION_ENABLED;
    else process.env.TAKATAK_INTEGRATION_ENABLED = previousEnabled;
    await pool.end();
  }
});


test("PostgreSQL TAKATAK payment handoff is idempotent and does not call provider", { skip: !process.env.DELI_PG_TEST_HOST }, async () => {
  const pool = createPostgresPool({
    PGHOST: process.env.DELI_PG_TEST_HOST,
    PGPORT: process.env.DELI_PG_TEST_PORT,
    PGDATABASE: process.env.DELI_PG_TEST_DATABASE,
  });
  const envKeys = ["TAKATAK_INTEGRATION_ENABLED", "TAKATAK_API_BASE_URL", "TAKATAK_API_KEY", "TAKATAK_MERCHANT_ID"];
  const previousEnv = Object.fromEntries(envKeys.map(key => [key, process.env[key]]));
  const modulePath = require.resolve("../server-takatak.cjs");
  const previousModule = require.cache[modulePath];
  let eventId;
  const eventKey = "pg-handoff-" + Date.now();
  try {
    await migratePostgres(pool, require("../server-postgres-schema.cjs"));
    process.env.TAKATAK_INTEGRATION_ENABLED = "true";
    process.env.TAKATAK_API_BASE_URL = "https://example.invalid";
    process.env.TAKATAK_API_KEY = "ci-only-not-used";
    process.env.TAKATAK_MERCHANT_ID = "ci-merchant";
    delete require.cache[modulePath];
    const { createTakatak } = require("../server-takatak.cjs");
    const takatak = createTakatak({ dbApi: { kind: "postgres", _pool: pool } });
    const event = { key: eventKey, occurredAtMs: Date.now() };
    const first = await takatak.enqueuePayment(event, "merchant.payment.succeeded", {
      order: { id: 987655, order_number: eventKey, status: "paid", total: 12.5 },
    }, eventKey);
    const second = await takatak.enqueuePayment(event, "merchant.payment.succeeded", {
      order: { id: 987655, order_number: eventKey, status: "paid", total: 12.5 },
    }, eventKey);
    assert.equal(first.state, "handed_off");
    assert.equal(second.receipt, first.receipt);
    eventId = Number(first.receipt.split(":")[1]);
    const handoff = await pool.query("SELECT integration_event_id FROM payment_merchant_handoffs WHERE event_key=$1", [eventKey]);
    assert.equal(Number(handoff.rows[0].integration_event_id), eventId);
    const queued = await pool.query("SELECT status FROM integration_events WHERE id=$1", [eventId]);
    assert.equal(queued.rows[0].status, "pending");
  } finally {
    if (eventId) {
      await pool.query("DELETE FROM payment_merchant_handoffs WHERE event_key=$1", [eventKey]);
      await pool.query("DELETE FROM integration_events WHERE id=$1", [eventId]);
    }
    for (const key of envKeys) {
      if (previousEnv[key] === undefined) delete process.env[key];
      else process.env[key] = previousEnv[key];
    }
    delete require.cache[modulePath];
    if (previousModule) require.cache[modulePath] = previousModule;
    await pool.end();
  }
});
