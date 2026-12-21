// Французькі набори: те, що властиве саме французькій (загальне для всіх мов — packs-langs.test.js).
// У французькій з родом гравця узгоджуються прикметники («tu es prêt/prête») і дієприкметники
// («tu es allé/allée», «il t'a aidé/aidée») — тексти обходять їх іменниками й іншими дієсловами.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { langFiles, questionsOf } from './packs.js';

const texts = () => questionsOf('fr').flatMap((q) => [q.text, q.answer, q.tip].filter(Boolean).map((s) => [q.id, s]));

test('французькі тексти: без пар «fier ou fière» і прикметників роду гравця', () => {
  const pairs = /(?<!\p{L})(\p{L}+) ou (\p{L}+)(?!\p{L})/gu;
  const bad = texts().filter(([, s]) => [...s.matchAll(pairs)].some(([, a, b]) => b.startsWith(a.slice(0, 3)) && a !== b && /(e|euse|ère|ive|se|le)$/.test(b)));
  assert.deepEqual(bad, []);
  const adjectives = /(?<!\p{L})(tu es|es-tu|t'es|te sens|te sentir) (le plus |la plus |vraiment |très )?(prêt|seul|content|fier|heureux|amoureux|tombé|allé|venu|resté|parti|arrivé|devenu|né|fatigué|jaloux|nerveux|courageux|timide)e?s?(?!\p{L})/iu;
  assert.deepEqual(texts().filter(([, s]) => adjectives.test(s)), []);
});

test("французькі тексти: без дієприкметника, що узгоджується з «t'» («t'a aidé», «t'a surpris»)", () => {
  const agreeing = /(?<!\p{L})t'(a|as|ont|avait|ait) (\p{L}+ )?(aidé|surpris|soutenu|charmé|convaincu|dragué|tiré|rempli|séduit|vu|appelé|invité|choisi|attendu)e?s?(?!\p{L})/iu;
  assert.deepEqual(texts().filter(([, s]) => agreeing.test(s)), []);
});

test('французькі «вгадай»: про кого — «cette personne», у парах — «ta moitié»', () => {
  for (const [name, pack] of Object.entries(langFiles.fr || {})) {
    const who = new RegExp(`cette personne|${pack.meta.pack.roleNames?.any || 'cette personne'}`, 'i');
    for (const q of pack.questions.filter((x) => x.type === 'guess')) assert.match(q.text, who, `${name} ${q.id}`);
  }
});

test('французька типографіка: перед «?!:;» і всередині «« »» — вузький нерозривний пробіл, а не звичайний', () => {
  assert.deepEqual(texts().filter(([, s]) => / [?!:;»]|« /.test(s)), []);
});
