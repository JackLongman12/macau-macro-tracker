import { useState } from 'react'
import { useT } from '../lib/i18n'
import { useStore } from '../lib/store'
import { LangSwitch, ProfileForm } from './ProfileForm'
import { downloadJson, readJson } from './MyFoods'
import { Section } from './ui'
import { MACAU_FOODS } from '../data/macauFoods'
import { STORES } from '../data/stores'

export function Settings() {
  const t = useT()
  const profile = useStore((s) => s.profile)
  const setProfile = useStore((s) => s.setProfile)
  const importData = useStore((s) => s.importData)
  const reset = useStore((s) => s.reset)
  const [saved, setSaved] = useState(false)

  const exportAll = () => {
    const { diary, water, exercise, weights, customFoods, favourites, recent, profile, lang, offCache } = useStore.getState()
    downloadJson(`macau-macros-backup-${new Date().toISOString().slice(0, 10)}.json`, {
      kind: 'macau-macros-backup',
      version: 1,
      data: { diary, water, exercise, weights, customFoods, favourites, recent, profile, lang, offCache },
    })
  }

  return (
    <div className="pt-safe pb-24">
      <h1 className="px-4 pt-3 text-[34px] font-bold">{t('settings')}</h1>

      <div className="mx-4 mt-4">
        <h2 className="section-title">{t('language')}</h2>
        <LangSwitch />
      </div>

      <ProfileForm
        key={JSON.stringify(profile)}
        initial={profile}
        cta={saved ? t('saved') : t('save')}
        onSave={(p) => {
          setProfile(p)
          setSaved(true)
          setTimeout(() => setSaved(false), 1500)
        }}
      />

      <Section title={t('data')} className="!mt-0">
        <button className="row link" onClick={exportAll}>
          {t('exportData')}
        </button>
        <label className="row link cursor-pointer">
          {t('importData')}
          <input
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0]
              if (!f) return
              const json = await readJson(f)
              if (json?.kind === 'macau-macros-backup' && json.data) importData(json.data)
            }}
          />
        </label>
        <button className="row text-bad" onClick={() => confirm(t('confirmReset')) && reset()}>
          {t('resetAll')}
        </button>
      </Section>

      <Section title={t('sources')} foot={t('installHint')}>
        <div className="row text-2 text-[15px]">{t('sourcesText')}</div>
        <div className="row">
          <span className="flex-1">{t('macauDb')}</span>
          <span className="text-2">{MACAU_FOODS.length}</span>
        </div>
        <div className="row">
          <span className="flex-1">{t('stores')}</span>
          <span className="text-2">{STORES.length}</span>
        </div>
        <a className="row link" href="https://world.openfoodfacts.org" target="_blank" rel="noreferrer">
          openfoodfacts.org
        </a>
      </Section>
    </div>
  )
}
