"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createPostgresPool, migratePostgres } = require("../server-postgres.cjs");
const { createTransaction, get, run } = require("../server-transaction.cjs");

test("real PostgreSQL migration and atomic writes", { skip: !process.env.DELI_PG_TEST_URL }, async () => {
  const pool = createPostgresPool({ DATABASE_URL: process.env.DELI_PG_TEST_URL });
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
