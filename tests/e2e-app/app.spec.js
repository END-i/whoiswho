import { test, expect } from '../e2e/fixtures.js';
import { setPlayers, openSettings, category, openCard } from '../e2e/helpers.js';

const GAME = new URL('../../mobile/www/index.html', import.meta.url).href;
const sent = (page, type) => page.evaluate((t) => window.__sent.filter((m) => m.type === t), type);
const back = (page) => page.evaluate(() => window.__back());

test.beforeEach(async ({ page }) => {
  page.on('dialog', () => { throw new Error('у застосунку питає оболонка, а не браузер'); });
  await page.addInitScript(() => { window.__sent = []; window.ReactNativeWebView = { postMessage: (m) => window.__sent.push(JSON.parse(m)) }; });
  await page.goto(GAME);
  await expect(page.getByRole('heading', { name: 'Хто є хто' })).toBeVisible();
});

async function start(page) {
  await setPlayers(page, ['Оля', 'Тарас']);
  await page.getByRole('button', { name: /Почати гру/ }).click();
  await page.getByRole('button', { name: /Граємо!/ }).click();
}

test('у застосунку немає 18+, «Встановити», завантаження озвучки й перевірки оновлень', async ({ page }) => {
  await expect(page.getByRole('radiogroup', { name: 'Набір питань' }).getByRole('radio')).toHaveCount(3);
  await expect(page.getByText('18+')).toHaveCount(0);
  await expect(page.getByText(/Встанови гру/)).toHaveCount(0);
  await openSettings(page);
  await expect(page.getByText('Озвучка для офлайну')).toHaveCount(0);
  await expect(page.getByText(/Телефон може гаснути/)).toHaveCount(0);
  expect(await page.evaluate(() => document.fonts.ready.then(() => document.fonts.check('600 17px Nunito', 'Хто')))).toBe(true);
  await page.getByRole('button', { name: /Про гру/ }).click();
  await expect(page.getByText(/нічого не надсилає в інтернет/)).toBeVisible();
  await expect(page.getByRole('button', { name: /Перевірити оновлення/ })).toHaveCount(0);
  expect(await page.locator('.ver img').evaluate((i) => i.complete && i.naturalWidth)).toBe(192);
});

test('гра з файлу: озвучка грає, екран не гасне, гра переживає перезапуск, підсумком можна поділитися', async ({ page }) => {
  await start(page);
  expect(await sent(page, 'awake')).toEqual([{ type: 'awake', on: true }]);
  await page.evaluate(() => { const p = HTMLMediaElement.prototype.play; window.__played = []; HTMLMediaElement.prototype.play = function () { window.__played.push(this.src); return p.call(this); }; });
  await category(page, 'Вгадай').click();
  await openCard(page, 1);
  await expect.poll(() => page.evaluate(() => window.__played.find((s) => /\/www\/audio\/gs-\d+\.mp3/.test(s)) ?? '')).toContain('file://');
  await page.reload();
  await expect(page.getByRole('dialog', { name: 'Картка 1' })).toBeVisible();
  await page.getByRole('button', { name: 'Вгадано', exact: true }).click();
  await page.getByRole('button', { name: 'Меню' }).click();
  // застосунок уже на телефоні: інструкції «Як встановити» (є на сайті) у меню немає
  await expect(page.getByRole('button', { name: /Історія ігор/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Як встановити/ })).toHaveCount(0);
  await page.getByRole('button', { name: /Завершити гру/ }).click();
  await expect.poll(async () => (await sent(page, 'confirm')).length).toBe(1);
  const [q] = await sent(page, 'confirm');
  expect(q).toMatchObject({ yes: 'Так', no: 'Скасувати' });
  await page.evaluate((id) => window.__answer(id, false), q.id);
  await expect(page.getByRole('heading', { name: 'Вибери категорію' })).toBeVisible(); // «Скасувати» — гра триває
  await page.getByRole('button', { name: 'Меню' }).click();
  await page.getByRole('button', { name: /Завершити гру/ }).click();
  await expect.poll(async () => (await sent(page, 'confirm')).length).toBe(2);
  await page.evaluate((id) => window.__answer(id, true), (await sent(page, 'confirm'))[1].id);
  await expect.poll(async () => (await sent(page, 'awake')).at(-1)?.on).toBe(false);
  await page.getByRole('button', { name: /Поділитися/ }).click();
  await expect.poll(async () => (await sent(page, 'share')).length).toBe(1);
  const [m] = await sent(page, 'share');
  expect(m.name).toBe('whoiswho.png');
  expect(m.data.startsWith('iVBORw0KGgo')).toBe(true); // підпис PNG
});

test('фото гравця з файлу: видно одразу й після перезапуску', async ({ page }) => {
  const png = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 400; c.height = 300; c.getContext('2d').fillRect(0, 0, 400, 300); return c.toDataURL('image/png').split(',')[1]; });
  const moving = () => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);
  await expect.poll(moving).toBe(3); // логотип
  await page.getByRole('button', { name: /^Фото:/ }).first().click();
  await expect.poll(moving).toBe(0); // під вікном ніщо не рухається: інакше телефон щокадру заново розмиває весь екран
  await page.locator('.sheet label', { hasText: 'Камера' }).locator('input').setInputFiles({ name: 'p.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
  await expect(page.locator('.stage img')).toHaveAttribute('src', /^data:image\/jpeg/);
  // напис кнопки не виділяється довгим дотиком
  const select = await page.locator('.sheet label').first().evaluate((el) => getComputedStyle(el).userSelect || getComputedStyle(el).webkitUserSelect);
  expect(select).toBe('none');
  expect(await back(page)).toBe(true); // «Назад» закриває шторку з фото
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.players img')).toHaveAttribute('src', /^data:image\/jpeg/);
});

test('російська: питання одразу в застосунку, 18+ немає, після перезапуску мова та сама', async ({ page }) => {
  await openSettings(page);
  await page.getByRole('radio', { name: 'Русский' }).click();
  await expect(page.getByRole('radio', { name: /Семейный/ })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('radio', { name: /Семейный/ })).toBeVisible();
  await expect(page.getByText('18+')).toHaveCount(0);
});

test('«Назад» на Android: шторка, карти, картка, екрани меню, налаштування; на першому екрані — згорнути', async ({ page }) => {
  expect(await back(page)).toBe(false);
  await start(page);
  expect(await back(page)).toBe(false); // категорії — корінь гри
  await page.getByRole('button', { name: 'Меню' }).click();
  expect(await back(page)).toBe(true);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await category(page, 'Вгадай').click();
  await openCard(page, 1);
  expect(await back(page)).toBe(true);
  await expect(page.getByRole('dialog', { name: 'Картка 1' })).toBeVisible(); // картку закриває лише відповідь
  await page.getByRole('button', { name: /Пропустити/ }).click();
  await category(page, 'Вгадай').click();
  expect(await back(page)).toBe(true);
  await expect(page.getByRole('heading', { name: 'Вибери категорію' })).toBeVisible();
  for (const name of [/Правила/, /Історія ігор/, /Про гру/, /Гравці й налаштування/]) {
    await page.getByRole('button', { name: 'Меню' }).click();
    await page.getByRole('button', { name }).click();
    await expect(page.getByRole('heading', { name: 'Вибери категорію' })).toHaveCount(0);
    expect(await back(page)).toBe(true);
    await expect(page.getByRole('heading', { name: 'Вибери категорію' })).toBeVisible();
  }
});
