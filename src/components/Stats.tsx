import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { nameOf, useLang, useT } from '../lib/i18n'
import { shiftISO, todayISO, useStore } from '../lib/store'
import { fmt, macroGoals, totals } from '../lib/nutrition'
import { NumberRow, Section, Segmented } from './ui'

const axis = { fontSize: 11, fill: 'var(--text-2)' }
const tooltip = { borderRadius: 10, fontSize: 13, border: 'none', background: 'var(--cell)', color: 'var(--text)', boxShadow: '0 4px 16px rgba(0,0,0,.15)' }

export function Stats() {
  const t = useT()
  const lang = useLang()
  const diary = useStore((s) => s.diary)
  const weights = useStore((s) => s.weights)
  const profile = useStore((s) => s.profile)!
  const logWeight = useStore((s) => s.logWeight)
  const [range, setRange] = useState<'7' | '30'>('7')
  const [w, setW] = useState<number | undefined>(profile.weightKg)
  const goals = macroGoals(profile)
  const today = todayISO()

  const days = useMemo(() => {
    const n = +range
    return Array.from({ length: n }, (_, i) => {
      const d = shiftISO(today, i - n + 1)
      const tot = totals(diary[d])
      return {
        d,
        label: new Date(d + 'T12:00').toLocaleDateString(lang === 'zh' ? 'zh-HK' : lang === 'pt' ? 'pt-PT' : 'en-GB', n === 7 ? { weekday: 'narrow' } : { day: 'numeric' }),
        kcal: Math.round(tot.kcal),
        protein: Math.round(tot.protein),
        carbs: Math.round(tot.carbs),
        fat: Math.round(tot.fat),
        logged: (diary[d]?.length ?? 0) > 0,
      }
    })
  }, [diary, range, today, lang])

  const logged = days.filter((d) => d.logged)
  const avg = (k: 'kcal' | 'protein' | 'carbs' | 'fat') => (logged.length ? logged.reduce((a, d) => a + d[k], 0) / logged.length : 0)

  let streak = 0
  // today not logged yet doesn't break the streak
  for (let i = diary[today]?.length ? 0 : 1; diary[shiftISO(today, -i)]?.length; i++) streak++

  const top = useMemo(() => {
    const m = new Map<string, { name: string; count: number }>()
    for (const list of Object.values(diary))
      for (const e of list) {
        if (e.food.id.startsWith('quick:')) continue
        const cur = m.get(e.food.id) ?? { name: nameOf(e.food.name, lang), count: 0 }
        cur.count++
        m.set(e.food.id, cur)
      }
    return [...m.values()].sort((a, b) => b.count - a.count).slice(0, 8)
  }, [diary, lang])

  const weightData = weights.slice(-60).map((x) => ({ ...x, label: x.date.slice(5).replace('-', '/') }))
  const first = weights[0]?.kg
  const last = weights.at(-1)?.kg

  return (
    <div className="pt-safe pb-24">
      <h1 className="px-4 pt-3 text-[34px] font-bold">{t('stats')}</h1>

      <div className="mx-4 mt-3">
        <Segmented value={range} onChange={setRange} options={[{ value: '7', label: t('last7') }, { value: '30', label: t('last30') }]} />
      </div>

      <Section title={t('calories')}>
        <div className="px-4 pt-4 pb-2">
          <div className="flex items-baseline gap-6">
            <div>
              <div className="text-2 text-[13px]">{t('avgDay')}</div>
              <div className="text-[28px] font-bold tabular-nums">
                {fmt(avg('kcal'))} <span className="text-2 text-[15px] font-normal">kcal</span>
              </div>
            </div>
            <div>
              <div className="text-2 text-[13px]">{t('goal')}</div>
              <div className="text-[20px] font-semibold tabular-nums">{goals.kcal}</div>
            </div>
            <div>
              <div className="text-2 text-[13px]">{t('streak')}</div>
              <div className="text-[20px] font-semibold tabular-nums">{streak}</div>
            </div>
          </div>
          <div className="mt-3 h-48">
            <ResponsiveContainer>
              <BarChart data={days} margin={{ left: -24, right: 0, top: 8 }}>
                <CartesianGrid vertical={false} stroke="var(--sep)" />
                <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} interval={range === '30' ? 4 : 0} />
                <YAxis tick={axis} tickLine={false} axisLine={false} />
                <Tooltip cursor={{ fill: 'var(--fill)' }} contentStyle={tooltip} />
                <ReferenceLine y={goals.kcal} stroke="var(--color-good)" strokeDasharray="4 3" />
                <Bar dataKey="kcal" fill="var(--color-accent)" radius={[3, 3, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </Section>

      <Section title={t('macrosAvg')}>
        {(
          [
            ['carbs', 'var(--color-carbs)'],
            ['fat', 'var(--color-fat)'],
            ['protein', 'var(--color-protein)'],
          ] as const
        ).map(([k, c]) => (
          <div key={k} className="row">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: c }} />
            <span className="flex-1">{t(k)}</span>
            <span className="tabular-nums">
              {fmt(avg(k))} g <span className="text-2">/ {goals[k]} g</span>
            </span>
          </div>
        ))}
      </Section>

      <Section title={t('weightLog')} foot={first != null && last != null && weights.length > 1 ? `${last - first > 0 ? '+' : ''}${fmt(last - first, 1)} kg` : undefined}>
        {weightData.length > 1 && (
          <div className="h-44 px-2 pt-4">
            <ResponsiveContainer>
              <LineChart data={weightData} margin={{ left: -24, right: 12, top: 4 }}>
                <CartesianGrid vertical={false} stroke="var(--sep)" />
                <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} />
                <YAxis domain={['dataMin - 1', 'dataMax + 1']} tick={axis} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltip} />
                <Line type="monotone" dataKey="kg" stroke="var(--color-accent)" strokeWidth={2} dot={{ r: 2.5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
        <NumberRow label={t('weight')} value={w} step={0.1} onChange={setW} suffix="kg" />
        <button className="row link font-semibold disabled:opacity-40" disabled={!w} onClick={() => w && logWeight(today, w)}>
          {t('logWeight')}
        </button>
      </Section>

      {top.length > 0 && (
        <Section title={t('topFoods')}>
          {top.map((f, i) => (
            <div key={i} className="row">
              <span className="min-w-0 flex-1 truncate">{f.name}</span>
              <span className="text-2 tabular-nums">{f.count}×</span>
            </div>
          ))}
        </Section>
      )}
    </div>
  )
}
