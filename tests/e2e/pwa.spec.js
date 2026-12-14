import { test, expect } from './fixtures.js';
import { readFileSync } from 'node:fs';
import { fresh, confirmAll, startGame, openQuestion, setPlayers, openSettings } from './helpers.js';

// Запис трасування Playwright у WebKit ламає Cache Storage (put «вдається», але нічого не зберігається) —
// це особливість інструмента, не гри: без трасування WebKit кешує нормально. Тому тут трасування вимкнене.
test.use({ trace: 'off' });

// У тестовій збірці (E2E_AUDIO_IDS=gs-01,am-02,cg-01) гра вважає, що для цих питань є озвучка;
// самі mp3 віддає Playwright, бо справжніх файлів у репозиторії може не бути.
const MP3 = Buffer.from('ID3\u0003\u0000\u0000\u0000\u0000\u0000\u0000', 'binary');
async function serveAudio(page) {
  const hits = [];
  await page.route('**/audio/*.mp3', (r) => { hits.push(new URL(r.request().url()).pathname); r.fulfill({ status: 200, contentType: 'audio/mpeg', body: MP3 }); });
  return hits;
}

test('маніфест і іконки: назва, standalone, усі іконки доступні', async ({ page, request }) => {
  await page.goto('/');
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  const m = await (await request.get(href)).json();
  expect(m).toMatchObject({ short_name: 'Хто є хто', lang: 'uk', display: 'standalone', start_url: '/' });
  expect(m.icons.map((i) => i.sizes)).toEqual(expect.arrayContaining(['192x192', '512x512']));
  expect(m.icons.some((i) => i.purpose === 'maskable')).toBe(true);
  for (const i of m.icons) expect((await request.get(i.src)).status(), i.src).toBe(200);
  const apple = await page.locator('link[rel="apple-touch-icon"]').getAttribute('href');
  expect((await request.get(apple)).headers()['content-type']).toContain('image/png');
  await expect(page.locator('meta[name="apple-mobile-web-app-capable"]')).toHaveAttribute('content', 'yes');
});

test.describe('офлайн', () => {
  test.use({ serviceWorkers: 'allow' });
  test('після першого відкриття гра працює без інтернету', async ({ page, context, browserName }) => {
    test.skip(browserName !== 'chromium', 'Playwright керує service worker повноцінно лише в Chromium; на iPhone перевіряємо руками');
    await page.goto('/');
    await page.evaluate(async () => { await navigator.serviceWorker.ready; });
    await page.reload(); // тепер сторінкою керує service worker
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Хто є хто' })).toBeVisible();
    await setPlayers(page, ['Оля', 'Тарас']);
    await page.getByRole('button', { name: /Почати гру/ }).click();
    await page.getByRole('button', { name: /Граємо!/ }).click();
    await page.locator('.cat').first().click();
    await expect(page.getByRole('group', { name: /Карти категорії/ })).toBeVisible();
    // шрифт теж із кешу
    expect(await page.evaluate(async () => { await document.fonts.ready; return document.fonts.check('900 20px Nunito', 'Їжак'); })).toBe(true);
    await context.setOffline(false);
  });
});

test('озвучка є лише там, де є файл: картка сама грає саме його, «Стоп» зупиняє, «Слухати» — ще раз', async ({ page }) => {
  const hits = await serveAudio(page);
  await startGame(page, ['Оля', 'Тарас']);
  await openQuestion(page, 'Вгадай', 'guess', 'gs-04');
  await expect(page.getByRole('button', { name: 'Прослухати питання' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Пропустити' }).click();
  hits.length = 0;
  // справжній запис (кілька секунд), щоб побачити «Стоп», поки він грає
  await page.route('**/audio/gs-01.mp3', (r) => { hits.push('/audio/gs-01.mp3'); r.fulfill({ status: 200, contentType: 'audio/mpeg', body: readFileSync('public/audio/am-02.mp3') }); });
  await openQuestion(page, 'Вгадай', 'guess', 'gs-01');
  await expect.poll(() => hits).toContain('/audio/gs-01.mp3');
  const stop = page.getByRole('button', { name: 'Зупинити озвучку' });
  await expect(stop).toHaveText('Стоп');
  await stop.click();
  const listen = page.getByRole('button', { name: 'Прослухати питання' });
  await expect(listen).toHaveText('Слухати');
  await listen.click();
  await expect(page.getByRole('button', { name: 'Зупинити озвучку' })).toBeVisible();
});

test('без затримки: файл питання просять уже при дотику до карти (поки вона перевертається), звук стартує з голосу, а не з тиші', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' }); // справжній переворот карти — 0,42 с
  // записуємо створені плеєри й момент, коли з'явилась картка
  await page.addInitScript(() => {
    const A = window.Audio; window.__audios = [];
    window.Audio = function (...x) { const el = new A(...x); window.__audios.push(el); return el; };
    window.Audio.prototype = A.prototype;
    new MutationObserver(() => { if (!window.__cardAt && document.querySelector('[role=dialog]')) window.__cardAt = performance.now(); })
      .observe(document, { childList: true, subtree: true });
  });
  const starts = JSON.parse(readFileSync('public/audio/starts.json', 'utf8'));
  let requestAt = null;
  // cg-01 («Для пар»): запис із незміненого тексту, тиша на початку відома (gs-01 переписано 19.11, запис видалено)
  await fresh(page);
  await openSettings(page);
  await setPlayers(page, ['Оля', 'Тарас']);
  await page.getByRole('radiogroup', { name: 'Набір питань' }).getByRole('radio', { name: /Для пар/ }).click();
  await page.getByRole('button', { name: /Почати гру/ }).click();
  await page.getByRole('button', { name: /Граємо!/ }).click();
  // лише запит плеєра (у WebKit він не «media», тож відсіюємо фонове завантаження для офлайну — fetch)
  await page.route('**/audio/cg-01.mp3', async (r) => {
    if (r.request().resourceType() !== 'fetch') requestAt ??= await page.evaluate(() => performance.now());
    r.fulfill({ status: 200, contentType: 'audio/mpeg', body: readFileSync('public/audio/cg-01.mp3') });
  });
  await page.locator('.cat', { hasText: 'Вгадай мене' }).click();
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('whoiswho.v2')));
  await page.getByRole('button', { name: `Карта ${s.game.deck.cguess.indexOf('cg-01') + 1}`, exact: true }).click();
  await expect(page.getByRole('button', { name: 'Зупинити озвучку' })).toBeVisible(); // грає одразу, без очікування
  const cardAt = await page.evaluate(() => window.__cardAt);
  expect(requestAt, `файл просять ще до появи картки: запит ${requestAt}, картка ${cardAt}`).toBeLessThan(cardAt);
  expect(starts['cg-01']).toBeGreaterThan(0);
  const srcs = await page.evaluate(() => window.__audios.map((el) => el.src).filter((x) => x.includes('/audio/')));
  expect(srcs).toEqual([expect.stringMatching(new RegExp(`/audio/cg-01\\.mp3#t=${starts['cg-01']}$`))]);
});

test('озвучка для офлайну: лише за згодою («Завантажити»), далі сама; видаляється й качається знову', async ({ page }) => {
  await serveAudio(page);
  // A single open, no fresh(): its reload interrupts the first cache.put in flight,
  // and WebKit on Linux keeps that entry broken (match() misses it). The context is clean anyway.
  confirmAll(page);
  await page.goto('/');
  await openSettings(page);
  // без згоди нічого не качається: видно розмір і кнопку
  await expect(page.getByText(/Щоб озвучка працювала й без інтернету/)).toBeVisible();
  await page.waitForTimeout(300);
  expect(await page.evaluate(async () => !!(await (await caches.open('whoiswho-audio')).match('/audio/gs-01.mp3')))).toBe(false);
  await openSettings(page);
  await page.getByRole('button', { name: 'Завантажити' }).click();
  await expect(page.getByText('Готово: 2 з 2')).toBeVisible();
  // згода запам'ятовується — далі нові записи докачуються самі
  await expect.poll(async () => (await page.evaluate(() => JSON.parse(localStorage.getItem('whoiswho.v2'))))?.settings?.offline).toBe(true);
  // перевіряємо через match — так гра й service worker читають файли (keys() у WebKit буває порожнім)
  const cached = () => page.evaluate(async () => {
    const c = await caches.open('whoiswho-audio');
    return Promise.all(['/audio/am-02.mp3', '/audio/gs-01.mp3', '/audio/gs-04.mp3'].map(async (u) => !!(await c.match(u))));
  });
  expect(await cached()).toEqual([true, true, false]);
  await page.getByRole('button', { name: 'Видалити', exact: true }).click();
  await expect(page.getByText(/Щоб озвучка працювала й без інтернету/)).toBeVisible();
  expect(await page.evaluate(() => caches.has('whoiswho-audio'))).toBe(false);
  await openSettings(page);
  await page.getByRole('button', { name: 'Завантажити' }).click();
  await expect(page.getByText('Готово: 2 з 2')).toBeVisible();
});

test('озвучка: обрив мережі — частина завантажена, решту можна докачати', async ({ page }) => {
  let fail = true;
  await page.route('**/audio/*.mp3', (r) => (fail && r.request().url().includes('gs-01') ? r.abort('internetdisconnected') : r.fulfill({ status: 200, contentType: 'audio/mpeg', body: MP3 })));
  await fresh(page);
  await openSettings(page);
  await openSettings(page);
  await page.getByRole('button', { name: 'Завантажити' }).click();
  await expect(page.getByText('Завантажено 1 з 2')).toBeVisible();
  fail = false;
  await openSettings(page);
  await page.getByRole('button', { name: 'Завантажити' }).click();
  await expect(page.getByText('Готово: 2 з 2')).toBeVisible();
});

test('озвучка для офлайну — лише вибраного набору: в іншому наборі без записаних питань нічого не качається', async ({ page }) => {
  const hits = await serveAudio(page);
  confirmAll(page);
  await page.goto('/');
  await openSettings(page);
  await page.getByRole('button', { name: 'Завантажити' }).click();
  await expect(page.getByText('Готово: 2 з 2')).toBeVisible();
  hits.length = 0;
  await page.getByRole('radiogroup', { name: 'Набір питань' }).getByRole('radio', { name: /Для друзів/ }).click();
  // у тестовій збірці озвучені лише gs-01 і am-02 (сімейні) — у наборі друзів рядка озвучки немає
  await expect(page.getByText(/Озвучка для офлайну/)).toHaveCount(0);
  await page.waitForTimeout(300);
  expect(hits).toEqual([]);
});

test('озвучка: змінив набір посеред завантаження — качається вже новий, старе зупиняється (відгук 19.11)', async ({ page }) => {
  // сімейний gs-01 «висить» (повільна мережа), доки тест не відпустить; cg-01 («Для пар») — одразу
  let release;
  const slow = new Promise((r) => { release = r; });
  const hits = [];
  await page.route('**/audio/*.mp3', async (r) => {
    const url = new URL(r.request().url()).pathname;
    hits.push(url);
    if (url.endsWith('/gs-01.mp3')) await slow;
    await r.fulfill({ status: 200, contentType: 'audio/mpeg', body: MP3 }).catch(() => {});
  });
  confirmAll(page);
  await page.goto('/');
  await openSettings(page);
  await page.getByRole('button', { name: 'Завантажити' }).click();
  await expect(page.getByText(/Завантажую… 0 з 2/)).toBeVisible();
  await page.getByRole('radiogroup', { name: 'Набір питань' }).getByRole('radio', { name: /Для пар/ }).click();
  // раніше тут стояло «0 з 1», а кнопка була неактивна, доки не докачається весь сімейний набір
  await expect(page.getByText('Готово: 1 з 1')).toBeVisible();
  expect(hits).toContain('/audio/cg-01.mp3');
  expect(hits).not.toContain('/audio/am-02.mp3');
  release();
  // повернулись до сімейного — докачується те, що зупинили
  await page.getByRole('radiogroup', { name: 'Набір питань' }).getByRole('radio', { name: /Сімейний/ }).click();
  await expect(page.getByText('Готово: 2 з 2')).toBeVisible();
});
