import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fontFaces, uncovered } from './fonts.js';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');

const faces = fontFaces(read('src/App.svelte'));

test('шрифт: діапазони з CSS розбираються правильно', () => {
  const [face] = fontFaces("@font-face { src: url('/fonts/a.woff2'); unicode-range: U+0041, U+0100-017F; }");
  assert.deepEqual(face, { file: '/fonts/a.woff2', ranges: [[0x41, 0x41], [0x100, 0x17f]] });
  assert.deepEqual(uncovered('Aąя', [face]), ['я']);
  assert.deepEqual(uncovered('🎲 ℹ️ 12', [face]), []);
});

test('шрифт: кожен файл з @font-face лежить у public/fonts', () => {
  assert.ok(faces.length >= 3);
  for (const { file } of faces) assert.ok(existsSync(new URL(`public${file}`, root)), file);
});

test('шрифт: кожна літера інтерфейсу, питань і «Що нового» є в Nunito — без системного шрифту посеред слова', () => {
  const dirs = { 'src/i18n/': /\.js$/, 'src/data/packs/': /\.json$/, '': /^CHANGELOG.*\.md$/ };
  for (const lang of readdirSync(new URL('src/data/packs/', root), { withFileTypes: true }).filter((d) => d.isDirectory())) {
    dirs[`src/data/packs/${lang.name}/`] = /\.json$/;
  }
  for (const [dir, pattern] of Object.entries(dirs)) {
    for (const file of readdirSync(new URL(dir || './', root)).filter((f) => pattern.test(f))) {
      assert.deepEqual(uncovered(read(dir + file), faces), [], dir + file);
    }
  }
});
