// Поточна мова інтерфейсу ($state): компоненти, що викликають t(), перемальовуються, коли мова змінюється.
import { translate, cleanLang } from './i18n.js';
// словники: src/i18n/<мова>.js
const DICTS = Object.fromEntries(Object.entries(import.meta.glob('../i18n/*.js', { eager: true, import: 'default' }))
  .map(([f, dict]) => [f.split('/').pop().slice(0, -3), dict]));
export const i18n = $state({ lang: 'uk' });
// мова сторінки, заголовок вкладки й опис (для закладок і пошуковиків) — разом з мовою гри
export const setLang = (lang) => {
  i18n.lang = cleanLang(lang);
  document.documentElement.lang = i18n.lang;
  document.title = t('app.title');
  document.querySelector('meta[name=description]')?.setAttribute('content', t('app.description'));
};
export const t = (key, params) => translate(DICTS[i18n.lang], key, params, i18n.lang);
