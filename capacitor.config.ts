import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'mo.macaumacros.app',
  appName: 'Macau Macros',
  webDir: 'dist',
  android: {
    backgroundColor: '#0c0c0d',
  },
  plugins: {
    // In-app updates: we decide when to download (from our own GitHub releases) and apply.
    // No Capgo cloud: no update server, no stats, no channels.
    CapacitorUpdater: {
      autoUpdate: false,
      updateUrl: '',
      statsUrl: '',
      channelUrl: '',
      appReadyTimeout: 10000,
      autoDeleteFailed: true,
      autoDeletePrevious: true,
      resetWhenUpdate: true,
    },
  },
}

export default config
