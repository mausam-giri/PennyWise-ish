import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.example.expensetracker',
  appName: 'expense-tracker-pwa',
  webDir: '.svelte-kit/cloudflare',
  plugins: {
    CapacitorShareTarget: {
      ios: {
        appGroupId: 'group.com.example.expensetracker'
      }
    }
  }
};

export default config;
