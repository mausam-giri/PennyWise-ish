import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.example.expensetracker',
  appName: 'expense-tracker-pwa',
  webDir: '.svelte-kit/cloudflare',
  plugins: {
    SplashScreen: {
      launchShowDuration: 0
    }
  }
};

export default config;
