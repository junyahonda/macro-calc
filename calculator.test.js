import test from 'node:test';
import assert from 'node:assert/strict';
import { calculate, DEFAULT_PROFILE, validProfile, validFood, totalFood, localDate, ACTIVITY, GOALS } from './calculator.js';

test('Mifflin–St Jeor reference case and rounded macro energy balance', () => {
  const result = calculate(DEFAULT_PROFILE);
  assert.equal(result.calories, 2630);
  assert.equal(result.protein, 120);
  assert.equal(result.fat, 73);
  assert.equal(result.carbs, 373);
  assert.ok(Math.abs(result.protein * 4 + result.carbs * 4 + result.fat * 9 - result.calories) <= 2);
});

test('sex, activity and goal affect calorie estimates as expected', () => {
  assert.equal(calculate({ ...DEFAULT_PROFILE, sex: 'female' }).calories, 2380);
  assert.equal(calculate({ ...DEFAULT_PROFILE, goal: 'lose' }).calories, 2240);
  assert.equal(calculate({ ...DEFAULT_PROFILE, goal: 'gain' }).calories, 2900);
  assert.ok(calculate({ ...DEFAULT_PROFILE, activity: 'active' }).calories > calculate(DEFAULT_PROFILE).calories);
  const us = { ...DEFAULT_PROFILE, units: 'us' };
  assert.deepEqual(calculate(us), calculate(DEFAULT_PROFILE), 'unit selection never changes canonical kg/cm math');
});

test('all supported profile extremes produce positive, energy-balanced targets', () => {
  for (const sex of ['male', 'female']) for (const age of [18, 100]) for (const weight of [30, 300]) for (const height of [100, 250]) for (const activity of Object.keys(ACTIVITY)) for (const goal of Object.keys(GOALS)) {
    const result = calculate({ units: 'metric', sex, age, weight, height, activity, goal });
    assert.ok(result.calories >= (sex === 'male' ? 1500 : 1200));
    assert.ok(result.carbs > 0 && result.protein > 0 && result.fat > 0);
    assert.ok(Math.abs(result.protein * 4 + result.carbs * 4 + result.fat * 9 - result.calories) <= 2);
  }
});

test('minimum calories are explicit and invalid profiles cannot calculate', () => {
  assert.equal(calculate({ ...DEFAULT_PROFILE, sex: 'female', weight: 40, height: 150, activity: 'sedentary', goal: 'lose' }).floorApplied, true);
  for (const invalid of [{ age: 17 }, { age: 30.5 }, { height: NaN }, { weight: -1 }, { activity: '__proto__' }, { goal: 'unknown' }, { sex: 'unknown' }]) {
    assert.equal(validProfile({ ...DEFAULT_PROFILE, ...invalid }), false);
    assert.throws(() => calculate({ ...DEFAULT_PROFILE, ...invalid }), RangeError);
  }
});

test('food entries require bounded, finite nutrients; totals support decimals', () => {
  const food = { id: '1', name: 'Oats', calories: 350, protein: 12.5, carbs: 60, fat: 7 };
  assert.equal(validFood(food), true);
  assert.equal(validFood({ ...food, name: ' ' }), false);
  assert.equal(validFood({ ...food, calories: Infinity }), false);
  assert.equal(validFood({ ...food, protein: -5 }), false);
  assert.deepEqual(totalFood([food, food]), { calories: 700, protein: 25, carbs: 120, fat: 14 });
  assert.deepEqual(totalFood([]), { calories: 0, protein: 0, carbs: 0, fat: 0 });
});

test('day keys use the local calendar date, not UTC', () => {
  assert.equal(localDate(new Date(2026, 0, 2, 0, 5)), '2026-01-02');
});
