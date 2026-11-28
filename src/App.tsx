import { Suspense, lazy, useEffect, useState } from 'react'
import { BookOpen, ChartColumn, CirclePlus, Settings as SettingsIcon, Utensils } from 'lucide-react'
import type { Meal } from './types'
import { useT } from './lib/i18n'
import { useStore } from './lib/store'
import { Onboarding } from './components/ProfileForm'
import { Diary } from './components/Diary'
import { AddFood } from './components/AddFood'
const Stats = lazy(() => import('./components/Stats').then((m) => ({ default: m.Stats })))
import { MyFoods } from './components/MyFoods'
import { Settings } from './components/Settings'

type Tab = 'diary' | 'stats' | 'foods' | 'settings'

export default function App() {
  const t = useT()
  const profile = useStore((s) => s.profile)
  const date = useStore((s) => s.selectedDate)
  const lang = useStore((s) => s.lang)
  const [tab, setTab] = useState<Tab>('diary')
  const [add, setAdd] = useState<{ open: boolean; meal?: Meal; startWith?: 'scan' | 'search' }>({ open: false })

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [tab, !!profile])
  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-Hant' : lang
  }, [lang])

  if (!profile) return <Onboarding />

  const Item = ({ id, icon: Icon, label, onClick }: { id?: Tab; icon: typeof BookOpen; label: string; onClick?: () => void }) => {
    const active = id && tab === id
    return (
      <button onClick={onClick ?? (() => id && setTab(id))} className={`flex flex-1 flex-col items-center gap-0.5 pt-1.5 pb-1 text-[10px] font-medium ${active ? 'text-accent' : 'text-2'}`}>
        <Icon size={24} strokeWidth={active ? 2.2 : 1.7} />
        {label}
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
      {tab === 'foods' && <MyFoods />}
      {tab === 'settings' && <Settings />}

      <nav className="bg-bar border-sep pb-safe fixed inset-x-0 bottom-0 z-40 mx-auto max-w-lg border-t backdrop-blur-xl">
        <div className="flex">
          <Item id="diary" icon={BookOpen} label={t('diary')} />
          <Item id="stats" icon={ChartColumn} label={t('stats')} />
          <Item icon={CirclePlus} label={t('add')} onClick={() => setAdd({ open: true })} />
          <Item id="foods" icon={Utensils} label={t('foods')} />
          <Item id="settings" icon={SettingsIcon} label={t('settings')} />
        </div>
      </nav>

      <AddFood open={add.open} onClose={() => setAdd({ open: false })} date={date} meal={add.meal} startWith={add.startWith} />
    </div>
  )
}
