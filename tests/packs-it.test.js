// Італійські набори: те, що властиве саме італійській (загальне для всіх мов — packs-langs.test.js).
// З родом гравця узгоджуються прикметники («sei pronto/pronta») і дієприкметники з «essere»
// («sei andato/andata», «ti sei innamorato/innamorata»), а «tutti», «amici» — чоловічий рід для групи.
// Тексти обходять їх іменниками («gelosia», «timidezza»), дієсловами з «avere» і словами «persona», «gruppo».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { langFiles, questionsOf } from './packs.js';

const texts = () => questionsOf('it').flatMap((q) => [q.text, q.answer, q.tip].filter(Boolean).map((s) => [q.id, s]));

test('італійські тексти: без прикметників і дієприкметників роду гравця після «sei», «ti sei», «siete»', () => {
  const agreeing = /(?<!\p{L})(sei|eri|sarai|saresti|siete|eravate|ti sei|vi siete|ti senti|ti sentiresti) (mai |più |molto |così |davvero )?(\p{L}+(ato|ata|uto|uta|ito|ita|ati|ate|oso|osa)|pront[oa]|content[oa]|stanc[oa]|sol[oa]|fier[oa]|gelos[oa]|timid[oa]|bell[oa]|brav[oa])(?!\p{L})/iu;
  const ok = /(?<!\p{L})(sei|siete) (in |a |di |giù)/iu;
  assert.deepEqual(texts().filter(([, s]) => agreeing.test(s) && !ok.test(s)), []);
});

test('італійські тексти: без «tutti», «amici», «da solo/sola» і пар «o … o»-закінчень для гравців', () => {
  const words = /(?<!\p{L})(tutti noi|noi tutti|tutti quanti|amici|amico mio|da sol[oa]|te stess[oa]|fiero o fiera|pronto o pronta)(?!\p{L})/iu;
  assert.deepEqual(texts().filter(([, s]) => words.test(s)), []);
});

test('італійські «вгадай»: про кого — «questa persona», у парах — «la tua dolce metà»', () => {
  for (const [name, pack] of Object.entries(langFiles.it || {})) {
    const who = pack.meta.pack.roleNames?.any ? /dolce metà/i : /questa persona/i;
    for (const q of pack.questions.filter((x) => x.type === 'guess')) assert.match(q.text, who, `${name} ${q.id}`);
  }
});
