import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Entry, Food, Lang, Meal, Profile, Theme } from '../types'

export interface WeightEntry {
  date: string
  kg: number
}

interface State {
  lang: Lang
  theme: Theme
  profile: Profile | null
  diary: Record<string, Entry[]>
  weights: WeightEntry[]
  /** Health Connect / Apple Health linked: active kcal burned is added to the budget */
  healthOn: boolean
  /** online databases switched on/off */
  sources: { off: boolean; dsld: boolean; usda: boolean }
  /** optional personal USDA FoodData Central key (free; raises the search limit) */
  usdaKey?: string
  /** active kcal burned per day, from the health app */
  burned: Record<string, number>
  customFoods: Food[]
  recent: Food[]
  favourites: string[]
  /** foods fetched from Open Food Facts, cached by barcode for offline re-scans */
  offCache: Record<string, Food>
  selectedDate: string

  setLang: (l: Lang) => void
  setTheme: (t: Theme) => void
  setProfile: (p: Profile) => void
  setDate: (d: string) => void
  addEntry: (date: string, meal: Meal, food: Food, amount: number, servingNote?: string) => void
  updateEntry: (date: string, id: string, patch: Partial<Entry>) => void
  removeEntry: (date: string, id: string) => void
  copyDay: (from: string, to: string) => void
  logWeight: (date: string, kg: number) => void
  setHealthOn: (on: boolean) => void
  setSource: (id: 'off' | 'dsld' | 'usda', on: boolean) => void
  setUsdaKey: (k: string) => void
  setBurned: (date: string, kcal: number) => void
  upsertCustomFood: (f: Food) => void
  removeCustomFood: (id: string) => void
  toggleFavourite: (id: string) => void
  cacheOff: (f: Food) => void
  importData: (data: Partial<State>) => void
  reset: () => void
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)

export const todayISO = () => toISO(new Date())
export function toISO(d: Date) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}
export function shiftISO(iso: string, days: number) {
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  dt.setDate(dt.getDate() + days)
  return toISO(dt)
}

function detectLang(): Lang {
  const l = (typeof navigator !== 'undefined' ? navigator.language : 'en').toLowerCase()
  if (l.startsWith('zh')) return 'zh'
  if (l.startsWith('pt')) return 'pt'
  return 'en'
}

const initial = () => ({
  lang: detectLang(),
  theme: 'sport' as Theme,
  profile: null,
  diary: {},
  weights: [],
  healthOn: false,
  sources: { off: true, dsld: true, usda: true },
  burned: {},
  customFoods: [],
  recent: [],
  favourites: [],
  offCache: {},
  selectedDate: todayISO(),
})

export const useStore = create<State>()(
  persist(
    (set) => ({
      ...initial(),
      setLang: (lang) => set({ lang }),
      setTheme: (theme) => set({ theme }),
      setProfile: (profile) =>
        set((s) => {
          // keep the weight log in sync when the profile weight changes
          if (s.weights.at(-1)?.kg === profile.weightKg) return { profile }
          const today = todayISO()
          const weights = [...s.weights.filter((w) => w.date !== today), { date: today, kg: profile.weightKg }]
          return { profile, weights: weights.sort((a, b) => a.date.localeCompare(b.date)) }
        }),
      setDate: (selectedDate) => set({ selectedDate }),
      addEntry: (date, meal, food, amount, servingNote) =>
        set((s) => {
          const entry: Entry = { id: uid(), meal, food, amount, servingNote, createdAt: Date.now() }
          const recent = food.id.startsWith('quick:') ? s.recent : [food, ...s.recent.filter((r) => r.id !== food.id)].slice(0, 40)
          return { diary: { ...s.diary, [date]: [...(s.diary[date] ?? []), entry] }, recent }
        }),
      updateEntry: (date, id, patch) =>
        set((s) => ({ diary: { ...s.diary, [date]: (s.diary[date] ?? []).map((e) => (e.id === id ? { ...e, ...patch } : e)) } })),
      removeEntry: (date, id) =>
        set((s) => ({ diary: { ...s.diary, [date]: (s.diary[date] ?? []).filter((e) => e.id !== id) } })),
      copyDay: (from, to) =>
        set((s) => ({
          diary: {
            ...s.diary,
            [to]: [...(s.diary[to] ?? []), ...(s.diary[from] ?? []).map((e) => ({ ...e, id: uid(), createdAt: Date.now() }))],
          },
        })),
      logWeight: (date, kg) =>
        set((s) => {
          const weights = [...s.weights.filter((w) => w.date !== date), { date, kg }].sort((a, b) => a.date.localeCompare(b.date))
          const isLatest = weights.at(-1)?.date === date
          return { weights, profile: s.profile && isLatest ? { ...s.profile, weightKg: kg } : s.profile }
        }),
      setHealthOn: (healthOn) => set({ healthOn }),
      setSource: (id, on) => set((s) => ({ sources: { ...s.sources, [id]: on } })),
      setUsdaKey: (usdaKey) => set({ usdaKey }),
      setBurned: (date, kcal) => set((s) => (s.burned[date] === kcal ? {} : { burned: { ...s.burned, [date]: kcal } })),
      upsertCustomFood: (f) =>
        set((s) => {
          const exists = s.customFoods.some((c) => c.id === f.id)
          return { customFoods: exists ? s.customFoods.map((c) => (c.id === f.id ? f : c)) : [f, ...s.customFoods] }
        }),
      removeCustomFood: (id) => set((s) => ({ customFoods: s.customFoods.filter((c) => c.id !== id) })),
      toggleFavourite: (id) =>
        set((s) => ({ favourites: s.favourites.includes(id) ? s.favourites.filter((f) => f !== id) : [id, ...s.favourites] })),
      cacheOff: (f) => set((s) => (f.barcode ? { offCache: { ...s.offCache, [f.barcode]: f } } : {})),
      importData: (data) => set((s) => ({ ...s, ...data })),
      reset: () => set({ ...initial() }),
    }),
    {
      name: 'macau-macros-v1',
      partialize: ({ selectedDate: _sd, ...rest }) => rest,
    },
  ),
)
