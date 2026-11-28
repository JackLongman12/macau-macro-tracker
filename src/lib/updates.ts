import { Capacitor } from '@capacitor/core'
import { App as CapApp } from '@capacitor/app'

/** GitHub repo that publishes APK releases. */
export const REPO = 'JackLongman12/macau-macro-tracker'

export interface UpdateInfo {
  current: string
  latest: string
  apkUrl: string
  notes: string
  available: boolean
}

/** "1.10.0" > "1.9.3" */
export function newer(a: string, b: string) {
  const pa = a.replace(/^v/, '').split('.').map((n) => parseInt(n) || 0)
  const pb = b.replace(/^v/, '').split('.').map((n) => parseInt(n) || 0)
  for (let i = 0; i < 3; i++) if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) > (pb[i] ?? 0)
  return false
}

export async function currentVersion(): Promise<string> {
  if (Capacitor.isNativePlatform()) return (await CapApp.getInfo()).version
  return __APP_VERSION__
}

/** Checks the latest GitHub release for a newer APK. */
export async function checkForUpdate(signal?: AbortSignal): Promise<UpdateInfo | null> {
  const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { signal, headers: { Accept: 'application/vnd.github+json' } })
  if (!res.ok) return null
  const rel = await res.json()
  const apk = (rel.assets ?? []).find((a: { name: string }) => a.name.toLowerCase().endsWith('.apk'))
  if (!apk) return null
  const current = await currentVersion()
  const latest = String(rel.tag_name ?? '').replace(/^v/, '')
  return { current, latest, apkUrl: apk.browser_download_url, notes: rel.body ?? '', available: newer(latest, current) }
}

/** Hands the APK link to the system (browser/download manager), which then offers to install it. */
export function openDownload(url: string) {
  // Capacitor opens non-app URLs outside the WebView.
  window.location.href = url
}

const SKIP_KEY = 'mm-skip-update'
export function skippedVersion() {
  try {
    return localStorage.getItem(SKIP_KEY)
  } catch {
    return null
  }
}
export function skipVersion(v: string) {
  try {
    localStorage.setItem(SKIP_KEY, v)
  } catch {
    /* ignore */
  }
}
