import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Entry, Meal } from '../types'
import { nameOf, useLang, useT } from '../lib/i18n'
import { shiftISO, todayISO, useStore } from '../lib/store'
import { EXERCISES, entryNutrients, exerciseKcal, fmt, macroGoals, totals } from '../lib/nutrition'
import { FoodDetail, MEALS } from './FoodDetail'
import { NumberRow, ProgressBar, Sheet } from './ui'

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
  const water = useStore((s) => s.water[date]) ?? 0
  const exercise = useStore((s) => s.exercise[date]) ?? []
  const addWater = useStore((s) => s.addWater)
  const removeEntry = useStore((s) => s.removeEntry)
  const updateEntry = useStore((s) => s.updateEntry)
  const copyDay = useStore((s) => s.copyDay)
  const removeExercise = useStore((s) => s.removeExercise)
  const yesterdayHas = (useStore((s) => s.diary[shiftISO(date, -1)])?.length ?? 0) > 0
  const label = useDateLabel(date)
  const today = todayISO()

  const [editing, setEditing] = useState<Entry | null>(null)
  const [exOpen, setExOpen] = useState(false)

  const goals = macroGoals(profile)
  const tot = totals(entries)
  const burned = exercise.reduce((a, e) => a + e.kcal, 0)
  const left = Math.round(goals.kcal - tot.kcal + burned)

  return (
    <div className="pb-24">
      {/* Date bar */}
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

      {/* Calories remaining */}
      <section className="mx-4 mt-4">
        <div className="group-list px-4 pt-3 pb-4">
          <div className="text-[15px] font-semibold">{t('caloriesRemaining')}</div>
          <div className="mt-3 grid grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] items-start text-center tabular-nums">
            <Eq n={goals.kcal} label={t('goal')} />
            <Op>−</Op>
            <Eq n={Math.round(tot.kcal)} label={t('food')} />
            <Op>+</Op>
            <Eq n={burned} label={t('exercise')} />
            <Op>=</Op>
            <Eq n={left} label={t('remaining')} strong bad={left < 0} />
          </div>
          <div className="mt-4 grid grid-cols-3 gap-4">
            {(
              [
                ['carbs', 'var(--color-carbs)'],
                ['fat', 'var(--color-fat)'],
                ['protein', 'var(--color-protein)'],
              ] as const
            ).map(([k, c]) => (
              <div key={k}>
                <div className="text-2 mb-1 text-[12px]">{t(k)}</div>
                <ProgressBar value={tot[k]} max={goals[k]} color={c} />
                <div className="mt-1 text-[12px] tabular-nums">
                  {fmt(tot[k])}
                  <span className="text-2"> / {goals[k]} g</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {entries.length === 0 && yesterdayHas && (
        <div className="mx-4 mt-3 text-center">
          <button className="link text-[15px]" onClick={() => copyDay(shiftISO(date, -1), date)}>
            {t('copyFromDay')}
          </button>
        </div>
      )}

      {/* Meals */}
      {MEALS.map((meal) => {
        const list = entries.filter((e) => e.meal === meal)
        const mt = totals(list)
        return (
          <section key={meal} className="mx-4 mt-6">
            <div className="flex items-baseline justify-between px-4 pb-1.5">
              <h2 className="text-[20px] font-bold">{t(meal)}</h2>
              <span className="text-2 text-[15px] tabular-nums">{fmt(mt.kcal)}</span>
            </div>
            <div className="group-list rows">
              {list.map((e) => {
                const n = entryNutrients(e)
                return (
                  <button key={e.id} className="row py-2" onClick={() => setEditing(e)}>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{nameOf(e.food.name, lang)}</span>
                      <span className="text-2 block truncate text-[13px]">
                        {[e.food.brand, e.servingNote ?? `${fmt(e.amount)} ${e.food.unit}`].filter(Boolean).join(', ')}
                      </span>
                    </span>
                    <span className="tabular-nums">{fmt(n.kcal)}</span>
                  </button>
                )
              })}
              <button className="row link text-[15px] font-semibold uppercase" onClick={() => onAdd(meal)}>
                {t('addFood')}
              </button>
            </div>
          </section>
        )
      })}

      {/* Exercise */}
      <section className="mx-4 mt-6">
        <div className="flex items-baseline justify-between px-4 pb-1.5">
          <h2 className="text-[20px] font-bold">{t('exercise')}</h2>
          <span className="text-2 text-[15px] tabular-nums">{burned}</span>
        </div>
        <div className="group-list rows">
          {exercise.map((e) => (
            <div key={e.id} className="row py-2">
              <span className="min-w-0 flex-1">
                <span className="block truncate">{e.name}</span>
                <span className="text-2 block text-[13px]">
                  {e.minutes} {t('minutes')}
                </span>
              </span>
              <span className="tabular-nums">{e.kcal}</span>
              <button className="text-[15px] text-bad" onClick={() => removeExercise(date, e.id)}>
                {t('delete')}
              </button>
            </div>
          ))}
          <button className="row link text-[15px] font-semibold uppercase" onClick={() => setExOpen(true)}>
            {t('addExercise')}
          </button>
        </div>
      </section>

      {/* Water */}
      <section className="mx-4 mt-6">
        <div className="flex items-baseline justify-between px-4 pb-1.5">
          <h2 className="text-[20px] font-bold">{t('water')}</h2>
          <span className="text-2 text-[15px] tabular-nums">
            {water} / {profile.waterGoalMl} ml
          </span>
        </div>
        <div className="group-list flex items-center gap-3 px-4 py-3">
          <button className="btn-plain h-9 w-9 p-0 text-xl" onClick={() => addWater(date, -250)} aria-label="less water">
            −
          </button>
          <div className="flex-1">
            <ProgressBar value={water} max={profile.waterGoalMl} color="var(--color-accent)" />
          </div>
          <button className="btn-plain h-9 px-3 text-[15px]" onClick={() => addWater(date, 250)}>
            +250 ml
          </button>
        </div>
      </section>

      {(tot.sodium ?? 0) > 2000 && (
        <p className="section-foot mx-4 mt-3">
          {t('sodium')}: {fmt(tot.sodium)} mg. {t('sodiumWarn')}
        </p>
      )}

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

      <ExerciseSheet open={exOpen} onClose={() => setExOpen(false)} />
    </div>
  )
}

function Eq({ n, label, strong, bad }: { n: number; label: string; strong?: boolean; bad?: boolean }) {
  return (
    <div className="min-w-0">
      <div className={`text-[17px] ${strong ? 'font-bold' : ''} ${bad ? 'text-bad' : ''}`}>{n}</div>
      <div className="text-2 truncate text-[11px] first-letter:uppercase">{label}</div>
    </div>
  )
}
function Op({ children }: { children: string }) {
  return <div className="text-2 px-0.5 text-[17px]">{children}</div>
}

function ExerciseSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT()
  const lang = useLang()
  const date = useStore((s) => s.selectedDate)
  const kg = useStore((s) => s.profile?.weightKg ?? 60)
  const addExercise = useStore((s) => s.addExercise)
  const [ex, setEx] = useState(EXERCISES[0].id)
  const [mins, setMins] = useState<number | undefined>(30)
  const def = EXERCISES.find((e) => e.id === ex)!
  const kcal = exerciseKcal(def.met, kg, mins ?? 0)
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('addExercise')}
      right={
        <button
          className="link px-2 py-2 font-semibold disabled:opacity-30"
          disabled={!mins}
          onClick={() => {
            addExercise(date, { name: def[lang], minutes: mins!, kcal })
            onClose()
          }}
        >
          {t('add')}
        </button>
      }
    >
      <div className="mx-4 mt-6 group-list rows">
        {EXERCISES.map((e) => (
          <button key={e.id} className="row" onClick={() => setEx(e.id)}>
            <span className="flex-1">{e[lang]}</span>
            {ex === e.id && <span className="link">✓</span>}
          </button>
        ))}
      </div>
      <div className="mx-4 mt-6 group-list rows">
        <NumberRow label={t('minutes')} value={mins} onChange={setMins} suffix="min" />
        <div className="row">
          <span className="flex-1">{t('caloriesBurned')}</span>
          <span className="text-2 tabular-nums">{kcal} kcal</span>
        </div>
      </div>
    </Sheet>
  )
}
