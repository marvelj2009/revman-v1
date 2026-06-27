import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ghsToPesewas, pesewasToGhs, roundPesewas } from '../src/domain/money.js';

test('ghsToPesewas converts whole and fractional cedis', () => {
  assert.equal(ghsToPesewas('450.00'), 45000);
  assert.equal(ghsToPesewas('450'), 45000);
  assert.equal(ghsToPesewas('0.05'), 5);
  assert.equal(ghsToPesewas(12.5), 1250);
});

test('ghsToPesewas rejects invalid money', () => {
  assert.throws(() => ghsToPesewas('12.345'));
  assert.throws(() => ghsToPesewas('abc'));
});

test('pesewasToGhs formats with two decimals', () => {
  assert.equal(pesewasToGhs(45000), '450.00');
  assert.equal(pesewasToGhs(5), '0.05');
  assert.equal(pesewasToGhs(1250), '12.50');
});

test('round trip is lossless', () => {
  for (const v of ['0.00', '0.01', '99.99', '12345.67']) {
    assert.equal(pesewasToGhs(ghsToPesewas(v)), v);
  }
});

test('roundPesewas rounds to whole pesewa', () => {
  assert.equal(roundPesewas(100.4), 100);
  assert.equal(roundPesewas(100.5), 101);
});
