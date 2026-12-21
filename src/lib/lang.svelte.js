// Поточна мова інтерфейсу ($state): компоненти, що викликають t(), перемальовуються, коли мова змінюється.
import { translate, cleanLang } from './i18n.js';
import { manifestFile } from './manifest.js';
// словники: src/i18n/<мова>.js
const DICTS = Object.fromEntries(Object.entries(import.meta.glob('../i18n/*.js', { eager: true, import: 'default' }))
  .map(([f, dict]) => [f.split('/').pop().slice(0, -3), dict]));
export const i18n = $state({ lang: 'uk' });
// мова сторінки, заголовок вкладки й опис (для закладок і пошуковиків) — разом з мовою гри;
// і назва під іконкою: маніфест мови гри (Android) та apple-mobile-web-app-title (iPhone)
export const setLang = (lang) => {
  i18n.lang = cleanLang(lang);
  document.documentElement.lang = i18n.lang;
  document.title = t('app.title');
  document.querySelector('meta[name=description]')?.setAttribute('content', t('app.description'));
  document.querySelector('meta[name=apple-mobile-web-app-title]')?.setAttribute('content', t('app.title'));
  // у dev-сервері й у застосунку з магазину маніфесту немає — тоді й міняти нічого
  document.querySelector('link[rel=manifest]')?.setAttribute('href', import.meta.env.BASE_URL + manifestFile(i18n.lang));
};
export const t = (key, params) => translate(DICTS[i18n.lang], key, params, i18n.lang);
