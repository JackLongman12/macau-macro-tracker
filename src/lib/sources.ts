import type { Food, Nutrients } from '../types'
import { useStore } from './store'

/**
 * Extra product databases (all free, all callable straight from the phone):
 *  - USDA FoodData Central "Branded": ~450k packaged products with barcodes, strong on US/global brands
 *    and sports nutrition. DEMO_KEY allows ~10 searches/hour per phone; a free personal key allows 1,000.
 *  - NIH Dietary Supplement Label Database (DSLD): ~200k supplement labels — protein powders,
 *    creatine, pre-workouts, vitamins.
 */

const round1 = (n: number) => Math.round(n * 10) / 10
const usdaKey = () => useStore.getState().usdaKey?.trim() || 'DEMO_KEY'

// ───────────────────────── USDA ─────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type UsdaFood = Record<string, any>

const USDA_NUTRIENTS: Record<string, keyof Nutrients> = {
  '208': 'kcal',
  '203': 'protein',
  '204': 'fat',
  '205': 'carbs',
  '269': 'sugar',
  '291': 'fiber',
  '606': 'satFat',
  '307': 'sodium',
}

const titleCase = (s: string) => s.toLowerCase().replace(/\b([a-z])/g, (m) => m.toUpperCase())

function usdaToFood(f: UsdaFood): Food | null {
  const per100: Partial<Nutrients> = {}
  for (const n of f.foodNutrients ?? []) {
    const key = USDA_NUTRIENTS[String(n.nutrientNumber)]
    if (key && typeof n.value === 'number') per100[key] = round1(n.value)
  }
  // energy sometimes only in kJ (nutrient 268)
  if (per100.kcal == null) {
    const kj = (f.foodNutrients ?? []).find((n: UsdaFood) => String(n.nutrientNumber) === '268')
    if (kj?.value) per100.kcal = Math.round(kj.value / 4.184)
  }
  if (per100.kcal == null && per100.protein == null) return null
  const unit: 'g' | 'ml' = /ml/i.test(f.servingSizeUnit ?? '') ? 'ml' : 'g'
  const size = typeof f.servingSize === 'number' && f.servingSize > 0 ? f.servingSize : undefined
  const household = (f.householdServingFullText ?? '').trim()
  return {
    id: 'usda:' + f.fdcId,
    barcode: f.gtinUpc || undefined,
    name: { en: titleCase(f.description ?? 'Product') },
    brand: f.brandName ? titleCase(f.brandName) : f.brandOwner ? titleCase(f.brandOwner) : undefined,
    category: 'packaged',
    unit,
    per100: { kcal: Math.round(per100.kcal ?? 0), protein: per100.protein ?? 0, carbs: per100.carbs ?? 0, fat: per100.fat ?? 0, sugar: per100.sugar, fiber: per100.fiber, satFat: per100.satFat, sodium: per100.sodium },
    servings: size
      ? [{ label: { en: household && !household.includes(String(Math.round(size))) ? `${household.toLowerCase()} (${size} ${unit})` : household ? household.toLowerCase() : `1 serving (${size} ${unit})` }, amount: size }]
      : [],
    source: 'usda',
  }
}

export async function usdaSearch(query: string, signal?: AbortSignal): Promise<Food[]> {
  const url = `https://api.nal.usda.gov/fdc/v1/foods/search?query=${encodeURIComponent(query)}&dataType=Branded&pageSize=25&api_key=${encodeURIComponent(usdaKey())}`
  const res = await fetch(url, { signal })
  if (res.status === 429) throw new Error('usda-limit')
  if (!res.ok) throw new Error('USDA ' + res.status)
  const data = await res.json()
  const foods: Food[] = (data.foods ?? []).map(usdaToFood).filter((f: Food | null): f is Food => !!f)
  // USDA also matches on ingredients; products with the words in their name or brand come first
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const inName = (f: Food) => words.every((w) => `${f.name.en} ${f.brand ?? ''}`.toLowerCase().includes(w))
  const seen = new Set<string>()
  const unique = foods.filter((f) => {
    const k = `${f.brand}|${f.name.en}`.toLowerCase()
    return seen.has(k) ? false : (seen.add(k), true)
  })
  return [...unique.filter(inName), ...unique.filter((f) => !inName(f))].slice(0, 10)
}

const digits = (s: string) => s.replace(/\D/g, '').replace(/^0+/, '')

export async function usdaBarcode(code: string, signal?: AbortSignal): Promise<Food | null> {
  const foods = await usdaSearch(code, signal)
  return foods.find((f) => f.barcode && digits(f.barcode) === digits(code)) ?? null
}

// ───────────────────────── NIH DSLD (supplements) ─────────────────────────

const DSLD = 'https://api.ods.od.nih.gov/dsld/v9'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Label = Record<string, any>

const DSLD_ROWS: [RegExp, keyof Nutrients][] = [
  [/^calories$/i, 'kcal'],
  [/^(total )?fat$/i, 'fat'],
  [/^saturated fat$/i, 'satFat'],
  [/^(total )?carbohydrates?$/i, 'carbs'],
  [/^(dietary )?fib(er|re)$/i, 'fiber'],
  [/^(total )?sugars?$/i, 'sugar'],
  [/^protein$/i, 'protein'],
  [/^sodium$/i, 'sodium'],
]

function dsldToFood(l: Label): Food | null {
  const ss = (l.servingSizes ?? [])[0]
  if (!ss) return null
  const per: Partial<Nutrients> = {}
  for (const row of l.ingredientRows ?? []) {
    const hit = DSLD_ROWS.find(([re]) => re.test(String(row.name ?? '').trim()))
    if (!hit) continue
    const q = (row.quantity ?? []).find((x: Label) => x.servingSizeOrder === 1) ?? (row.quantity ?? [])[0]
    if (!q || typeof q.quantity !== 'number') continue
    let v = q.quantity
    if (hit[1] === 'sodium' && /^g/i.test(q.unit ?? '')) v *= 1000
    if (hit[1] !== 'sodium' && /^mg/i.test(q.unit ?? '')) v /= 1000
    per[hit[1]] = v
  }
  if (per.kcal == null && per.protein == null && per.carbs == null) per.kcal = 0 // e.g. vitamins: still loggable

  const unitText = String(ss.unit ?? '')
  const isGrams = /^gram/i.test(unitText)
  const isMl = /^(milliliter|ml)/i.test(unitText)
  const qty = Number(ss.minQuantity) || 1
  const label = ss.notes ? String(ss.notes) : `${qty} ${unitText.replace(/\(s\)/, qty === 1 ? '' : 's').toLowerCase()}`
  // weight-based servings convert to per-100; capsule/tablet servings are logged per serving only
  const amount = isGrams || isMl ? qty : 1
  const k = 100 / amount
  const kcal = per.kcal ?? (per.protein ?? 0) * 4 + (per.carbs ?? 0) * 4 + (per.fat ?? 0) * 9
  return {
    id: 'dsld:' + l.id,
    barcode: l.upcSku ? String(l.upcSku).replace(/\D/g, '') : undefined,
    name: { en: String(l.fullName ?? 'Supplement') },
    brand: l.brandName || undefined,
    category: 'packaged',
    unit: isMl ? 'ml' : 'g',
    per100: { kcal: Math.round(kcal * k), protein: round1((per.protein ?? 0) * k), carbs: round1((per.carbs ?? 0) * k), fat: round1((per.fat ?? 0) * k), sugar: per.sugar != null ? round1(per.sugar * k) : undefined, fiber: per.fiber != null ? round1(per.fiber * k) : undefined, satFat: per.satFat != null ? round1(per.satFat * k) : undefined, sodium: per.sodium != null ? round1(per.sodium * k) : undefined },
    servings: [{ label: { en: label + (isGrams || isMl ? ` (${qty} ${isMl ? 'ml' : 'g'})` : '') }, amount }],
    servingOnly: !(isGrams || isMl),
    source: 'dsld',
  }
}

async function dsldLabel(id: string, signal?: AbortSignal): Promise<Food | null> {
  const res = await fetch(`${DSLD}/label/${id}`, { signal })
  if (!res.ok) return null
  return dsldToFood(await res.json())
}

export async function dsldSearch(query: string, signal?: AbortSignal, limit = 10): Promise<Food[]> {
  const res = await fetch(`${DSLD}/search-filter?q=${encodeURIComponent(query)}&size=${limit * 2}`, { signal })
  if (!res.ok) throw new Error('NIH ' + res.status)
  const data = await res.json()
  // products still on the market first, one per name
  const hits: Label[] = (data.hits ?? []).sort((a: Label, b: Label) => (a._source?.offMarket ?? 0) - (b._source?.offMarket ?? 0))
  const seen = new Set<string>()
  const ids: string[] = []
  for (const h of hits) {
    const key = `${h._source?.brandName}|${h._source?.fullName}`.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    ids.push(h._id)
    if (ids.length >= limit) break
  }
  const foods = await Promise.all(ids.map((id) => dsldLabel(id, signal).catch(() => null)))
  return foods.filter((f): f is Food => !!f)
}

/** US labels print UPC-A as "0 12345 67890 5"; DSLD indexes that exact text. */
export async function dsldBarcode(code: string, signal?: AbortSignal): Promise<Food | null> {
  let d = code.replace(/\D/g, '')
  if (d.length === 13 && d.startsWith('0')) d = d.slice(1)
  if (d.length !== 12) return null
  const spaced = `${d[0]} ${d.slice(1, 6)} ${d.slice(6, 11)} ${d[11]}`
  const res = await fetch(`${DSLD}/search-filter?q=${encodeURIComponent(`"${spaced}"`)}&size=3`, { signal })
  if (!res.ok) return null
  const data = await res.json()
  const id = data.hits?.[0]?._id
  return id ? dsldLabel(id, signal) : null
}
