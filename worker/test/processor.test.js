import { test } from 'node:test';
import assert from 'node:assert/strict';
import { processEvent } from '../src/processor.js';

test('payment.recorded computes commission and queues a receipt SMS', () => {
  const { handled, effects } = processEvent({
    type: 'payment.recorded',
    paymentId: 'p1',
    amount: 9000,
    commissionPct: 40,
    contractorId: 'c1',
    payerPhone: '024',
  });
  assert.equal(handled, true);
  const commission = effects.find((e) => e.kind === 'commission.computed');
  const notify = effects.find((e) => e.kind === 'notification.queued');
  assert.equal(commission.amount, 3600); // 40% of 9000
  assert.equal(notify.template, 'receipt');
});

test('bill.overdue accrues penalty + interest and queues a reminder', () => {
  const { effects } = processEvent({
    type: 'bill.overdue',
    billId: 'b1',
    outstanding: 10000,
    dueDate: '2026-01-01',
    asOf: '2026-04-01',
    rules: { penaltyPct: 10, interestPctPerMonth: 2 },
    payerPhone: '024',
  });
  const penalty = effects.find((e) => e.kind === 'penalty.accrued');
  assert.equal(penalty.penalty, 1000);
  assert.equal(penalty.interest, 600);
  assert.equal(penalty.totalDue, 11600);
});

test('sync.batch reconciles without double-applying', () => {
  const actions = [
    { idempotencyKey: 'k1', payload: {} },
    { idempotencyKey: 'k1', payload: {} }, // duplicate
    { idempotencyKey: 'k2', payload: {} },
  ];
  const { effects } = processEvent({ type: 'sync.batch', actions });
  const r = effects.find((e) => e.kind === 'sync.reconciled');
  assert.equal(r.summary.applied, 2);
  assert.equal(r.summary.duplicates, 1);
});

test('unknown events are reported unhandled, not crashed', () => {
  const { handled, effects } = processEvent({ type: 'something.else' });
  assert.equal(handled, false);
  assert.deepEqual(effects, []);
});
