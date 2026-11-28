import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { App as CapApp } from '@capacitor/app'
import { BookOpen, ChartColumn, ScanBarcode, Settings as SettingsIcon } from 'lucide-react'
import type { Meal } from './types'
import { useT } from './lib/i18n'
import { useStore } from './lib/store'
import { Onboarding } from './components/ProfileForm'
import { Diary } from './components/Diary'
import { backStack } from './components/ui'
import { AddFood } from './components/AddFood'
import { UpdateBar } from './components/UpdateBar'
import { initUpdates } from './lib/updates'
import { isHealthAuthorized } from './lib/health'
const Stats = lazy(() => import('./components/Stats').then((m) => ({ default: m.Stats })))
import { Settings } from './components/Settings'

type Tab = 'diary' | 'stats' | 'settings'

export default function App() {
  const t = useT()
  const profile = useStore((s) => s.profile)
  const date = useStore((s) => s.selectedDate)
  const lang = useStore((s) => s.lang)
  const theme = useStore((s) => s.theme)
  const [tab, setTab] = useState<Tab>('diary')
  const [add, setAdd] = useState<{ open: boolean; meal?: Meal; scan?: boolean }>({ open: false })

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [tab, !!profile])
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--app-bg').trim()
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', bg)
  }, [theme])
  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-Hant' : lang
  }, [lang])

  // Android hardware back: close the open screen, then go back to the diary, then exit.
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    const sub = CapApp.addListener('backButton', () => {
      const top = backStack.at(-1)
      if (top) top()
      else if (tabRef.current !== 'diary') setTab('diary')
      else CapApp.exitApp()
    })
    return () => {
      sub.then((s) => s.remove())
    }
  }, [])
  useEffect(() => {
    initUpdates()
  }, [])

  // If access was revoked in Health Connect, stop adding burned calories.
  useEffect(() => {
    if (!Capacitor.isNativePlatform() || !useStore.getState().healthOn) return
    isHealthAuthorized().then((ok) => !ok && useStore.getState().setHealthOn(false))
  }, [])
  const tabRef = useRef(tab)
  tabRef.current = tab

  if (!profile) return <Onboarding />

  const Item = ({ id, icon: Icon, label, onClick, primary }: { id?: Tab; icon: typeof BookOpen; label: string; onClick?: () => void; primary?: boolean }) => {
    const active = id && tab === id
    return (
      <button onClick={onClick ?? (() => id && setTab(id))} className="flex flex-1 flex-col items-center justify-center py-2">
        <span className={`head flex flex-col items-center gap-0.5 text-[10px] ${primary ? 'ctl bg-accent text-on-accent px-5 py-1.5' : active ? 'text-accent' : 'text-2'}`}>
          <Icon size={22} strokeWidth={active || primary ? 2.2 : 1.7} />
          {label}
        </span>
      </button>
    )
  }

  return (
    <div className="mx-auto min-h-full max-w-lg">
      {tab === 'diary' && <Diary onAdd={(meal) => setAdd({ open: true, meal })} />}
      {tab === 'stats' && (
        <Suspense fallback={null}>
          <Stats />
        </Suspense>
      )}
      {tab === 'settings' && <Settings />}

      <nav className="bg-bar border-sep pb-safe fixed inset-x-0 bottom-0 z-40 mx-auto max-w-lg border-t backdrop-blur-xl">
        <div className="flex">
          <Item id="diary" icon={BookOpen} label={t('diary')} />
          <Item icon={ScanBarcode} label={t('scan')} primary onClick={() => setAdd({ open: true, scan: true })} />
          <Item id="stats" icon={ChartColumn} label={t('stats')} />
          <Item id="settings" icon={SettingsIcon} label={t('settings')} />
        </div>
      </nav>

      <UpdateBar />
      <AddFood open={add.open} onClose={() => setAdd({ open: false })} date={date} meal={add.meal} scan={add.scan} />
    </div>
  )
}
