import { useT, type TKey } from '../lib/i18n'
import { useStore } from '../lib/store'
import type { SourceId } from '../lib/lookup'
import { Section } from './ui'

const DBS: { id: SourceId; label: TKey }[] = [
  { id: 'off', label: 'dbOff' },
  { id: 'dsld', label: 'dbDsld' },
  { id: 'usda', label: 'dbUsda' },
]

export function DatabasesSection() {
  const t = useT()
  const sources = useStore((s) => s.sources)
  const setSource = useStore((s) => s.setSource)
  const usdaKey = useStore((s) => s.usdaKey) ?? ''
  const setUsdaKey = useStore((s) => s.setUsdaKey)
  return (
    <Section title={t('databases')} foot={t('usdaKeyFoot')}>
      {DBS.map((d) => {
        const on = sources[d.id] !== false
        return (
          <button key={d.id} className="row" onClick={() => setSource(d.id, !on)} role="switch" aria-checked={on}>
            <span className="flex-1 text-[15px]">{t(d.label)}</span>
            <span className={`ctl relative h-6 w-10 shrink-0 transition ${on ? 'bg-accent' : 'bg-fill'}`}>
              <span className={`ctl absolute top-0.5 h-5 w-5 transition-all ${on ? 'left-[18px] bg-[var(--on-accent)]' : 'left-0.5 bg-[var(--text-3)]'}`} />
            </span>
          </button>
        )
      })}
      <label className="row">
        <span className="shrink-0">{t('usdaKey')}</span>
        <input className="row-input font-mono text-[14px]" placeholder={t('optional')} value={usdaKey} onChange={(e) => setUsdaKey(e.target.value)} autoComplete="off" spellCheck={false} />
      </label>
    </Section>
  )
}
