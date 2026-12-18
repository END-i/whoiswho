import { mount } from 'svelte';
import { registerSW } from 'virtual:pwa-register';
import App from './App.svelte';
import { loadLangFiles } from './lang-packs.js';
import { cleanLang } from './lib/i18n.js';
import { installErrorReporting } from './lib/reporter.js';

// помилки в браузерах гравців → /api/error (база D1 у Cloudflare); лише на справжньому сайті
installErrorReporting({ version: __APP_VERSION__, host: 'whoiswho-akj.pages.dev', endpoint: '/api/error' });

// мова гри вже не українська — спершу підвантажуємо питання цією мовою, щоб не блимнули українські
let preloaded = null;
try {
  const lang = cleanLang(JSON.parse(localStorage.getItem('whoiswho.v2'))?.settings?.lang);
  if (lang !== 'uk') preloaded = { lang, files: await loadLangFiles(lang) };
} catch { /* без збереження — українська */ }
mount(App, { target: document.getElementById('app'), props: { preloaded } });

// Офлайн-режим: service worker кешує гру. Коли на сервері нова версія — App показує «Оновити».
if ('serviceWorker' in navigator) {
  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh: () => window.dispatchEvent(new CustomEvent('whoiswho:update')),
    onRegisteredSW: (_url, reg) => { window.__checkUpdate = () => reg?.update(); },
  });
  window.__applyUpdate = () => updateSW(true); // нова версія й перезавантаження; гра збережена в localStorage
}
