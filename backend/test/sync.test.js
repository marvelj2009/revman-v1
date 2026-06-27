import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reconcileBatch } from '../src/domain/sync.js';
import { IdempotencyStore } from '../src/domain/idempotency.js';

function makePayment(key, amount, ts) {
  return {
    idempotencyKey: key,
    type: 'payment',
    payload: { amount },
    deviceTs: ts,
    gps: { lat: 5.6790, lng: -0.2125 },
  };
}

test('applies each unique action exactly once and preserves provenance', () => {
  let applyCalls = 0;
  const apply = (a) => { applyCalls += 1; return { id: `srv_${a.idempotencyKey}`, amount: a.payload.amount }; };

  const batch = [
    makePayment('pay_a', 45000, '2026-06-23T08:02:11Z'),
    makePayment('pay_b', 12000, '2026-06-23T08:05:00Z'),
  ];
  const { results, summary } = reconcileBatch(batch, apply);

  assert.equal(applyCalls, 2);
  assert.equal(summary.applied, 2);
  assert.equal(summary.duplicates, 0);
  assert.equal(results[0].canonical.gps.lat, 5.6790, 'GPS provenance kept');
  assert.equal(results[0].canonical.deviceTs, '2026-06-23T08:02:11Z', 'device clock kept');
});

test('duplicate keys within one batch are not double-applied', () => {
  let applyCalls = 0;
  const apply = () => { applyCalls += 1; return { id: 'srv_x' }; };

  const batch = [
    makePayment('pay_dup', 45000, '2026-06-23T08:02:11Z'),
    makePayment('pay_dup', 45000, '2026-06-23T08:02:11Z'), // retried on the device
  ];
  const { summary } = reconcileBatch(batch, apply);

  assert.equal(applyCalls, 1, 'money op runs once despite duplicate in batch');
  assert.equal(summary.applied, 1);
  assert.equal(summary.duplicates, 1);
});

test('AC-OFFLINE: replaying the whole queue after an outage causes zero double charges', () => {
  const store = new IdempotencyStore(); // shared = server-side persistence across syncs
  let applyCalls = 0;
  const apply = (a) => { applyCalls += 1; return { id: `srv_${a.idempotencyKey}`, amount: a.payload.amount }; };

  const queue = [
    makePayment('pay_1', 45000, '2026-06-23T08:00:00Z'),
    makePayment('pay_2', 30000, '2026-06-23T08:10:00Z'),
    makePayment('pay_3', 15000, '2026-06-23T08:20:00Z'),
  ];

  // First sync attempt (imagine connection drops AFTER server processed but BEFORE device got the ack)
  const firstSync = reconcileBatch(queue, apply, store);
  assert.equal(firstSync.summary.applied, 3);

  // Device never received acks, so it replays the SAME queue on reconnect.
  const resync = reconcileBatch(queue, apply, store);

  assert.equal(applyCalls, 3, 'each payment applied exactly once across both syncs');
  assert.equal(resync.summary.applied, 0);
  assert.equal(resync.summary.duplicates, 3);
});

test('missing idempotency key is rejected (data-integrity guard)', () => {
  assert.throws(() => reconcileBatch([{ type: 'payment', payload: {} }], () => ({})));
});
