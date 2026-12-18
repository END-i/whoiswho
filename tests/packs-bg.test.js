// Болгарські набори: те, що властиве саме болгарській (загальне для всіх мов — packs-langs.test.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { langFiles, questionsOf } from './packs.js';

const texts = () => questionsOf('bg').flatMap((q) => [q.text, q.answer, q.tip].filter(Boolean).map((s) => [q.id, s]));

test('болгарські тексти: без минулих форм з родом про гравця («си имал/а», «си бил/а») і без «двамата»', () => {
  const gendered = /(?<!\p{L})(си\s+(имал|имала|бил|била|чувал|чувала|правил|правила|направил|направила|казал|казала|видял|видяла|ходил|ходила|мислил|мислила)|двамата|двете)(?!\p{L})/iu;
  assert.deepEqual(texts().filter(([, s]) => gendered.test(s)), []);
});

test('болгарські «вгадай»: про кого — «този човек», у парах — «половинката ти»', () => {
  for (const [name, pack] of Object.entries(langFiles.bg || {})) {
    const person = new RegExp(`този човек|тази личност|на този човек|${pack.meta.pack.roleNames?.any || 'този човек'}`, 'i');
    for (const q of pack.questions.filter((x) => x.type === 'guess')) assert.match(q.text, person, `${name} ${q.id}`);
  }
});
