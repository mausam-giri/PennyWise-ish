import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.example.expensetracker',
  appName: 'expense-tracker-pwa',
  webDir: '.svelte-kit/cloudflare',
  plugins: {
    ShareTarget: {
      android: {
        actions: ['android.intent.action.SEND']
      }
    }
  }
};

export default config;
