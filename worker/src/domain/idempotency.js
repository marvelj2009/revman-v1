// Prevents double-processing money operations during retries / offline sync.
// In production this is backed by the DB's UNIQUE(idempotency_key) + a row lock;
// the in-memory version here encodes the exact same contract and is fully testable.

export class IdempotencyStore {
  constructor() {
    this._m = new Map();
  }

  has(key) {
    return this._m.has(key);
  }

  get(key) {
    return this._m.get(key);
  }

  /**
   * Run `fn` exactly once per key. On any subsequent call with the same key,
   * return the stored result without running `fn` again.
   * @returns {{ result: any, replayed: boolean }}
   */
  process(key, fn) {
    if (!key) throw new Error('idempotency key is required');
    if (this._m.has(key)) return { result: this._m.get(key), replayed: true };
    const result = fn();
    this._m.set(key, result);
    return { result, replayed: false };
  }
}
