import { useEffect, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { useT } from '../lib/i18n'
import { checkForUpdate, openDownload, skipVersion, skippedVersion, type UpdateInfo } from '../lib/updates'

/** On the Android app: checks GitHub for a newer APK on launch and offers to install it. */
export function UpdatePrompt() {
  const t = useT()
  const [info, setInfo] = useState<UpdateInfo | null>(null)

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    const ctrl = new AbortController()
    // small delay so startup stays snappy
    const id = setTimeout(() => {
      checkForUpdate(ctrl.signal)
        .then((u) => u?.available && u.latest !== skippedVersion() && setInfo(u))
        .catch(() => {})
    }, 1500)
    return () => {
      clearTimeout(id)
      ctrl.abort()
    }
  }, [])

  if (!info) return null
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-8">
      <div className="bg-bar w-full max-w-xs overflow-hidden rounded-2xl text-center backdrop-blur-xl">
        <div className="px-4 pt-5 pb-4">
          <div className="text-[17px] font-semibold">{t('updateTitle')}</div>
          <div className="mt-1 text-[13px]">
            {t('updateBody')} {info.latest} ({t('updateCurrent')} {info.current})
          </div>
          {info.notes && <div className="text-2 mt-2 max-h-32 overflow-auto text-left text-[12px] whitespace-pre-wrap">{info.notes}</div>}
        </div>
        <div className="border-sep grid grid-cols-2 border-t text-[17px]">
          <button
            className="link border-sep border-r py-3"
            onClick={() => {
              skipVersion(info.latest)
              setInfo(null)
            }}
          >
            {t('later')}
          </button>
          <button
            className="link py-3 font-semibold"
            onClick={() => {
              openDownload(info.apkUrl)
              setInfo(null)
            }}
          >
            {t('update')}
          </button>
        </div>
      </div>
    </div>
  )
}
