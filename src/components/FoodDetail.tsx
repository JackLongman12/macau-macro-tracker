import { useMemo, useState } from 'react'
import { ChevronDown, Heart, Minus, Plus } from 'lucide-react'
import type { Food, Meal } from '../types'
import { altNameOf, nameOf, useLang, useT } from '../lib/i18n'
import { fmt, scale } from '../lib/nutrition'
import { useStore } from '../lib/store'
import { storesOf } from '../lib/search'
import { STORES } from '../data/stores'
import { SourceLabel } from './ui'

export const MEALS: Meal[] = ['breakfast', 'lunch', 'dinner', 'snacks']

export function defaultMeal(): Meal {
  const h = new Date().getHours()
  if (h < 11) return 'breakfast'
  if (h < 15) return 'lunch'
  if (h < 17) return 'snacks' // 下午茶
  if (h < 22) return 'dinner'
  return 'snacks'
}

/** "1 tart" × 2 -> "2 × tart"; "1 tart" × 1 -> "1 tart"; grams -> "150 g" */
export function describeAmount(label: string, qty: number) {
  if (qty === 1) return label
  return `${fmt(qty, 2)} × ${label.replace(/^1\s*(×\s*)?/, '')}`
}

type Unit = { key: string; label: string; amount: number; grams?: boolean }

export function FoodDetail({
  food,
  initialMeal,
  initialAmount,
  onConfirm,
  confirmLabel,
  onDelete,
}: {
  food: Food
  initialMeal?: Meal
  initialAmount?: number
  onConfirm: (meal: Meal, amount: number, note: string) => void
  confirmLabel?: string
  onDelete?: () => void
}) {
  const t = useT()
  const lang = useLang()
  const favs = useStore((s) => s.favourites)
  const toggleFav = useStore((s) => s.toggleFavourite)

  // Units the user can pick: the food's own servings, then plain grams/ml.
  const units = useMemo<Unit[]>(
    () => [
      ...food.servings.map((s, i) => ({ key: 's' + i, label: nameOf(s.label, lang), amount: s.amount })),
      { key: 'g', label: food.unit, amount: 1, grams: true },
    ],
    [food, lang],
  )

  const pickInitial = (): { unit: Unit; qty: number } => {
    if (initialAmount == null) return units[0].grams ? { unit: units[0], qty: 100 } : { unit: units[0], qty: 1 }
    const s = units.find((u) => !u.grams && Math.abs(initialAmount / u.amount - Math.round(initialAmount / u.amount * 4) / 4) < 1e-6)
    return s ? { unit: s, qty: initialAmount / s.amount } : { unit: units.at(-1)!, qty: initialAmount }
  }
  const init = useMemo(pickInitial, []) // eslint-disable-line react-hooks/exhaustive-deps
  const [unitKey, setUnitKey] = useState(init.unit.key)
  const [qtyText, setQtyText] = useState(String(+init.qty.toFixed(2)))
  const [meal, setMeal] = useState<Meal>(initialMeal ?? defaultMeal())
  const [more, setMore] = useState(false)

  const unit = units.find((u) => u.key === unitKey)!
  const qty = Math.max(0, parseFloat(qtyText) || 0)
  const amount = unit.amount * qty
  const n = scale(food, amount)
  const step = unit.grams ? 10 : 0.5
  const bump = (d: number) => setQtyText(String(Math.max(0, +(qty + d).toFixed(2))))

  const chooseUnit = (u: Unit) => {
    if (u.key === unitKey) return
    // keep the same total amount when switching between serving and grams
    if (u.grams) setQtyText(String(Math.round(amount) || 100))
    else setQtyText(String(Math.max(0.5, Math.round((amount / u.amount) * 2) / 2) || 1))
    setUnitKey(u.key)
  }

  const stores = storesOf(food)
    .map((id) => STORES.find((s) => s.id === id))
    .filter((s): s is NonNullable<typeof s> => !!s)
  const fav = favs.includes(food.id)
  const note = unit.grams ? `${fmt(amount)} ${food.unit}` : describeAmount(unit.label, qty)

  return (
    <div className="flex min-h-full flex-col">
      <div className="flex-1 pb-4">
        {/* Name */}
        <div className="flex items-start gap-3 px-4 pt-4">
          {food.image && <img src={food.image} alt="" className="h-12 w-12 rounded-md bg-white object-contain" onError={(e) => (e.currentTarget.style.display = 'none')} />}
          <div className="min-w-0 flex-1">
            <div className="text-[22px] leading-tight font-bold">{nameOf(food.name, lang)}</div>
            <div className="text-2 mt-0.5 text-[15px]">{[altNameOf(food.name, lang), food.brand].filter(Boolean).join(' · ')}</div>
          </div>
          <button onClick={() => toggleFav(food.id)} className="-mr-1 p-1.5" aria-label="favourite">
            <Heart size={24} className={fav ? 'fill-bad text-bad' : 'text-3'} />
          </button>
        </div>

        {/* Result: what you're about to log */}
        <div className="mx-4 mt-4 rounded-2xl bg-cell px-4 py-4">
          <div className="flex items-baseline gap-1.5">
            <span className="text-[44px] leading-none font-bold tabular-nums">{fmt(n.kcal)}</span>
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
                <div className="text-[20px] font-semibold tabular-nums">
                  {fmt(n[k], 1)}
                  <span className="text-[14px] font-normal"> g</span>
                </div>
                <div className="flex items-center gap-1.5 text-[13px]" style={{ color }}>
                  <span className="h-2 w-2 rounded-full" style={{ background: color }} />
                  {t(k)}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* How much */}
        <h3 className="section-title mx-4 mt-6">{t('howMuch')}</h3>
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-4">
          {units.map((u) => (
            <button
              key={u.key}
              onClick={() => chooseUnit(u)}
              className={`shrink-0 rounded-full px-4 py-2 text-[15px] font-medium ${u.key === unitKey ? 'bg-accent text-white' : 'bg-cell'}`}
            >
              {u.grams ? (food.unit === 'ml' ? t('inMl') : t('inGrams')) : u.label}
            </button>
          ))}
        </div>
        <div className="mx-4 mt-3 flex items-center gap-3 rounded-2xl bg-cell p-2">
          <button className="bg-fill flex h-12 w-12 items-center justify-center rounded-xl active:opacity-60" onClick={() => bump(-step)} aria-label="less">
            <Minus size={22} />
          </button>
          <div className="flex flex-1 items-baseline justify-center gap-1.5">
            <input
              type="number"
              inputMode="decimal"
              className="w-24 bg-transparent text-center text-[28px] font-bold tabular-nums outline-none"
              value={qtyText}
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => setQtyText(e.target.value)}
            />
            <span className="text-2 text-[15px]">{unit.grams ? food.unit : `× ${unit.label.replace(/^1\s*/, '')}`}</span>
          </div>
          <button className="bg-fill flex h-12 w-12 items-center justify-center rounded-xl active:opacity-60" onClick={() => bump(step)} aria-label="more">
            <Plus size={22} />
          </button>
        </div>
        {!unit.grams && (
          <p className="section-foot mx-4">
            = {fmt(amount)} {food.unit}
          </p>
        )}

        {/* Which meal */}
        <h3 className="section-title mx-4 mt-6">{t('meal')}</h3>
        <div className="mx-4 grid grid-cols-4 gap-2">
          {MEALS.map((m) => (
            <button key={m} onClick={() => setMeal(m)} className={`truncate rounded-xl px-1 py-2.5 text-[14px] font-medium ${meal === m ? 'bg-accent text-white' : 'bg-cell'}`}>
              {t(m)}
            </button>
          ))}
        </div>

        {/* Details, tucked away */}
        <button className="text-2 mx-4 mt-6 flex items-center gap-1 text-[15px]" onClick={() => setMore((v) => !v)}>
          {t('moreNutrition')} <ChevronDown size={16} className={more ? 'rotate-180' : ''} />
        </button>
        {more && (
          <div className="group-list rows mx-4 mt-2 text-[15px]">
            {(
              [
                ['sugar', 'g'],
                ['fiber', 'g'],
                ['satFat', 'g'],
                ['sodium', 'mg'],
              ] as const
            ).map(([k, u]) => (
              <div key={k} className="row min-h-0 py-2.5">
                <span className="flex-1">{t(k)}</span>
                <span className="text-2 tabular-nums">{food.per100[k] != null ? `${fmt(n[k], 1)} ${u}` : '–'}</span>
              </div>
            ))}
            {(stores.length > 0 || food.where) && (
              <div className="row min-h-0 items-start py-2.5">
                <span className="shrink-0">{t('boughtAt')}</span>
                <span className="text-2 flex-1 text-right">{stores.length ? stores.map((s) => nameOf(s.name, lang)).join(', ') : food.where}</span>
              </div>
            )}
            <div className="row text-2 min-h-0 py-2.5 text-[13px]">
              <SourceLabel food={food} />
              {food.barcode && ` · ${food.barcode}`}
              {food.estimate && ` · ${t('estimateNote')}`}
            </div>
          </div>
        )}
        {onDelete && (
          <button className="text-bad mx-4 mt-6 block text-[17px]" onClick={onDelete}>
            {t('removeFromDiary')}
          </button>
        )}
      </div>

      {/* Always-visible action */}
      <div className="bg-bar border-sep pb-safe sticky bottom-0 border-t px-4 pt-3 backdrop-blur">
        <button className="btn-primary mb-3 w-full" disabled={amount <= 0} onClick={() => onConfirm(meal, amount, note)}>
          {confirmLabel ?? `${t('addTo')} ${t(meal)}`} · {fmt(n.kcal)} kcal
        </button>
      </div>
    </div>
  )
}
