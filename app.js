import { calculate, DEFAULT_PROFILE, validProfile, totalFood, validFood, localDate } from './calculator.js';
import { decimal, readMeasurements } from './measurements.js';

const $ = id => document.getElementById(id);
const number = value => new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(value);
const STORAGE_KEY = 'daily-macros-v1';
let savedProfile = null;
let logs = {};
let currentUnits = 'metric';
let displayedMeasurements;
let date = localDate();

function readStorage() {
 try {
  const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
  savedProfile = null;
  logs = {};
  if (validProfile(raw?.profile)) savedProfile = raw.profile;
  if (raw?.logs && typeof raw.logs === 'object' && !Array.isArray(raw.logs)) {
    logs = Object.fromEntries(Object.entries(raw.logs)
      .filter(([key, foods]) => /^\d{4}-\d{2}-\d{2}$/.test(key) && Array.isArray(foods))
      .map(([key, foods]) => [key, foods.filter(validFood)]));
  }
 } catch { /* Ignore invalid or unavailable stored data. */ }
}
readStorage();

function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ profile: savedProfile, logs })); }
  catch { $('storage-message').hidden = false; }
}

function measurementFields() {
  return Object.fromEntries(['height', 'feet', 'inches', 'weight'].map(key => [key, $(key).value]));
}

function validateDecimal(input) {
  const value = decimal(input.value);
  const min = Number(input.getAttribute('min'));
  const max = Number(input.getAttribute('max'));
  input.setCustomValidity(Number.isFinite(value) && value >= min && value <= max
    ? '' : `Enter a number from ${min} to ${max}. Use a dot or comma for decimals.`);
}

document.querySelectorAll('input[inputmode="decimal"]').forEach(input => {
  input.addEventListener('input', () => validateDecimal(input));
});

function showMeasurements(height, weight, units) {
  const us = units === 'us';
  $('metric-height').hidden = us;
  $('us-height').hidden = !us;
  $('height').disabled = us;
  $('feet').disabled = !us;
  $('inches').disabled = !us;
  $('weight').min = us ? '66.1' : '30';
  $('weight').max = us ? '661.4' : '300';
  $('weight-unit').textContent = us ? 'lb' : 'kg';
  if (Number.isFinite(height) && height > 0) {
    $('height').value = (Math.round(height * 10) / 10).toFixed(1).replace(/\.0$/, '');
    const inches = Math.round(height / 2.54 * 10) / 10;
    $('feet').value = Math.floor(inches / 12);
    $('inches').value = (Math.round((inches % 12) * 10) / 10).toFixed(1).replace(/\.0$/, '');
  } else { $('height').value = ''; $('feet').value = ''; $('inches').value = ''; }
  $('weight').value = Number.isFinite(weight) && weight > 0 ? (Math.round(weight * (us ? 2.2046226218 : 1) * 10) / 10).toFixed(1).replace(/\.0$/, '') : '';
  currentUnits = units;
  document.querySelector(`input[name="units"][value="${units}"]`).checked = true;
  $('height-field').querySelector('label').htmlFor = us ? 'feet' : 'height';
  displayedMeasurements = { height, weight, fields: measurementFields() };
  for (const id of ['height', 'inches', 'weight']) validateDecimal($(id));
}

function measurements() {
  return readMeasurements(measurementFields(), currentUnits, displayedMeasurements);
}

function readProfile() {
  const { height, weight } = measurements();
  return { units: currentUnits, age: +$('age').value, sex: $('sex').value, height, weight, activity: $('activity').value, goal: document.querySelector('input[name="goal"]:checked').value };
}

function renderTargets(profile, isExample = false) {
  const target = calculate(profile);
  for (const key of ['calories', 'protein', 'carbs', 'fat']) $(key === 'calories' ? 'calorie-target' : `${key}-target`).textContent = number(target[key]);
  for (const key of ['protein', 'carbs', 'fat']) $(`${key}-bar`).style.width = `${target[key] * (key === 'fat' ? 9 : 4) / target.calories * 100}%`;
  $('results-title').textContent = isExample ? 'A starting point for you.' : 'Your daily targets.';
  const goals = { lose: 'A gentle step toward losing fat', maintain: 'A little balance, every day', gain: 'A little extra to help you grow' };
  $('result-context').textContent = isExample ? 'Example plan · make it yours with your details' : goals[profile.goal];
  $('floor-note').hidden = !target.floorApplied;
  $('track-link').hidden = isExample;
  $('result-footer-text').hidden = !isExample;
  return target;
}

document.querySelectorAll('input[name="units"]').forEach(input => input.addEventListener('change', event => {
  const { height, weight } = measurements();
  showMeasurements(height, weight, event.target.value);
}));

$('calculator-form').addEventListener('submit', event => {
  event.preventDefault();
  const profile = readProfile();
  if (!validProfile(profile)) {
    $('form-error').textContent = 'Please use an age of 18–100, height of 100–250 cm (about 3 ft 3 in–8 ft 2 in), and weight of 30–300 kg (about 66–661 lb).';
    $('form-error').hidden = false;
    return;
  }
  $('form-error').hidden = true;
  // Another tab or installed window may have changed the log since startup.
  readStorage();
  savedProfile = profile;
  save();
  const targets = renderTargets(profile);
  $('result-announcement').textContent = `Your daily targets: ${number(targets.calories)} calories, ${targets.protein} grams protein, ${targets.carbs} grams carbs, and ${targets.fat} grams fat.`;
  renderDay();
  $('results').focus({ preventScroll: true });
  $('results').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'center' });
});

function currentFoods() { return logs[date] || []; }

function renderDay() {
  $('no-targets').hidden = !!savedProfile;
  $('tracker-content').hidden = !savedProfile;
  if (!savedProfile) return;
  const target = calculate(savedProfile);
  const foods = currentFoods();
  const total = totalFood(foods);
  const remaining = target.calories - total.calories;
  $('remaining-calories').textContent = remaining >= 0 ? `${number(remaining)} calories left in your day` : `${number(-remaining)} calories above your target`;
  $('daily-stats').replaceChildren();
  for (const key of ['calories', 'protein', 'carbs', 'fat']) {
    const div = document.createElement('div');
    div.className = 'daily-stat';
    const label = document.createElement('span');
    label.textContent = key[0].toUpperCase() + key.slice(1);
    const amount = document.createElement('strong');
    amount.textContent = number(total[key]);
    const goal = document.createElement('small');
    goal.textContent = ` / ${number(target[key])}${key === 'calories' ? '' : ' g'}`;
    amount.append(goal);
    const progress = document.createElement('progress');
    progress.max = target[key];
    progress.value = Math.min(total[key], target[key]);
    progress.setAttribute('aria-label', `${label.textContent}: ${number(total[key])} of ${number(target[key])}${key === 'calories' ? ' calories' : ' grams'}`);
    div.append(label, amount, progress);
    $('daily-stats').append(div);
  }
  $('meal-count').textContent = `${foods.length} ${foods.length === 1 ? 'entry' : 'entries'}`;
  $('food-list').replaceChildren();
  if (!foods.length) {
    const empty = document.createElement('div');
    empty.className = 'empty-log';
    empty.innerHTML = '<span aria-hidden="true">✳</span><h3>A fresh plate.</h3><p>Nothing here yet. Add your first meal and make a little progress.</p>';
    $('food-list').append(empty);
  }
  for (const food of foods) {
    const row = document.createElement('div');
    row.className = 'food-item';
    const info = document.createElement('div');
    const name = document.createElement('h3');
    name.textContent = food.name;
    const calories = document.createElement('p');
    calories.textContent = `${number(food.calories)} cal · ${number(food.protein)} g protein · ${number(food.carbs)} g carbs · ${number(food.fat)} g fat`;
    info.append(name, calories);
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'delete-food';
    remove.textContent = '×';
    remove.setAttribute('aria-label', `Remove ${food.name}`);
    remove.addEventListener('click', () => {
      readStorage();
      const index = currentFoods().findIndex(item => item.id === food.id);
      if (index !== -1) logs[date].splice(index, 1);
      save();
      renderDay();
      $('log-announcement').textContent = `${food.name} removed.`;
    });
    row.append(info, remove);
    $('food-list').append(row);
  }
}

$('food-form').addEventListener('submit', event => {
  event.preventDefault();
  readStorage();
  if (!savedProfile) return;
  const food = { id: crypto.randomUUID(), name: $('food-name').value.trim() };
  for (const key of ['calories', 'protein', 'carbs', 'fat']) food[key] = decimal($(`food-${key}`).value);
  if (!validFood(food)) {
    $('food-error').textContent = 'Add a food name, calories, and valid amounts for each macro.';
    $('food-error').hidden = false;
    return;
  }
  $('food-error').hidden = true;
  logs[date] = [...currentFoods(), food];
  save();
  renderDay();
  $('food-form').reset();
  $('log-announcement').textContent = `${food.name} added to your day.`;
  $('food-name').focus();
});

$('log-date').value = date;
$('log-date').addEventListener('change', event => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(event.target.value)) { event.target.value = date; return; }
  date = event.target.value;
  renderDay();
});

function navigate() {
  const today = location.hash === '#today';
  $('calculator-view').hidden = today;
  $('today-view').hidden = !today;
  document.querySelectorAll('.nav-link').forEach(link => {
    const active = link.hash === (today ? '#today' : '#calculator');
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  if (today) {
    const now = localDate();
    if (now !== date) { date = now; $('log-date').value = date; }
    renderDay();
  }
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', navigate);

const initial = savedProfile || DEFAULT_PROFILE;
for (const key of ['age', 'sex', 'activity']) $(key).value = initial[key];
document.querySelector(`input[name="goal"][value="${initial.goal}"]`).checked = true;
showMeasurements(initial.height, initial.weight, initial.units);
renderTargets(initial, !savedProfile);
navigate();

window.addEventListener('storage', event => {
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  readStorage();
  renderTargets(savedProfile || DEFAULT_PROFILE, !savedProfile);
  renderDay();
});

// Registration failure must never prevent calculating or using the log.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
