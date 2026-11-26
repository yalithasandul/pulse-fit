/* Body maths, using standard published formulas.
   - BMI = kg / m^2, WHO adult categories
   - BMR: Mifflin-St Jeor (1990), the equation most dietitians use today
   - TDEE = BMR x activity factor
   - Calories burned = MET x body weight (kg) x hours (Compendium of Physical Activities values) */

export const KG_PER_LB = 0.45359237;
export const CM_PER_IN = 2.54;
export const kgToLb = (kg) => kg / KG_PER_LB;
export const lbToKg = (lb) => lb * KG_PER_LB;
export const cmToFtIn = (cm) => {
  const inches = cm / CM_PER_IN;
  let ft = Math.floor(inches / 12);
  let inch = Math.round(inches - ft * 12);
  if (inch === 12) { ft += 1; inch = 0; }
  return { ft, inch };
};
export const ftInToCm = (ft, inch) => (ft * 12 + inch) * CM_PER_IN;

export const ACTIVITY = [
  { id: 'sedentary', label: 'Little or no exercise', factor: 1.2 },
  { id: 'light', label: 'Light (1–3 days a week)', factor: 1.375 },
  { id: 'moderate', label: 'Moderate (3–5 days a week)', factor: 1.55 },
  { id: 'active', label: 'Active (6–7 days a week)', factor: 1.725 },
  { id: 'athlete', label: 'Very active (hard training daily)', factor: 1.9 },
];

export function bmi(kg, cm) {
  const m = cm / 100;
  return m > 0 ? kg / (m * m) : 0;
}
export function bmiCategory(b) {
  if (b < 18.5) return { label: 'Underweight', tone: 'warn' };
  if (b < 25) return { label: 'Healthy weight', tone: 'good' };
  if (b < 30) return { label: 'Overweight', tone: 'warn' };
  return { label: 'Obesity', tone: 'bad' };
}
/* weight range that gives a BMI of 18.5–24.9 at this height */
export function healthyRange(cm) {
  const m2 = (cm / 100) ** 2;
  return [18.5 * m2, 24.9 * m2];
}
export function bmr({ sex, kg, cm, age }) {
  return 10 * kg + 6.25 * cm - 5 * age + (sex === 'male' ? 5 : -161);
}
export function tdee(p) {
  const f = ACTIVITY.find((a) => a.id === p.activity)?.factor || 1.375;
  return bmr(p) * f;
}

/* MET values (approximate, Compendium of Physical Activities) */
export const MET = { Strength: 5.0, Cardio: 8.0, Core: 3.8, Mobility: 2.5, Custom: 5.0 };
export function caloriesBurned(category, kg, seconds) {
  return (MET[category] || 4) * kg * (seconds / 3600);
}

export const DEFAULT_BODY = { unit: 'metric', sex: 'female', age: 28, cm: 165, kg: 62, activity: 'light', goal: 'maintain' };
