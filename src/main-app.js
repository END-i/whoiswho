// Вхід для застосунків (vite.app.config.js): без service worker — гра вже на телефоні, оновлення приходять з магазину;
// без звітів про помилки — застосунок нічого не надсилає в інтернет.
import { mount } from 'svelte';
import App from './App.svelte';
import { loadLangFiles } from './lang-packs.js';
import { cleanLang } from './lib/i18n.js';

const start = (preloaded = null) => mount(App, { target: document.getElementById('app'), props: { preloaded } });
let lang = 'uk';
try { lang = cleanLang(JSON.parse(localStorage.getItem('whoiswho.v2'))?.settings?.lang); } catch { /* без збереження — українська */ }
if (lang !== 'uk') loadLangFiles(lang).then((files) => start({ lang, files }), () => start());
else start();
