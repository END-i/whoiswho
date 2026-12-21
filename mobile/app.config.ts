import type { ExpoConfig } from 'expo/config';
import { version } from '../package.json'; // одна версія на сайт і застосунки
import { buildNumber } from './version.ts';

// Після першого завантаження в магазин цей ідентифікатор змінити вже не можна
const APP_ID = 'com.endi.whoiswho';
const LIGHT = '#FFF5EA', DARK = '#1A1224';

const config: ExpoConfig = {
  name: 'Хто є хто',
  slug: 'whoiswho',
  version,
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  backgroundColor: LIGHT,
  locales: { ru: './locales/ru.json', en: './locales/en.json', es: './locales/es.json', bg: './locales/bg.json', de: './locales/de.json', fr: './locales/fr.json', pt: './locales/pt.json', pl: './locales/pl.json', it: './locales/it.json' }, // назва й запити дозволів мовою телефона
  ios: {
    bundleIdentifier: APP_ID,
    buildNumber: String(buildNumber(version)),
    // на iPad іде як iPhone-застосунок: горизонтальний екран і ділення екрана гра не підтримує, окремі скриншоти iPad не потрібні
    supportsTablet: false,
    infoPlist: {
      CFBundleDevelopmentRegion: 'uk',
      CFBundleLocalizations: ['uk', 'ru', 'en', 'es', 'bg', 'de', 'fr', 'pt', 'pl', 'it'],
      ITSAppUsesNonExemptEncryption: false,
      // уся гра всередині — незахищені з'єднання потрібні лише серверу розробки в локальній мережі
      NSAppTransportSecurity: { NSAllowsArbitraryLoads: false, NSAllowsLocalNetworking: true },
      NSCameraUsageDescription: 'Щоб сфотографувати гравця. Фото лишається тільки на цьому телефоні.',
      NSPhotoLibraryUsageDescription: 'Щоб вибрати фото гравця. Фото лишається тільки на цьому телефоні.',
    },
  },
  android: {
    package: APP_ID,
    versionCode: buildNumber(version),
    allowBackup: false, // імена й фото гравців не йдуть у резервну копію Google: «лише на цьому телефоні»
    adaptiveIcon: { foregroundImage: './assets/adaptive.png', backgroundColor: '#F27059' },
    predictiveBackGestureEnabled: false,
    // додають бібліотеки, а грі не потрібні: фото приходять через системний вибір файлу, зображення — з кешу
    blockedPermissions: ['SYSTEM_ALERT_WINDOW', 'READ_EXTERNAL_STORAGE', 'WRITE_EXTERNAL_STORAGE', 'VIBRATE'].map((x) => `android.permission.${x}`),
  },
  plugins: [
    './plugins/with-game',
    ['expo-splash-screen', { image: './assets/splash.png', imageWidth: 160, backgroundColor: LIGHT, dark: { image: './assets/splash.png', backgroundColor: DARK } }],
    'expo-sharing',
    'expo-status-bar',
  ],
};
export default config;
