import { create } from 'zustand'
import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core'
import { App as CapApp } from '@capacitor/app'
import { CapacitorUpdater } from '@capgo/capacitor-updater'

/** GitHub repo that publishes releases. */
export const REPO = 'JackLongman12/macau-macro-tracker'

/**
 * Built-in updates, two kinds:
 *  - web: the app's screens/logic (a zip of dist/). Downloaded in the background and swapped in silently
 *    the next time the app goes to the background — no prompt, no restart button.
 *  - native: a new APK (new permissions/plugins). Downloaded in-app, then Android's installer opens over the app.
 * Each release body carries a hidden marker: <!-- mm-update {"version":"1.3.1","native":"1.3.0"} -->
 * "native" = the oldest installed APK version that can run this release's web bundle.
 */
interface ApkInstallerPlugin {
  downloadAndInstall(o: { url: string }): Promise<void>
  addListener(e: 'progress', f: (ev: { percent: number }) => void): Promise<PluginListenerHandle>
}
const ApkInstaller = registerPlugin<ApkInstallerPlugin>('ApkInstaller')

export type UpdateStatus = 'idle' | 'checking' | 'uptodate' | 'downloading' | 'ready' | 'native' | 'installing' | 'error'

interface Latest {
  version: string
  native: string
  notes: string
  webUrl?: string
  apkUrl?: string
}

interface UpdateState {
  status: UpdateStatus
  percent: number
  latest?: Latest
  bundleId?: string
  dismissed: boolean
  check: () => Promise<void>
  restart: () => Promise<void>
  installNative: () => Promise<void>
  dismiss: () => void
}

/** "1.10.0" > "1.9.3" */
export function newer(a: string, b: string) {
  const pa = a.replace(/^v/, '').split('.').map((n) => parseInt(n) || 0)
  const pb = b.replace(/^v/, '').split('.').map((n) => parseInt(n) || 0)
  for (let i = 0; i < 3; i++) if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) > (pb[i] ?? 0)
  return false
}

export const isNative = () => Capacitor.isNativePlatform()

/** The version of the screens currently running (changes after a web update). */
export const runningVersion = () => __APP_VERSION__

async function installedNativeVersion() {
  return (await CapApp.getInfo()).version
}

async function fetchLatest(): Promise<Latest | null> {
  const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } })
  if (!res.ok) return null
  const rel = await res.json()
  const body: string = rel.body ?? ''
  const version = String(rel.tag_name ?? '').replace(/^v/, '')
  const assets: { name: string; browser_download_url: string }[] = rel.assets ?? []
  const m = body.match(/<!--\s*mm-update\s*(\{.*?\})\s*-->/s)
  let native = version // releases without a marker need a full APK install
  try {
    if (m) native = JSON.parse(m[1]).native ?? version
  } catch {
    /* keep default */
  }
  return {
    version,
    native,
    notes: body.replace(/<!--[\s\S]*?-->/g, '').trim(),
    webUrl: assets.find((a) => /^web-.*\.zip$/i.test(a.name))?.browser_download_url,
    apkUrl: assets.find((a) => a.name.toLowerCase().endsWith('.apk'))?.browser_download_url,
  }
}

export const useUpdates = create<UpdateState>((set, get) => ({
  status: 'idle',
  percent: 0,
  dismissed: false,

  check: async () => {
    if (!isNative()) return
    const s = get().status
    if (s === 'checking' || s === 'downloading' || s === 'installing' || s === 'ready') return
    set({ status: 'checking', dismissed: false })
    try {
      const latest = await fetchLatest()
      if (!latest || !newer(latest.version, runningVersion())) return set({ status: 'uptodate', latest: latest ?? undefined })

      const native = await installedNativeVersion()
      if (newer(latest.native, native) || !latest.webUrl) {
        // needs a new APK — offer it, don't force it
        return set({ status: latest.apkUrl ? 'native' : 'uptodate', latest })
      }

      // screens-only update: fetch quietly; it's applied when the app is next backgrounded (or relaunched)
      set({ status: 'downloading', percent: 0, latest })
      const sub = await CapacitorUpdater.addListener('download', (e) => set({ percent: e.percent }))
      try {
        const bundle = await CapacitorUpdater.download({ url: latest.webUrl, version: latest.version })
        await CapacitorUpdater.next({ id: bundle.id })
        set({ status: 'ready', bundleId: bundle.id, percent: 100 })
      } finally {
        sub.remove()
      }
    } catch {
      set({ status: 'error' })
    }
  },

  restart: async () => {
    const id = get().bundleId
    if (id) await CapacitorUpdater.set({ id })
  },

  installNative: async () => {
    const url = get().latest?.apkUrl
    if (!url) return
    set({ status: 'installing', percent: 0 })
    const sub = await ApkInstaller.addListener('progress', (e) => set({ percent: e.percent }))
    try {
      await ApkInstaller.downloadAndInstall({ url })
      set({ status: 'native' }) // installer is now on screen; if cancelled, the button stays available
    } catch {
      set({ status: 'error' })
    } finally {
      sub.remove()
    }
  },

  dismiss: () => set({ dismissed: true }),
}))

/** Call once at startup: confirms this bundle works (otherwise the plugin rolls back) and checks for updates. */
export async function initUpdates() {
  if (!isNative()) return
  try {
    await CapacitorUpdater.notifyAppReady()
  } catch {
    /* plugin unavailable */
  }
  setTimeout(() => useUpdates.getState().check(), 2000)
  // also check when the app comes back to the front
  CapApp.addListener('resume', () => useUpdates.getState().check())
  // Swap in a downloaded update while the app is out of sight, so the next time you look it's just newer.
  CapApp.addListener('pause', () => {
    const { status, restart } = useUpdates.getState()
    if (status === 'ready') restart()
  })
}
