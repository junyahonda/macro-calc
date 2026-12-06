export const ACTIVITY = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, veryActive: 1.9 };
export const GOALS = { lose: 0.85, maintain: 1, gain: 1.1 };
export const DEFAULT_PROFILE = { units: 'metric', age: 30, sex: 'male', height: 175, weight: 75, activity: 'moderate', goal: 'maintain' };

export function validProfile(profile) {
  return profile && ['metric', 'us'].includes(profile.units)
    && ['male', 'female'].includes(profile.sex)
    && Number.isFinite(profile.age) && Number.isInteger(profile.age) && profile.age >= 18 && profile.age <= 100
    && Number.isFinite(profile.height) && profile.height >= 100 && profile.height <= 250
    && Number.isFinite(profile.weight) && profile.weight >= 30 && profile.weight <= 300
    && Object.hasOwn(ACTIVITY, profile.activity) && Object.hasOwn(GOALS, profile.goal);
}

export function calculate(profile) {
  if (!validProfile(profile)) throw new RangeError('Please check your details.');
  const resting = 10 * profile.weight + 6.25 * profile.height - 5 * profile.age + (profile.sex === 'male' ? 5 : -161);
  const maintenance = resting * ACTIVITY[profile.activity];
  const minimum = profile.sex === 'male' ? 1500 : 1200;
  const requested = maintenance * GOALS[profile.goal];
  const calories = Math.round(Math.max(requested, minimum) / 10) * 10;
  const protein = Math.round(Math.min(profile.weight * 1.6, calories * 0.35 / 4));
  const fat = Math.round(calories * 0.25 / 9);
  const carbs = Math.round((calories - protein * 4 - fat * 9) / 4);
  return { calories, protein, fat, carbs, maintenance: Math.round(maintenance / 10) * 10, floorApplied: requested < minimum };
}

export function totalFood(foods) {
  return foods.reduce((total, food) => {
    for (const key of ['calories', 'protein', 'carbs', 'fat']) total[key] += food[key];
    return total;
  }, { calories: 0, protein: 0, carbs: 0, fat: 0 });
}

export function validFood(food) {
  return food && typeof food.id === 'string' && typeof food.name === 'string' && food.name.trim().length > 0 && food.name.length <= 80
    && ['calories', 'protein', 'carbs', 'fat'].every(key => Number.isFinite(food[key]) && food[key] >= 0 && food[key] <= (key === 'calories' ? 10000 : 1000))
    && food.calories > 0;
}

export function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
