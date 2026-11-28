import { useMemo, useState } from 'react'
import { Heart } from 'lucide-react'
import type { Food, Meal } from '../types'
import { altNameOf, nameOf, useLang, useT } from '../lib/i18n'
import { fmt, scale } from '../lib/nutrition'
import { useStore } from '../lib/store'
import { storesOf } from '../lib/search'
import { STORES } from '../data/stores'
import { SelectRow, SourceLabel } from './ui'

export const MEALS: Meal[] = ['breakfast', 'lunch', 'dinner', 'snacks']

export function defaultMeal(): Meal {
  const h = new Date().getHours()
  if (h < 11) return 'breakfast'
  if (h < 15) return 'lunch'
  if (h < 17) return 'snacks' // 下午茶
  if (h < 22) return 'dinner'
  return 'snacks'
}

/** Macro donut like the ones in most tracker apps: carbs / fat / protein share of calories. */
function MacroDonut({ c, f, p, kcal }: { c: number; f: number; p: number; kcal: number }) {
  const total = c * 4 + f * 9 + p * 4 || 1
  const parts = [
    [c * 4, 'var(--color-carbs)'],
    [f * 9, 'var(--color-fat)'],
    [p * 4, 'var(--color-protein)'],
  ] as const
  const r = 34
  const C = 2 * Math.PI * r
  let off = 0
  return (
    <div className="relative h-24 w-24 shrink-0">
      <svg viewBox="0 0 84 84" className="h-full w-full -rotate-90">
        <circle cx="42" cy="42" r={r} fill="none" stroke="var(--fill)" strokeWidth="8" />
        {parts.map(([v, color], i) => {
          const len = (v / total) * C
          const el = <circle key={i} cx="42" cy="42" r={r} fill="none" stroke={color} strokeWidth="8" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-off} />
          off += len
          return el
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="text-[20px] leading-none font-bold tabular-nums">{fmt(kcal)}</div>
        <div className="text-2 text-[11px]">kcal</div>
      </div>
    </div>
  )
}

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

  const options = useMemo(
    () => [
      ...food.servings.map((s) => ({ label: nameOf(s.label, lang), amount: s.amount })),
      { label: `100 ${food.unit}`, amount: 100 },
      { label: `1 ${food.unit}`, amount: 1 },
    ],
    [food, lang],
  )
  const guessIdx = () => {
    if (initialAmount == null) return 0
    const i = options.findIndex((o) => Math.abs(initialAmount / o.amount - Math.round(initialAmount / o.amount)) < 1e-6)
    return i === -1 ? options.length - 1 : i
  }
  const [idx, setIdx] = useState(guessIdx)
  const [qty, setQty] = useState<string>(() => (initialAmount != null ? String(+(initialAmount / options[guessIdx()].amount).toFixed(2)) : '1'))
  const [meal, setMeal] = useState<Meal>(initialMeal ?? defaultMeal())

  const q = parseFloat(qty) || 0
  const amount = options[idx].amount * q
  const n = scale(food, amount)
  const total = n.carbs * 4 + n.fat * 9 + n.protein * 4 || 1
  const stores = storesOf(food)
    .map((id) => STORES.find((s) => s.id === id))
    .filter((s): s is NonNullable<typeof s> => !!s)
  const fav = favs.includes(food.id)

  return (
    <div className="pb-10">
      {/* Title */}
      <div className="bg-cell border-sep flex items-start gap-3 border-b px-4 py-4">
        {food.image && <img src={food.image} alt="" className="h-14 w-14 rounded-md bg-white object-contain" />}
        <div className="min-w-0 flex-1">
          <div className="text-[20px] leading-tight font-semibold">{nameOf(food.name, lang)}</div>
          <div className="text-2 mt-0.5 text-[15px]">{[altNameOf(food.name, lang), food.brand].filter(Boolean).join(' · ')}</div>
          <div className="text-2 mt-1 text-[12px]">
            <SourceLabel food={food} />
            {food.estimate && ` · ${t('estimate')}`}
            {food.barcode && ` · ${food.barcode}`}
          </div>
        </div>
        <button onClick={() => toggleFav(food.id)} className="p-1" aria-label="favourite">
          <Heart size={24} className={fav ? 'fill-bad text-bad' : 'text-3'} />
        </button>
      </div>

      {/* Serving pickers */}
      <div className="group-list rows mx-4 mt-6">
        <SelectRow
          label={t('servingSize')}
          value={String(idx)}
          onChange={(v) => setIdx(+v)}
          options={options.map((o, i) => ({ value: String(i), label: o.label + (o.amount !== 1 && o.amount !== 100 && !o.label.includes(String(o.amount)) ? ` (${o.amount} ${food.unit})` : '') }))}
        />
        <label className="row">
          <span className="flex-1">{t('servings')}</span>
          <input className="row-input max-w-24" type="number" inputMode="decimal" min={0} step={0.25} value={qty} onChange={(e) => setQty(e.target.value)} />
        </label>
        <SelectRow label={t('meal')} value={meal} onChange={setMeal} options={MEALS.map((m) => ({ value: m, label: t(m) }))} />
      </div>

      {/* Macro summary */}
      <div className="group-list mx-4 mt-6 flex items-center gap-4 px-4 py-4">
        <MacroDonut c={n.carbs} f={n.fat} p={n.protein} kcal={n.kcal} />
        <div className="grid flex-1 grid-cols-3 text-center">
          {(
            [
              ['carbs', 'var(--color-carbs)', 4],
              ['fat', 'var(--color-fat)', 9],
              ['protein', 'var(--color-protein)', 4],
            ] as const
          ).map(([k, color, f]) => (
            <div key={k}>
              <div className="text-[12px] font-semibold tabular-nums" style={{ color }}>
                {Math.round(((n[k] * f) / total) * 100)}%
              </div>
              <div className="text-[17px] font-semibold tabular-nums">{fmt(n[k], 1)} g</div>
              <div className="text-2 text-[12px]">{t(k)}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Nutrition facts */}
      <h3 className="section-title mx-4 mt-6">{t('nutrition')}</h3>
      <div className="group-list rows mx-4 text-[15px]">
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
      </div>
      <p className="section-foot mx-4">
        {t('per100')} {food.unit}: {fmt(food.per100.kcal)} kcal · C {fmt(food.per100.carbs, 1)} g · F {fmt(food.per100.fat, 1)} g · P {fmt(food.per100.protein, 1)} g
        {food.estimate && <><br />{t('estimateNote')}</>}
      </p>

      {(stores.length > 0 || food.where) && (
        <>
          <h3 className="section-title mx-4 mt-6">{t('boughtAt')}</h3>
          <div className="group-list mx-4 px-4 py-3 text-[15px]">
            {stores.length > 0 && <div>{stores.map((s) => nameOf(s.name, lang)).join(', ')}</div>}
            {food.where && <div className="text-2 text-[13px]">{food.where}</div>}
          </div>
        </>
      )}

      <div className="mx-4 mt-6 space-y-3">
        <button className="btn-primary w-full" disabled={amount <= 0} onClick={() => onConfirm(meal, amount, `${q} × ${options[idx].label}`)}>
          {confirmLabel ?? t('addToDiary')}
        </button>
        {onDelete && (
          <button className="btn w-full bg-cell text-bad" onClick={onDelete}>
            {t('delete')}
          </button>
        )}
      </div>
    </div>
  )
}
