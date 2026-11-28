import type { Food } from '../types'

/** Open Food Facts — free, open product database with good HK / Macau / CN / PT / JP coverage. */
const BASE = 'https://world.openfoodfacts.org'
const FIELDS = [
  'code', 'product_name', 'product_name_en', 'product_name_zh', 'product_name_zh-hant', 'product_name_zh_hant',
  'product_name_pt', 'generic_name', 'brands', 'nutriments', 'serving_size', 'serving_quantity',
  'image_front_small_url', 'quantity', 'countries_tags', 'product_quantity_unit',
].join(',')


// eslint-disable-next-line @typescript-eslint/no-explicit-any
type OffProduct = Record<string, any>

function num(v: unknown): number | undefined {
  const n = typeof v === 'string' ? parseFloat(v) : (v as number)
  return typeof n === 'number' && isFinite(n) ? n : undefined
}

export function offToFood(p: OffProduct): Food | null {
  const n = p.nutriments ?? {}
  let kcal = num(n['energy-kcal_100g'])
  if (kcal == null) {
    const kj = num(n['energy-kj_100g']) ?? num(n['energy_100g'])
    if (kj != null) kcal = kj / 4.184
  }
  const protein = num(n.proteins_100g)
  const carbs = num(n.carbohydrates_100g)
  const fat = num(n.fat_100g)
  if (kcal == null && protein == null && carbs == null && fat == null) return null

  const zh = p['product_name_zh-hant'] || p.product_name_zh_hant || p.product_name_zh
  const en = p.product_name_en || p.product_name || p.generic_name || zh || p.product_name_pt || 'Unnamed product'
  const isLiquid = /ml|cl|l\b/i.test(p.quantity ?? '') || p.product_quantity_unit === 'ml'
  const servingQty = num(p.serving_quantity)
  const sodiumG = num(n.sodium_100g) ?? (num(n.salt_100g) != null ? num(n.salt_100g)! / 2.5 : undefined)

  const food: Food = {
    id: 'off:' + p.code,
    barcode: p.code,
    name: { en, zh: zh || undefined, pt: p.product_name_pt || undefined },
    brand: typeof p.brands === 'string' ? p.brands.split(',')[0].replace(/^[a-z]{2}:/, '').trim() || undefined : undefined,
    category: 'packaged',
    unit: isLiquid ? 'ml' : 'g',
    per100: {
      kcal: Math.round(kcal ?? (protein ?? 0) * 4 + (carbs ?? 0) * 4 + (fat ?? 0) * 9),
      protein: protein ?? 0,
      carbs: carbs ?? 0,
      fat: fat ?? 0,
      sugar: num(n.sugars_100g),
      fiber: num(n.fiber_100g),
      satFat: num(n['saturated-fat_100g']),
      sodium: sodiumG != null ? Math.round(sodiumG * 1000) : undefined,
    },
    servings: servingQty && servingQty > 0 ? [{ label: { en: p.serving_size || `${servingQty} ${isLiquid ? 'ml' : 'g'}`, zh: p.serving_size }, amount: servingQty }] : [],
    source: 'off',
    image: p.image_front_small_url,
  }
  // whole pack as a serving, if known
  const packQty = num(String(p.quantity ?? '').match(/[\d.]+/)?.[0])
  if (packQty && packQty > 0 && packQty !== servingQty && packQty < 5000) {
    food.servings.push({ label: { en: `Whole pack (${p.quantity})`, zh: `整包（${p.quantity}）` }, amount: packQty })
  }
  return food
}

export async function lookupBarcode(code: string, signal?: AbortSignal): Promise<Food | null> {
  const res = await fetch(`${BASE}/api/v2/product/${encodeURIComponent(code)}.json?fields=${FIELDS}`, { signal })
  if (!res.ok) {
    if (res.status === 404) return null
    throw new Error('Open Food Facts error ' + res.status)
  }
  const data = await res.json()
  if (data.status !== 1 || !data.product) return null
  return offToFood({ ...data.product, code })
}

/** Uses search-a-licious (search.openfoodfacts.org); the legacy cgi/search.pl is frequently overloaded. */
const SEARCH = 'https://search.openfoodfacts.org/search'

async function searchRaw(q: string, size: number, signal?: AbortSignal): Promise<OffProduct[]> {
  const url = `${SEARCH}?q=${encodeURIComponent(q)}&page_size=${size}&fields=${FIELDS}`
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error('Open Food Facts error ' + res.status)
  const data = await res.json()
  return (data.hits ?? []).map((h: OffProduct) => ({ ...h, brands: Array.isArray(h.brands) ? h.brands.join(',') : h.brands }))
}

export async function searchOff(query: string, opts: { localFirst?: boolean; signal?: AbortSignal } = {}): Promise<Food[]> {
  const q = query.replace(/[:"()]/g, ' ').trim()
  const [local, global] = await Promise.all([
    opts.localFirst
      ? searchRaw(`${q} (countries:"en:hong-kong" OR countries:"en:macau" OR countries:"en:macao")`, 25, opts.signal).catch(() => [])
      : Promise.resolve([]),
    searchRaw(q, 30, opts.signal),
  ])
  const seen = new Set<string>()
  const merged = [...local, ...global].filter((p) => p.code && !seen.has(p.code) && seen.add(p.code))
  return merged.map(offToFood).filter((f): f is Food => !!f)
}

export const offContributeUrl = (code: string) => `${BASE}/cgi/product.pl?type=add&code=${encodeURIComponent(code)}`
