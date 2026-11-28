import { useEffect, useState } from 'react'
import type { Food } from '../types'
import { useStore } from './store'
import { findByBarcode } from './search'
import { lookupBarcode as offBarcode, searchOff } from './off'
import { dsldBarcode, dsldSearch, usdaBarcode, usdaSearch } from './sources'

export type SourceId = 'off' | 'dsld' | 'usda'

/** Barcode → food: your foods, then cache, then Open Food Facts, USDA and the NIH supplement database. */
export async function lookupAnyBarcode(code: string, signal?: AbortSignal): Promise<Food | null> {
  const { customFoods, offCache, sources, cacheOff } = useStore.getState()
  const local = findByBarcode(code, customFoods) ?? offCache[code]
  if (local) return local
  const tries: [SourceId, () => Promise<Food | null>][] = [
    ['off', () => offBarcode(code, signal)],
    ['usda', () => usdaBarcode(code, signal)],
    ['dsld', () => dsldBarcode(code, signal)],
  ]
  for (const [id, run] of tries) {
    if (sources[id] === false) continue
    try {
      const f = await run()
      if (f) {
        cacheOff({ ...f, barcode: f.barcode ?? code })
        return f
      }
    } catch {
      /* try the next database */
    }
  }
  return null
}

export interface SourceResult {
  loading: boolean
  results: Food[]
  error?: string
}
export type OnlineResults = Record<SourceId, SourceResult>

const empty = (): OnlineResults => ({ off: { loading: false, results: [] }, dsld: { loading: false, results: [] }, usda: { loading: false, results: [] } })

/** Searches every enabled online database in parallel; each section fills in as it arrives. */
export function useOnlineSearch(query: string, limit = 25): OnlineResults {
  const sources = useStore((s) => s.sources)
  const [state, setState] = useState<OnlineResults>(empty)

  useEffect(() => {
    const q = query.trim()
    if (q.length < 2 || /^\d{8,14}$/.test(q)) {
      setState(empty())
      return
    }
    const ctrl = new AbortController()
    const id = setTimeout(() => {
      const runs: [SourceId, () => Promise<Food[]>][] = [
        ['off', () => searchOff(q, { localFirst: true, signal: ctrl.signal })],
        ['dsld', () => dsldSearch(q, ctrl.signal, 8)],
        ['usda', () => usdaSearch(q, ctrl.signal)],
      ]
      for (const [sid, run] of runs) {
        if (sources[sid] === false) continue
        setState((s) => ({ ...s, [sid]: { loading: true, results: [] } }))
        run()
          .then((results) => setState((s) => ({ ...s, [sid]: { loading: false, results: results.slice(0, limit) } })))
          .catch((e) => !ctrl.signal.aborted && setState((s) => ({ ...s, [sid]: { loading: false, results: [], error: String(e?.message ?? e) } })))
      }
    }, 450)
    return () => {
      clearTimeout(id)
      ctrl.abort()
    }
  }, [query, limit, sources])

  return state
}
