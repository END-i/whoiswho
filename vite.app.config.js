// Збірка гри для застосунків iOS та Android → mobile/www (npm run build:app). Сайт збирає vite.config.js.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { audioIdsPlugin } from './scripts/vite-audio-plugin.mjs';
import { EXCLUDED_PACKS, eagerPacks, excludePacks, excludedAudio, fileHtml, inlineFonts } from './scripts/app-build.mjs';
import { versionInfo } from './scripts/version-info.mjs';
import { LANGS } from './src/lib/i18n.js';

const at = (p) => new URL(p, import.meta.url);
const OUT = at('./mobile/www/').pathname;

const appPlugin = () => ({
  name: 'whoiswho-app',
  enforce: 'pre',
  transform(code, id) {
    if (id.endsWith('/src/App.svelte')) return excludePacks(code, './data/packs');
    if (id.endsWith('/src/lang-packs.js')) return eagerPacks(excludePacks(code, './data/packs/*'));
  },
  transformIndexHtml: { order: 'pre', handler: (html) => html.replace('/src/main.js', '/src/main-app.js') },
  closeBundle() {
    const html = `${OUT}index.html`;
    writeFileSync(html, fileHtml(readFileSync(html, 'utf8')));
    for (const f of readdirSync(`${OUT}assets`).filter((x) => x.endsWith('.css'))) {
      const css = `${OUT}assets/${f}`;
      writeFileSync(css, inlineFonts(readFileSync(css, 'utf8'), (name) => readFileSync(at(`./public/fonts/${name}`))));
    }
    mkdirSync(`${OUT}icons`, { recursive: true });
    cpSync(at('./public/fonts/OFL.txt'), `${OUT}OFL.txt`); // ліцензія шрифту, вбудованого в CSS
    cpSync(at('./public/icons/icon-192.png'), `${OUT}icons/icon-192.png`);
    // уся озвучка — в застосунку, крім наборів, яких тут немає
    const skip = excludedAudio(EXCLUDED_PACKS.map((p) => JSON.parse(readFileSync(at(`./src/data/packs/${p}.json`), 'utf8'))));
    for (const lang of LANGS.map((l) => (l === 'uk' ? '' : `${l}/`))) {
      const from = at(`./public/audio/${lang}`);
      if (!existsSync(from)) continue;
      mkdirSync(`${OUT}audio/${lang}`, { recursive: true });
      for (const f of readdirSync(from)) if (f.endsWith('.mp3') && !skip.has(f.slice(0, -4))) cpSync(new URL(f, from), `${OUT}audio/${lang}${f}`);
    }
  },
});

export default defineConfig({
  base: './',
  publicDir: false, // копіюємо лише потрібне (без іконок PWA й озвучки 18+)
  define: versionInfo(),
  build: {
    outDir: OUT, emptyOutDir: true, modulePreload: false, cssCodeSplit: false,
    rollupOptions: { output: { format: 'iife', codeSplitting: false } },
  },
  plugins: [appPlugin(), svelte(), audioIdsPlugin(at('./public/audio').pathname)],
});
