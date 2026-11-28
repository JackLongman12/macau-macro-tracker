import { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import { Barcode, Check, Loader2, ScanBarcode, Search, X } from 'lucide-react'
import type { Food, Meal } from '../types'
import { nameOf, useLang, useT } from '../lib/i18n'
import { useStore } from '../lib/store'
import { findByBarcode, foodsForStore, searchLocal } from '../lib/search'
import { lookupBarcode, searchOff } from '../lib/off'
import { CATEGORY_META, MACAU_FOODS } from '../data/macauFoods'
import { STORES, STORE_TYPE_META } from '../data/stores'
import { FoodDetail, defaultMeal } from './FoodDetail'
import { FoodForm } from './FoodForm'
import { RecipeBuilder } from './RecipeBuilder'
import { FoodRow, NavRow, NumberRow, Section, Sheet, TextRow } from './ui'
const Scanner = lazy(() => import('./Scanner').then((m) => ({ default: m.Scanner })))

type View =
  | { kind: 'home' }
  | { kind: 'detail'; food: Food }
  | { kind: 'scan' }
  | { kind: 'lookup'; code: string }
  | { kind: 'notfound'; code: string }
  | { kind: 'create'; barcode?: string }
  | { kind: 'browse' }
  | { kind: 'category'; id: string }
  | { kind: 'store'; id: string }
  | { kind: 'quick' }
  | { kind: 'recipe' }

export function AddFood({ open, onClose, date, meal, scan }: { open: boolean; onClose: () => void; date: string; meal?: Meal; scan?: boolean }) {
  const t = useT()
  const lang = useLang()
  const [view, setView] = useState<View>({ kind: 'home' })
  const [stack, setStack] = useState<View[]>([])
  const [q, setQ] = useState('')
  const [added, setAdded] = useState<string | null>(null)
  const addEntry = useStore((s) => s.addEntry)
  const customFoods = useStore((s) => s.customFoods)
  const upsertCustom = useStore((s) => s.upsertCustomFood)
  const cacheOff = useStore((s) => s.cacheOff)
  const offCache = useStore((s) => s.offCache)
  const targetMeal = meal ?? defaultMeal()

  useEffect(() => {
    if (open) {
      setStack([])
      setQ('')
      setAdded(null)
      // opened from the Scan button: go straight to the camera; Back returns to search
      if (scan) {
        setStack([{ kind: 'home' }])
        setView({ kind: 'scan' })
      } else setView({ kind: 'home' })
    }
  }, [open, scan])

  const go = (v: View) => {
    setStack((s) => [...s, view])
    setView(v)
  }
  const back = () => {
    const prev = stack.at(-1)
    if (!prev) return onClose()
    setStack((s) => s.slice(0, -1))
    setView(prev)
  }

  const add = (food: Food, m: Meal, amount: number, note: string) => {
    addEntry(date, m, food, amount, note)
    onClose()
  }
  /** one-tap "+" in lists: logs one default serving and keeps the sheet open for the next item */
  const quickAdd = (food: Food) => {
    const s = food.servings[0]
    addEntry(date, targetMeal, food, s?.amount ?? 100, s ? nameOf(s.label, lang) : `100 ${food.unit}`)
    setAdded(food.id)
    setTimeout(() => setAdded((a) => (a === food.id ? null : a)), 1500)
  }

  useEffect(() => {
    if (view.kind !== 'lookup') return
    const code = view.code
    const local = findByBarcode(code, customFoods) ?? offCache[code]
    if (local) {
      setView({ kind: 'detail', food: local })
      return
    }
    const ctrl = new AbortController()
    lookupBarcode(code, ctrl.signal)
      .then((f) => {
        if (f) {
          cacheOff(f)
          setView({ kind: 'detail', food: f })
        } else setView({ kind: 'notfound', code })
      })
      .catch(() => !ctrl.signal.aborted && setView({ kind: 'notfound', code }))
    return () => ctrl.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view])

  const title = (() => {
    switch (view.kind) {
      case 'scan':
      case 'lookup':
        return t('scanBarcode')
      case 'create':
        return t('createFood')
      case 'notfound':
        return t('notFound')
      case 'quick':
        return t('quickAdd')
      case 'recipe':
        return t('makeRecipe')
      case 'browse':
        return t('browse')
      case 'category':
        return CATEGORY_META[view.id]?.[lang]
      case 'store': {
        const s = STORES.find((x) => x.id === view.id)
        return s ? nameOf(s.name, lang) : ''
      }
      default:
        return `${t('addTo')} ${t(targetMeal)}`
    }
  })()

  const list = (foods: Food[], heading?: string) => (
    <FoodList title={heading} foods={foods} onPick={(f) => go({ kind: 'detail', food: f })} onQuickAdd={quickAdd} added={added} />
  )

  return (
    <Sheet open={open} onClose={onClose} onBack={stack.length ? back : undefined} title={title}>
      {view.kind === 'home' && <Home q={q} setQ={setQ} go={go} list={list} />}
      {view.kind === 'detail' && <FoodDetail food={view.food} initialMeal={targetMeal} onConfirm={(m, a, n) => add(view.food, m, a, n)} />}
      {view.kind === 'scan' && (
        <Suspense fallback={null}>
          <Scanner onDetected={(code) => setView({ kind: 'lookup', code })} />
        </Suspense>
      )}
      {view.kind === 'lookup' && (
        <div className="text-2 flex flex-col items-center gap-3 py-20">
          <Loader2 className="animate-spin" size={28} />
          <div>{t('searching')}</div>
        </div>
      )}
      {view.kind === 'notfound' && (
        <div className="px-4 pt-10 text-center">
          <Barcode size={44} className="text-3 mx-auto" />
          <div className="mt-3 text-[20px] font-semibold">{t('notFound')}</div>
          <p className="text-2 mx-auto mt-2 max-w-xs text-[15px]">{t('notFoundHint')}</p>
          <div className="mt-6 space-y-3">
            <button className="btn-primary w-full" onClick={() => setView({ kind: 'create', barcode: view.code })}>
              {t('addThisProduct')}
            </button>
            <button className="btn-plain w-full" onClick={() => setView({ kind: 'scan' })}>
              {t('scanAgain')}
            </button>
          </div>
        </div>
      )}
      {view.kind === 'create' && (
        <FoodForm
          barcode={view.barcode}
          onSave={(f) => {
            upsertCustom(f)
            setView({ kind: 'detail', food: f })
          }}
        />
      )}
      {view.kind === 'browse' && <Browse go={go} />}
      {view.kind === 'category' && list([...customFoods, ...MACAU_FOODS].filter((f) => f.category === view.id))}
      {view.kind === 'store' && list(foodsForStore(view.id, customFoods))}
      {view.kind === 'recipe' && (
        <RecipeBuilder
          onSave={(f) => {
            upsertCustom(f)
            setView({ kind: 'detail', food: f })
          }}
        />
      )}
      {view.kind === 'quick' && <QuickAdd onAdd={(f) => add(f, targetMeal, 100, t('quickAdd'))} />}
    </Sheet>
  )
}

function FoodList({ foods, onPick, onQuickAdd, title, added }: { foods: Food[]; onPick: (f: Food) => void; onQuickAdd: (f: Food) => void; title?: string; added: string | null }) {
  if (!foods.length) return null
  return (
    <Section title={title}>
      {foods.map((f) => (
        <FoodRow key={f.id} food={f} onClick={() => onPick(f)} onQuickAdd={() => onQuickAdd(f)} added={added === f.id} />
      ))}
    </Section>
  )
}

function Home({ q, setQ, go, list }: { q: string; setQ: (s: string) => void; go: (v: View) => void; list: (foods: Food[], heading?: string) => React.ReactNode }) {
  const t = useT()
  const customFoods = useStore((s) => s.customFoods)
  const recent = useStore((s) => s.recent)
  const favIds = useStore((s) => s.favourites)
  const [online, setOnline] = useState<{ loading: boolean; results: Food[]; error?: boolean; for?: string }>({ loading: false, results: [] })

  const query = q.trim()
  const isBarcode = /^\d{8,14}$/.test(query)
  const local = useMemo(() => searchLocal(query, customFoods).slice(0, 25), [query, customFoods])

  useEffect(() => {
    if (query.length < 2 || isBarcode) {
      setOnline({ loading: false, results: [] })
      return
    }
    const ctrl = new AbortController()
    const id = setTimeout(() => {
      setOnline((o) => ({ ...o, loading: true, error: false }))
      searchOff(query, { localFirst: true, signal: ctrl.signal })
        .then((results) => setOnline({ loading: false, results: results.slice(0, 25), for: query }))
        .catch(() => !ctrl.signal.aborted && setOnline({ loading: false, results: [], error: true }))
    }, 450)
    return () => {
      clearTimeout(id)
      ctrl.abort()
    }
  }, [query, isBarcode])

  // Favourites first, then recent — one list.
  const mine = useMemo(() => {
    const all = new Map<string, Food>()
    for (const f of [...recent, ...customFoods, ...MACAU_FOODS]) if (!all.has(f.id)) all.set(f.id, f)
    const favs = favIds.map((id) => all.get(id)).filter((f): f is Food => !!f)
    return [...favs, ...recent.filter((f) => !favIds.includes(f.id))].slice(0, 30)
  }, [recent, customFoods, favIds])

  return (
    <div className="pb-10">
      <div className="bg-app sticky top-0 z-10 px-4 pt-3 pb-2">
        <div className="bg-fill flex items-center gap-1.5 rounded-[10px] px-2.5">
          <Search size={18} className="text-2 shrink-0" />
          <input
            className="min-w-0 flex-1 bg-transparent py-2.5 text-[17px] outline-none placeholder:text-[var(--text-2)]"
            placeholder={t('searchPlaceholder')}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            enterKeyHint="search"
          />
          {q && (
            <button onClick={() => setQ('')} className="text-2 p-1" aria-label="clear">
              <X size={18} />
            </button>
          )}
        </div>
      </div>

      {query ? (
        <>
          {isBarcode && (
            <Section>
              <button className="row link" onClick={() => go({ kind: 'lookup', code: query })}>
                <Barcode size={20} /> {t('lookup')} {query}
              </button>
            </Section>
          )}
          {list(local, t('macauDb'))}
          {online.results.length > 0 && list(online.results, t('onlineDb'))}
          {online.loading && (
            <p className="section-foot text-2 mx-4 mt-4 flex items-center gap-2">
              <Loader2 size={14} className="animate-spin" /> {t('searching')}
            </p>
          )}
          {!online.loading && !local.length && !online.results.length && (online.for === query || online.error) && (
            <p className="section-foot mx-4 mt-6 text-center">{t('noResults')}</p>
          )}
          <p className="section-foot mx-4 mt-6 text-center">
            {t('cantFind')}{' '}
            <button className="link" onClick={() => go({ kind: 'create' })}>
              {t('createFood')}
            </button>
          </p>
        </>
      ) : (
        <>
          <div className="mx-4 mt-2">
            <button className="btn-primary w-full" onClick={() => go({ kind: 'scan' })}>
              <ScanBarcode size={22} /> {t('scanBarcode')}
            </button>
          </div>

          {mine.length > 0 ? list(mine, t('recent')) : null}

          <Section>
            <NavRow label={t('makeRecipe')} detail={t('makeRecipeHint')} onClick={() => go({ kind: 'recipe' })} />
            <NavRow label={t('browseMacau')} onClick={() => go({ kind: 'browse' })} />
            <NavRow label={t('quickAdd')} detail={t('quickAddHint')} onClick={() => go({ kind: 'quick' })} />
            <NavRow label={t('createFood')} onClick={() => go({ kind: 'create' })} />
          </Section>
        </>
      )}
    </div>
  )
}

/** One page for "where to find it": food categories, then stores & restaurants. */
function Browse({ go }: { go: (v: View) => void }) {
  const t = useT()
  const lang = useLang()
  const customFoods = useStore((s) => s.customFoods)
  return (
    <div className="pb-10">
      <Section title={t('byCategory')}>
        {Object.entries(CATEGORY_META)
          .filter(([k]) => MACAU_FOODS.some((f) => f.category === k) || customFoods.some((f) => f.category === k))
          .map(([k, v]) => (
            <NavRow key={k} label={v[lang]} onClick={() => go({ kind: 'category', id: k })} />
          ))}
      </Section>
      {Object.entries(STORE_TYPE_META).map(([type, meta]) => {
        const stores = STORES.filter((s) => s.type === type)
        if (!stores.length) return null
        return (
          <Section key={type} title={meta[lang]}>
            {stores.map((s) => (
              <NavRow key={s.id} label={nameOf(s.name, lang)} onClick={() => go({ kind: 'store', id: s.id })} />
            ))}
          </Section>
        )
      })}
    </div>
  )
}

function QuickAdd({ onAdd }: { onAdd: (f: Food) => void }) {
  const t = useT()
  const [name, setName] = useState('')
  const [kcal, setKcal] = useState<number | undefined>()
  return (
    <div className="pb-10">
      <Section foot={t('quickAddFoot')}>
        <NumberRow label={t('calories')} value={kcal} onChange={setKcal} suffix="kcal" />
        <TextRow label={t('name')} value={name} onChange={setName} placeholder={t('optional')} />
      </Section>
      <div className="mx-4 mt-6">
        <button
          className="btn-primary w-full"
          disabled={!kcal}
          onClick={() =>
            onAdd({
              id: 'quick:' + Date.now(),
              name: { en: name || t('quickAdd'), zh: name || undefined },
              category: 'other',
              unit: 'g',
              // stored "per 100" with amount 100 => totals equal the entered value
              per100: { kcal: kcal ?? 0, protein: 0, carbs: 0, fat: 0 },
              servings: [],
              source: 'custom',
            })
          }
        >
          <Check size={20} /> {t('add')}
        </button>
      </div>
    </div>
  )
}
