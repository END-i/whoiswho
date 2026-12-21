// Кожна мова з LANGS підключена всюди: словник, набори, «Що нового», голос, назва застосунку в магазинах.
// Нову мову додаємо в LANGS останньою — коли все це готове; до того її файли можуть лежати без LANGS.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { LANGS } from '../src/lib/i18n.js';
import { GEMINI_STYLES } from '../scripts/audio-lib.mjs';
import { DICTS } from './dicts.js';
import { langFiles, packFiles } from './packs.js';

const at = (f) => new URL(`../${f}`, import.meta.url);
const appConfig = readFileSync(at('mobile/app.config.ts'), 'utf8');
const ruLocale = JSON.parse(readFileSync(at('mobile/locales/ru.json'), 'utf8'));
const keys = (o) => Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? keys(v).map((x) => `${k}.${x}`) : [k])).sort();

for (const lang of LANGS) {
  test(`${lang}: словник, набори, «Що нового», стиль голосу`, () => {
    assert.ok(DICTS[lang], `src/i18n/${lang}.js`);
    assert.deepEqual(Object.keys(langFiles[lang] || {}), Object.keys(packFiles), `src/data/packs/${lang === 'uk' ? '' : `${lang}/`}: усі набори`);
    assert.ok(existsSync(at(lang === 'uk' ? 'CHANGELOG.md' : `CHANGELOG.${lang}.md`)), 'CHANGELOG');
    assert.ok(GEMINI_STYLES[lang], 'GEMINI_STYLES: як читати питання цією мовою');
  });

  if (lang === 'uk') continue; // українська — основна мова застосунку, без окремого файлу
  test(`${lang}: сторінка приватності для магазинів має розділ цією мовою й посилання на нього`, () => {
    const page = readFileSync(at('public/privacy.html'), 'utf8');
    assert.match(page, new RegExp(`<section lang="${lang}" id="${lang}">`));
    assert.match(page, new RegExp(`<a href="#${lang}">`));
  });
  test(`${lang}: застосунок знає мову — назва й запити дозволів у магазинах і на телефоні`, () => {
    assert.ok(appConfig.includes(`${lang}: './locales/${lang}.json'`), `app.config.ts: locales.${lang}`);
    assert.match(appConfig, new RegExp(`CFBundleLocalizations: \\[[^\\]]*'${lang}'`), 'CFBundleLocalizations');
    const file = at(`mobile/locales/${lang}.json`);
    assert.ok(existsSync(file), `mobile/locales/${lang}.json`);
    assert.deepEqual(keys(JSON.parse(readFileSync(file, 'utf8'))), keys(ruLocale), 'ті самі ключі, що й у ru.json');
  });
}
