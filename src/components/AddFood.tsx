import { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import { Barcode, Loader2, PenLine, ScanBarcode, Search, X, Zap } from 'lucide-react'
import type { Food, Meal } from '../types'
import { nameOf, useLang, useT } from '../lib/i18n'
import { useStore } from '../lib/store'
import { findByBarcode, foodsForStore, searchLocal } from '../lib/search'
import { lookupBarcode, searchOff } from '../lib/off'
import { CATEGORY_META, MACAU_FOODS } from '../data/macauFoods'
import { STORES, STORE_TYPE_META } from '../data/stores'
import { FoodDetail, MEALS, defaultMeal } from './FoodDetail'
import { FoodForm } from './FoodForm'
const Scanner = lazy(() => import('./Scanner').then((m) => ({ default: m.Scanner })))
import { FoodRow, NavRow, NumberRow, Section, Segmented, SelectRow, Sheet, TextRow } from './ui'

type View =
  | { kind: 'home' }
  | { kind: 'detail'; food: Food }
  | { kind: 'scan' }
  | { kind: 'lookup'; code: string }
  | { kind: 'notfound'; code: string }
  | { kind: 'create'; barcode?: string }
  | { kind: 'category'; id: string }
  | { kind: 'store'; id: string }
  | { kind: 'quick' }

type Tab = 'recent' | 'favourites' | 'browse' | 'stores'

export function AddFood({ open, onClose, date, meal, startWith }: { open: boolean; onClose: () => void; date: string; meal?: Meal; startWith?: 'scan' | 'search' }) {
  const t = useT()
  const lang = useLang()
  const [view, setView] = useState<View>({ kind: 'home' })
  const [stack, setStack] = useState<View[]>([])
  const [tab, setTab] = useState<Tab>('recent')
  const [q, setQ] = useState('')
  const addEntry = useStore((s) => s.addEntry)
  const customFoods = useStore((s) => s.customFoods)
  const upsertCustom = useStore((s) => s.upsertCustomFood)
  const cacheOff = useStore((s) => s.cacheOff)
  const offCache = useStore((s) => s.offCache)
  const recent = useStore((s) => s.recent)
  const targetMeal = meal ?? defaultMeal()

  useEffect(() => {
    if (open) {
      setStack([])
      setQ('')
      setTab(recent.length ? 'recent' : 'browse')
      setView(startWith === 'scan' ? { kind: 'scan' } : { kind: 'home' })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, startWith])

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
  const quickAddDefault = (food: Food) => {
    const s = food.servings[0]
    addEntry(date, targetMeal, food, s?.amount ?? 100, s ? `1 × ${nameOf(s.label, lang)}` : undefined)
    onClose()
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
      case 'detail':
        return t('addFood')
      case 'category':
        return CATEGORY_META[view.id]?.[lang]
      case 'store': {
        const s = STORES.find((x) => x.id === view.id)
        return s ? nameOf(s.name, lang) : ''
      }
      default:
        return t(targetMeal)
    }
  })()

  return (
    <Sheet open={open} onClose={onClose} onBack={stack.length ? back : undefined} title={title}>
      {view.kind === 'home' && (
        <Home
          q={q}
          setQ={setQ}
          tab={tab}
          setTab={setTab}
          onPick={(food) => go({ kind: 'detail', food })}
          onQuickAdd={quickAddDefault}
          go={go}
        />
      )}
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
          <div className="font-mono text-[13px]">{view.code}</div>
        </div>
      )}
      {view.kind === 'notfound' && (
        <div className="px-4 pt-10 text-center">
          <Barcode size={44} className="text-3 mx-auto" />
          <div className="mt-3 text-[20px] font-semibold">{t('notFound')}</div>
          <div className="text-2 mt-1 font-mono text-[13px]">{view.code}</div>
          <p className="text-2 mx-auto mt-3 max-w-xs text-[15px]">{t('notFoundHint')}</p>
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
      {view.kind === 'category' && (
        <FoodList foods={[...customFoods, ...MACAU_FOODS].filter((f) => f.category === view.id)} onPick={(f) => go({ kind: 'detail', food: f })} onQuickAdd={quickAddDefault} />
      )}
      {view.kind === 'store' && <StoreView id={view.id} onPick={(f) => go({ kind: 'detail', food: f })} onQuickAdd={quickAddDefault} />}
      {view.kind === 'quick' && <QuickAdd onAdd={(f, m) => add(f, m, 100, t('quickAdd'))} meal={targetMeal} />}
    </Sheet>
  )
}

function FoodList({ foods, onPick, onQuickAdd, title, foot }: { foods: Food[]; onPick: (f: Food) => void; onQuickAdd?: (f: Food) => void; title?: string; foot?: string }) {
  if (!foods.length) return null
  return (
    <Section title={title} foot={foot}>
      {foods.map((f) => (
        <FoodRow key={f.id} food={f} onClick={() => onPick(f)} onQuickAdd={onQuickAdd && (() => onQuickAdd(f))} />
      ))}
    </Section>
  )
}

function Home({
  q,
  setQ,
  tab,
  setTab,
  onPick,
  onQuickAdd,
  go,
}: {
  q: string
  setQ: (s: string) => void
  tab: Tab
  setTab: (t: Tab) => void
  onPick: (f: Food) => void
  onQuickAdd: (f: Food) => void
  go: (v: View) => void
}) {
  const t = useT()
  const lang = useLang()
  const customFoods = useStore((s) => s.customFoods)
  const recent = useStore((s) => s.recent)
  const favIds = useStore((s) => s.favourites)
  const [online, setOnline] = useState<{ loading: boolean; results: Food[]; error?: string; for?: string }>({ loading: false, results: [] })

  const local = useMemo(() => searchLocal(q, customFoods).slice(0, 30), [q, customFoods])

  useEffect(() => {
    const query = q.trim()
    if (query.length < 2 || /^\d{8,14}$/.test(query)) {
      setOnline({ loading: false, results: [] })
      return
    }
    const ctrl = new AbortController()
    const id = setTimeout(() => {
      setOnline((o) => ({ ...o, loading: true, error: undefined }))
      searchOff(query, { localFirst: true, signal: ctrl.signal })
        .then((results) => setOnline({ loading: false, results, for: query }))
        .catch((e) => !ctrl.signal.aborted && setOnline({ loading: false, results: [], error: String(e.message ?? e) }))
    }, 500)
    return () => {
      clearTimeout(id)
      ctrl.abort()
    }
  }, [q])

  const allFoods = useMemo(() => {
    const m = new Map<string, Food>()
    for (const f of [...recent, ...customFoods, ...MACAU_FOODS]) if (!m.has(f.id)) m.set(f.id, f)
    return m
  }, [recent, customFoods])
  const favs = favIds.map((id) => allFoods.get(id)).filter((f): f is Food => !!f)

  return (
    <div className="pb-10">
      {/* Search bar */}
      <div className="bg-app sticky top-0 z-10 px-4 pt-3 pb-2">
        <div className="flex items-center gap-2">
          <div className="bg-fill flex flex-1 items-center gap-1.5 rounded-[10px] px-2">
            <Search size={17} className="text-2 shrink-0" />
            <input
              autoFocus
              className="min-w-0 flex-1 bg-transparent py-2 text-[17px] outline-none placeholder:text-[var(--text-2)]"
              placeholder={t('searchPlaceholder')}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              enterKeyHint="search"
            />
            {q && (
              <button onClick={() => setQ('')} className="text-2 p-1" aria-label="clear">
                <X size={16} />
              </button>
            )}
          </div>
          <button onClick={() => go({ kind: 'scan' })} className="link p-1.5" aria-label={t('scanBarcode')}>
            <ScanBarcode size={26} />
          </button>
        </div>
      </div>

      {q.trim() ? (
        <>
          {/^\d{8,14}$/.test(q.trim()) && <BarcodeInline code={q.trim()} onPick={onPick} />}
          {local.length > 0 ? (
            <FoodList title={t('macauDb')} foods={local} onPick={onPick} onQuickAdd={onQuickAdd} />
          ) : (
            <p className="section-foot mx-4 mt-4">{t('noResults')}</p>
          )}
          <h2 className="section-title mx-4 mt-6 flex items-center gap-2">
            {t('onlineDb')} {online.loading && <Loader2 size={12} className="animate-spin" />}
          </h2>
          {online.error && <p className="section-foot mx-4 text-bad">{online.error}</p>}
          {!online.loading && online.for && !online.results.length && <p className="section-foot mx-4">{t('noResults')}</p>}
          {online.results.length > 0 && (
            <div className="group-list rows mx-4">
              {online.results.map((f) => (
                <FoodRow key={f.id} food={f} onClick={() => onPick(f)} />
              ))}
            </div>
          )}
          <Section>
            <NavRow icon={<PenLine size={16} />} label={t('createFood')} onClick={() => go({ kind: 'create' })} />
          </Section>
        </>
      ) : (
        <>
          <Section className="mt-3">
            <NavRow icon={<ScanBarcode size={16} />} label={t('scanBarcode')} onClick={() => go({ kind: 'scan' })} />
            <NavRow icon={<Zap size={16} />} label={t('quickAdd')} onClick={() => go({ kind: 'quick' })} />
            <NavRow icon={<PenLine size={16} />} label={t('createFood')} onClick={() => go({ kind: 'create' })} />
          </Section>

          <div className="mx-4 mt-6">
            <Segmented<Tab>
              value={tab}
              onChange={setTab}
              options={[
                { value: 'recent', label: t('recent') },
                { value: 'favourites', label: t('favourites') },
                { value: 'browse', label: t('browse') },
                { value: 'stores', label: t('stores') },
              ]}
            />
          </div>

          {tab === 'recent' &&
            (recent.length ? (
              <FoodList foods={recent} onPick={onPick} onQuickAdd={onQuickAdd} />
            ) : (
              <p className="section-foot mx-4 mt-4 text-center">{t('recentEmpty')}</p>
            ))}
          {tab === 'favourites' &&
            (favs.length ? (
              <FoodList foods={favs} onPick={onPick} onQuickAdd={onQuickAdd} />
            ) : (
              <p className="section-foot mx-4 mt-4 text-center">{t('favEmpty')}</p>
            ))}
          {tab === 'browse' && (
            <Section foot={t('estimateNote')}>
              {Object.entries(CATEGORY_META)
                .filter(([k]) => k !== 'other' || customFoods.some((f) => f.category === 'other'))
                .map(([k, v]) => {
                  const count = MACAU_FOODS.filter((f) => f.category === k).length + customFoods.filter((f) => f.category === k).length
                  return <NavRow key={k} label={v[lang]} detail={count} onClick={() => go({ kind: 'category', id: k })} />
                })}
            </Section>
          )}
          {tab === 'stores' &&
            Object.entries(STORE_TYPE_META).map(([type, meta]) => {
              const list = STORES.filter((s) => s.type === type)
              if (!list.length) return null
              return (
                <Section key={type} title={meta[lang]}>
                  {list.map((s) => (
                    <NavRow key={s.id} label={nameOf(s.name, lang)} detail={lang !== 'zh' ? s.name.zh : undefined} onClick={() => go({ kind: 'store', id: s.id })} />
                  ))}
                </Section>
              )
            })}
        </>
      )}
    </div>
  )
}

function BarcodeInline({ code, onPick }: { code: string; onPick: (f: Food) => void }) {
  const t = useT()
  const customFoods = useStore((s) => s.customFoods)
  const offCache = useStore((s) => s.offCache)
  const cacheOff = useStore((s) => s.cacheOff)
  const [state, setState] = useState<{ loading: boolean; food?: Food | null }>({ loading: true })
  useEffect(() => {
    const local = findByBarcode(code, customFoods) ?? offCache[code]
    if (local) return setState({ loading: false, food: local })
    const ctrl = new AbortController()
    setState({ loading: true })
    lookupBarcode(code, ctrl.signal)
      .then((f) => {
        if (f) cacheOff(f)
        setState({ loading: false, food: f })
      })
      .catch(() => setState({ loading: false, food: null }))
    return () => ctrl.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code])
  return (
    <Section title={t('barcode')}>
      {state.loading ? (
        <div className="row text-2">
          <Loader2 size={16} className="animate-spin" /> {t('searching')}
        </div>
      ) : state.food ? (
        <FoodRow food={state.food} onClick={() => onPick(state.food!)} />
      ) : (
        <div className="row text-2">{t('notFound')}</div>
      )}
    </Section>
  )
}

function StoreView({ id, onPick, onQuickAdd }: { id: string; onPick: (f: Food) => void; onQuickAdd: (f: Food) => void }) {
  const t = useT()
  const customFoods = useStore((s) => s.customFoods)
  const foods = foodsForStore(id, customFoods)
  return foods.length ? (
    <FoodList title={t('storeFoods')} foods={foods} onPick={onPick} onQuickAdd={onQuickAdd} foot={t('storeHint')} />
  ) : (
    <p className="section-foot mx-4 mt-6 text-center">{t('storeEmpty')}</p>
  )
}

function QuickAdd({ onAdd, meal: initialMeal }: { onAdd: (f: Food, m: Meal) => void; meal: Meal }) {
  const t = useT()
  const [name, setName] = useState('')
  const [kcal, setKcal] = useState<number | undefined>()
  const [p, setP] = useState<number | undefined>()
  const [c, setC] = useState<number | undefined>()
  const [f, setF] = useState<number | undefined>()
  const [meal, setMeal] = useState<Meal>(initialMeal)
  return (
    <div className="pb-10">
      <Section>
        <SelectRow label={t('meal')} value={meal} onChange={setMeal} options={MEALS.map((m) => ({ value: m, label: t(m) }))} />
        <TextRow label={t('name')} value={name} onChange={setName} placeholder={t('optional')} />
      </Section>
      <Section>
        <NumberRow label={t('energy')} value={kcal} onChange={setKcal} suffix="kcal" />
        <NumberRow label={t('carbs')} value={c} onChange={setC} suffix="g" placeholder={t('optional')} />
        <NumberRow label={t('fat')} value={f} onChange={setF} suffix="g" placeholder={t('optional')} />
        <NumberRow label={t('protein')} value={p} onChange={setP} suffix="g" placeholder={t('optional')} />
      </Section>
      <div className="mx-4 mt-6">
        <button
          className="btn-primary w-full"
          disabled={!kcal}
          onClick={() =>
            onAdd(
              {
                id: 'quick:' + Date.now(),
                name: { en: name || t('quickAdd'), zh: name || undefined },
                category: 'other',
                unit: 'g',
                // stored "per 100" with amount 100 => totals equal the entered values
                per100: { kcal: kcal ?? 0, protein: p ?? 0, carbs: c ?? 0, fat: f ?? 0 },
                servings: [],
                source: 'custom',
              },
              meal,
            )
          }
        >
          {t('addToDiary')}
        </button>
      </div>
    </div>
  )
}
