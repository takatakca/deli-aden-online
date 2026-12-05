"use strict";

function createPaymentEventHandlers({ dbApi, rowToOrder, sms, realtime, takatak }) {
  async function readOrder(event) {
    const row = await dbApi.getOrderById(event.orderId);
    if (!row) throw new Error("Payment event order missing");
    return row;
  }

  // Reserved durably before any provider call. Uncertain provider acceptance
  // stays in review; it is never silently treated as permission to send again.
  async function deliverSms(event, admin) {
    let row;
    try { row = await readOrder(event); }
    catch (_) { return { state: "blocked", reason: "order_temporarily_unavailable" }; }
    if (event.type === "payment_failed" && row.payment_status !== "failed") {
      return { state: "skipped", reason: "superseded_payment_failure" };
    }
    if (!admin && ![true, 1, "1"].includes(row.sms_opt_in)) return { state: "skipped", reason: "not_opted_in" };
    const cfg = sms.config();
    if (!cfg.enabled || !cfg.configured) return { state: "blocked", reason: "sms_not_configured" };
    const result = await (admin ? sms.notifyAdmin(rowToOrder(row), event.type) : sms.notifyCustomer(rowToOrder(row), event.type));
    if (result?.ok && result.reason === "duplicate") return { state: "skipped", reason: "existing_sms_receipt" };
    if (result?.ok && typeof result.sid === "string" && /^(SM|MM)[a-f0-9]{32}$/i.test(result.sid)) {
      return { state: "accepted", receipt: result.sid };
    }
    if (["disabled", "not_configured", "client", "admin_phone_not_configured"].includes(result?.reason)) {
      return { state: "blocked", reason: result.reason };
    }
    if (["not_opted_in", "invalid_phone"].includes(result?.reason)) return { state: "skipped", reason: result.reason };
    return { state: "review", reason: "sms_outcome_unknown" };
  }

  return {
    realtime: async event => {
      const row = await readOrder(event);
      realtime.emitAdmin(event.type, { order_id: row.id, order_number: row.order_number,
        ...event.payload, event_key: event.key });
      // At-least-once refresh with the CURRENT status. A delayed event cannot
      // downgrade a refunded order. No SMS or provider call is retried here.
      realtime.emitOrder(row.order_number, "payment_status_changed", {
        order_number: row.order_number, status: row.status, payment_status: row.payment_status || null,
        kind: event.type, event_key: event.key,
      });
      return { state: "published" };
    },
    merchant: async event => {
      const row = await readOrder(event);
      const order = rowToOrder(row);
      return event.type === "payment_succeeded"
        ? takatak.enqueuePayment(event, "merchant.payment.succeeded", {
            order, payment: { amount: event.payload.amount_cents / 100, status: "succeeded" },
          }, row.order_number)
        : takatak.enqueuePayment(event, "merchant.refund.created", {
            order, refund: { amount: event.payload.amount_cents / 100 },
          }, row.order_number);
    },
    sms_customer: event => deliverSms(event, false),
    sms_admin: event => deliverSms(event, true),
  };
}

module.exports = { createPaymentEventHandlers };
