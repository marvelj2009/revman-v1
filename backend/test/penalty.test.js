import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computePenalties, monthsBetween } from '../src/domain/penalty.js';

const rules = { penaltyPct: 10, interestPctPerMonth: 2 };

test('not overdue yields no penalty or interest', () => {
  const r = computePenalties(
    { outstanding: 10000, dueDate: '2026-12-31' },
    '2026-06-23',
    rules,
  );
  assert.deepEqual(r, { penalty: 0, interest: 0, monthsOverdue: 0, totalDue: 10000 });
});

test('overdue applies one-off penalty plus monthly interest', () => {
  // outstanding GHS 100.00, 3 months overdue
  const r = computePenalties(
    { outstanding: 10000, dueDate: '2026-01-01' },
    '2026-04-01',
    rules,
  );
  assert.equal(r.penalty, 1000); // 10%
  assert.equal(r.monthsOverdue, 3);
  assert.equal(r.interest, 600); // 2% * 3 months
  assert.equal(r.totalDue, 11600);
});

test('fully paid bill accrues nothing', () => {
  const r = computePenalties(
    { outstanding: 0, dueDate: '2020-01-01' },
    '2026-06-23',
    rules,
  );
  assert.equal(r.totalDue, 0);
});

test('monthsBetween counts completed months only', () => {
  assert.equal(monthsBetween('2026-01-01', '2026-04-01'), 3);
  assert.equal(monthsBetween('2026-01-15', '2026-02-10'), 0); // not a full month
  assert.equal(monthsBetween('2026-04-01', '2026-01-01'), 0); // negative -> 0
});
