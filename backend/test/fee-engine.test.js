import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeBillAmount, findFeeItem } from '../src/domain/fee-engine.js';

const schedule = {
  version: 3,
  items: [
    { structureType: 'billboard', zoneClass: 'A', basis: 'per_sqm', amount: 500 }, // GHS 5.00 / sqm
    { structureType: 'billboard', zoneClass: null, basis: 'per_sqm', amount: 300 }, // default
    { structureType: 'banner', zoneClass: null, basis: 'flat', amount: 8000 },      // GHS 80.00
    { structureType: 'signboard', zoneClass: null, basis: 'per_face', amount: 2500 }, // GHS 25 / face
  ],
};

test('per_sqm uses width x height x rate (zone A)', () => {
  // 6m x 3m = 18 sqm * 500 = 9000 pesewas = GHS 90.00
  const amt = computeBillAmount(
    { type: 'billboard', zoneClass: 'A', widthM: 6, heightM: 3 },
    schedule,
  );
  assert.equal(amt, 9000);
});

test('falls back to default zone item when zone class not matched', () => {
  const amt = computeBillAmount(
    { type: 'billboard', zoneClass: 'Z', widthM: 6, heightM: 3 },
    schedule,
  );
  assert.equal(amt, 5400); // 18 * 300
});

test('flat basis ignores dimensions', () => {
  assert.equal(computeBillAmount({ type: 'banner' }, schedule), 8000);
});

test('per_face multiplies by face count', () => {
  assert.equal(computeBillAmount({ type: 'signboard', faces: 2 }, schedule), 5000);
  assert.equal(computeBillAmount({ type: 'signboard' }, schedule), 2500); // defaults to 1 face
});

test('throws when no fee item matches', () => {
  assert.throws(() => computeBillAmount({ type: 'transit' }, schedule));
});

test('per_sqm requires positive dimensions', () => {
  assert.throws(() =>
    computeBillAmount({ type: 'billboard', zoneClass: 'A', widthM: 0, heightM: 3 }, schedule),
  );
});

test('findFeeItem prefers exact zone over default', () => {
  const item = findFeeItem(schedule, { structureType: 'billboard', zoneClass: 'A' });
  assert.equal(item.amount, 500);
});
