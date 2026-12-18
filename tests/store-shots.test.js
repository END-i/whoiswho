import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { TARGETS, BANNER, SHOTS, frameHtml, bannerHtml } from '../scripts/store-shots.mjs';
import { EXCLUDED_PACKS } from '../scripts/app-build.mjs';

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

test('підписи: від 2 до 8 скриншотів, кожен підпис — два короткі рядки', () => {
  assert.ok(SHOTS.length >= 2 && SHOTS.length <= 8);
  assert.equal(new Set(SHOTS.map((s) => s.id)).size, SHOTS.length);
  for (const { caption } of SHOTS) {
    const lines = caption.split('\n');
    assert.equal(lines.length, 2, caption);
    for (const line of lines) assert.ok(line.length <= 24, `задовгий рядок: ${line}`);
  }
});

test('рамка й банер: підпис рядками, картинки на місці, розмір сторінки — як у магазину', () => {
  const html = frameHtml({ caption: 'Перший\nДругий', image: 'file:///x.png', size: { width: 1080, height: 2160 } });
  assert.match(html, /<span>Перший<\/span><span>Другий<\/span>/);
  assert.match(html, /src="file:\/\/\/x\.png"/);
  assert.match(html, /width: 1080px; height: 2160px/);
  const banner = bannerHtml(['a.png', 'b.png', 'c.png']);
  assert.equal(banner.match(/<img /g).length, 3);
  assert.match(banner, /width: 1024px; height: 500px/);
});

test('підпис «Понад N питань» — правда для застосунку (без наборів, яких у ньому немає)', () => {
  const dir = new URL('../src/data/packs/', import.meta.url);
  const inApp = readdirSync(dir).filter((f) => f.endsWith('.json') && !EXCLUDED_PACKS.includes(f.replace('.json', '')))
    .reduce((n, f) => n + JSON.parse(readFileSync(new URL(f, dir))).questions.length, 0);
  const claims = SHOTS.map((s) => s.caption.match(/Понад (\d+) питань/)).filter(Boolean);
  assert.equal(claims.length, 1);
  assert.ok(+claims[0][1] <= inApp, `${claims[0][1]} > ${inApp}`);
  assert.ok(+claims[0][1] > inApp - 100, 'число давно застаріло'); // 904 питання з 18+ дали б «понад 900»
});
