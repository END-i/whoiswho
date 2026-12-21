// Маніфест застосунку — окремий файл для кожної мови: /manifest-<мова>.webmanifest.
// Назва під іконкою після «Встановити» (Android) — short_name з маніфесту, тож сторінка підключає маніфест
// мови гри (lang.svelte.js). На iPhone назву бере <meta name="apple-mobile-web-app-title"> — її теж міняємо.
// Спільний id: хоч би якою мовою встановили, для телефону це той самий застосунок.
export const MANIFEST_BASE = {
  id: '/',
  start_url: '/',
  scope: '/',
  display: 'standalone',
  orientation: 'portrait',
  background_color: '#FFF5EA',
  theme_color: '#FF7A1A',
  icons: [
    { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
};

export const manifestFile = (lang) => `manifest-${lang}.webmanifest`;

/** Маніфест мовою словника: назва гри під іконкою й опис. */
export const webManifest = (dict, lang) => ({
  name: dict['app.title'],
  short_name: dict['app.title'],
  description: dict['app.description'],
  lang,
  ...MANIFEST_BASE,
});

/** Плагін збірки: кладе поруч з грою маніфест для кожної мови. dicts — { мова: словник }. */
export const manifestsPlugin = (dicts) => ({
  name: 'whoiswho-manifests',
  generateBundle() {
    for (const [lang, dict] of Object.entries(dicts)) {
      this.emitFile({ type: 'asset', fileName: manifestFile(lang), source: JSON.stringify(webManifest(dict, lang)) });
    }
  },
});
