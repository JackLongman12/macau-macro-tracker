import { Capacitor } from '@capacitor/core'
import { Health } from '@capgo/capacitor-health'

/**
 * Calories burned from Health Connect (Android) / Apple Health.
 * Watches and fitness apps (Samsung Health, Google Fit, Fitbit, Garmin…) write there; we only read
 * "active calories" so the daily budget can grow when you move more.
 */
export const healthSupported = () => Capacitor.isNativePlatform()

export async function healthAvailability(): Promise<{ available: boolean; reason?: string }> {
  if (!healthSupported()) return { available: false, reason: 'web' }
  try {
    return await Health.isAvailable()
  } catch (e) {
    return { available: false, reason: String(e) }
  }
}

/** Shows the system permission sheet. Resolves true if reading calories is allowed. */
export async function connectHealth(): Promise<boolean> {
  const status = await Health.requestAuthorization({ read: ['calories'], write: [] })
  return status.readAuthorized.includes('calories')
}

export async function isHealthAuthorized(): Promise<boolean> {
  try {
    const status = await Health.checkAuthorization({ read: ['calories'], write: [] })
    return status.readAuthorized.includes('calories')
  } catch {
    return false
  }
}

/** Active kcal burned on a local calendar day (YYYY-MM-DD). */
export async function activeCaloriesOn(isoDate: string): Promise<number> {
  const [y, m, d] = isoDate.split('-').map(Number)
  const start = new Date(y, m - 1, d)
  const end = new Date(y, m - 1, d + 1)
  const { samples } = await Health.queryAggregated({
    dataType: 'calories',
    startDate: start.toISOString(),
    endDate: (end > new Date() ? new Date() : end).toISOString(),
    bucket: 'day',
    aggregation: 'sum',
  })
  return Math.round(samples.reduce((a, s) => a + (s.value || 0), 0))
}

export const openHealthSettings = () => Health.openHealthConnectSettings()
