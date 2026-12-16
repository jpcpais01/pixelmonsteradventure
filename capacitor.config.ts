import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.jpcpais.wildkin',
  appName: 'Wildlands',
  webDir: 'dist',
  backgroundColor: '#141b30',
  plugins: {
    SystemBars: { hidden: true, insetsHandling: 'disable' }
  }
};

export default config;
