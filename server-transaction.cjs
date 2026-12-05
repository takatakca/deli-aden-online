"use strict";

const get = (sql, params = []) => ({ kind: "get", sql, params });
const all = (sql, params = []) => ({ kind: "all", sql, params });
const run = (sql, params = []) => ({ kind: "run", sql, params });

// No await is permitted inside a SQLite transaction. Generators also keep every
// MySQL statement on the same connection until commit/rollback completes.
function createTransaction({ kind, mysqlPool, sqliteDb }) {
  return async function db(factory, write = false) {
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
