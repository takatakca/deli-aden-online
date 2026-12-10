"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createTransaction, get, run } = require("../server-transaction.cjs");

function fixture(fail = false) {
  const calls = [];
  const conn = {
    async query(sql, params) {
      calls.push([sql, params]);
      if (fail && sql === "UPDATE orders SET status = $1") throw new Error("write failed");
      return { rows: [{ id: 7 }], rowCount: 1 };
    },
    release() { calls.push(["release"]); },
  };
  return { calls, db: createTransaction({ kind: "postgres", postgresPool: { async connect() { return conn; } } }) };
}

test("PostgreSQL transaction pins connection and commits", async () => {
  const { calls, db } = fixture();
  const row = await db(function* () {
    yield run("UPDATE orders SET status = $1", ["ready"]);
    return yield get("SELECT id FROM orders WHERE id = $1", [7]);
  }, true);
  assert.equal(row.id, 7);
  assert.deepEqual(calls.map(c => c[0]), ["BEGIN", "UPDATE orders SET status = $1", "SELECT id FROM orders WHERE id = $1", "COMMIT", "release"]);
});

test("PostgreSQL transaction rolls back and releases on error", async () => {
  const { calls, db } = fixture(true);
  await assert.rejects(db(function* () {
    yield run("UPDATE orders SET status = $1", ["ready"]);
  }, true), /write failed/);
  assert.deepEqual(calls.map(c => c[0]), ["BEGIN", "UPDATE orders SET status = $1", "ROLLBACK", "release"]);
});
