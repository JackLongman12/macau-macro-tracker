import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { useT } from '../lib/i18n'
import { todayISO, useStore } from '../lib/store'
import { activeCaloriesOn, connectHealth, healthAvailability, healthSupported, openHealthSettings } from '../lib/health'
import { Section } from './ui'

const PLAY_STORE_HC = 'https://play.google.com/store/apps/details?id=com.google.android.apps.healthdata'

export function HealthSection() {
  const t = useT()
  const healthOn = useStore((s) => s.healthOn)
  const setHealthOn = useStore((s) => s.setHealthOn)
  const setBurned = useStore((s) => s.setBurned)
  const burnedToday = useStore((s) => s.burned[todayISO()]) ?? 0
  const [state, setState] = useState<'idle' | 'busy' | 'unavailable' | 'denied'>('idle')

  if (!healthSupported()) {
    return (
      <Section title={t('healthTitle')} foot={t('healthFoot')}>
        <div className="row text-2">{t('healthWebOnly')}</div>
      </Section>
    )
  }

  const connect = async () => {
    setState('busy')
    const avail = await healthAvailability()
    if (!avail.available) return setState('unavailable')
    try {
      if (await connectHealth()) {
        setHealthOn(true)
        setBurned(todayISO(), await activeCaloriesOn(todayISO()).catch(() => 0))
        setState('idle')
      } else setState('denied')
    } catch {
      setState('denied')
    }
  }

  const foot = state === 'unavailable' ? t('healthUnavailable') : state === 'denied' ? t('healthDenied') : t('healthFoot')

  return (
    <Section title={t('healthTitle')} foot={<span className={state === 'denied' || state === 'unavailable' ? 'text-bad' : ''}>{foot}</span>}>
      {healthOn ? (
        <>
          <div className="row">
            <span className="flex-1">{t('healthToday')}</span>
            <span className="text-good tabular-nums">{burnedToday.toLocaleString()} kcal</span>
          </div>
          <button className="row link" onClick={() => openHealthSettings()}>
            {t('healthManage')}
          </button>
          <button className="row text-bad" onClick={() => setHealthOn(false)}>
            {t('healthDisconnect')}
          </button>
        </>
      ) : state === 'unavailable' ? (
        <a className="row link" href={PLAY_STORE_HC}>
          {t('healthInstall')}
        </a>
      ) : (
        <button className="row link font-semibold" disabled={state === 'busy'} onClick={connect}>
          {state === 'busy' && <Loader2 size={18} className="animate-spin" />}
          {t('healthConnect')}
        </button>
      )}
    </Section>
  )
}
