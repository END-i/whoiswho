// Вхід для застосунків (vite.app.config.js): без service worker — гра вже на телефоні, оновлення приходять з магазину;
// без звітів про помилки — застосунок нічого не надсилає в інтернет.
import { mount } from 'svelte';
import App from './App.svelte';
import { loadRuFiles } from './ru-packs.js';

const start = (preloadedRu = null) => mount(App, { target: document.getElementById('app'), props: { preloadedRu } });
let ru = false;
try { ru = JSON.parse(localStorage.getItem('whoiswho.v2'))?.settings?.lang === 'ru'; } catch { /* без збереження — українська */ }
if (ru) loadRuFiles().then(start, () => start());
else start();
