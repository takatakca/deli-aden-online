"use strict";

// Temporary release safety boundary. Issue #10 tracks complete PostgreSQL
// persistence migration. Do not allow production order/payment/provider intake
// to run through the legacy MySQL/SQLite implementation.
function evaluateLiveDatabaseGate(env = process.env) {
  if (env.NODE_ENV !== "production" || env.DELI_LIVE_ORDERING !== "true") {
    return { allowed: true, reason: null };
  }
  return {
    allowed: false,
    reason: "LIVE_POSTGRES_ADAPTER_NOT_IMPLEMENTED",
  };
}

module.exports = { evaluateLiveDatabaseGate };
