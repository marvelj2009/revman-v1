import { IdempotencyStore } from './idempotency.js';

/**
 * Reconcile a batch of offline-captured field actions on the server.
 *
 * Each action: { idempotencyKey, type, payload, deviceTs, gps, serverReceivedAt? }
 * `apply(action)` produces the canonical server record for a NEW action and must
 * be deterministic per key. Duplicates (same idempotencyKey) — whether within one
 * batch or across re-syncs — are NEVER re-applied.
 *
 * This is the guarantee behind acceptance criterion AC-OFFLINE:
 * a forced outage + replayed queue yields zero data loss and zero duplicates.
 *
 * @returns {{ results: Array, summary: {total:number, applied:number, duplicates:number} }}
 */
export function reconcileBatch(actions, apply, store = new IdempotencyStore()) {
  const results = [];
  let applied = 0;
  let duplicates = 0;

  for (const action of actions) {
    if (!action || !action.idempotencyKey) {
      throw new Error('every action requires an idempotencyKey');
    }
    const { result, replayed } = store.process(action.idempotencyKey, () => {
      const record = apply(action);
      // Preserve field provenance: device clock and GPS where the action happened.
      return {
        ...record,
        deviceTs: action.deviceTs ?? null,
        gps: action.gps ?? null,
        serverReceivedAt: action.serverReceivedAt ?? null,
      };
    });
    if (replayed) duplicates += 1;
    else applied += 1;
    results.push({ idempotencyKey: action.idempotencyKey, canonical: result, duplicate: replayed });
  }

  return { results, summary: { total: actions.length, applied, duplicates } };
}
