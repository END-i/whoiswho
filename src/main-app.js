// Вхід для застосунків (vite.app.config.js): без service worker — гра вже на телефоні, оновлення приходять з магазину;
// без звітів про помилки — застосунок нічого не надсилає в інтернет.
import { mount } from 'svelte';
import App from './App.svelte';
import { loadLangFiles } from './lang-packs.js';
import { startLang } from './lib/i18n.js';
import { loadAll } from './lib/storage.js';

const start = (preloaded = null) => mount(App, { target: document.getElementById('app'), props: { preloaded } });
// перший запуск — мова телефону (у WebView navigator.languages — мови системи), далі — з налаштувань
const lang = startLang(loadAll(), navigator.languages || [navigator.language]);
if (lang !== 'uk') loadLangFiles(lang).then((files) => start({ lang, files }), () => start());
else start();
