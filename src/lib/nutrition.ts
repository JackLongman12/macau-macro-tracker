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

export function macroGoals(p: Profile) {
  const kcal = calorieGoal(p)
  return {
    kcal,
    protein: Math.round((kcal * p.split.protein) / 100 / 4),
    carbs: Math.round((kcal * p.split.carbs) / 100 / 4),
    fat: Math.round((kcal * p.split.fat) / 100 / 9),
  }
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

/** MET values for activities common in Macau */
export const EXERCISES = [
  { id: 'walk', met: 3.5, en: 'Walking (incl. Macau hills)', zh: '步行（上落斜）', pt: 'Caminhada' },
  { id: 'hike', met: 6, en: 'Hiking (Coloane / Guia trails)', zh: '行山（路環／松山）', pt: 'Caminhada na montanha' },
  { id: 'run', met: 9.8, en: 'Running (~10 km/h)', zh: '跑步（約10公里/小時）', pt: 'Corrida' },
  { id: 'cycle', met: 7, en: 'Cycling', zh: '踩單車', pt: 'Ciclismo' },
  { id: 'swim', met: 7, en: 'Swimming', zh: '游泳', pt: 'Natação' },
  { id: 'gym', met: 5, en: 'Weight training', zh: '健身／重量訓練', pt: 'Musculação' },
  { id: 'ball', met: 7, en: 'Basketball / football', zh: '籃球／足球', pt: 'Basquetebol / futebol' },
  { id: 'badminton', met: 5.5, en: 'Badminton', zh: '羽毛球', pt: 'Badminton' },
  { id: 'dance', met: 5, en: 'Dance / aerobics', zh: '跳舞／健體操', pt: 'Dança' },
  { id: 'yoga', met: 3, en: 'Yoga / tai chi', zh: '瑜伽／太極', pt: 'Ioga / tai chi' },
]

export function exerciseKcal(met: number, kg: number, minutes: number) {
  return Math.round(met * kg * (minutes / 60))
}
