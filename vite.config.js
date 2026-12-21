import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { VitePWA } from 'vite-plugin-pwa';
import { audioIdsPlugin } from './scripts/vite-audio-plugin.mjs';
import { versionInfo } from './scripts/version-info.mjs';
import { LANGS } from './src/lib/i18n.js';
import { webManifest, manifestsPlugin } from './src/lib/manifest.js';

// словники всіх мов — для маніфестів: назва під іконкою мовою гри
const DICTS = Object.fromEntries(await Promise.all(LANGS.map(async (l) => [l, (await import(new URL(`./src/i18n/${l}.js`, import.meta.url).href)).default])));

// e2e підміняє список озвучки: E2E_AUDIO_IDS — українська, E2E_AUDIO_IDS_RU — російська тощо
const fakeAudio = Object.fromEntries(LANGS.map((l) => [l, process.env[l === 'uk' ? 'E2E_AUDIO_IDS' : `E2E_AUDIO_IDS_${l.toUpperCase()}`]]));

export default defineConfig({
  define: versionInfo(),
  plugins: [
    svelte(),
    manifestsPlugin(DICTS),
    audioIdsPlugin(new URL('./public/audio', import.meta.url).pathname, undefined, fakeAudio),
    VitePWA({
      registerType: 'prompt', // нова версія — повідомлення «Оновити»; збережена гра в localStorage не губиться
      injectRegister: false,      // реєструємо самі в main.js
      includeAssets: ['icons/apple-touch-icon.png', 'icons/icon.svg', 'fonts/OFL.txt'],
      manifest: webManifest(DICTS.uk, 'uk'), // типовий /manifest.webmanifest; інші мови — manifest-<мова>.webmanifest
      workbox: {
        // уся гра — наперед; озвучка — окремо (може важити мегабайти, качається у фоні)
        globPatterns: ['**/*.{js,css,html,woff2,png,svg,txt}', 'manifest-*.webmanifest'],
        globIgnores: ['audio/**'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/privacy/], // сторінка приватності — сама по собі, а не гра
        cleanupOutdatedCaches: true,
        runtimeCaching: [{
          urlPattern: ({ url }) => url.pathname.startsWith('/audio/') && url.pathname.endsWith('.mp3'),
          handler: 'CacheFirst',
          options: { cacheName: 'whoiswho-audio', rangeRequests: true, cacheableResponse: { statuses: [0, 200] } },
        }],
      },
    }),
  ],
});
