import { useState, type ReactNode } from 'react'
import { ChevronDown, ChevronLeft } from 'lucide-react'
import type { Activity, Goal, Lang, Profile, Sex } from '../types'
import { useStore } from '../lib/store'
import { useT, type TKey } from '../lib/i18n'
import { DEFAULT_PROTEIN_PER_LB, LB_PER_KG, calorieGoal, macroGoals } from '../lib/nutrition'
import { NumberRow, Section, Segmented, SelectRow } from './ui'

const DEFAULT_SPLIT = { protein: 25, carbs: 45, fat: 30 }
const ACTIVITIES: Activity[] = ['sedentary', 'light', 'moderate', 'active', 'very']
const GOALS: Goal[] = ['lose', 'maintain', 'gain']

export function LangSwitch() {
  const lang = useStore((s) => s.lang)
  const setLang = useStore((s) => s.setLang)
  return (
    <Segmented<Lang>
      value={lang}
      onChange={setLang}
      options={[
        { value: 'en', label: 'English' },
        { value: 'zh', label: '繁體中文' },
        { value: 'pt', label: 'Português' },
      ]}
    />
  )
}

/** Big tappable option, used in setup. */
function Choice({ selected, onClick, title, sub }: { selected: boolean; onClick: () => void; title: ReactNode; sub?: ReactNode }) {
  return (
    <button onClick={onClick} className="ctl bg-cell w-full px-4 py-3.5 text-left transition" style={{ boxShadow: selected ? 'inset 0 0 0 2px var(--accent)' : 'inset 0 0 0 1px var(--sep)' }}>
      <div className="head text-[18px]">{title}</div>
      {sub && <div className="text-2 text-[14px]">{sub}</div>}
    </button>
  )
}

function BigNumber({ label, value, onChange, unit }: { label: string; value: number | undefined; onChange: (v: number | undefined) => void; unit: string }) {
  return (
    <label className="ctl bg-cell flex items-center px-4 py-3">
      <span className="flex-1 text-[17px]">{label}</span>
      <input
        type="number"
        inputMode="decimal"
        className="num w-20 bg-transparent text-right text-[26px] outline-none placeholder:text-[var(--text-3)]"
        placeholder="–"
        value={value ?? ''}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => onChange(e.target.value === '' ? undefined : parseFloat(e.target.value))}
      />
      <span className="text-2 ml-1.5 w-7 text-[15px]">{unit}</span>
    </label>
  )
}

/** First run: three short steps, no jargon. Advanced options live in Settings. */
export function Onboarding() {
  const t = useT()
  const setProfile = useStore((s) => s.setProfile)
  const [step, setStep] = useState(0)
  const [goal, setGoal] = useState<Goal>()
  const [sex, setSex] = useState<Sex>()
  const [age, setAge] = useState<number>()
  const [height, setHeight] = useState<number>()
  const [weight, setWeight] = useState<number>()
  const [activity, setActivity] = useState<Activity>()

  const profile: Profile | null =
    goal && sex && age && height && weight && activity
      ? { goal, sex, age, heightCm: height, weightKg: weight, activity, rate: 0.5, split: DEFAULT_SPLIT, proteinPerLb: DEFAULT_PROTEIN_PER_LB }
      : null

  const steps = [
    {
      title: t('setupGoalQ'),
      ok: !!goal,
      body: (
        <div className="space-y-3">
          {GOALS.map((g) => (
            <Choice key={g} selected={goal === g} onClick={() => setGoal(g)} title={t(g)} sub={t(`${g}Sub` as TKey)} />
          ))}
        </div>
      ),
    },
    {
      title: t('setupAboutQ'),
      ok: !!(sex && age && height && weight),
      body: (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            {(['female', 'male'] as Sex[]).map((s) => (
              <Choice key={s} selected={sex === s} onClick={() => setSex(s)} title={t(s)} />
            ))}
          </div>
          <BigNumber label={t('age')} value={age} onChange={setAge} unit="" />
          <BigNumber label={t('heightShort')} value={height} onChange={setHeight} unit="cm" />
          <BigNumber label={t('weightShort')} value={weight} onChange={setWeight} unit="kg" />
        </div>
      ),
    },
    {
      title: t('setupActiveQ'),
      ok: !!activity,
      body: (
        <div className="space-y-3">
          {ACTIVITIES.map((a) => (
            <Choice key={a} selected={activity === a} onClick={() => setActivity(a)} title={t(a)} />
          ))}
        </div>
      ),
    },
  ]
  const last = step === steps.length - 1
  const cur = steps[step]

  return (
    <div className="pt-safe mx-auto flex min-h-full max-w-lg flex-col px-4">
      <div className="flex h-12 items-center justify-between">
        {step > 0 ? (
          <button className="link -ml-1 flex items-center text-[17px]" onClick={() => setStep(step - 1)}>
            <ChevronLeft size={24} /> {t('back')}
          </button>
        ) : (
          <span />
        )}
        <span className="text-2 text-[15px]">
          {step + 1} / {steps.length}
        </span>
      </div>
      {step === 0 && (
        <div className="mb-6">
          <div className="mb-5">
            <LangSwitch />
          </div>
          <h1 className="head text-[32px] leading-tight">{t('welcome')}</h1>
          <p className="text-2 mt-1 text-[15px]">{t('welcomeSub')}</p>
        </div>
      )}
      <h2 className="head mb-4 text-[22px]">{cur.title}</h2>
      <div className="flex-1">{cur.body}</div>

      <div className="pb-safe sticky bottom-0 pt-4 pb-4">
        {last && profile && (
          <p className="text-2 mb-3 text-center text-[15px]">
            {t('yourGoalIs')} <b className="text-[var(--text)]">{calorieGoal(profile).toLocaleString()} kcal</b> {t('perDay')}
          </p>
        )}
        <button className="btn-primary w-full" disabled={!cur.ok} onClick={() => (last ? profile && setProfile(profile) : setStep(step + 1))}>
          {last ? t('start') : t('next')}
        </button>
      </div>
    </div>
  )
}

/** Settings version: the basics up front, fine-tuning collapsed. */
export function ProfileForm({ initial, onSave, cta }: { initial: Profile; onSave: (p: Profile) => void; cta: string }) {
  const t = useT()
  const [p, setP] = useState<Profile>(initial)
  const [advanced, setAdvanced] = useState(false)
  const up = <K extends keyof Profile>(k: K, v: Profile[K]) => setP((x) => ({ ...x, [k]: v }))
  const goals = macroGoals(p)
  const fatPct = p.split.fat || 30
  const valid = p.age > 0 && p.heightCm > 0 && p.weightKg > 0 && fatPct >= 15 && fatPct <= 50
  const dirty = JSON.stringify(p) !== JSON.stringify(initial)

  return (
    <div>
      <Section title={t('yourGoal')} foot={`${t('dailyGoal')}: ${calorieGoal(p).toLocaleString()} kcal`}>
        <SelectRow<Goal> label={t('goalType')} value={p.goal} onChange={(v) => up('goal', v)} options={GOALS.map((g) => ({ value: g, label: t(g) }))} />
        {p.goal !== 'maintain' && (
          <SelectRow label={t('rate')} value={String(p.rate)} onChange={(v) => up('rate', parseFloat(v))} options={['0.25', '0.5', '0.75', '1'].map((v) => ({ value: v, label: `${v} kg` }))} />
        )}
        <NumberRow label={t('weightShort')} value={p.weightKg} step={0.1} onChange={(v) => up('weightKg', v ?? 0)} suffix="kg" />
        <SelectRow<Activity> label={t('activity')} value={p.activity} onChange={(v) => up('activity', v)} options={ACTIVITIES.map((a) => ({ value: a, label: t(a) }))} />
      </Section>

      <button className="text-2 mx-8 mt-4 flex items-center gap-1 text-[15px]" onClick={() => setAdvanced((v) => !v)}>
        {t('advanced')} <ChevronDown size={16} className={advanced ? 'rotate-180' : ''} />
      </button>
      {advanced && (
        <>
          <Section>
            <SelectRow<Sex> label={t('sex')} value={p.sex} onChange={(v) => up('sex', v)} options={[{ value: 'female', label: t('female') }, { value: 'male', label: t('male') }]} />
            <NumberRow label={t('age')} value={p.age} onChange={(v) => up('age', v ?? 0)} />
            <NumberRow label={t('heightShort')} value={p.heightCm} onChange={(v) => up('heightCm', v ?? 0)} suffix="cm" />
            <NumberRow label={t('overrideKcal')} value={p.kcalOverride} onChange={(v) => up('kcalOverride', v)} suffix="kcal" placeholder={t('auto')} />
          </Section>
          <Section title={t('macroSplit')} foot={t('proteinFoot')}>
            <SelectRow
              label={
                <span>
                  {t('protein')} <span className="text-2 text-[13px]">{goals.protein} g</span>
                </span>
              }
              value={String(p.proteinPerLb ?? DEFAULT_PROTEIN_PER_LB)}
              onChange={(v) => up('proteinPerLb', parseFloat(v))}
              options={['0.6', '0.7', '0.8'].map((v) => ({ value: v, label: `${v} g / lb (${(parseFloat(v) * LB_PER_KG).toFixed(1)} g / kg)` }))}
            />
            <NumberRow
              label={
                <span>
                  {t('fat')} <span className="text-2 text-[13px]">{goals.fat} g</span>
                </span>
              }
              value={p.split.fat}
              suffix={t('pctOfKcal')}
              onChange={(v) => up('split', { ...p.split, fat: v ?? 0 })}
            />
            <div className="row">
              <span className="flex-1">{t('carbs')}</span>
              <span className="text-2">
                {goals.carbs} g · {t('theRest')}
              </span>
            </div>
          </Section>
        </>
      )}

      {dirty && (
        <div className="mx-4 mt-4">
          <button className="btn-primary w-full" disabled={!valid} onClick={() => onSave(p)}>
            {cta}
          </button>
        </div>
      )}
    </div>
  )
}
