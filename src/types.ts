export type Lang = 'en' | 'zh' | 'pt'
export type Theme = 'sport' | 'editorial' | 'material'

export interface Nutrients {
  kcal: number
  protein: number
  carbs: number
  fat: number
  sugar?: number
  fiber?: number
  satFat?: number
  /** milligrams */
  sodium?: number
}

export interface LocalName {
  en: string
  zh?: string
  pt?: string
}

export interface Serving {
  label: LocalName
  /** grams or ml */
  amount: number
}

export type FoodSource = 'macau' | 'off' | 'usda' | 'dsld' | 'custom'

export type Category =
  | 'macanese'
  | 'bakery'
  | 'souvenir'
  | 'chachaanteng'
  | 'dimsum'
  | 'noodles'
  | 'rice'
  | 'street'
  | 'dessert'
  | 'drinks'
  | 'chains'
  | 'packaged'
  | 'staples'
  | 'fruit'
  | 'ingredients'
  | 'recipe'
  | 'other'

export interface Food {
  id: string
  name: LocalName
  brand?: string
  barcode?: string
  category: Category
  unit: 'g' | 'ml'
  /** nutrients per 100 g / 100 ml */
  per100: Nutrients
  servings: Serving[]
  source: FoodSource
  aliases?: string[]
  image?: string
  /** where you typically find it in Macau */
  where?: string
  estimate?: boolean
  /** store ids where it's sold (see data/stores.ts) */
  stores?: string[]
  /** logged per serving only (capsules, tablets) — no gram option */
  servingOnly?: boolean
  /** home-cooked dish built from ingredients */
  recipe?: Recipe
}

export type Meal = 'breakfast' | 'lunch' | 'dinner' | 'snacks'

export interface Entry {
  id: string
  meal: Meal
  food: Food
  /** total grams/ml eaten */
  amount: number
  /** e.g. "2 × 1 tart" for display */
  servingNote?: string
  createdAt: number
}

export type Sex = 'male' | 'female'
export type Activity = 'sedentary' | 'light' | 'moderate' | 'active' | 'very'
export type Goal = 'lose' | 'maintain' | 'gain'

export interface Profile {
  sex: Sex
  age: number
  heightCm: number
  weightKg: number
  activity: Activity
  goal: Goal
  /** kg per week (for lose / gain) */
  rate: number
  /** optional manual override */
  kcalOverride?: number
  /** fat as % of calories (split.fat); protein/carbs % are legacy and unused */
  split: { protein: number; carbs: number; fat: number }
  /** protein target in grams per lb of body weight (0.6–0.8 is enough for most people) */
  proteinPerLb?: number
}

export interface RecipeItem {
  food: Food
  /** grams / ml used in the whole recipe */
  amount: number
}

export interface Recipe {
  items: RecipeItem[]
  /** how many portions the whole pot makes */
  servings: number
  /** optional: weight of the finished dish, so you can log grams of cooked food */
  cookedWeight?: number
}
