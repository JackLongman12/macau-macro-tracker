import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import type { Entry, Meal } from '../types'
import { nameOf, useLang, useT } from '../lib/i18n'
import { shiftISO, todayISO, useStore } from '../lib/store'
import { dailyBudget, entryNutrients, fmt, macroGoals, totals } from '../lib/nutrition'
import { activeCaloriesOn } from '../lib/health'
import { FoodDetail, MEALS } from './FoodDetail'
import { ProgressBar, Sheet } from './ui'

function useDateLabel(date: string) {
  const t = useT()
  const lang = useLang()
  const today = todayISO()
  if (date === today) return t('today')
  if (date === shiftISO(today, -1)) return t('yesterday')
  return new Date(date + 'T12:00').toLocaleDateString(lang === 'zh' ? 'zh-HK' : lang === 'pt' ? 'pt-PT' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'short' })
}

export function Diary({ onAdd }: { onAdd: (meal?: Meal) => void }) {
  const t = useT()
  const lang = useLang()
  const profile = useStore((s) => s.profile)!
  const date = useStore((s) => s.selectedDate)
  const setDate = useStore((s) => s.setDate)
  const entries = useStore((s) => s.diary[date]) ?? []
  const removeEntry = useStore((s) => s.removeEntry)
  const updateEntry = useStore((s) => s.updateEntry)
  const copyDay = useStore((s) => s.copyDay)
  const yesterdayHas = (useStore((s) => s.diary[shiftISO(date, -1)])?.length ?? 0) > 0
  const label = useDateLabel(date)
  const today = todayISO()
  const [editing, setEditing] = useState<Entry | null>(null)
  const healthOn = useStore((s) => s.healthOn)
  const burnedToday = useStore((s) => s.burned[date]) ?? 0
  const setBurned = useStore((s) => s.setBurned)

  // Pull calories burned from the health app when the day changes or the app comes back to the front.
  useEffect(() => {
    if (!healthOn) return
    const refresh = () => activeCaloriesOn(date).then((k) => setBurned(date, k)).catch(() => {})
    refresh()
    const onVisible = () => document.visibilityState === 'visible' && refresh()
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [healthOn, date, setBurned])

  const budget = dailyBudget(profile, burnedToday, healthOn)
  const goals = macroGoals(profile, budget.total)
  const tot = totals(entries)
  const eaten = Math.round(tot.kcal)
  const left = budget.total - eaten

  return (
    <div className="pb-24">
      {/* Date */}
      <header className="bg-bar border-sep pt-safe sticky top-0 z-30 border-b backdrop-blur">
        <div className="flex h-11 items-center justify-between px-2">
          <button className="link p-2" onClick={() => setDate(shiftISO(date, -1))} aria-label="previous day">
            <ChevronLeft size={24} />
          </button>
          <label className="relative cursor-pointer text-[17px] font-semibold">
            {label}
            <input type="date" className="absolute inset-0 opacity-0" value={date} max={today} onChange={(e) => e.target.value && setDate(e.target.value)} />
          </label>
          <button className="link p-2 disabled:opacity-30" disabled={date >= today} onClick={() => setDate(shiftISO(date, 1))} aria-label="next day">
            <ChevronRight size={24} />
          </button>
        </div>
      </header>

      {/* The one number that matters */}
      <section className="bg-cell mx-4 mt-4 rounded-2xl px-5 pt-5 pb-4">
        <div className="flex items-baseline gap-2">
          <span className={`text-[48px] leading-none font-bold tabular-nums ${left < 0 ? 'text-bad' : ''}`}>{Math.abs(left).toLocaleString()}</span>
          <span className="text-2 text-[17px]">{left < 0 ? t('kcalOver') : t('kcalLeft')}</span>
        </div>
        <div className="mt-4">
          <ProgressBar value={eaten} max={budget.total} color="var(--color-accent)" />
        </div>
        <div className="text-2 mt-1.5 flex justify-between text-[13px] tabular-nums">
          <span>
            {eaten.toLocaleString()} {t('eaten')}
          </span>
          <span>
            {t('goal')} {budget.base.toLocaleString()}
            {healthOn && <span className="text-good"> + {budget.burned.toLocaleString()} {t('burned')}</span>}
          </span>
        </div>
        <div className="border-sep mt-4 grid grid-cols-3 gap-3 border-t pt-3">
          {(
            [
              ['carbs', 'var(--color-carbs)'],
              ['protein', 'var(--color-protein)'],
              ['fat', 'var(--color-fat)'],
            ] as const
          ).map(([k, c]) => (
            <div key={k}>
              <div className="text-[13px]" style={{ color: c }}>
                {t(k)}
              </div>
              <div className="text-[15px] font-semibold tabular-nums">
                {fmt(tot[k])}
                <span className="text-2 font-normal"> / {goals[k]}g</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {entries.length === 0 && yesterdayHas && (
        <button className="link mx-auto mt-4 block text-[15px]" onClick={() => copyDay(shiftISO(date, -1), date)}>
          {t('copyFromDay')}
        </button>
      )}

      {/* Meals */}
      {MEALS.map((meal) => {
        const list = entries.filter((e) => e.meal === meal)
        const mealKcal = totals(list).kcal
        return (
          <section key={meal} className="mx-4 mt-5">
            <div className="group-list rows">
              <div className="row">
                <span className="flex-1 text-[17px] font-semibold">{t(meal)}</span>
                {list.length > 0 && <span className="text-2 tabular-nums">{fmt(mealKcal)} kcal</span>}
                <button className="bg-accent -mr-1 flex h-8 w-8 items-center justify-center rounded-full text-white active:opacity-60" onClick={() => onAdd(meal)} aria-label={`${t('addFood')} ${t(meal)}`}>
                  <Plus size={18} strokeWidth={2.6} />
                </button>
              </div>
              {list.map((e) => (
                <button key={e.id} className="row py-2" onClick={() => setEditing(e)}>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{nameOf(e.food.name, lang)}</span>
                    <span className="text-2 block truncate text-[13px]">{e.servingNote ?? `${fmt(e.amount)} ${e.food.unit}`}</span>
                  </span>
                  <span className="tabular-nums">{fmt(entryNutrients(e).kcal)}</span>
                </button>
              ))}
            </div>
          </section>
        )
      })}

      <Sheet open={!!editing} onClose={() => setEditing(null)} title={t('edit')}>
        {editing && (
          <FoodDetail
            food={editing.food}
            initialMeal={editing.meal}
            initialAmount={editing.amount}
            confirmLabel={t('save')}
            onDelete={() => {
              removeEntry(date, editing.id)
              setEditing(null)
            }}
            onConfirm={(meal, amount, note) => {
              updateEntry(date, editing.id, { meal, amount, servingNote: note })
              setEditing(null)
            }}
          />
        )}
      </Sheet>
    </div>
  )
}
