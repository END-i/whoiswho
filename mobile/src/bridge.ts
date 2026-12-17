// Повідомлення гри до оболонки (надсилає src/lib/shell.js). Чиста логіка — тести в tests/bridge.test.ts.
export type GameMessage =
  | { type: 'awake'; on: boolean }
  | { type: 'share'; name: string; data: string }
  | { type: 'confirm'; id: number; text: string; yes: string; no: string }
  | { type: 'back'; handled: boolean };

/** Розібрати повідомлення; усе невідоме чи пошкоджене — null. */
export function parseMessage(raw: string): GameMessage | null {
  let m: any;
  try { m = JSON.parse(raw); } catch { return null; }
  if (m?.type === 'awake' && typeof m.on === 'boolean') return { type: 'awake', on: m.on };
  if (m?.type === 'back' && typeof m.handled === 'boolean') return { type: 'back', handled: m.handled };
  if (m?.type === 'confirm' && Number.isInteger(m.id) && [m.text, m.yes, m.no].every((s) => typeof s === 'string')) return { type: 'confirm', id: m.id, text: m.text, yes: m.yes, no: m.no };
  // ім'я файлу — без шляхів: воно стає файлом у кеші застосунку
  if (m?.type === 'share' && typeof m.data === 'string' && /^[\w-]+\.png$/.test(m.name)) return { type: 'share', name: m.name, data: m.data };
  return null;
}

/** Спитати гру, чи вона сама обробила «Назад»; відповідь — повідомлення 'back'. */
export const ASK_BACK = `window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'back', handled: !!(window.__back && window.__back()) })); true;`;

/** Питання для вікна: саме питання — заголовок, пояснення після нього — текст («Завершити гру?» / «Вона збережеться…»). */
export function splitQuestion(text: string): [title: string, message: string | undefined] {
  const end = text.lastIndexOf('? '); // останній: «?» може бути й в імені гравця
  return end < 0 ? [text, undefined] : [text.slice(0, end + 1), text.slice(end + 2)];
}

/** Передати грі відповідь на 'confirm'. */
export const answerScript = (id: number, yes: boolean) => `window.__answer && window.__answer(${id}, ${yes}); true;`;

/**
 * Android: тека, де WebView лишає повні знімки з камери (image-*.jpg); гра зберігає лише зменшену копію.
 * cacheUri — file:///data/user/0/<застосунок>/cache/; інша будова шляху — null.
 */
export function cameraDir(cacheUri: string): string | null {
  const m = /^file:\/\/\/data\/user\/(\d+)\/([\w.]+)\//.exec(cacheUri);
  return m && `file:///storage/emulated/${m[1]}/Android/data/${m[2]}/files/`;
}

/** Що робити з адресою: 'stay' — сама гра, 'browser' — зовнішнє посилання, 'block' — решта. */
export function routeUrl(url: string, gameDir: string): 'stay' | 'browser' | 'block' {
  if (url.startsWith(gameDir) || url === 'about:blank') return 'stay';
  return url.startsWith('https://') ? 'browser' : 'block';
}
