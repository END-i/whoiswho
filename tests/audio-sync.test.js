// Озвучка в репозиторії відповідає поточним текстам питань: якщо текст змінили, а файл ні — тест падає
// і підказує, що перезаписати (npm run audio -- --engine gemini --only …).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { listAudioIds, staleAudio, withAnswers, MANIFEST } from '../scripts/audio-lib.mjs';
import { allQuestions, questionsOf } from './packs.js';
import { LANGS } from '../src/lib/i18n.js';

const read = (f) => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8'));

test('озвучка public/audio не застаріла: кожен файл записаний з поточного тексту питання', () => {
  const dir = new URL('../public/audio/', import.meta.url).pathname;
  const stale = staleAudio(withAnswers(allQuestions), listAudioIds(dir, fs), read(`../public/audio/${MANIFEST}`), read('../src/data/pronunciation.json').words);
  assert.deepEqual(stale, [], `Перезапиши: npm run audio -- --engine gemini --force --only ${stale.map((s) => s.id).join(',')}`);
});

for (const lang of LANGS.filter((l) => l !== 'uk')) {
  test(`озвучка public/audio/${lang} не застаріла`, () => {
    const dir = new URL(`../public/audio/${lang}/`, import.meta.url).pathname;
    const ids = listAudioIds(dir, fs);
    if (!ids.length) return;
    const stale = staleAudio(withAnswers(questionsOf(lang)), ids, read(`../public/audio/${lang}/${MANIFEST}`));
    assert.deepEqual(stale, [], `Перезапиши: npm run audio -- --engine gemini --lang ${lang} --force --only ${stale.map((s) => s.id).join(',')}`);
  });
}
