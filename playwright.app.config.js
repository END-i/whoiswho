import { defineConfig, devices } from '@playwright/test';

// Гра в застосунку: збірка mobile/www, відкрита з файлу (file://), з підставною нативною оболонкою.
// Спершу npm run build:app. Справжні застосунки перевіряє Maestro на CI (.github/workflows/mobile.yml).
export default defineConfig({
  testDir: 'tests/e2e-app',
  workers: 2,
  timeout: 45000,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: { trace: 'retain-on-failure', contextOptions: { reducedMotion: 'reduce' } },
  projects: [
    { name: 'android', use: { ...devices['Pixel 7'], locale: 'uk-UA' } },
    { name: 'iphone', use: { ...devices['iPhone 14'], locale: 'uk-UA' } },
  ],
});
