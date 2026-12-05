"use strict";

// Refund operations are durable before any provider POST. No network call holds a DB transaction.
const REFUND_STATUSES = new Set(["succeeded", "pending", "requires_action", "failed", "canceled"]);
// Stripe may prune API-v1 keys after 24h. Stop blind POST retries before that boundary.
const SAFE_RETRY_MS = 23 * 60 * 60 * 1000;
const get = (sql, params = []) => ({ kind: "get", sql, params });
const all = (sql, params = []) => ({ kind: "all", sql, params });
const run = (sql, params = []) => ({ kind: "run", sql, params });

function failure(message, statusCode = 503, code = "REFUND_UNCONFIRMED") {
  return Object.assign(new Error(message), { statusCode, code });
}
function providerId(value) { return typeof value === "string" ? value : value && value.id; }
function requestAmount(value) {
  if (value == null) return null;
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0 ||
      !Number.isSafeInteger(Math.round(value * 100)) || Math.abs(value * 100 - Math.round(value * 100)) > 0.000001) {
    throw failure("Montant invalide", 400, "REFUND_NOT_STARTED");
  }
  return Math.round(value * 100);
}

async function listRefunds(stripe, filter) {
  const result = [];
  const seen = new Set();
  let cursor;
  for (let pageNumber = 0; pageNumber < 1000; pageNumber++) {
    const page = await stripe.refunds.list({ ...filter, limit: 100, ...(cursor ? { starting_after: cursor } : {}) });
    if (!page || !Array.isArray(page.data) || typeof page.has_more !== "boolean") throw new Error("Invalid refund page");
    for (const refund of page.data) {
      if (!refund || typeof refund.id !== "string" || seen.has(refund.id)) throw new Error("Repeated or invalid refund cursor");
      seen.add(refund.id);
      result.push(refund);
    }
    if (!page.has_more) return result;
    const next = page.data.at(-1)?.id;
    if (!next || next === cursor) throw new Error("Refund pagination made no progress");
    cursor = next;
  }
  throw new Error("Refund pagination limit exceeded; reconciliation required");
}

function createRefundService(deps) {
  const { kind, mysqlPool, sqliteDb, getStripe, notifyRefund } = deps;
  const now = deps.now || Date.now;
  const lock = kind === "mysql" ? " FOR UPDATE" : "";

  // A generator keeps SQLite transactions entirely synchronous; MySQL uses one pinned connection.
  async function db(factory, write = false) {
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
  }

  async function init() {
    const columns = "request_id VARCHAR(80) NOT NULL, order_id BIGINT NOT NULL, payment_id BIGINT NOT NULL, " +
      "requested_amount_cents BIGINT NULL, amount_cents BIGINT NOT NULL, reason VARCHAR(200) NOT NULL, " +
      "state VARCHAR(30) NOT NULL, stripe_refund_id VARCHAR(120) NULL, created_at_ms BIGINT NOT NULL, " +
      "PRIMARY KEY (order_id, request_id)";
    await db(function* () {
      yield run("CREATE TABLE IF NOT EXISTS refund_requests (" + columns + ")" +
        (kind === "mysql" ? " ENGINE=InnoDB DEFAULT CHARSET=utf8mb4" : ""));
    });
  }

  function* paymentFor(orderId, forUpdate = false) {
    const payment = yield get("SELECT p.*, o.total AS order_total, o.stripe_payment_intent_id AS order_intent, " +
      "o.payment_status AS order_payment_status " +
      "FROM payments p JOIN orders o ON o.id = p.order_id " +
      "WHERE p.order_id = ? AND p.status = 'succeeded' ORDER BY p.id DESC LIMIT 1" + (forUpdate ? lock : ""), [orderId]);
    if (!payment) throw failure("Aucun paiement remboursable trouvé", 404, "REFUND_NOT_STARTED");
    if (payment.order_intent !== payment.stripe_payment_intent_id ||
        Math.round(Number(payment.order_total) * 100) !== Number(payment.amount_cents) || payment.currency !== "cad") {
      throw failure("Le paiement doit être rapproché avant remboursement", 409, "REFUND_NOT_STARTED");
    }
    return payment;
  }

  function validateRefund(refund, payment) {
    if (!refund || typeof refund.id !== "string" || !refund.id.startsWith("re_") ||
        !Number.isSafeInteger(refund.amount) || refund.amount <= 0 || refund.amount > Number(payment.amount_cents) ||
        refund.currency !== payment.currency || providerId(refund.payment_intent) !== payment.stripe_payment_intent_id ||
        (payment.stripe_charge_id && providerId(refund.charge) !== payment.stripe_charge_id) ||
        !REFUND_STATUSES.has(refund.status)) throw new Error("Refund binding/status mismatch");
  }

  function* totalFor(payment) {
    const row = yield get("SELECT COALESCE(SUM(amount_cents),0) AS total FROM refunds WHERE payment_id = ?", [payment.id]);
    const total = Number(row.total);
    if (!Number.isSafeInteger(total) || total < 0 || total > Number(payment.amount_cents)) throw new Error("Refund total exceeds payment");
    return total;
  }

  async function record(payment, refunds) {
    for (const refund of refunds) validateRefund(refund, payment);
    const result = await db(function* () {
      const current = yield* paymentFor(payment.order_id, true);
      if (Number(current.id) !== Number(payment.id)) throw new Error("Refund payment changed");
      const prior = yield all("SELECT * FROM refunds WHERE payment_id = ?", [payment.id]);
      const observed = new Map(refunds.map(refund => [refund.id, refund]));
      const conflicts = prior.filter(row => {
        const provider = observed.get(row.stripe_refund_id);
        return provider && provider.status !== "succeeded";
      });
      // A conflicting historical receipt requires explicit reconciliation. A later partial
      // snapshot or a concurrent create response must not clear the persisted review flag.
      if (conflicts.length || current.order_payment_status === "refund_review") {
        yield run("UPDATE orders SET payment_status = 'refund_review' WHERE id = ?", [payment.order_id]);
        for (const previous of conflicts) {
          yield run("UPDATE refund_requests SET state = 'review' WHERE payment_id = ? AND stripe_refund_id = ?",
            [payment.id, previous.stripe_refund_id]);
        }
        return { review: true, total: yield* totalFor(payment), status: "refund_review", inserted: 0 };
      }
      let inserted = 0;
      for (const refund of refunds) {
        const requestId = refund.metadata?.deli_refund_request || "";
        const attempt = yield get("SELECT * FROM refund_requests WHERE payment_id = ? AND " +
          "(stripe_refund_id = ? OR request_id = ?)", [payment.id, refund.id, requestId]);
        if (attempt) {
          if (Number(attempt.amount_cents) !== refund.amount ||
              (attempt.stripe_refund_id && attempt.stripe_refund_id !== refund.id)) throw new Error("Refund request binding mismatch");
          yield run("UPDATE refund_requests SET state = ?, stripe_refund_id = ? WHERE order_id = ? AND request_id = ?",
            [refund.status, refund.id, attempt.order_id, attempt.request_id]);
        }
        if (refund.status !== "succeeded") continue;
        const existing = yield get("SELECT * FROM refunds WHERE stripe_refund_id = ?", [refund.id]);
        if (existing) {
          if (Number(existing.payment_id) !== Number(payment.id) || Number(existing.amount_cents) !== refund.amount) {
            throw new Error("Refund ledger binding mismatch");
          }
        } else {
          yield run("INSERT INTO refunds (payment_id, order_id, stripe_refund_id, amount_cents, reason) VALUES (?,?,?,?,?)",
            [payment.id, payment.order_id, refund.id, refund.amount, refund.reason || null]);
          inserted++;
        }
      }
      const total = yield* totalFor(payment);
      const status = total === Number(payment.amount_cents) ? "refunded" : total ? "partially_refunded" : "paid";
      if (total) {
        yield run("UPDATE orders SET payment_status = ? WHERE id = ? AND stripe_payment_intent_id = ? " +
          "AND payment_status != 'refunded'", [status, payment.order_id, payment.stripe_payment_intent_id]);
      }
      return { total, status, inserted };
    }, true);
    // The global notification outbox remains a separate launch gate.
    if (result.inserted) await notifyRefund?.(payment.order_id, result);
    return result;
  }

  function sameInput(attempt, amount, reason) {
    if ((attempt.requested_amount_cents == null ? null : Number(attempt.requested_amount_cents)) !== amount ||
        attempt.reason !== reason) throw failure("Cette tentative correspond déjà à un autre remboursement", 409, "REFUND_REQUEST_CONFLICT");
  }

  async function receipt(payment, attempt) {
    const total = await db(function* () { return yield* totalFor(payment); });
    return {
      ok: true, request_id: attempt.request_id, refund_id: attempt.stripe_refund_id,
      amount_cents: Number(attempt.amount_cents), refund_status: attempt.state,
      status: total === Number(payment.amount_cents) ? "refunded" : total ? "partially_refunded" : "paid",
    };
  }

  async function loadAttempt(orderId, requestId) {
    return db(function* () { return yield get("SELECT * FROM refund_requests WHERE order_id = ? AND request_id = ?", [orderId, requestId]); });
  }

  async function refundOrder({ orderId, requestId, amount, reason }) {
    if (!Number.isSafeInteger(orderId) || orderId <= 0 ||
        typeof requestId !== "string" || !/^[a-z0-9_-]{16,80}$/.test(requestId)) {
      throw failure("Identifiant de tentative de remboursement requis", 400, "REFUND_NOT_STARTED");
    }
    const requestedAmount = requestAmount(amount);
    if (reason != null && typeof reason !== "string") throw failure("Raison invalide", 400, "REFUND_NOT_STARTED");
    reason = (reason || "").trim().slice(0, 200);
    const stripe = getStripe();
    if (!stripe) throw failure("Stripe non configuré", 503, "REFUND_NOT_STARTED");
    const payment = await db(function* () { return yield* paymentFor(orderId); });
    let attempt = await loadAttempt(orderId, requestId);
    if (attempt) sameInput(attempt, requestedAmount, reason);
    if (attempt && Number(attempt.payment_id) !== Number(payment.id)) throw new Error("Refund request payment changed");
    // Provider status can change even after succeeded; a local receipt is historical evidence.
    const latest = await listRefunds(stripe, { payment_intent: payment.stripe_payment_intent_id });
    const reconciled = await record(payment, latest);
    if (reconciled.review) {
      throw failure("L'état du remboursement a changé chez Stripe. Rapprochement requis; aucun remboursement envoyé.",
        409, "REFUND_RECONCILIATION_REQUIRED");
    }
    if (attempt) attempt = await loadAttempt(orderId, requestId);
    const currentReceipt = async saved => {
      const current = await stripe.refunds.retrieve(saved.stripe_refund_id);
      validateRefund(current, payment);
      if ((await record(payment, [current])).review) {
        throw failure("L'état du remboursement nécessite un rapprochement", 409, "REFUND_RECONCILIATION_REQUIRED");
      }
      return receipt(payment, await loadAttempt(orderId, requestId));
    };
    if (attempt?.stripe_refund_id) return currentReceipt(attempt);
    if (!attempt) {
      if (latest.some(refund => refund.status === "pending" || refund.status === "requires_action")) {
        throw failure("Un remboursement est encore en attente chez Stripe; vérifiez son résultat avant une nouvelle demande.",
          409, "REFUND_NOT_STARTED");
      }
      attempt = await db(function* () {
        const current = yield* paymentFor(orderId, true);
        if (Number(current.id) !== Number(payment.id)) throw new Error("Refund payment changed");
        const existing = yield get("SELECT * FROM refund_requests WHERE order_id = ? AND request_id = ?", [orderId, requestId]);
        if (existing) { sameInput(existing, requestedAmount, reason); return existing; }
        const total = yield* totalFor(payment);
        const pending = yield get("SELECT COALESCE(SUM(amount_cents),0) AS total FROM refund_requests WHERE payment_id = ? " +
          "AND state NOT IN ('succeeded','failed','canceled')", [payment.id]);
        const remaining = Number(payment.amount_cents) - total - Number(pending.total);
        const cents = requestedAmount == null ? remaining : requestedAmount;
        if (!Number.isSafeInteger(cents) || cents <= 0 || cents > remaining) {
          throw failure("Montant remboursable insuffisant ou autre tentative en attente; vérifiez les remboursements", 409, "REFUND_NOT_STARTED");
        }
        yield run("INSERT INTO refund_requests (request_id, order_id, payment_id, requested_amount_cents, amount_cents, reason, state, created_at_ms) " +
          "VALUES (?,?,?,?,?,?,?,?)", [requestId, orderId, payment.id, requestedAmount, cents, reason, "reserved", now()]);
        return yield get("SELECT * FROM refund_requests WHERE order_id = ? AND request_id = ?", [orderId, requestId]);
      }, true);
    }
    if (attempt.stripe_refund_id) return currentReceipt(attempt);
    let refund;
    if (now() < Number(attempt.created_at_ms) || now() - Number(attempt.created_at_ms) >= SAFE_RETRY_MS) {
      throw failure("Ancienne tentative à rapprocher : aucun nouveau remboursement envoyé", 409, "REFUND_RECONCILIATION_REQUIRED");
    } else {
      refund = await stripe.refunds.create({
        payment_intent: payment.stripe_payment_intent_id,
        amount: Number(attempt.amount_cents),
        ...(attempt.reason ? { reason: "requested_by_customer" } : {}),
        metadata: { admin_reason: attempt.reason, deli_refund_request: requestId },
      }, { idempotencyKey: "deli-refund-v1-" + orderId + "-" + requestId });
    }
    validateRefund(refund, payment);
    if (refund.amount !== Number(attempt.amount_cents) || refund.metadata?.deli_refund_request !== requestId) {
      throw new Error("Refund provider receipt does not match request");
    }
    if ((await record(payment, [refund])).review) {
      throw failure("Rapprochement du remboursement requis", 409, "REFUND_RECONCILIATION_REQUIRED");
    }
    return receipt(payment, await loadAttempt(orderId, requestId));
  }

  async function handleCharge(charge) {
    const binding = await db(function* () {
      const row = yield get("SELECT order_id FROM payments WHERE stripe_payment_intent_id = ?", [providerId(charge.payment_intent)]);
      if (!row) throw new Error("Refund payment binding not yet persisted");
      return yield* paymentFor(row.order_id);
    });
    if ((binding.stripe_charge_id && binding.stripe_charge_id !== charge.id) || charge.currency !== binding.currency ||
        Number(charge.amount) !== Number(binding.amount_cents)) throw new Error("Refund binding mismatch");
    const refunds = await listRefunds(getStripe(), { charge: charge.id });
    return record(binding, refunds);
  }

  async function handleRefund(refund) {
    const payment = await db(function* () {
      const row = yield get("SELECT order_id FROM payments WHERE stripe_payment_intent_id = ?", [providerId(refund.payment_intent)]);
      return row ? yield* paymentFor(row.order_id) : null;
    });
    if (!payment) return; // A shared Stripe account may contain other products.
    const refunds = await listRefunds(getStripe(), { payment_intent: payment.stripe_payment_intent_id });
    return record(payment, refunds);
  }

  return { init, refundOrder, handleCharge, handleRefund };
}

module.exports = { createRefundService, listRefunds, requestAmount };

