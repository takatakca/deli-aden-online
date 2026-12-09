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
