import type { ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import type { Food } from '../types'
import { useT, type TKey } from '../lib/i18n'
import type { OnlineResults, SourceId } from '../lib/lookup'

const TITLES: Record<SourceId, TKey> = { off: 'srcOffTitle', dsld: 'srcDsldTitle', usda: 'srcUsdaTitle' }
const ORDER: SourceId[] = ['off', 'dsld', 'usda']

/** One section per online database; each shows up as soon as its results arrive. */
export function OnlineSections({ results, render }: { results: OnlineResults; render: (foods: Food[], title: string) => ReactNode }) {
  const t = useT()
  return (
    <>
      {ORDER.map((id) => {
        const r = results[id]
        if (r.results.length) return <div key={id}>{render(r.results, t(TITLES[id]))}</div>
        if (r.loading)
          return (
            <p key={id} className="section-foot mx-4 mt-5 flex items-center gap-2">
              <Loader2 size={14} className="animate-spin" /> {t(TITLES[id])}…
            </p>
          )
        if (r.error === 'usda-limit')
          return (
            <p key={id} className="section-foot mx-4 mt-5">
              {t('usdaLimit')}
            </p>
          )
        return null
      })}
    </>
  )
}
