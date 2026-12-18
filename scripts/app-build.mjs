// Збірка гри для застосунків: чисті функції для vite.app.config.js (тести — tests/app-build.test.js).
// Гра відкривається з файлів телефона (file://), а там браузер не пускає ES-модулі й шрифти окремими файлами.

/** Набори, яких немає в застосунках: 18+ дав би віковий рейтинг для дорослих усій сімейній грі. */
export const EXCLUDED_PACKS = ['adults'];

/** Прибрати набори з import.meta.glob. Немає що прибирати — помилка: інакше 18+ тихо потрапив би в магазин. */
export function excludePacks(code, dir, excluded = EXCLUDED_PACKS) {
  const all = `'${dir}/*.json'`;
  if (!code.includes(all)) throw new Error(`app-build: не знайдено ${all} — перевір, як підключаються набори`);
  return code.replace(all, `[${[all, ...excluded.map((p) => `'!${dir}/${p}.json'`)].join(', ')}]`);
}

/** Набори інших мов — одразу в збірці, а не динамічним import(): у звичайному (не модульному) скрипті його немає. */
export function eagerPacks(code) {
  const out = code.replace("{ import: 'default' }", "{ import: 'default', eager: true }").replace('await load()', 'load');
  if (!out.includes('eager: true') || out.includes('load()')) throw new Error('app-build: lang-packs.js змінився — онови eagerPacks');
  return out;
}

/** id записів наборів, яких у застосунку немає. */
export const excludedAudio = (packs) => new Set(packs.flatMap((p) => p.questions.flatMap((q) => [q.id, `${q.id}-answer`])));

/** index.html: звичайний скрипт замість модуля, без crossorigin, без PWA-значків і preload. */
export function fileHtml(html) {
  return html
    .replace(/<script type="module"([^>]*)>/g, '<script defer$1>')
    .replace(/\s+crossorigin(="[^"]*")?/g, '')
    .replace(/\s*<link rel="(?:preload|modulepreload|apple-touch-icon|icon)"[^>]*>/g, '');
}

/** Шрифти — прямо в CSS (data:): з file:// окремий файл шрифту Chromium не завантажує. read(name) → Buffer. */
export function inlineFonts(css, read) {
  return css.replace(/url\((["']?)[^)"']*fonts\/([\w-]+\.woff2)\1\)/g, (_, _q, name) => `url(data:font/woff2;base64,${read(name).toString('base64')})`);
}
