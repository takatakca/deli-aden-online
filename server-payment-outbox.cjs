"use strict";

const { createHash, randomUUID } = require("node:crypto");
const { createTransaction, get, all, run } = require("./server-transaction.cjs");
const CHANNELS = ["realtime", "merchant", "sms_customer", "sms_admin"];
const SAFE_TO_REPLAY = new Set(["realtime", "merchant"]);
const LEASE_MS = 5 * 60 * 1000;

function eventKey(source) {
  return createHash("sha256").update(source).digest("hex");
}

function createPaymentOutbox(deps) {
  const db = createTransaction(deps);
  const now = deps.now || Date.now;
  const lock = deps.kind === "mysql" || deps.kind === "postgres" ? " FOR UPDATE" : "";
  const handlers = deps.paymentEventHandlers || {};
  let worker = null;
  let flushing = null;
  let stopping = false;

  async function init() {
    if (deps.kind === "postgres") return; // tables are created by versioned PostgreSQL migrations
    const mysql = deps.kind === "mysql";
    const suffix = mysql ? " ENGINE=InnoDB DEFAULT CHARSET=utf8mb4" : "";
    await db(function* () {
      yield run("CREATE TABLE IF NOT EXISTS payment_events (" +
        "event_key VARCHAR(64) PRIMARY KEY, order_id BIGINT NOT NULL, event_type VARCHAR(40) NOT NULL, " +
        "payload_json TEXT NOT NULL, created_at_ms BIGINT NOT NULL" +
        (mysql ? ", INDEX idx_payment_event_order (order_id,event_type)" : "") + ")" + suffix);
      if (!mysql) yield run("CREATE INDEX IF NOT EXISTS idx_payment_event_order ON payment_events(order_id,event_type)");
      yield run("CREATE TABLE IF NOT EXISTS payment_event_deliveries (" +
        "event_key VARCHAR(64) NOT NULL, channel VARCHAR(24) NOT NULL, state VARCHAR(20) NOT NULL, " +
        "attempts INT NOT NULL DEFAULT 0, claim_token VARCHAR(40) NULL, lease_until_ms BIGINT NOT NULL DEFAULT 0, " +
        "next_attempt_ms BIGINT NOT NULL DEFAULT 0, completed_at_ms BIGINT NULL, receipt VARCHAR(160) NULL, " +
        "last_error VARCHAR(200) NULL, PRIMARY KEY (event_key, channel)" +
        (mysql ? ", INDEX idx_payment_delivery_due (state,next_attempt_ms)" : "") + ")" + suffix);
      if (!mysql) yield run("CREATE INDEX IF NOT EXISTS idx_payment_delivery_due ON payment_event_deliveries(state,next_attempt_ms)");
      // Same schema as the application's order history; standalone services and
      // startup use the same durable table, never a fire-and-forget logger.
      yield run("CREATE TABLE IF NOT EXISTS order_events (id " +
        (mysql ? "INT AUTO_INCREMENT" : "INTEGER") + " PRIMARY KEY" + (mysql ? "" : " AUTOINCREMENT") +
        ", order_id INT NOT NULL, event VARCHAR(40) NOT NULL, meta TEXT, " +
        "created_at " + (mysql ? "DATETIME" : "TEXT") + " NOT NULL DEFAULT CURRENT_TIMESTAMP)" + suffix);
    });
  }

  // Must be yielded from the SAME transaction that changes the payment/order.
  // One immutable event and its audit entry are persisted before HTTP 200.
  function* enqueue({ source, orderId, type, payload = {} }) {
    const key = eventKey(source);
    const existing = yield get("SELECT * FROM payment_events WHERE event_key = ?", [key]);
    const json = JSON.stringify(payload);
    if (existing) {
      if (Number(existing.order_id) !== Number(orderId) || existing.event_type !== type || existing.payload_json !== json) {
        throw new Error("Payment event identity conflict");
      }
      return key;
    }
    yield run("INSERT INTO payment_events (event_key,order_id,event_type,payload_json,created_at_ms) VALUES (?,?,?,?,?)",
      [key, orderId, type, json, now()]);
    yield run("INSERT INTO order_events (order_id,event,meta) VALUES (?,?,?)", [orderId, type,
      JSON.stringify({ event_key: key, ...payload })]);
    for (const channel of CHANNELS) {
      const relevant = channel === "realtime" ||
        (channel === "merchant" && ["payment_succeeded", "refund_created"].includes(type)) ||
        (channel === "sms_customer" && ["payment_succeeded", "payment_failed"].includes(type)) ||
        (channel === "sms_admin" && type === "payment_failed");
      yield run("INSERT INTO payment_event_deliveries (event_key,channel,state) VALUES (?,?,?)",
        [key, channel, relevant ? "pending" : "not_applicable"]);
    }
    return key;
  }

  async function claim() {
    return db(function* () {
      // A process can disappear AFTER a provider accepted an SMS. Its expired
      // claim is uncertain, never permission to send the message again.
      yield run("UPDATE payment_event_deliveries SET state='review', last_error='delivery_outcome_unknown' " +
        "WHERE state='processing' AND lease_until_ms <= ? AND channel IN ('sms_customer','sms_admin')", [now()]);
      yield run("UPDATE payment_event_deliveries SET state='pending', claim_token=NULL " +
        "WHERE state='processing' AND lease_until_ms <= ? AND channel IN ('realtime','merchant')", [now()]);
      const row = yield get("SELECT d.*, e.order_id, e.event_type, e.payload_json, e.created_at_ms " +
        "FROM payment_event_deliveries d JOIN payment_events e ON e.event_key=d.event_key " +
        "WHERE d.state IN ('pending','blocked') AND d.next_attempt_ms <= ? " +
        "ORDER BY e.created_at_ms, d.event_key, d.channel LIMIT 1" + lock, [now()]);
      if (!row) return null;
      const token = randomUUID();
      yield run("UPDATE payment_event_deliveries SET state='processing', attempts=attempts+1, " +
        "claim_token=?, lease_until_ms=? WHERE event_key=? AND channel=?",
        [token, now() + LEASE_MS, row.event_key, row.channel]);
      return { ...row, claim_token: token, attempts: Number(row.attempts) + 1 };
    }, true);
  }

  async function deliver(row) {
    let result;
    try {
      const handler = handlers[row.channel];
      if (!handler) result = { state: "blocked", reason: "handler_not_configured" };
      else result = await handler({ key: row.event_key, orderId: Number(row.order_id), type: row.event_type,
        payload: JSON.parse(row.payload_json), occurredAtMs: Number(row.created_at_ms) });
      if (!result || !["delivered", "published", "accepted", "handed_off", "skipped", "blocked", "review"].includes(result.state)) {
        throw new Error("Missing delivery acknowledgement");
      }
    } catch (_) {
      // Do not persist provider error bodies (they can contain phones or tokens).
      result = { state: SAFE_TO_REPLAY.has(row.channel) ? "pending" : "review", reason: "delivery_unconfirmed" };
    }
    const retryable = result.state === "pending" || result.state === "blocked";
    const delay = Math.min(60 * 60 * 1000, 5000 * 2 ** Math.min(10, row.attempts - 1));
    await db(function* () {
      yield run("UPDATE payment_event_deliveries SET state=?, next_attempt_ms=?, completed_at_ms=?, receipt=?, last_error=? " +
        "WHERE event_key=? AND channel=? AND claim_token=? AND state IN ('processing','review')",
        [result.state, retryable ? now() + delay : 0, retryable || result.state === "review" ? null : now(),
          result.receipt ? String(result.receipt).slice(0, 160) : null,
          result.reason ? String(result.reason).slice(0, 200) : null, row.event_key, row.channel, row.claim_token]);
    }, true);
  }

  function flush() {
    if (flushing) return flushing;
    if (stopping) return Promise.resolve();
    flushing = (async () => {
      for (let i = 0; i < 100 && !stopping; i++) {
        const row = await claim();
        if (!row) break;
        await deliver(row);
      }
    })().finally(() => { flushing = null; });
    return flushing;
  }

  function start() {
    if (worker) return;
    stopping = false;
    const tick = () => flush().catch(() => console.error("[payment-outbox] drain failed; retained for retry"));
    worker = setInterval(tick, 5000);
    worker.unref();
    tick();
  }

  async function stop() {
    stopping = true;
    if (worker) clearInterval(worker);
    worker = null;
    if (flushing) await flushing;
  }

  async function diagnostics() {
    return db(function* () {
      const counts = yield all("SELECT channel,state,COUNT(*) AS count FROM payment_event_deliveries GROUP BY channel,state");
      const pending = yield all("SELECT event_key,channel,state,attempts,last_error,lease_until_ms,next_attempt_ms " +
        "FROM payment_event_deliveries WHERE state NOT IN ('delivered','published','accepted','handed_off','skipped','not_applicable') " +
        "ORDER BY next_attempt_ms LIMIT 100");
      const legacy = yield get("SELECT COUNT(*) AS count FROM payments p WHERE p.status='succeeded' AND NOT EXISTS " +
        "(SELECT 1 FROM payment_events e WHERE e.order_id=p.order_id AND e.event_type='payment_succeeded')");
      return { counts: counts.map(r => ({ ...r, count: Number(r.count) })), unresolved: pending,
        historical_payments_without_event: Number(legacy.count) };
    });
  }

  return { init, enqueue, flush, start, stop, diagnostics };
}

module.exports = { createPaymentOutbox, eventKey, LEASE_MS };
