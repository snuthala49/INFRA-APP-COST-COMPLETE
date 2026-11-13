import assert from 'node:assert/strict';
import test from 'node:test';

import { parseQuantity } from '../lib/quantity.mjs';

test('required quantities distinguish blank from zero', () => {
  assert.throws(() => parseQuantity('', 'CPU'), /non-negative number/);
  assert.equal(parseQuantity('0', 'CPU'), 0);
  assert.equal(parseQuantity(' 2.5 ', 'RAM'), 2.5);
});

test('optional quantities default only when blank', () => {
  assert.equal(parseQuantity('', 'Network', true), 0);
  assert.equal(parseQuantity('0', 'Network', true), 0);
  assert.equal(parseQuantity('.5', 'Network', true), 0.5);
});

test('invalid, negative and non-finite quantities are rejected', () => {
  for (const value of ['abc', '-1', 'Infinity', 'NaN', '1e10', '1,000']) {
    assert.throws(() => parseQuantity(value, 'Storage'), /non-negative number/);
  }
  assert.throws(() => parseQuantity('9'.repeat(400), 'Storage'), /finite number/);
});