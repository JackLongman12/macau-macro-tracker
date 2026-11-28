import { useState } from 'react'
import type { Food } from '../types'
import { isNative, REPO, runningVersion, useUpdates } from '../lib/updates'
import { useT } from '../lib/i18n'
import { useStore } from '../lib/store'
import { LangSwitch, ProfileForm } from './ProfileForm'
import { ThemePicker } from './ThemePicker'
import { FoodForm } from './FoodForm'
import { RecipeBuilder } from './RecipeBuilder'
import { HealthSection } from './HealthSection'
import { DatabasesSection } from './DatabasesSection'
import { FoodRow, NavRow, Section, Sheet } from './ui'

function downloadJson(name: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

export function Settings() {
  const t = useT()
  const profile = useStore((s) => s.profile)!
  const setProfile = useStore((s) => s.setProfile)
  const importData = useStore((s) => s.importData)
  const reset = useStore((s) => s.reset)
  const customFoods = useStore((s) => s.customFoods)
  const [foodsOpen, setFoodsOpen] = useState(false)
  const upd = useUpdates()

  const exportAll = () => {
    const { diary, weights, customFoods, favourites, recent, profile, lang, offCache, healthOn } = useStore.getState()
    downloadJson(`macau-macros-backup-${new Date().toISOString().slice(0, 10)}.json`, {
      kind: 'macau-macros-backup',
      version: 1,
      data: { diary, weights, customFoods, favourites, recent, profile, lang, offCache, healthOn },
    })
  }

  return (
    <div className="pt-safe pb-24">
      <h1 className="head px-4 pt-4 text-[34px]">{t('settings')}</h1>

      <div className="mx-4 mt-4">
        <LangSwitch />
      </div>

      <ThemePicker />

      <ProfileForm key={JSON.stringify(profile)} initial={profile} cta={t('save')} onSave={setProfile} />

      <HealthSection />

      <DatabasesSection />

      <Section>
        <NavRow label={t('foods')} detail={customFoods.length || undefined} onClick={() => setFoodsOpen(true)} />
      </Section>

      <Section title={t('data')}>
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
              const json = JSON.parse(await f.text())
              if (json?.kind === 'macau-macros-backup' && json.data) importData(json.data)
            }}
          />
        </label>
        <button className="row text-bad" onClick={() => confirm(t('confirmReset')) && reset()}>
          {t('resetAll')}
        </button>
      </Section>

      <Section title={t('about')} foot={t('sourcesShort')}>
        <div className="row">
          <span className="flex-1">{t('version')}</span>
          <span className="text-2">{runningVersion()}</span>
        </div>
        {isNative() ? (
          upd.status === 'ready' ? (
            <button className="row link font-semibold" onClick={upd.restart}>
              <span className="flex-1">{t('updReady')} · {upd.latest?.version}</span>
              {t('updRestart')}
            </button>
          ) : upd.status === 'native' ? (
            <button className="row link font-semibold" onClick={upd.installNative}>
              <span className="flex-1">{t('updNew')} · {upd.latest?.version}</span>
              {t('updInstall')}
            </button>
          ) : (
            <button className="row link" disabled={upd.status === 'checking' || upd.status === 'downloading' || upd.status === 'installing'} onClick={upd.check}>
              <span className="flex-1">
                {upd.status === 'checking' ? t('checking') : upd.status === 'downloading' || upd.status === 'installing' ? `${t('updDownloading')} ${upd.percent}%` : t('checkUpdates')}
              </span>
              {upd.status === 'uptodate' && <span className="text-2 text-[15px]">{t('upToDate')}</span>}
              {upd.status === 'error' && <span className="text-bad text-[15px]">{t('updFailed')}</span>}
            </button>
          )
        ) : (
          <a className="row link" href={`https://github.com/${REPO}/releases/latest`} target="_blank" rel="noreferrer">
            {t('getAndroidApp')}
          </a>
        )}
      </Section>

      <MyFoodsSheet open={foodsOpen} onClose={() => setFoodsOpen(false)} />
    </div>
  )
}

function MyFoodsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT()
  const foods = useStore((s) => s.customFoods)
  const upsert = useStore((s) => s.upsertCustomFood)
  const remove = useStore((s) => s.removeCustomFood)
  const [editing, setEditing] = useState<Food | null>(null)

  return (
    <Sheet open={open} onClose={editing ? () => setEditing(null) : onClose} onBack={editing ? () => setEditing(null) : undefined} title={editing ? t('edit') : t('foods')}>
      {editing ? (
        <>
          {editing.recipe ? (
            <RecipeBuilder
              initial={editing}
              onSave={(f) => {
                upsert(f)
                setEditing(null)
              }}
            />
          ) : (
            <FoodForm
              initial={editing}
              onSave={(f) => {
                upsert(f)
                setEditing(null)
              }}
            />
          )}
          <button
            className="text-bad mx-4 -mt-4 mb-10 block text-[17px]"
            onClick={() => {
              remove(editing.id)
              setEditing(null)
            }}
          >
            {t('delete')}
          </button>
        </>
      ) : foods.length ? (
        <Section foot={t('myFoodsFoot')}>
          {foods.map((f) => (
            <FoodRow key={f.id} food={f} onClick={() => setEditing(f)} />
          ))}
        </Section>
      ) : (
        <p className="section-foot mx-4 mt-8 text-center">{t('noCustomFoods')}</p>
      )}
    </Sheet>
  )
}
