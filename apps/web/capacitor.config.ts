import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.alisha.sanctuary',
  appName: 'أَلِيشَا',
  webDir: 'out',
  backgroundColor: '#07080b',
  android: {
    allowMixedContent: false,
    backgroundColor: '#07080b',
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_alisha',
      iconColor: '#D6AC5C',
    },
  },
};

export default config;
