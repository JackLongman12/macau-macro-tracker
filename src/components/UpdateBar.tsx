import { X } from 'lucide-react'
import { useT } from '../lib/i18n'
import { useUpdates } from '../lib/updates'

/** Slim bar above the tab bar. Updates never leave the app. */
export function UpdateBar() {
  const t = useT()
  const { status, percent, latest, dismissed, restart, installNative, dismiss } = useUpdates()

  const show = !dismissed && (status === 'ready' || status === 'native' || status === 'installing')
  if (!show) return null

  return (
    <div className="pb-safe fixed inset-x-0 bottom-[60px] z-40 mx-auto max-w-lg px-3 pb-2">
      <div className="ctl bg-cell flex items-center gap-3 overflow-hidden px-4 py-3 shadow-lg" style={{ boxShadow: '0 0 0 1px var(--sep), 0 8px 24px rgba(0,0,0,.25)' }}>
        <div className="min-w-0 flex-1">
          {status === 'installing' ? (
            <>
              <div className="text-[14px]">
                {t('updDownloading')} {latest?.version} · <span className="num">{percent}%</span>
              </div>
              <div className="bg-fill mt-2 h-1 overflow-hidden">
                <div className="bg-accent h-full transition-all" style={{ width: `${percent}%` }} />
              </div>
            </>
          ) : (
            <>
              <div className="head text-[15px]">{status === 'ready' ? t('updReady') : t('updNew')}</div>
              <div className="text-2 truncate text-[13px]">
                {t('version')} {latest?.version}
                {status === 'native' && ` · ${t('updNativeHint')}`}
              </div>
            </>
          )}
        </div>
        {status === 'ready' && (
          <button className="btn-primary !px-4 !py-2 text-[14px]" onClick={restart}>
            {t('updRestart')}
          </button>
        )}
        {status === 'native' && (
          <button className="btn-primary !px-4 !py-2 text-[14px]" onClick={installNative}>
            {t('updInstall')}
          </button>
        )}
        {status !== 'installing' && (
          <button className="text-2 -mr-1 p-1" onClick={dismiss} aria-label={t('later')}>
            <X size={18} />
          </button>
        )}
      </div>
    </div>
  )
}
