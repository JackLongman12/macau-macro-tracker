import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'mo.macaumacros.app',
  appName: 'Macau Macros',
  webDir: 'dist',
  android: {
    // keep the status bar area matching the app background
    backgroundColor: '#0c0c0d',
  },
}

export default config
