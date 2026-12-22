// Скриншоти для Google Play та App Store: гра зі збірки застосунку (mobile/www), зіграна по-справжньому,
// у рамці з підписом. npm run store:shots (сам збирає застосунок) → store-shots/ (не в репозиторії):
// у теці лише те, що завантажувати в магазини, по теці на мову (store-shots/en/…); кадри гри без рамки — у store-shots/raw/.
// Одна мова: npm run build:app && node scripts/store-shots.mjs en
// Написи кнопок скрипт бере зі словників гри (src/i18n), тож тут лише підписи, імена й банер.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { LOCALES } from '../src/lib/i18n.js';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = new URL('../', import.meta.url);
const GAME = new URL('mobile/www/index.html', ROOT).href;
const FONTS = new URL('public/fonts/', ROOT).href;
const OUT = fileURLToPath(new URL('store-shots/', ROOT));
const RAW = `${OUT}raw/`;

/**
 * Куди й якого розміру. iPhone 6,9″ — 1320 × 2868 (App Store приймає його для всіх iPhone);
 * Android — 1080 × 2160 (Google: сторони 320–3840 px, довга не більше ніж удвічі довша за коротку).
 * Гра знімається у viewport × scale, тобто рівно в розмірі екрана, а потім стає в рамку з підписом.
 */
export const TARGETS = [
  { id: 'iphone', browser: 'webkit', viewport: { width: 440, height: 956 }, scale: 3, size: { width: 1320, height: 2868 } },
  { id: 'android', browser: 'chromium', viewport: { width: 360, height: 720 }, scale: 3, size: { width: 1080, height: 2160 } },
];

/** Банер Google Play («Feature graphic»): рівно 1024 × 500. */
export const BANNER = { width: 1024, height: 500 };

/** Що на скриншотах, по черзі. */
export const SHOTS = ['1-start', '2-categories', '3-card', '4-photo', '5-summary'];

/** «Понад N питань» на скриншоті: число звіряє тест із наборами застосунку. */
export const QUESTIONS_CLAIM = 800;

/** Шаблони фото гравців (ключі tpl.* словника), по одному на гравця. */
const TEMPLATES = ['crown', 'moustache', 'cat', 'pirate'];

/**
 * Мови магазинів (описи — docs/stores.md). Підпис — два короткі рядки (\n — де ламати), {n} — QUESTIONS_CLAIM.
 * Імена — звичні для тієї країни; банер — назва й два рядки.
 */
export const STORE_TEXTS = {
  uk: {
    captions: { '1-start': 'Гра, щоб дізнатися\nодне про одного більше', '2-categories': 'Понад {n} питань\nдля родини, пар і друзів', '3-card': 'Тягни картку\nй передавай телефон', '4-photo': 'Фото гравців\nз короною чи вусами', '5-summary': 'Бали й п\'єдестал\nпісля кожної гри' },
    players: ['Оля', 'Тарас', 'Мама', 'Тато'],
    banner: ['Хто є хто', 'Питання для родини, пар і друзів.', 'Один телефон на всіх.'],
  },
  en: {
    captions: { '1-start': 'A game to get to know\neach other better', '2-categories': 'Over {n} questions\nfor family and friends', '3-card': 'Draw a card\nand pass the phone', '4-photo': 'Player photos with\na crown or mustache', '5-summary': 'Points and a podium\nafter every game' },
    players: ['Emma', 'Jack', 'Mom', 'Dad'],
    banner: ["Who's Who", 'Questions for family and friends.', 'One phone for everyone.'],
  },
  es: {
    captions: { '1-start': 'Un juego para\nconocerse mejor', '2-categories': 'Más de {n} preguntas\npara familia y amigos', '3-card': 'Saca una carta\ny pasa el teléfono', '4-photo': 'Fotos de jugadores\ncon corona o bigote', '5-summary': 'Puntos y podio\ndespués de cada partida' },
    players: ['Lucía', 'Mateo', 'Mamá', 'Papá'],
    banner: ['Quién es quién', 'Preguntas para familia y amigos.', 'Un teléfono para todos.'],
  },
  bg: {
    captions: { '1-start': 'Игра, за да се опознаете\nпо-добре', '2-categories': 'Над {n} въпроса за\nсемейство и приятели', '3-card': 'Изтегли карта\nи подай телефона', '4-photo': 'Снимки на играчите\nс корона или мустаци', '5-summary': 'Точки и подиум\nслед всяка игра' },
    players: ['Мария', 'Иван', 'Мама', 'Тати'],
    banner: ['Кой кой е', 'Въпроси за семейство и приятели.', 'Един телефон за всички.'],
  },
  de: {
    captions: { '1-start': 'Ein Spiel, um sich\nbesser kennenzulernen', '2-categories': 'Über {n} Fragen für\nFamilie und Freunde', '3-card': 'Karte ziehen und\nHandy weitergeben', '4-photo': 'Fotos mit Krone\noder Schnurrbart', '5-summary': 'Punkte und Podest\nnach jedem Spiel' },
    players: ['Mia', 'Paul', 'Mama', 'Papa'],
    banner: ['Wer ist wer', 'Fragen für Familie und Freunde.', 'Ein Handy für alle.'],
  },
  fr: {
    captions: { '1-start': 'Un jeu pour mieux\nse connaître', '2-categories': 'Plus de {n} questions\nen famille et entre amis', '3-card': 'Tirez une carte\net passez le téléphone', '4-photo': 'Des photos avec\ncouronne ou moustache', '5-summary': 'Points et podium\naprès chaque partie' },
    players: ['Léa', 'Hugo', 'Maman', 'Papa'],
    banner: ['Qui est qui', 'Le jeu de questions entre proches.', 'Un téléphone pour tous.'],
  },
  pt: {
    captions: { '1-start': 'Um jogo para se\nconhecer melhor', '2-categories': 'Mais de {n} perguntas\npara família e amigos', '3-card': 'Tire uma carta\ne passe o celular', '4-photo': 'Fotos com coroa\nou bigode', '5-summary': 'Pontos e pódio\napós cada partida' },
    players: ['Ana', 'Pedro', 'Mãe', 'Pai'],
    banner: ['Quem é quem', 'Perguntas para família e amigos.', 'Um celular para todos.'],
  },
  pl: {
    captions: { '1-start': 'Gra, w której lepiej\nsię poznacie', '2-categories': 'Ponad {n} pytań\ndla rodziny i przyjaciół', '3-card': 'Wyciągnij kartę\ni podaj telefon', '4-photo': 'Zdjęcia z koroną\nalbo wąsami', '5-summary': 'Punkty i podium\npo każdej grze' },
    players: ['Zosia', 'Kuba', 'Mama', 'Tata'],
    banner: ['Kto jest kim', 'Pytania dla rodziny i przyjaciół.', 'Jeden telefon dla wszystkich.'],
  },
  it: {
    captions: { '1-start': 'Un gioco per\nconoscersi meglio', '2-categories': 'Oltre {n} domande\nper famiglia e amici', '3-card': 'Pesca una carta\ne passa il telefono', '4-photo': 'Foto con corona\no baffi', '5-summary': 'Punti e podio\ndopo ogni partita' },
    players: ['Giulia', 'Luca', 'Mamma', 'Papà'],
    banner: ['Chi è chi', 'Domande per famiglia e amici.', 'Un telefono per tutti.'],
  },
};

/** Підпис скриншота мовою lang. */
export const caption = (lang, id) => STORE_TEXTS[lang].captions[id].replace('{n}', QUESTIONS_CLAIM);

// будь-який пробіл — \s: Playwright зводить у назвах кнопок і французький вузький нерозривний (U+202F) до звичайного
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s/g, '\\s');

/** Написи, за якими скрипт натискає кнопки: зі словника гри й назви категорії «Вгадай» з набору. */
export function labels(dict, guessTitle) {
  const plain = (key) => dict[key].replace(/^[^\p{L}]+/u, '').trim(); // без емодзі й «＋» на початку
  return {
    title: dict['app.title'],
    add: new RegExp(escape(plain('setup.add'))),
    photo: new RegExp(`^${escape(dict['setup.photoFor'].split('{name}')[0])}`),
    template: (k) => dict[`tpl.${k}`],
    close: dict['common.close'],
    start: new RegExp(escape(plain('setup.start'))),
    play: new RegExp(escape(plain('rules.play'))),
    cats: dict['cats.title'],
    guess: guessTitle,
    card: new RegExp(`^${escape(dict['grid.card']).replace('\\{n\\}', '\\d+')}$`),
    right: new RegExp(`^(✓ )?${escape(dict['card.guessed'])}$|${escape(dict['card.answered'].split(' ·')[0].replace(/^[^\p{L}]+/u, ''))}|^${escape(dict['card.right'])}$`, 'u'),
    wrong: new RegExp(`${escape(dict['card.missed'])}|^${escape(dict['card.wrong'])}$|^${escape(dict['card.skipLong'])}$`),
    undo: new RegExp(escape(plain('app.undo'))),
    menu: dict['menu.title'],
    end: new RegExp(escape(plain('menu.end'))),
    summary: dict['summary.title'],
  };
}

/** Словник і назва категорії «Вгадай» для мови — з тих самих файлів, що й гра. */
async function langLabels(lang) {
  const dict = (await import(new URL(`src/i18n/${lang}.js`, ROOT).href)).default;
  const family = JSON.parse(readFileSync(new URL(`src/data/packs/${lang === 'uk' ? '' : `${lang}/`}family.json`, ROOT), 'utf8'));
  return labels(dict, family.categories.find((c) => c.id === 'guess').title);
}

/** Nunito для підписів і банера: кирилиця, латиниця й польські ą ę ł ś ż (latin-ext). */
export const FONT_FACES = [
  ['cyrillic', 'U+0400-045F, U+0490-0491, U+2116'],
  ['latin', 'U+0000-00FF, U+2000-206F'],
  ['latin-ext', 'U+0100-024F'],
].map(([file, range]) => `@font-face { font-family: Nunito; src: url('${FONTS}nunito-${file}.woff2'); font-weight: 200 1000; unicode-range: ${range}; }`).join('\n');

/** Рамка: фон у кольорах гри, підпис згори, екран гри знизу з закругленими кутами. */
export function frameHtml({ caption, image, size }) {
  const pad = Math.round(size.width * 0.07);
  const font = Math.round(size.width * 0.068);
  const lines = caption.split('\n').map((l) => `<span>${l}</span>`).join('');
  return `<!doctype html><meta charset="utf-8"><style>
${FONT_FACES}
html, body { margin: 0; width: ${size.width}px; height: ${size.height}px; overflow: hidden; }
body { display: flex; flex-direction: column; align-items: center; background: linear-gradient(160deg, #FF8A2B, #E8467A 55%, #6A47F0); font-family: Nunito, sans-serif; }
h1 { margin: ${pad}px ${pad}px ${Math.round(pad * 0.8)}px; color: #fff; font-size: ${font}px; font-weight: 1000; line-height: 1.12; text-align: center; letter-spacing: -.01em; text-shadow: 0 4px 18px rgba(40, 10, 60, .3); }
h1 span { display: block; }
.phone { flex: 1; min-height: 0; aspect-ratio: ${size.width} / ${size.height}; border-radius: ${Math.round(size.width * 0.06)}px ${Math.round(size.width * 0.06)}px 0 0; overflow: hidden; box-shadow: 0 0 0 ${Math.round(size.width * 0.012)}px rgba(255, 255, 255, .55), 0 30px 80px rgba(40, 10, 60, .45); }
.phone img { display: block; width: 100%; }
</style><h1>${lines}</h1><div class="phone"><img src="${image}"></div>`;
}

/** Банер: назва, рядок про гру й три екрани гри віялом. */
export function bannerHtml(images, [title, line1, line2] = STORE_TEXTS.uk.banner) {
  const cards = images.map((src, k) => `<img src="${src}" style="transform: translateY(${[40, 0, 40][k]}px) rotate(${[-8, 0, 8][k]}deg)">`).join('');
  return `<!doctype html><meta charset="utf-8"><style>
${FONT_FACES}
html, body { margin: 0; width: ${BANNER.width}px; height: ${BANNER.height}px; overflow: hidden; }
body { display: flex; align-items: center; gap: 24px; padding: 0 0 0 56px; box-sizing: border-box; background: linear-gradient(120deg, #FF8A2B, #E8467A 55%, #6A47F0); font-family: Nunito, sans-serif; color: #fff; }
.txt { flex: 1; }
h1 { margin: 0 0 12px; font-size: 64px; font-weight: 1000; line-height: 1; letter-spacing: -.02em; }
p { margin: 0; font-size: 28px; font-weight: 800; line-height: 1.2; opacity: .95; }
.fan { display: flex; align-items: flex-start; margin-right: 34px; padding-top: 70px; height: 100%; box-sizing: border-box; }
.fan img { width: 150px; margin-left: -22px; border-radius: 22px; box-shadow: 0 0 0 5px rgba(255, 255, 255, .6), 0 18px 40px rgba(40, 10, 60, .45); }
</style><div class="txt"><h1>${title}</h1><p>${line1}<br>${line2}</p></div><div class="fan">${cards}</div>`;
}

/** Зіграти гру й зняти екрани SHOTS: id → PNG (Buffer) у розмірі екрана. */
async function playAndShoot(browserType, target, lang) {
  const L = await langLabels(lang);
  const players = STORE_TEXTS[lang].players.map((name, k) => [name, L.template(TEMPLATES[k])]);
  const browser = await browserType.launch();
  const context = await browser.newContext({
    viewport: target.viewport, deviceScaleFactor: target.scale, isMobile: target.browser === 'chromium', hasTouch: true,
    locale: LOCALES[lang], colorScheme: 'light', reducedMotion: 'reduce',
  });
  // як у застосунку: нативна оболонка відповідає на «так чи ні» одразу «так»
  await context.addInitScript(() => {
    window.ReactNativeWebView = { postMessage: (m) => { const q = JSON.parse(m); if (q.type === 'confirm') setTimeout(() => window.__answer(q.id, true)); } };
  });
  const page = await context.newPage();
  const shots = {};
  const shoot = async (id) => {
    await page.evaluate(() => document.fonts.ready); // інакше підписи кнопок системним шрифтом
    await page.waitForTimeout(400);
    shots[id] = await page.screenshot();
  };
  await page.goto(GAME);
  await page.getByRole('heading', { name: L.title }).waitFor(); // перший запуск: мова — з мови «телефону» (locale)

  const inputs = page.locator('.players input');
  for (const [k, [name, template]] of players.entries()) {
    if (k >= (await inputs.count())) await page.getByRole('button', { name: L.add }).click();
    await inputs.nth(k).fill(name);
    await page.getByRole('button', { name: L.photo }).nth(k).click();
    await page.locator('.sheet').getByRole('button', { name: template, exact: true }).click();
    if (k === 0) await shoot('4-photo');
    await page.getByRole('button', { name: L.close }).click();
  }
  await page.locator(':focus').evaluate((el) => el.blur()).catch(() => {});
  await page.evaluate(() => scrollTo(0, 0));
  await shoot('1-start');

  await page.getByRole('button', { name: L.start }).click();
  await page.getByRole('button', { name: L.play }).click();
  await page.getByRole('heading', { name: L.cats }).waitFor();

  // дев'ять ходів (Оля, Тарас, Мама, Тато по колу) — у підсумку різні місця, а не нічия
  const right = page.getByRole('button', { name: L.right });
  const wrong = page.getByRole('button', { name: L.wrong });
  const results = [1, 1, 1, 0, 1, 1, 0, 0, 1];
  for (const [turn, ok] of results.entries()) {
    await page.locator('.cat', { hasText: L.guess }).click();
    await page.getByRole('button', { name: L.card }).first().click();
    await page.getByRole('dialog').waitFor();
    if (turn === 0) await shoot('3-card');
    await (ok ? right : wrong).first().click();
    await page.getByRole('heading', { name: L.cats }).waitFor();
    if (turn === 3) {
      // повідомлення «+20 — Тато ↩ Скасувати» на знімку зайве: чекаємо, доки зникне саме
      await page.getByRole('button', { name: L.undo }).waitFor({ state: 'hidden', timeout: 20000 });
      await shoot('2-categories');
    }
  }
  await page.getByRole('button', { name: L.menu }).click();
  await page.getByRole('button', { name: L.end }).click();
  await page.getByRole('heading', { name: L.summary }).waitFor();
  await shoot('5-summary');
  await browser.close();
  return shots;
}

async function main(langs) {
  const pw = await import('@playwright/test');
  mkdirSync(RAW, { recursive: true });
  const browser = await pw.chromium.launch();
  const page = await browser.newPage();
  const url = (file) => pathToFileURL(RAW + file).href;
  const html = `${RAW}frame.html`;
  for (const lang of langs) {
    const out = `${OUT}${lang}/`;
    // старі файли цієї мови геть: інакше, коли скриншотів стане менше, зайвий з минулого разу потрапить у магазин;
    // інші мови не чіпаємо — можна перезняти одну
    rmSync(out, { recursive: true, force: true });
    mkdirSync(out, { recursive: true });
    for (const target of TARGETS) {
      const raw = await playAndShoot(pw[target.browser], target, lang);
      for (const id of SHOTS) writeFileSync(`${RAW}${lang}-${target.id}-${id}.png`, raw[id]);
      await page.setViewportSize(target.size);
      for (const [k, id] of SHOTS.entries()) {
        writeFileSync(html, frameHtml({ caption: caption(lang, id), image: url(`${lang}-${target.id}-${id}.png`), size: target.size }));
        await page.goto(pathToFileURL(html).href);
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({ path: `${out}${target.id}-${k + 1}.png` });
      }
    }
    await page.setViewportSize(BANNER);
    writeFileSync(html, bannerHtml(['android-3-card.png', 'android-2-categories.png', 'android-5-summary.png'].map((f) => url(`${lang}-${f}`)), STORE_TEXTS[lang].banner));
    await page.goto(pathToFileURL(html).href);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${out}google-banner.png` });
    console.log(`${lang}: ${out}`);
  }
  await browser.close();
}

/** Мови з командного рядка (node scripts/store-shots.mjs en bg); без них — усі мови магазинів. */
export function pickLangs(args) {
  const bad = args.filter((l) => !STORE_TEXTS[l]);
  if (bad.length) throw new Error(`Немає текстів для магазину мовою: ${bad.join(', ')}. Є: ${Object.keys(STORE_TEXTS).join(', ')}`);
  return args.length ? args : Object.keys(STORE_TEXTS);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main(pickLangs(process.argv.slice(2)));
