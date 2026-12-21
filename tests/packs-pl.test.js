// Польські набори: те, що властиве саме польській (загальне для всіх мов — packs-langs.test.js).
// У польській рід мають минулий час («zrobiłeś/zrobiłaś», «byliście/byłyście», «poznaliśmy/poznałyśmy»),
// умовний спосіб («chciałbyś/chciałabyś») і прикметники («jesteś gotowy/gotowa», «sam/sama»).
// Тексти обходять їх теперішнім часом, безособовими зворотами («udało ci się», «można by») й іменниками.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { langFiles, questionsOf } from './packs.js';

const texts = () => questionsOf('pl').flatMap((q) => [q.text, q.answer, q.tip].filter(Boolean).map((s) => [q.id, s]));

test('польські тексти: без минулого часу й умовного способу з родом гравця (ty, wy, my)', () => {
  const verb = /(?<!\p{L})\p{L}+(łeś|łaś|łbyś|łabyś|liście|łyście|liśmy|łyśmy|libyście|łybyście)(?!\p{L})/u;
  assert.deepEqual(texts().filter(([, s]) => verb.test(s)), []);
});

test('польські тексти: без прикметників роду гравця й «we dwoje»', () => {
  const adjective = /(?<!\p{L})(jesteś|byłbyś|bądź|czujesz się) (bardzo |najbardziej )?\p{L}+(y|a|i)(?!\p{L})/iu;
  const words = /(?<!\p{L})(sam|sama|samemu|samej|we dwoje|nas dwoje|nas dwojga|każdy z nas|każda z nas)(?!\p{L})/iu;
  assert.deepEqual(texts().filter(([, s]) => adjective.test(s) || words.test(s)), []);
});

test('польські «вгадай»: про кого — «ta osoba» в будь-якому відмінку, у парах — «druga połówka»', () => {
  for (const [name, pack] of Object.entries(langFiles.pl || {})) {
    const who = pack.meta.pack.roleNames?.any ? /połów(k|c)/i : /(ta|tej|tę|tą) osob/i;
    for (const q of pack.questions.filter((x) => x.type === 'guess')) assert.match(q.text, who, `${name} ${q.id}`);
  }
});
