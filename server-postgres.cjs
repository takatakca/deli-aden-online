"use strict";

const { Pool } = require("pg");

function createPostgresPool(env = process.env) {
  if (env.DATABASE_URL) {
    const url = new URL(env.DATABASE_URL);
    if (!["postgres:", "postgresql:"].includes(url.protocol)) {
      throw new Error("DATABASE_URL must use PostgreSQL");
    }
    return new Pool({ connectionString: env.DATABASE_URL, max: 10 });
  }

  // CI uses a disposable local PostgreSQL service with trust authentication;
  // no password or connection URI is stored in the repository.
  if (env.PGHOST && env.PGDATABASE) {
    return new Pool({
      host: env.PGHOST,
      port: Number(env.PGPORT || 5432),
      database: env.PGDATABASE,
      user: env.PGUSER || "postgres",
      max: 10,
    });
  }

  throw new Error("DATABASE_URL is required for PostgreSQL");
}

// Migrations must be ordered, immutable and contain native PostgreSQL SQL.
// The advisory transaction lock serializes concurrent startup migrations.
async function migratePostgres(pool, migrations) {
  const client = await pool.connect();
  let discard;
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(174251, 10)");
    await client.query("CREATE TABLE IF NOT EXISTS deli_schema_migrations (version INTEGER PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())");
    let previous = 0;
    for (const migration of migrations) {
      if (!Number.isSafeInteger(migration.version) || migration.version <= previous || typeof migration.sql !== "string" || !migration.sql.trim()) {
        throw new Error("Invalid PostgreSQL migration sequence");
      }
      previous = migration.version;
      const applied = await client.query("SELECT version FROM deli_schema_migrations WHERE version = $1", [migration.version]);
      if (applied.rowCount) continue;
      await client.query(migration.sql);
      await client.query("INSERT INTO deli_schema_migrations(version) VALUES ($1)", [migration.version]);
    }
    await client.query("COMMIT");
  } catch (error) {
    try { await client.query("ROLLBACK"); } catch (rollbackError) { discard = rollbackError; }
    throw error;
  } finally {
    client.release(discard);
  }
}

module.exports = { createPostgresPool, migratePostgres };
