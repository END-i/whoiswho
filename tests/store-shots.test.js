import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { TARGETS, BANNER, SHOTS, STORE_TEXTS, FONT_FACES, QUESTIONS_CLAIM, caption, labels, pickLangs, frameHtml, bannerHtml } from '../scripts/store-shots.mjs';
import { LANGS } from '../src/lib/i18n.js';
import { DICTS } from './dicts.js';
import { EXCLUDED_PACKS } from '../scripts/app-build.mjs';
import { fontFaces, uncovered } from './fonts.js';

test('скриншоти магазинів: iPhone 6,9″ — рівно 1320 × 2868, як просить App Store', () => {
  const iphone = TARGETS.find((t) => t.id === 'iphone');
  assert.deepEqual(iphone.size, { width: 1320, height: 2868 });
  assert.equal(iphone.browser, 'webkit'); // у застосунку на iPhone гра йде у WebKit
});

test('скриншоти магазинів: Android — у межах Google Play (320–3840 px, не довші ніж 2 : 1)', () => {
  const android = TARGETS.find((t) => t.id === 'android');
  const { width, height } = android.size;
  for (const side of [width, height]) assert.ok(side >= 320 && side <= 3840, `${side}`);
  assert.ok(Math.max(width, height) <= 2 * Math.min(width, height));
});

test('скриншоти магазинів: гра знімається рівно в розмірі екрана, без розтягування', () => {
  for (const t of TARGETS) {
    assert.equal(t.viewport.width * t.scale, t.size.width, t.id);
    assert.equal(t.viewport.height * t.scale, t.size.height, t.id);
  }
});

test('банер Google Play — рівно 1024 × 500', () => {
  assert.deepEqual(BANNER, { width: 1024, height: 500 });
});

test('підписи: від 2 до 8 скриншотів, кожною мовою магазинів — для кожного два короткі рядки', () => {
  assert.ok(SHOTS.length >= 2 && SHOTS.length <= 8);
  assert.equal(new Set(SHOTS).size, SHOTS.length);
  for (const [lang, texts] of Object.entries(STORE_TEXTS)) {
    assert.ok(LANGS.includes(lang), lang);
    assert.deepEqual(Object.keys(texts.captions), SHOTS, `${lang}: підпис для кожного скриншота`);
    for (const id of SHOTS) {
      const lines = caption(lang, id).split('\n');
      assert.equal(lines.length, 2, `${lang} ${id}`);
      for (const line of lines) assert.ok(line.length <= 24, `${lang}: задовгий рядок: ${line}`);
    }
    assert.equal(new Set(texts.players).size, 4, `${lang}: четверо різних гравців`);
    assert.equal(texts.banner.length, 3, `${lang}: банер — назва й два рядки`);
    assert.equal(texts.banner[0], DICTS[lang]['app.title'], `${lang}: на банері — назва гри`);
    // 34 знаки — стільки вміщає рядок банера (28 px); довший переноситься, і одне слово висить окремо
    for (const line of texts.banner.slice(1)) assert.ok(line.length <= 34, `${lang}: задовгий рядок банера: ${line}`);
  }
});

test('мови магазинів: усі, що мають опис у docs/stores.md (крім російської — її в магазинах немає)', () => {
  assert.deepEqual(Object.keys(STORE_TEXTS).sort(), ['bg', 'de', 'en', 'es', 'fr', 'it', 'pl', 'pt', 'uk']);
  assert.deepEqual(pickLangs([]), Object.keys(STORE_TEXTS));
  assert.deepEqual(pickLangs(['en', 'bg']), ['en', 'bg']);
  assert.throws(() => pickLangs(['ja']), /мовою: ja/);
});

test('підписи й банер — шрифтом гри: кожна літера кожною мовою є в Nunito', () => {
  const faces = fontFaces(FONT_FACES);
  assert.equal(faces.length, 3);
  for (const { file } of faces) assert.ok(existsSync(new URL(file)), file);
  for (const [lang, texts] of Object.entries(STORE_TEXTS)) {
    assert.deepEqual(uncovered([...Object.values(texts.captions), ...texts.players, ...texts.banner].join(' '), faces), [], lang);
  }
});

test('написи кнопок — зі словника гри: з емодзі й без, саме тією мовою', () => {
  const uk = labels(DICTS.uk, 'Вгадай');
  assert.equal(uk.title, 'Хто є хто');
  assert.match('＋ Додати гравця', uk.add);
  assert.match('Фото: гравець 1', uk.photo);
  assert.match('🎲 Почати гру', uk.start);
  assert.match('Карта 12', uk.card);
  assert.doesNotMatch('Карта 12, вже була', uk.card);
  for (const r of ['Вгадано', '✓ Вгадано', '✅ Є відповідь · +10', 'Правильно']) assert.match(r, uk.right);
  for (const w of ['Не вгадано', 'Неправильно', 'Пропустити — без відповіді']) assert.match(w, uk.wrong);
  assert.doesNotMatch('Вгадано', uk.wrong);
  assert.equal(uk.template('crown'), 'Корона');
  for (const lang of Object.keys(STORE_TEXTS)) {
    const L = labels(DICTS[lang], 'x');
    assert.match(DICTS[lang]['rules.play'], L.play, lang);
    assert.match(DICTS[lang]['card.guessed'], L.right, lang);
    assert.match(DICTS[lang]['card.missed'], L.wrong, lang);
    assert.match(DICTS[lang]['app.undo'], L.undo, lang);
    assert.match(DICTS[lang]['grid.card'].replace('{n}', '7'), L.card, lang);
    // Playwright бачить у назвах кнопок звичайні пробіли замість французького U+202F
    const seen = (key, name = 'X') => DICTS[lang][key].replace('{name}', name).replace(/\s/g, ' ');
    assert.match(seen('setup.photoFor'), L.photo, lang);
    assert.match(seen('setup.start'), L.start, lang);
    assert.match(seen('rules.play'), L.play, lang);
    assert.match(seen('menu.end'), L.end, lang);
  }
});

test('рамка й банер: підпис рядками, картинки на місці, розмір сторінки — як у магазину', () => {
  const html = frameHtml({ caption: 'Перший\nДругий', image: 'file:///x.png', size: { width: 1080, height: 2160 } });
  assert.match(html, /<span>Перший<\/span><span>Другий<\/span>/);
  assert.match(html, /src="file:\/\/\/x\.png"/);
  assert.match(html, /width: 1080px; height: 2160px/);
  const banner = bannerHtml(['a.png', 'b.png', 'c.png'], ['Кой кой е', 'Ред 1', 'Ред 2']);
  assert.equal(banner.match(/<img /g).length, 3);
  assert.match(banner, /<h1>Кой кой е<\/h1><p>Ред 1<br>Ред 2<\/p>/);
  assert.match(bannerHtml(['a.png']), /<h1>Хто є хто<\/h1>/);
  assert.match(banner, /width: 1024px; height: 500px/);
});

test('підпис «Понад N питань» — правда для застосунку (без наборів, яких у ньому немає)', () => {
  const dir = new URL('../src/data/packs/', import.meta.url);
  const inApp = readdirSync(dir).filter((f) => f.endsWith('.json') && !EXCLUDED_PACKS.includes(f.replace('.json', '')))
    .reduce((n, f) => n + JSON.parse(readFileSync(new URL(f, dir))).questions.length, 0);
  for (const lang of Object.keys(STORE_TEXTS)) assert.match(STORE_TEXTS[lang].captions['2-categories'], /\{n\}/, `${lang}: число — з QUESTIONS_CLAIM`);
  assert.ok(QUESTIONS_CLAIM <= inApp, `${QUESTIONS_CLAIM} > ${inApp}`);
  assert.ok(QUESTIONS_CLAIM > inApp - 100, 'число давно застаріло'); // 1007 питань з 18+ дали б «понад 1000»
});
