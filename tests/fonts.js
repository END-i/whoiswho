// Розбір @font-face для тестів: які літери покриває шрифт.

/** Шрифти з @font-face у CSS (App.svelte, рамка скриншотів): файл і діапазони символів [від, до]. */
export function fontFaces(css) {
  return [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map(([, body]) => ({
    file: /url\('([^']+)'\)/.exec(body)[1],
    ranges: /unicode-range:([^;]+);/.exec(body)[1].split(',').map((r) => {
      const [from, to = from] = r.trim().replace(/^U\+/, '').split('-');
      return [parseInt(from, 16), parseInt(to, 16)];
    }),
  }));
}

/** Літери з text, яких не покриває жоден шрифт (ℹ️ — емодзі, а не літера). */
export function uncovered(text, faces) {
  const covered = (code) => faces.some((f) => f.ranges.some(([a, b]) => code >= a && code <= b));
  return [...new Set(text.match(/(?!\p{Extended_Pictographic})\p{L}/gu) ?? [])].filter((ch) => !covered(ch.codePointAt(0))).sort();
}
