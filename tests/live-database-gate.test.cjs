"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { evaluateLiveDatabaseGate } = require("../server-live-database-gate.cjs");

test("production operational ordering refuses legacy database until issue #10 is implemented", () => {
  for (const options of [
    { DB_HOST: "mysql.internal" },
    { DB_PATH: "/data/deli.db" },
    { DATABASE_URL: "postgresql://placeholder.invalid/database" },
    { DB_ENGINE: "postgres" },
  ]) {
    assert.deepEqual(
      evaluateLiveDatabaseGate({ NODE_ENV: "production", DELI_LIVE_ORDERING: "true", ...options }),
      { allowed: false, reason: "LIVE_POSTGRES_ADAPTER_NOT_IMPLEMENTED" },
    );
  }
});

test("non-ordering server and local development retain their existing startup paths", () => {
  for (const env of [
    { NODE_ENV: "production", DELI_LIVE_ORDERING: "false" },
    { NODE_ENV: "production" },
    { NODE_ENV: "development", DELI_LIVE_ORDERING: "true" },
    { NODE_ENV: "test", DELI_LIVE_ORDERING: "true" },
  ]) {
    assert.deepEqual(evaluateLiveDatabaseGate(env), { allowed: true, reason: null });
  }
});
