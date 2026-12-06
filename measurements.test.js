import test from 'node:test';
import assert from 'node:assert/strict';
import { decimal, readMeasurements } from './measurements.js';
import { calculate, DEFAULT_PROFILE } from './calculator.js';

test('decimal commas stay decimal, ambiguous or malformed numbers are rejected', () => {
  assert.equal(decimal('30,0'), 30);
  assert.equal(decimal('82.5'), 82.5);
  assert.equal(decimal('12,5'), 12.5);
  assert.equal(decimal('.5'), 0.5);
  assert.equal(decimal(',5'), 0.5);
  for (const value of ['', ' ', '1,2.3', '30,,0', '3e2', 'Infinity', '1 000']) assert.ok(Number.isNaN(decimal(value)));
});

test('unmodified rounded fields preserve full precision across repeated unit changes', () => {
  const original = { height: (5 * 12 + 10) * 2.54, weight: 180 / 2.2046226218 };
  let current = original;
  for (let i = 0; i < 20; i++) {
    const units = i % 2 ? 'us' : 'metric';
    const fields = { height: current.height.toFixed(1), feet: '5', inches: '10', weight: (current.weight * (units === 'us' ? 2.2046226218 : 1)).toFixed(1) };
    current = readMeasurements(fields, units, { ...current, fields: { ...fields } });
    assert.deepEqual(current, original);
    assert.deepEqual(calculate({ ...DEFAULT_PROFILE, ...current }), calculate({ ...DEFAULT_PROFILE, ...original }));
  }
});

test('editing one dimension preserves the untouched dimension and parses commas', () => {
  const fields = { height: '177.8', feet: '5', inches: '10', weight: '81.6' };
  const previous = { height: 177.8, weight: 180 / 2.2046226218, fields };
  assert.deepEqual(readMeasurements({ ...fields, height: '180,5' }, 'metric', previous), { height: 180.5, weight: previous.weight });
  assert.deepEqual(readMeasurements({ ...fields, weight: '30,0' }, 'metric', previous), { height: previous.height, weight: 30 });
  assert.ok(Number.isNaN(readMeasurements({ ...fields, weight: '' }, 'metric', previous).weight));
});
