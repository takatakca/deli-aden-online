"use strict";

const get = (sql, params = []) => ({ kind: "get", sql, params });
const all = (sql, params = []) => ({ kind: "all", sql, params });
const run = (sql, params = []) => ({ kind: "run", sql, params });

function postgresSql(sql) {
  let index = 0;
  return sql.replace(/\\?/g, () => "$" + (++index));
}

// No await is permitted inside a SQLite transaction. Generators also keep every
// MySQL statement on the same connection until commit/rollback completes.
function createTransaction({ kind, mysqlPool, sqliteDb, postgresPool }) {
  return async function db(factory, write = false) {
    if (kind === "postgres") {
      const conn = await postgresPool.connect();
      let started = false;
      let discard;
      try {
        if (write) {
          await conn.query("BEGIN");
          started = true;
        }
        const iterator = factory();
        let step = iterator.next();
        while (!step.done) {
          const op = step.value;
          // PostgreSQL callers must supply native $1 parameters and RETURNING
          // where generated identifiers are required.
          const result = await conn.query(postgresSql(op.sql), op.params);
          step = iterator.next(op.kind === "get" ? result.rows[0] || null
            : op.kind === "all" ? result.rows : result);
        }
        if (started) await conn.query("COMMIT");
        return step.value;
      } catch (error) {
        if (started) {
          try { await conn.query("ROLLBACK"); } catch (rollbackError) { discard = rollbackError; }
        } else { discard = error; }
        throw error;
      } finally { conn.release(discard); }
    }
    if (kind !== "mysql") {
      const execute = () => {
        const iterator = factory();
        let step = iterator.next();
        while (!step.done) {
          const op = step.value;
          const statement = sqliteDb.prepare(op.sql);
          const value = op.kind === "get" ? statement.get(...op.params) || null
            : op.kind === "all" ? statement.all(...op.params) : statement.run(...op.params);
          step = iterator.next(value);
        }
        return step.value;
      };
      return write ? sqliteDb.transaction(execute).immediate() : execute();
    }
    const conn = await mysqlPool.getConnection();
    try {
      if (write) await conn.beginTransaction();
      const iterator = factory();
      let step = iterator.next();
      while (!step.done) {
        const op = step.value;
        const [rows] = await conn.query(op.sql, op.params);
        step = iterator.next(op.kind === "get" ? rows[0] || null : rows);
      }
      if (write) await conn.commit();
      return step.value;
    } catch (error) {
      if (write) await conn.rollback();
      throw error;
    } finally { conn.release(); }
  };
}

module.exports = { createTransaction, get, all, run };
