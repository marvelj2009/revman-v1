import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeCommission } from '../src/domain/commission.js';
import { IdempotencyStore } from '../src/domain/idempotency.js';

test('commission is a percentage of the payment', () => {
  assert.equal(computeCommission(45000, 15), 6750); // GHS 450 @ 15% = GHS 67.50
  assert.equal(computeCommission(10000, 40), 4000); // the proposal's 40% case
});

test('commission rounds to whole pesewa', () => {
  assert.equal(computeCommission(333, 33.5), 112); // 333 * 0.335 = 111.555 -> 112
});

test('commission rejects out-of-range rates', () => {
  assert.throws(() => computeCommission(1000, -1));
  assert.throws(() => computeCommission(1000, 101));
});

test('idempotency store runs fn once and replays after', () => {
  const store = new IdempotencyStore();
  let calls = 0;
  const run = () => store.process('pay_123', () => { calls += 1; return { id: 'p1', charged: 45000 }; });

  const first = run();
  const second = run();
  const third = run();

  assert.equal(calls, 1, 'fn must run exactly once');
  assert.equal(first.replayed, false);
  assert.equal(second.replayed, true);
  assert.equal(third.replayed, true);
  assert.deepEqual(second.result, first.result, 'replay returns the original result');
});

test('idempotency requires a key', () => {
  const store = new IdempotencyStore();
  assert.throws(() => store.process('', () => 1));
});
