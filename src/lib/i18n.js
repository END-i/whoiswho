// Переклади інтерфейсу: словник — плоский об'єкт «ключ → рядок».
// Рядок може мати параметри {name}; масив з трьох форм — множина за {n}: [1 гравець, 2 гравці, 5 гравців].
// Без Svelte — тестується в Node; реактивна мова — у lang.svelte.js.
import { plural } from './plural.js';

export const LANGS = ['uk', 'ru', 'en', 'es', 'bg', 'de', 'fr', 'pt', 'pl', 'it'];
export const LANG_NAMES = { uk: 'Українська', ru: 'Русский', en: 'English', es: 'Español', bg: 'Български', de: 'Deutsch', fr: 'Français', pt: 'Português', pl: 'Polski', it: 'Italiano' };
/** Мовний код для голосу й дат. */
export const LOCALES = { uk: 'uk-UA', ru: 'ru-RU', en: 'en-US', es: 'es-ES', bg: 'bg-BG', de: 'de-DE', fr: 'fr-FR', pt: 'pt-BR', pl: 'pl-PL', it: 'it-IT' };

/** Рядок за ключем з підставленими параметрами. Немає ключа — сам ключ (видно в інтерфейсі й у тестах). */
export function translate(dict, key, params = {}, lang = 'uk') {
  let s = dict[key];
  if (s === undefined) return key;
  if (Array.isArray(s)) s = plural(params.n ?? 0, s, lang);
  return s.replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m));
}

/** Параметри, які згадує рядок (для перевірки, що переклади їх не гублять). */
export const paramsOf = (value) => [...new Set((Array.isArray(value) ? value.join(' ') : value).match(/\{\w+\}/g) || [])].sort();

/** Мова з налаштувань; невідома — українська. */
export const cleanLang = (lang) => (LANGS.includes(lang) ? lang : 'uk');

/**
 * Мова на старті. Є збереження — мова з налаштувань (хто вже грав, лишається з тією ж мовою, навіть якщо
 * мова телефону інша). Перший запуск — перша з мов телефону, яку гра знає (en-GB → en), інакше українська.
 */
export function startLang(saved, deviceLangs = []) {
  if (saved) return cleanLang(saved.settings?.lang);
  const known = [...deviceLangs].map((l) => String(l).toLowerCase().split(/[-_]/)[0]).find((l) => LANGS.includes(l));
  return known || 'uk';
}
