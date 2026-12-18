import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { excludePacks, eagerPacks, excludedAudio, fileHtml, inlineFonts } from '../scripts/app-build.mjs';

const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');

test('18+ не потрапляє в застосунок: набір вилучено з усіх мов; якщо код підключення змінився — збірка падає', () => {
  assert.match(excludePacks(src('App.svelte'), './data/packs'), /\['\.\/data\/packs\/\*\.json', '!\.\/data\/packs\/adults\.json'\]/);
  assert.match(excludePacks(src('lang-packs.js'), './data/packs/*'), /'!\.\/data\/packs\/\*\/adults\.json'/);
  assert.throws(() => excludePacks('import x', './data/packs'), /не знайдено/);
  assert.deepEqual([...excludedAudio([{ questions: [{ id: 'ac-01' }] }])], ['ac-01', 'ac-01-answer']);
});

test('набори інших мов у застосунку — без import()', () => {
  assert.match(eagerPacks(src('lang-packs.js')), /eager: true/);
  assert.throws(() => eagerPacks('const x = 1'), /lang-packs/);
});

test('index.html для file://: звичайний скрипт, без crossorigin і preload', () => {
  const out = fileHtml('<link rel="preload" href="/a" crossorigin /><link rel="stylesheet" crossorigin href="./a.css"><script type="module" crossorigin src="./a.js"></script>');
  assert.equal(out, '<link rel="stylesheet" href="./a.css"><script defer src="./a.js"></script>');
});

test('шрифти вбудовані в CSS, інші url() не змінені', () => {
  const css = inlineFonts(`a{src:url(/fonts/x-y.woff2)}b{src:url("./fonts/z.woff2")}c{background:url(#g)}`, (n) => Buffer.from(n));
  assert.equal(css, `a{src:url(data:font/woff2;base64,${btoa('x-y.woff2')})}b{src:url(data:font/woff2;base64,${btoa('z.woff2')})}c{background:url(#g)}`);
});
