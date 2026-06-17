import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.example.expensetracker',
  appName: 'expense-tracker-pwa',
  webDir: '.svelte-kit/cloudflare',
  plugins: {
    CapacitorShareTarget: {
      android: {
        // Android specific config if any
      },
      ios: {
        // iOS requires appGroupId for sharing between extensions and main app
        appGroupId: 'group.com.example.expensetracker'
      }
    }
  }
};

export default config;
