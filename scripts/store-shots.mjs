// Скриншоти для Google Play та App Store: гра зі збірки застосунку (mobile/www), зіграна по-справжньому,
// у рамці з підписом. npm run store:shots (сам збирає застосунок) → store-shots/ (не в репозиторії):
// у теці лише те, що завантажувати в магазини; кадри гри без рамки — у store-shots/raw/.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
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

/** Що на кожному скриншоті; підпис — до двох коротких рядків (\n — де ламати). */
export const SHOTS = [
  { id: '1-start', caption: 'Гра, щоб дізнатися\nодне про одного більше' },
  { id: '2-categories', caption: 'Понад 700 питань\nдля родини, пар і друзів' }, // число звіряє тест із наборами застосунку
  { id: '3-card', caption: 'Тягни картку\nй передавай телефон' },
  { id: '4-photo', caption: 'Фото гравців\nз короною чи вусами' },
  { id: '5-summary', caption: 'Бали й п\'єдестал\nпісля кожної гри' },
];

const PLAYERS = [['Оля', 'Корона'], ['Тарас', 'Вуса'], ['Мама', 'Котик'], ['Тато', 'Пірат']];

/** Рамка: фон у кольорах гри, підпис згори, екран гри знизу з закругленими кутами. */
export function frameHtml({ caption, image, size }) {
  const pad = Math.round(size.width * 0.07);
  const font = Math.round(size.width * 0.068);
  const lines = caption.split('\n').map((l) => `<span>${l}</span>`).join('');
  return `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: Nunito; src: url('${FONTS}nunito-cyrillic.woff2'); font-weight: 200 1000; unicode-range: U+0400-045F, U+0490-0491, U+2116; }
@font-face { font-family: Nunito; src: url('${FONTS}nunito-latin.woff2'); font-weight: 200 1000; unicode-range: U+0000-00FF, U+2000-206F; }
html, body { margin: 0; width: ${size.width}px; height: ${size.height}px; overflow: hidden; }
body { display: flex; flex-direction: column; align-items: center; background: linear-gradient(160deg, #FF8A2B, #E8467A 55%, #6A47F0); font-family: Nunito, sans-serif; }
h1 { margin: ${pad}px ${pad}px ${Math.round(pad * 0.8)}px; color: #fff; font-size: ${font}px; font-weight: 1000; line-height: 1.12; text-align: center; letter-spacing: -.01em; text-shadow: 0 4px 18px rgba(40, 10, 60, .3); }
h1 span { display: block; }
.phone { flex: 1; min-height: 0; aspect-ratio: ${size.width} / ${size.height}; border-radius: ${Math.round(size.width * 0.06)}px ${Math.round(size.width * 0.06)}px 0 0; overflow: hidden; box-shadow: 0 0 0 ${Math.round(size.width * 0.012)}px rgba(255, 255, 255, .55), 0 30px 80px rgba(40, 10, 60, .45); }
.phone img { display: block; width: 100%; }
</style><h1>${lines}</h1><div class="phone"><img src="${image}"></div>`;
}

/** Банер: назва, рядок про гру й три екрани гри віялом. */
export function bannerHtml(images) {
  const cards = images.map((src, k) => `<img src="${src}" style="transform: translateY(${[40, 0, 40][k]}px) rotate(${[-8, 0, 8][k]}deg)">`).join('');
  return `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: Nunito; src: url('${FONTS}nunito-cyrillic.woff2'); font-weight: 200 1000; unicode-range: U+0400-045F, U+0490-0491, U+2116; }
@font-face { font-family: Nunito; src: url('${FONTS}nunito-latin.woff2'); font-weight: 200 1000; unicode-range: U+0000-00FF, U+2000-206F; }
html, body { margin: 0; width: ${BANNER.width}px; height: ${BANNER.height}px; overflow: hidden; }
body { display: flex; align-items: center; gap: 24px; padding: 0 0 0 56px; box-sizing: border-box; background: linear-gradient(120deg, #FF8A2B, #E8467A 55%, #6A47F0); font-family: Nunito, sans-serif; color: #fff; }
.txt { flex: 1; }
h1 { margin: 0 0 12px; font-size: 64px; font-weight: 1000; line-height: 1; letter-spacing: -.02em; }
p { margin: 0; font-size: 28px; font-weight: 800; line-height: 1.2; opacity: .95; }
.fan { display: flex; align-items: flex-start; margin-right: 34px; padding-top: 70px; height: 100%; box-sizing: border-box; }
.fan img { width: 150px; margin-left: -22px; border-radius: 22px; box-shadow: 0 0 0 5px rgba(255, 255, 255, .6), 0 18px 40px rgba(40, 10, 60, .45); }
</style><div class="txt"><h1>Хто є хто</h1><p>Питання для родини, пар і друзів.<br>Один телефон на всіх.</p></div><div class="fan">${cards}</div>`;
}

/** Зіграти гру й зняти екрани SHOTS: id → PNG (Buffer) у розмірі екрана. */
async function playAndShoot(browserType, target) {
  const browser = await browserType.launch();
  const context = await browser.newContext({
    viewport: target.viewport, deviceScaleFactor: target.scale, isMobile: target.browser === 'chromium', hasTouch: true,
    locale: 'uk-UA', colorScheme: 'light', reducedMotion: 'reduce',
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
  await page.getByRole('heading', { name: 'Хто є хто' }).waitFor();

  const inputs = page.locator('.players input');
  for (const [k, [name, template]] of PLAYERS.entries()) {
    if (k >= (await inputs.count())) await page.getByRole('button', { name: /Додати гравця/ }).click();
    await inputs.nth(k).fill(name);
    await page.getByRole('button', { name: /^Фото:/ }).nth(k).click();
    await page.locator('.sheet').getByRole('button', { name: template, exact: true }).click();
    if (k === 0) await shoot('4-photo');
    await page.getByRole('button', { name: 'Закрити' }).click();
  }
  await page.locator(':focus').evaluate((el) => el.blur()).catch(() => {});
  await page.evaluate(() => scrollTo(0, 0));
  await shoot('1-start');

  await page.getByRole('button', { name: /Почати гру/ }).click();
  await page.getByRole('button', { name: /Граємо!/ }).click();
  await page.getByRole('heading', { name: 'Вибери категорію' }).waitFor();

  // дев'ять ходів (Оля, Тарас, Мама, Тато по колу) — у підсумку різні місця, а не нічия
  const right = page.getByRole('button', { name: /^(✓ )?Вгадано$|Є відповідь|^Правильно$/ });
  const wrong = page.getByRole('button', { name: /Не вгадано|^Неправильно$|^Пропустити — без відповіді$/ });
  const results = [1, 1, 1, 0, 1, 1, 0, 0, 1];
  for (const [turn, ok] of results.entries()) {
    await page.locator('.cat', { hasText: 'Вгадай' }).click();
    await page.getByRole('button', { name: /^Карта \d+$/ }).first().click();
    await page.getByRole('dialog').waitFor();
    if (turn === 0) await shoot('3-card');
    await (ok ? right : wrong).first().click();
    await page.getByRole('heading', { name: 'Вибери категорію' }).waitFor();
    if (turn === 3) {
      // повідомлення «+20 — Тато ↩ Скасувати» на знімку зайве: чекаємо, доки зникне саме
      await page.getByRole('button', { name: /Скасувати/ }).waitFor({ state: 'hidden', timeout: 20000 });
      await shoot('2-categories');
    }
  }
  await page.getByRole('button', { name: 'Меню' }).click();
  await page.getByRole('button', { name: /Завершити гру/ }).click();
  await page.getByRole('heading', { name: 'Гра завершена!' }).waitFor();
  await shoot('5-summary');
  await browser.close();
  return shots;
}

async function main() {
  const pw = await import('@playwright/test');
  // старі файли геть: інакше, коли скриншотів стане менше, зайвий з минулого разу потрапить у магазин
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(RAW, { recursive: true });
  const raw = {};
  for (const target of TARGETS) {
    raw[target.id] = await playAndShoot(pw[target.browser], target);
    for (const shot of SHOTS) {
      writeFileSync(`${RAW}${target.id}-${shot.id}.png`, raw[target.id][shot.id]);
    }
  }
  const browser = await pw.chromium.launch();
  const page = await browser.newPage();
  const url = (file) => pathToFileURL(RAW + file).href;
  for (const target of TARGETS) {
    await page.setViewportSize(target.size);
    for (const [k, shot] of SHOTS.entries()) {
      const html = `${RAW}frame.html`;
      writeFileSync(html, frameHtml({ caption: shot.caption, image: url(`${target.id}-${shot.id}.png`), size: target.size }));
      await page.goto(pathToFileURL(html).href);
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: `${OUT}${target.id}-${k + 1}.png` });
    }
  }
  await page.setViewportSize(BANNER);
  writeFileSync(`${RAW}frame.html`, bannerHtml(['android-3-card.png', 'android-2-categories.png', 'android-5-summary.png'].map(url)));
  await page.goto(pathToFileURL(`${RAW}frame.html`).href);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${OUT}google-banner.png` });
  await browser.close();
  console.log(`Готово: ${OUT}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main();
