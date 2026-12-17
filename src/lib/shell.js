// Міст до застосунку (mobile/): гра всередині нативної оболонки просить її про те, чого WebView не вміє сам.
// На сайті моста немає (createShell → null) — усе працює через браузер, як і раніше.
// Повідомлення до оболонки — JSON { type, … }; розбирає їх mobile/src/bridge.ts.

const toBase64 = async (blob) => {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let s = '';
  // шматками: String.fromCharCode(...усі байти) на великій картинці переповнює стек
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s);
};

/** Міст, якщо гра відкрита в застосунку, інакше null. nav — заміна navigator для wakelock.js і share.js. */
export function createShell(win = globalThis.window) {
  const native = win?.ReactNativeWebView;
  if (!native) return null;
  const post = (msg) => native.postMessage(JSON.stringify(msg));
  const asked = new Map(); // номер питання → resolve
  let last = 0;
  // відповідь оболонки на 'confirm' (answerScript у mobile/src/bridge.ts)
  win.__answer = (id, yes) => { asked.get(id)?.(yes); asked.delete(id); };
  return {
    post,
    // системний confirm() у WebView негарний: на iPhone кнопки завжди англійські, на Android у заголовку адреса файлу
    confirm: (text, { yes, no }) => new Promise((resolve) => { asked.set(++last, resolve); post({ type: 'confirm', id: last, text, yes, no }); }),
    nav: {
      wakeLock: {
        request: async () => { post({ type: 'awake', on: true }); return { release: async () => post({ type: 'awake', on: false }) }; },
      },
      canShare: () => true,
      share: async ({ files: [file] }) => post({ type: 'share', name: file.name, data: await toBase64(file) }),
    },
  };
}

/**
 * Кнопка «Назад» на Android: що зробити на цьому екрані.
 * 'sheet' — закрити шторку; 'stay' — нічого (відкрита картка: її закриває лише відповідь чи пропуск);
 * 'screen' — екран, куди вернутись (from); 'categories' — з карт до категорій; 'game' — з налаштувань назад у гру;
 * null — далі нікуди: застосунок згортається, гра збережена.
 */
export function backAction({ screen, sheet = false, card = false, inGame = false }) {
  if (sheet) return 'sheet';
  if (screen === 'grid') return card ? 'stay' : 'categories';
  if (screen === 'history' || screen === 'install' || screen === 'about' || screen === 'rules') return 'screen';
  if (screen === 'setup' && inGame) return 'game';
  return null;
}
