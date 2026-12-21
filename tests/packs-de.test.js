// Німецькі набори: те, що властиве саме німецькій (загальне для всіх мов — packs-langs.test.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { langFiles, questionsOf } from './packs.js';

const texts = () => questionsOf('de').flatMap((q) => [q.text, q.answer, q.tip].filter(Boolean).map((s) => [q.id, s]));

test('німецькі тексти: без «Spieler/Spielerin», «Partner/Partnerin» — гравець може бути ким завгодно', () => {
  const gendered = /(?<!\p{L})(Spieler|Spielerin|Partner|Partnerin|Freundin|bevor er|er oder sie)(?!\p{L})/u;
  assert.deepEqual(texts().filter(([, s]) => gendered.test(s)), []);
});

test('німецькі «вгадай»: про кого — «diese Person», у парах — «dein Schatz»', () => {
  for (const [name, pack] of Object.entries(langFiles.de || {})) {
    const who = new RegExp(`diese[rnms]? Person|${pack.meta.pack.roleNames?.any || 'diese Person'}|deine[mns]? Schatz(es)?`, 'i');
    for (const q of pack.questions.filter((x) => x.type === 'guess')) assert.match(q.text, who, `${name} ${q.id}`);
  }
});
