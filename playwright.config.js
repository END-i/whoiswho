import { defineConfig, devices } from '@playwright/test';

// e2e — те, що не покрити юніт-тестами: екрани, canvas для фото, localStorage, перезавантаження.
// Два рушії: Chromium (як Android) і WebKit (як Safari на iPhone).
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  workers: 2, // Chromium і WebKit разом на одній машині — більше процесів дає тайм-аути через навантаження
  timeout: 45000,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  // reducedMotion: гра пропускає анімацію перевороту карти — тести швидші й стабільніші.
  // Окремий тест у layout.spec.js перевіряє гру з анімаціями.
  use: { baseURL: process.env.E2E_BASE_URL || 'http://localhost:5199', trace: 'retain-on-failure', contextOptions: { reducedMotion: 'reduce' }, serviceWorkers: 'block' }, // SW — лише в pwa.spec.js
  // Зібрана гра, як на хостингу (dev-сервер іноді сам перезавантажує сторінку, коли оптимізує залежності).
  // E2E_BASE_URL=https://… — перевірити опубліковану гру замість локальної збірки
  webServer: process.env.E2E_BASE_URL ? undefined : { command: 'E2E_AUDIO_IDS=gs-01,am-02,cg-01 E2E_AUDIO_IDS_RU=gs-01 E2E_AUDIO_IDS_EN=gs-01 E2E_AUDIO_IDS_ES=gs-01 E2E_AUDIO_IDS_BG=gs-01 npm run build && npx vite preview --port 5199 --strictPort', url: 'http://localhost:5199', reuseExistingServer: false, timeout: 180_000 },
  // мова браузера — українська: на першому запуску гра бере мову телефону (lang.spec.js перевіряє інші)
  projects: [
    { name: 'android', use: { ...devices['Pixel 7'], locale: 'uk-UA' } },
    { name: 'iphone', use: { ...devices['iPhone 14'], locale: 'uk-UA' } },
  ],
});
