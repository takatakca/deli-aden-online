"use strict";
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const Stripe = require("stripe");

function provider() {
  const state = { records: [], keys: new Map(), posts: [], effects: 0, listCalls: [], loseResponse: false, failBeforeCreate: false, nextStatus: "succeeded" };
  const refunds = {
    async list(params) {
      state.listCalls.push(params);
      if (state.listOverride) return state.listOverride(params);
      const records = state.records.filter(r => (!params.payment_intent || r.payment_intent === params.payment_intent) &&
        (!params.charge || r.charge === params.charge));
      const start = params.starting_after ? records.findIndex(r => r.id === params.starting_after) + 1 : 0;
      return { data: structuredClone(records.slice(start, start + 100)), has_more: start + 100 < records.length };
    },
    async create(params, options) {
      state.posts.push({ params: structuredClone(params), options });
      assert.ok(options?.idempotencyKey, "every financial POST must be idempotent");
      if (state.failBeforeCreate) { state.failBeforeCreate = false; throw new Error("synthetic connection failed"); }
      let saved = state.keys.get(options.idempotencyKey);
      if (saved) assert.deepEqual(params, saved.params, "retry parameters must remain identical");
      else {
        const refund = {
          id: "re_" + randomUUID().replaceAll("-", ""), amount: params.amount, status: state.nextStatus,
          currency: "cad", charge: "ch_refund_test", payment_intent: params.payment_intent,
          metadata: params.metadata, reason: params.reason || null,
        };
        saved = { params: structuredClone(params), refund };
        state.keys.set(options.idempotencyKey, saved);
        state.records.push(refund);
        state.effects++;
      }
      if (state.loseResponse) { state.loseResponse = false; throw new Error("synthetic response lost after provider success"); }
      await new Promise(resolve => setImmediate(resolve));
      return structuredClone(saved.refund);
    },
    async retrieve(id) {
      const r = state.records.find(r => r.id === id);
      if (!r) throw new Error("unknown synthetic refund");
      return structuredClone(r);
    },
  };
  return { state, client: { refunds, webhooks: new Stripe("sk_test_refund_provider_synthetic_only").webhooks } };
}


module.exports = { provider };
