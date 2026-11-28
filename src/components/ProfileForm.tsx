import { useState } from 'react'
import type { Activity, Goal, Lang, Profile } from '../types'
import { useStore } from '../lib/store'
import { useT } from '../lib/i18n'
import { calorieGoal, macroGoals, tdee } from '../lib/nutrition'
import { NumberRow, Section, Segmented, SelectRow } from './ui'

export const DEFAULT_PROFILE: Profile = {
  sex: 'female',
  age: 30,
  heightCm: 162,
  weightKg: 58,
  activity: 'light',
  goal: 'maintain',
  rate: 0.5,
  split: { protein: 25, carbs: 45, fat: 30 },
  waterGoalMl: 2000,
}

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

export function ProfileForm({ initial, onSave, cta }: { initial?: Profile | null; onSave: (p: Profile) => void; cta: string }) {
  const t = useT()
  const [p, setP] = useState<Profile>(initial ?? DEFAULT_PROFILE)
  const up = <K extends keyof Profile>(k: K, v: Profile[K]) => setP((x) => ({ ...x, [k]: v }))
  const goals = macroGoals(p)
  const splitTotal = p.split.protein + p.split.carbs + p.split.fat
  const valid = p.age > 0 && p.heightCm > 0 && p.weightKg > 0 && splitTotal === 100

  return (
    <div className="pb-10">
      <Section title={t('profile')}>
        <SelectRow label={t('sex')} value={p.sex} onChange={(v) => up('sex', v)} options={[{ value: 'female', label: t('female') }, { value: 'male', label: t('male') }]} />
        <NumberRow label={t('age')} value={p.age} onChange={(v) => up('age', v ?? 0)} />
        <NumberRow label={t('height')} value={p.heightCm} onChange={(v) => up('heightCm', v ?? 0)} suffix="cm" />
        <NumberRow label={t('weight')} value={p.weightKg} step={0.1} onChange={(v) => up('weightKg', v ?? 0)} suffix="kg" />
        <SelectRow<Activity>
          label={t('activity')}
          value={p.activity}
          onChange={(v) => up('activity', v)}
          options={(['sedentary', 'light', 'moderate', 'active', 'very'] as Activity[]).map((a) => ({ value: a, label: t(a) }))}
        />
      </Section>

      <Section title={t('goalType')}>
        <SelectRow<Goal>
          label={t('goalType')}
          value={p.goal}
          onChange={(v) => up('goal', v)}
          options={(['lose', 'maintain', 'gain'] as Goal[]).map((g) => ({ value: g, label: t(g) }))}
        />
        {p.goal !== 'maintain' && (
          <SelectRow label={t('rate')} value={String(p.rate)} onChange={(v) => up('rate', parseFloat(v))} options={['0.25', '0.5', '0.75', '1'].map((v) => ({ value: v, label: `${v} kg` }))} />
        )}
      </Section>

      <Section title={t('dailyGoal')} foot={`TDEE ≈ ${Math.round(tdee(p))} kcal · Mifflin–St Jeor`}>
        <div className="row">
          <span className="flex-1">{t('dailyGoal')}</span>
          <span className="font-semibold tabular-nums">{calorieGoal(p)} kcal</span>
        </div>
        <NumberRow label={t('overrideKcal')} value={p.kcalOverride} onChange={(v) => up('kcalOverride', v)} suffix="kcal" placeholder={t('auto')} />
      </Section>

      <Section title={`${t('macroSplit')} · ${splitTotal}%`} foot={splitTotal !== 100 ? <span className="text-bad">≠ 100%</span> : undefined}>
        {(['carbs', 'fat', 'protein'] as const).map((k) => (
          <NumberRow
            key={k}
            label={
              <span>
                {t(k)} <span className="text-2 text-[13px]">{goals[k]} g</span>
              </span>
            }
            value={p.split[k]}
            suffix="%"
            onChange={(v) => up('split', { ...p.split, [k]: v ?? 0 })}
          />
        ))}
      </Section>

      <Section>
        <NumberRow label={t('waterGoal')} value={p.waterGoalMl} step={250} onChange={(v) => up('waterGoalMl', v ?? 2000)} suffix="ml" />
      </Section>

      <div className="mx-4 mt-6">
        <button className="btn-primary w-full" disabled={!valid} onClick={() => onSave(p)}>
          {cta}
        </button>
      </div>
    </div>
  )
}

export function Onboarding() {
  const t = useT()
  const setProfile = useStore((s) => s.setProfile)
  return (
    <div className="pt-safe mx-auto min-h-full max-w-lg">
      <div className="px-4 pt-10">
        <div className="mb-8">
          <LangSwitch />
        </div>
        <h1 className="text-[34px] leading-tight font-bold">{t('welcome')}</h1>
        <p className="text-2 mt-2 text-[17px]">{t('welcomeSub')}</p>
      </div>
      <ProfileForm onSave={setProfile} cta={t('start')} />
    </div>
  )
}
