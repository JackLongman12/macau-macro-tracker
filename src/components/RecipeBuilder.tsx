import { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import { Loader2, Minus, Plus, ScanBarcode, Search, Trash2, X } from 'lucide-react'
import type { Food, RecipeItem } from '../types'
import { nameOf, useLang, useT } from '../lib/i18n'
import { uid, useStore } from '../lib/store'
import { fmt, scale, sum } from '../lib/nutrition'
import { findByBarcode, searchLocal } from '../lib/search'
import { lookupBarcode, searchOff } from '../lib/off'
import { Section, Sheet } from './ui'
const Scanner = lazy(() => import('./Scanner').then((m) => ({ default: m.Scanner })))

/** Build a home-cooked dish from raw ingredients; saved as one of your foods. */
export function RecipeBuilder({ initial, onSave }: { initial?: Food; onSave: (f: Food) => void }) {
  const t = useT()
  const lang = useLang()
  const [name, setName] = useState(initial ? nameOf(initial.name, lang) : '')
  const [items, setItems] = useState<RecipeItem[]>(initial?.recipe?.items ?? [])
  const [servings, setServings] = useState(initial?.recipe?.servings ?? 2)
  const [cooked, setCooked] = useState<number | undefined>(initial?.recipe?.cookedWeight)
  const [picking, setPicking] = useState(false)
  const [editIdx, setEditIdx] = useState<number | null>(null)

  const total = sum(items.map((i) => scale(i.food, i.amount)))
  const rawWeight = items.reduce((a, i) => a + i.amount, 0)
  const weight = cooked && cooked > 0 ? cooked : rawWeight
  const perServing = servings > 0 ? total.kcal / servings : 0
  const valid = name.trim() && items.length > 0 && servings > 0

  const save = () => {
    const k = 100 / weight
    const r = (v = 0) => Math.round(v * k * 10) / 10
    onSave({
      id: initial?.id ?? 'recipe:' + uid(),
      name: { en: name.trim(), zh: /[㐀-鿿]/.test(name) ? name.trim() : undefined },
      category: 'recipe',
      unit: 'g',
      per100: { kcal: r(total.kcal), protein: r(total.protein), carbs: r(total.carbs), fat: r(total.fat), sugar: r(total.sugar), fiber: r(total.fiber), satFat: r(total.satFat), sodium: r(total.sodium) },
      servings: [{ label: { en: `1 serving (1/${servings})`, zh: `1份（共${servings}份）`, pt: `1 porção (1/${servings})` }, amount: Math.round((weight / servings) * 10) / 10 }],
      source: 'custom',
      recipe: { items, servings, cookedWeight: cooked && cooked > 0 ? cooked : undefined },
    })
  }

  return (
    <div className="flex min-h-full flex-col">
      <div className="flex-1 pb-6">
        <Section>
          <label className="row">
            <input className="min-w-0 flex-1 bg-transparent text-[20px] font-semibold outline-none placeholder:text-[var(--text-3)]" placeholder={t('recipeNamePh')} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
        </Section>

        {/* Ingredients */}
        <h3 className="section-title mx-4 mt-6">{t('ingredients')}</h3>
        <div className="group-list rows mx-4">
          {items.map((it, i) => (
            <button key={i} className="row py-2" onClick={() => setEditIdx(i)}>
              <span className="min-w-0 flex-1">
                <span className="block truncate">{nameOf(it.food.name, lang)}</span>
                <span className="text-2 block text-[13px]">
                  {fmt(it.amount)} {it.food.unit}
                </span>
              </span>
              <span className="tabular-nums">{fmt(scale(it.food, it.amount).kcal)}</span>
            </button>
          ))}
          <button className="row link font-semibold" onClick={() => setPicking(true)}>
            <Plus size={20} /> {t('addIngredient')}
          </button>
        </div>
        {items.length === 0 && <p className="section-foot mx-4">{t('recipeHint')}</p>}

        {items.length > 0 && (
          <>
            {/* Servings */}
            <h3 className="section-title mx-4 mt-6">{t('makesServings')}</h3>
            <div className="bg-cell mx-4 flex items-center gap-3 rounded-2xl p-2">
              <button className="bg-fill flex h-12 w-12 items-center justify-center rounded-xl active:opacity-60" onClick={() => setServings((s) => Math.max(1, s - 1))} aria-label="fewer servings">
                <Minus size={22} />
              </button>
              <div className="flex-1 text-center text-[28px] font-bold tabular-nums">{servings}</div>
              <button className="bg-fill flex h-12 w-12 items-center justify-center rounded-xl active:opacity-60" onClick={() => setServings((s) => s + 1)} aria-label="more servings">
                <Plus size={22} />
              </button>
            </div>

            {/* Result */}
            <div className="bg-cell mx-4 mt-4 rounded-2xl px-4 py-4">
              <div className="text-2 text-[13px]">{t('perServing')}</div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-[40px] leading-none font-bold tabular-nums">{fmt(perServing)}</span>
                <span className="text-2 text-[17px]">kcal</span>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {(
                  [
                    ['carbs', 'var(--color-carbs)'],
                    ['protein', 'var(--color-protein)'],
                    ['fat', 'var(--color-fat)'],
                  ] as const
                ).map(([k, color]) => (
                  <div key={k}>
                    <div className="text-[18px] font-semibold tabular-nums">{fmt(total[k] / servings, 1)} g</div>
                    <div className="text-[13px]" style={{ color }}>
                      {t(k)}
                    </div>
                  </div>
                ))}
              </div>
              <div className="text-2 border-sep mt-3 border-t pt-2 text-[13px]">
                {t('wholePot')}: {fmt(total.kcal)} kcal · {fmt(rawWeight)} g {t('raw')}
              </div>
            </div>

            {/* Optional cooked weight */}
            <Section foot={t('cookedWeightFoot')}>
              <label className="row">
                <span className="flex-1">{t('cookedWeight')}</span>
                <input
                  type="number"
                  inputMode="decimal"
                  className="row-input max-w-24"
                  placeholder={t('optional')}
                  value={cooked ?? ''}
                  onFocus={(e) => e.currentTarget.select()}
                  onChange={(e) => setCooked(e.target.value === '' ? undefined : parseFloat(e.target.value))}
                />
                <span className="text-2">g</span>
              </label>
            </Section>
          </>
        )}
      </div>

      <div className="bg-bar border-sep pb-safe sticky bottom-0 border-t px-4 pt-3 backdrop-blur">
        <button className="btn-primary mb-3 w-full" disabled={!valid} onClick={save}>
          {t('saveRecipe')}
        </button>
      </div>

      <IngredientPicker open={picking} onClose={() => setPicking(false)} onPick={(item) => (setItems((x) => [...x, item]), setPicking(false))} />
      <Sheet open={editIdx != null} onClose={() => setEditIdx(null)} title={t('edit')}>
        {editIdx != null && items[editIdx] && (
          <AmountPicker
            food={items[editIdx].food}
            initial={items[editIdx].amount}
            confirm={t('save')}
            onConfirm={(amount) => {
              setItems((x) => x.map((it, i) => (i === editIdx ? { ...it, amount } : it)))
              setEditIdx(null)
            }}
            onRemove={() => {
              setItems((x) => x.filter((_, i) => i !== editIdx))
              setEditIdx(null)
            }}
          />
        )}
      </Sheet>
    </div>
  )
}

/** Search or scan for an ingredient, then say how much went in. */
function IngredientPicker({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (i: RecipeItem) => void }) {
  const t = useT()
  const customFoods = useStore((s) => s.customFoods)
  const offCache = useStore((s) => s.offCache)
  const cacheOff = useStore((s) => s.cacheOff)
  const [q, setQ] = useState('')
  const [mode, setMode] = useState<'search' | 'scan' | 'lookup' | 'notfound'>('search')
  const [chosen, setChosen] = useState<Food | null>(null)
  const [online, setOnline] = useState<{ loading: boolean; results: Food[] }>({ loading: false, results: [] })

  useEffect(() => {
    if (open) {
      setQ('')
      setMode('search')
      setChosen(null)
    }
  }, [open])

  const query = q.trim()
  // raw ingredients first — that's what people cook with
  const local = useMemo(() => {
    const r = searchLocal(query, customFoods.filter((f) => f.category !== 'recipe'))
    return [...r.filter((f) => f.category === 'ingredients'), ...r.filter((f) => f.category !== 'ingredients')].slice(0, 25)
  }, [query, customFoods])

  useEffect(() => {
    if (query.length < 2) return setOnline({ loading: false, results: [] })
    const ctrl = new AbortController()
    const id = setTimeout(() => {
      setOnline((o) => ({ ...o, loading: true }))
      searchOff(query, { localFirst: true, signal: ctrl.signal })
        .then((results) => setOnline({ loading: false, results: results.slice(0, 15) }))
        .catch(() => !ctrl.signal.aborted && setOnline({ loading: false, results: [] }))
    }, 450)
    return () => {
      clearTimeout(id)
      ctrl.abort()
    }
  }, [query])

  const lookup = (code: string) => {
    setMode('lookup')
    const local = findByBarcode(code, customFoods) ?? offCache[code]
    if (local) return setChosen(local)
    lookupBarcode(code)
      .then((f) => {
        if (f) {
          cacheOff(f)
          setChosen(f)
        } else setMode('notfound')
      })
      .catch(() => setMode('notfound'))
  }

  const back = chosen ? () => (setChosen(null), setMode('search')) : mode !== 'search' ? () => setMode('search') : undefined

  return (
    <Sheet open={open} onClose={onClose} onBack={back} title={chosen ? t('howMuch') : t('addIngredient')}>
      {chosen ? (
        <AmountPicker food={chosen} confirm={t('addIngredient')} onConfirm={(amount) => onPick({ food: chosen, amount })} />
      ) : mode === 'scan' ? (
        <Suspense fallback={null}>
          <Scanner onDetected={lookup} />
        </Suspense>
      ) : mode === 'lookup' ? (
        <div className="text-2 flex justify-center py-20">
          <Loader2 className="animate-spin" size={28} />
        </div>
      ) : mode === 'notfound' ? (
        <div className="px-4 pt-10 text-center">
          <div className="text-[20px] font-semibold">{t('notFound')}</div>
          <p className="text-2 mt-2 text-[15px]">{t('ingredientNotFound')}</p>
          <button className="btn-plain mt-6 w-full" onClick={() => setMode('search')}>
            {t('back')}
          </button>
        </div>
      ) : (
        <div className="pb-10">
          <div className="bg-app sticky top-0 z-10 flex items-center gap-2 px-4 pt-3 pb-2">
            <div className="bg-fill flex flex-1 items-center gap-1.5 rounded-[10px] px-2.5">
              <Search size={18} className="text-2 shrink-0" />
              <input className="min-w-0 flex-1 bg-transparent py-2.5 text-[17px] outline-none placeholder:text-[var(--text-2)]" placeholder={t('ingredientSearchPh')} value={q} onChange={(e) => setQ(e.target.value)} />
              {q && (
                <button onClick={() => setQ('')} className="text-2 p-1" aria-label="clear">
                  <X size={18} />
                </button>
              )}
            </div>
            <button className="link p-1.5" onClick={() => setMode('scan')} aria-label={t('scanBarcode')}>
              <ScanBarcode size={26} />
            </button>
          </div>
          {query ? (
            <>
              <PickList foods={local} onPick={setChosen} />
              {online.loading && (
                <p className="section-foot mx-4 mt-3 flex items-center gap-2">
                  <Loader2 size={14} className="animate-spin" /> {t('searching')}
                </p>
              )}
              <PickList title={t('onlineDb')} foods={online.results} onPick={setChosen} />
            </>
          ) : (
            <p className="section-foot mx-4 mt-4">{t('ingredientPickHint')}</p>
          )}
        </div>
      )}
    </Sheet>
  )
}

function PickList({ foods, onPick, title }: { foods: Food[]; onPick: (f: Food) => void; title?: string }) {
  const lang = useLang()
  if (!foods.length) return null
  return (
    <Section title={title}>
      {foods.map((f) => (
        <button key={f.id} className="row py-2" onClick={() => onPick(f)}>
          <span className="min-w-0 flex-1">
            <span className="block truncate">{nameOf(f.name, lang)}</span>
            <span className="text-2 block truncate text-[13px]">{[f.brand, `${fmt(f.per100.kcal)} kcal / 100 ${f.unit}`].filter(Boolean).join(' · ')}</span>
          </span>
        </button>
      ))}
    </Section>
  )
}

/** Grams (or a natural unit like "1 egg", "1 tbsp") of one ingredient. */
function AmountPicker({ food, initial, confirm, onConfirm, onRemove }: { food: Food; initial?: number; confirm: string; onConfirm: (amount: number) => void; onRemove?: () => void }) {
  const t = useT()
  const lang = useLang()
  const units = [{ key: 'g', label: food.unit, amount: 1 }, ...food.servings.map((s, i) => ({ key: 's' + i, label: nameOf(s.label, lang), amount: s.amount }))]
  // start on a natural unit (1 egg, 1 tbsp, 1 clove) when the ingredient has one
  const [unitKey, setUnitKey] = useState(initial == null && food.servings.length ? 's0' : 'g')
  const [text, setText] = useState(initial != null ? String(initial) : '')
  const unit = units.find((u) => u.key === unitKey)!
  const qty = parseFloat(text) || 0
  const amount = qty * unit.amount
  const n = scale(food, amount)
  const presets = unit.key === 'g' ? [50, 100, 200, 500] : [0.5, 1, 2, 3]

  return (
    <div className="px-4 pb-10">
      <div className="pt-4 text-[22px] leading-tight font-bold">{nameOf(food.name, lang)}</div>
      {food.brand && <div className="text-2 text-[15px]">{food.brand}</div>}

      {units.length > 1 && (
        <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto">
          {units.map((u) => (
            <button key={u.key} onClick={() => (setUnitKey(u.key), setText(''))} className={`shrink-0 rounded-full px-4 py-2 text-[15px] font-medium ${u.key === unitKey ? 'bg-accent text-white' : 'bg-cell'}`}>
              {u.key === 'g' ? (food.unit === 'ml' ? t('inMl') : t('inGrams')) : u.label}
            </button>
          ))}
        </div>
      )}

      <div className="bg-cell mt-4 flex items-baseline justify-center gap-2 rounded-2xl px-4 py-4">
        <input
          autoFocus
          type="number"
          inputMode="decimal"
          className="w-36 bg-transparent text-right text-[40px] font-bold tabular-nums outline-none placeholder:text-[var(--text-3)]"
          placeholder="0"
          value={text}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => setText(e.target.value)}
        />
        <span className="text-2 text-[20px]">{unit.key === 'g' ? food.unit : `× ${unit.label.replace(/^1\s*/, '')}`}</span>
      </div>
      <div className="mt-3 grid grid-cols-4 gap-2">
        {presets.map((p) => (
          <button key={p} className="bg-cell rounded-xl py-2.5 text-[15px] font-medium" onClick={() => setText(String(p))}>
            {p}
          </button>
        ))}
      </div>
      <p className="text-2 mt-4 text-center text-[15px] tabular-nums">
        {fmt(n.kcal)} kcal · C {fmt(n.carbs, 1)} · P {fmt(n.protein, 1)} · F {fmt(n.fat, 1)} g
      </p>

      <button className="btn-primary mt-6 w-full" disabled={amount <= 0} onClick={() => onConfirm(Math.round(amount * 10) / 10)}>
        {confirm}
      </button>
      {onRemove && (
        <button className="text-bad mt-4 flex w-full items-center justify-center gap-1.5 text-[17px]" onClick={onRemove}>
          <Trash2 size={18} /> {t('remove')}
        </button>
      )}
    </div>
  )
}
