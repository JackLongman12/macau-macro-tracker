import type { Activity, Entry, Food, Nutrients, Profile } from '../types'

const ACTIVITY: Record<Activity, number> = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, very: 1.9 }

/** Mifflin–St Jeor */
export function bmr(p: Profile) {
  return 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'male' ? 5 : -161)
}

export function tdee(p: Profile) {
  return bmr(p) * ACTIVITY[p.activity]
}

export function calorieGoal(p: Profile) {
  if (p.kcalOverride && p.kcalOverride > 0) return Math.round(p.kcalOverride)
  // 1 kg of body fat ≈ 7700 kcal
  const delta = p.goal === 'maintain' ? 0 : ((p.goal === 'lose' ? -1 : 1) * p.rate * 7700) / 7
  const floor = p.sex === 'male' ? 1500 : 1200
  return Math.round(Math.max(floor, tdee(p) + delta) / 10) * 10
}

/**
 * Today's calorie budget. With a watch/health app linked, the base goal assumes a desk-job day
 * and the calories you actually burned are added on top (so activity isn't counted twice).
 */
export function dailyBudget(p: Profile, burned = 0, healthOn = false) {
  if (!healthOn) return { base: calorieGoal(p), burned: 0, total: calorieGoal(p) }
  const base = p.kcalOverride ? Math.round(p.kcalOverride) : calorieGoal({ ...p, activity: 'sedentary' })
  return { base, burned, total: base + burned }
}

export const LB_PER_KG = 2.20462
export const DEFAULT_PROTEIN_PER_LB = 0.7

/**
 * Protein is set from body weight (0.6–0.8 g per lb — more than that is mostly unneeded),
 * fat is a share of calories, and carbs take whatever is left.
 */
export function macroGoals(p: Profile, kcalTotal?: number) {
  const kcal = kcalTotal ?? calorieGoal(p)
  const protein = Math.round(p.weightKg * LB_PER_KG * (p.proteinPerLb ?? DEFAULT_PROTEIN_PER_LB))
  const fat = Math.round((kcal * (p.split.fat || 30)) / 100 / 9)
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4))
  return { kcal, protein, carbs, fat }
}

export const ZERO: Nutrients = { kcal: 0, protein: 0, carbs: 0, fat: 0, sugar: 0, fiber: 0, sodium: 0, satFat: 0 }

export function scale(food: Food, amount: number): Nutrients {
  const k = amount / 100
  const n = food.per100
  return {
    kcal: n.kcal * k,
    protein: n.protein * k,
    carbs: n.carbs * k,
    fat: n.fat * k,
    sugar: (n.sugar ?? 0) * k,
    fiber: (n.fiber ?? 0) * k,
    sodium: (n.sodium ?? 0) * k,
    satFat: (n.satFat ?? 0) * k,
  }
}

export function sum(list: Nutrients[]): Nutrients {
  return list.reduce(
    (a, b) => ({
      kcal: a.kcal + b.kcal,
      protein: a.protein + b.protein,
      carbs: a.carbs + b.carbs,
      fat: a.fat + b.fat,
      sugar: (a.sugar ?? 0) + (b.sugar ?? 0),
      fiber: (a.fiber ?? 0) + (b.fiber ?? 0),
      sodium: (a.sodium ?? 0) + (b.sodium ?? 0),
      satFat: (a.satFat ?? 0) + (b.satFat ?? 0),
    }),
    { ...ZERO },
  )
}

export const entryNutrients = (e: Entry) => scale(e.food, e.amount)
export const totals = (entries: Entry[] = []) => sum(entries.map(entryNutrients))

export const fmt = (n: number | undefined, d = 0) => {
  if (n == null || isNaN(n)) return '–'
  const p = 10 ** d
  return String(Math.round(n * p) / p)
}
