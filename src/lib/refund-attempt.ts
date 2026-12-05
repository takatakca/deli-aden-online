type AttemptStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;
type SavedAttempt = { id: string; amountCents: number | null; reason: string };
type AttemptLog = { current: SavedAttempt | null; completed: SavedAttempt | null };
type RefundResult = { refund_status: string };
const storageKey = (orderId: number) => "deli-refund-attempt:" + orderId;

function readLog(storage: AttemptStorage, orderId: number): AttemptLog {
  const raw = storage.getItem(storageKey(orderId));
  if (!raw) return { current: null, completed: null };
  let saved: AttemptLog;
  try { saved = JSON.parse(raw); } catch { throw new Error("Une ancienne demande doit être vérifiée avant un nouveau remboursement."); }
  if (!saved || typeof saved !== "object" || !("current" in saved) || !("completed" in saved)) {
    throw new Error("Une ancienne demande doit être vérifiée avant un nouveau remboursement.");
  }
  for (const attempt of [saved.current, saved.completed]) {
    if (attempt !== null && (!attempt || typeof attempt.id !== "string" || !/^[a-z0-9_-]{16,80}$/.test(attempt.id) ||
        typeof attempt.reason !== "string" || (attempt.amountCents !== null &&
          (!Number.isSafeInteger(attempt.amountCents) || attempt.amountCents <= 0)))) {
      throw new Error("Une ancienne demande doit être vérifiée avant un nouveau remboursement.");
    }
  }
  return saved;
}

function writeLog(storage: AttemptStorage, orderId: number, log: AttemptLog) {
  const raw = JSON.stringify(log);
  storage.setItem(storageKey(orderId), raw);
  if (storage.getItem(storageKey(orderId)) !== raw) {
    throw new Error("Impossible de conserver cette demande en sécurité. Aucun nouveau remboursement envoyé.");
  }
}

export function pendingRefundAttempt(storage: AttemptStorage, orderId: number) {
  return readLog(storage, orderId).current;
}

export function prepareRefundAttempt(
  storage: AttemptStorage, orderId: number, amount?: number, reason?: string,
  makeId: () => string = () => crypto.randomUUID(), observedCompletion?: string | null,
): SavedAttempt {
  const cents = amount == null ? null : Math.round(amount * 100);
  if (!Number.isSafeInteger(orderId) || orderId <= 0 ||
      (amount != null && (!Number.isFinite(amount) || !Number.isSafeInteger(cents) ||
        Number(cents) <= 0 || Math.abs(amount * 100 - Number(cents)) > 0.000001))) {
    throw new Error("Montant ou commande invalide");
  }
  const normalizedReason = (reason || "").trim().slice(0, 200);
  const log = readLog(storage, orderId);
  // A tab that was already waiting when another tab completed must replay that intention.
  const completedWhileWaiting = observedCompletion !== undefined && log.completed?.id !== observedCompletion;
  const saved = log.current || (completedWhileWaiting ? log.completed : null);
  if (saved) {
    if (saved.amountCents !== cents || saved.reason !== normalizedReason) {
      throw new Error("Une demande reste à confirmer. Reprenez son montant et sa raison avant d'en créer une autre.");
    }
    return saved;
  }
  const attempt = { id: makeId(), amountCents: cents, reason: normalizedReason };
  if (!/^[a-z0-9_-]{16,80}$/.test(attempt.id)) throw new Error("Identifiant de remboursement indisponible");
  writeLog(storage, orderId, { ...log, current: attempt });
  return attempt;
}

export function finishRefundAttempt(storage: AttemptStorage, orderId: number, requestId: string, completed = true) {
  const log = readLog(storage, orderId);
  if (log.current?.id === requestId) {
    writeLog(storage, orderId, { current: null, completed: completed ? log.current : log.completed });
  }
}

export async function coordinateRefundAttempt<T extends RefundResult>(
  storage: AttemptStorage, locks: Pick<LockManager, "request"> | undefined,
  orderId: number, amount: number | undefined, reason: string | undefined,
  send: (attempt: SavedAttempt) => Promise<T>, makeId: () => string = () => crypto.randomUUID(),
): Promise<T> {
  if (!locks?.request) throw new Error("Ce navigateur ne permet pas de sécuriser la reprise. Aucun remboursement envoyé.");
  const observedCompletion = readLog(storage, orderId).completed?.id || null;
  return locks.request(storageKey(orderId), { mode: "exclusive" }, async () => {
    const wasUncertain = readLog(storage, orderId).current !== null;
    const attempt = prepareRefundAttempt(storage, orderId, amount, reason, makeId, observedCompletion);
    try {
      const result = await send(attempt);
      if (["succeeded", "failed", "canceled"].includes(result.refund_status)) {
        finishRefundAttempt(storage, orderId, attempt.id);
      }
      return result;
    } catch (error) {
      // This response can prove only that this call did not start a refund. It cannot
      // erase uncertainty about an earlier call whose successful response was lost.
      if (!wasUncertain && error && typeof error === "object" && "code" in error && error.code === "REFUND_NOT_STARTED") {
        finishRefundAttempt(storage, orderId, attempt.id, false);
      }
      throw error;
    }
  });
}

