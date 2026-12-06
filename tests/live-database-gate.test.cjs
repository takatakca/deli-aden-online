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

test("both production server entrypoints terminate before operational setup", () => {
  const { spawnSync } = require("node:child_process");
  const { join } = require("node:path");
  for (const entry of ["server-launch.cjs", "server.cjs"]) {
    const result = spawnSync(process.execPath, [join(__dirname, "..", entry)], {
      cwd: join(__dirname, ".."),
      env: {
        ...process.env,
        NODE_ENV: "production",
        DELI_LIVE_ORDERING: "true",
        DB_HOST: "legacy-mysql.invalid",
      },
      encoding: "utf8",
      timeout: 5000,
    });
    assert.equal(result.status, 1, entry + ": " + result.stderr);
    assert.match(result.stderr, /PostgreSQL adapter and migrations have not been implemented/);
  }
});

test("direct operational server fails closed even without DELI_LIVE_ORDERING flag", () => {
  const { spawnSync } = require("node:child_process");
  const { join } = require("node:path");
  const env = { ...process.env, NODE_ENV: "production", DELI_LIVE_ORDERING: "false" };
  const result = spawnSync(process.execPath, [join(__dirname, "..", "server.cjs")], {
    cwd: join(__dirname, ".."), env, encoding: "utf8", timeout: 5000,
  });
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /PostgreSQL adapter and migrations have not been implemented/);
});
