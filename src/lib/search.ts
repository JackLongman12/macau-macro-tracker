import type { Food } from '../types'
import { MACAU_FOODS } from '../data/macauFoods'
import { FOOD_STORES, STORES } from '../data/stores'

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’'`]/g, '')

function haystack(f: Food) {
  return norm(
    [f.name.en, f.name.zh, f.name.pt, f.brand, f.barcode, ...(f.aliases ?? []), f.where, ...(f.stores ?? [])]
      .filter(Boolean)
      .join(' | '),
  )
}

const cache = new WeakMap<Food, string>()
const hay = (f: Food) => {
  let h = cache.get(f)
  if (!h) cache.set(f, (h = haystack(f)))
  return h
}

/** Ranked local search across Macau DB + user foods. Supports English, 中文, Portuguese and Jyutping-ish romanisation. */
export function searchLocal(query: string, extra: Food[] = []): Food[] {
  const q = norm(query.trim())
  if (!q) return []
  const terms = q.split(/\s+/).filter(Boolean)
  const all = [...extra, ...MACAU_FOODS]
  const scored: { f: Food; s: number }[] = []
  for (const f of all) {
    const h = hay(f)
    // CJK queries: match as a substring without needing spaces
    if (!terms.every((t) => h.includes(t))) continue
    const name = norm(f.name.en + ' ' + (f.name.zh ?? '') + ' ' + (f.name.pt ?? ''))
    let s = 0
    if (name.startsWith(q)) s += 50
    if (name.includes(q)) s += 30
    if (norm(f.name.zh ?? '') === q) s += 80
    if (f.source === 'custom') s += 15
    s -= name.length / 20
    scored.push({ f, s })
  }
  return scored.sort((a, b) => b.s - a.s).map((x) => x.f)
}

export function findByBarcode(code: string, extra: Food[]): Food | undefined {
  return extra.find((f) => f.barcode === code) ?? MACAU_FOODS.find((f) => f.barcode === code)
}

export function storesOf(f: Food): string[] {
  return [...new Set([...(f.stores ?? []), ...(FOOD_STORES[f.id] ?? [])])]
}

export function foodsForStore(storeId: string, custom: Food[]): Food[] {
  const store = STORES.find((s) => s.id === storeId)
  const all = [...custom, ...MACAU_FOODS]
  const explicit = all.filter((f) => storesOf(f).includes(storeId))
  const byCat = store?.categories?.length
    ? MACAU_FOODS.filter((f) => store.categories!.includes(f.category) && !explicit.includes(f))
    : []
  return [...explicit, ...byCat]
}
