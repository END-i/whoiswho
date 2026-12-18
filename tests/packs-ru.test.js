// Російські набори: те, що властиве саме російській (загальне для всіх мов — packs-langs.test.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ruFiles, allRuQuestions } from './packs.js';

test('російські тексти: без форм «(ла)»', () => {
  for (const q of allRuQuestions) assert.ok(!/\((ла|а|ась|ою)\)/.test(q.text + (q.tip || '')), `${q.id}: форма на кшталт «(ла)»`);
});

test('російська сімейна гра: ролі словами; про того, чия черга, коли відповідає інший, — «этот человек» (або на «ты» з form: you)', () => {
  const ru = ruFiles['family.json'];
  if (!ru) return;
  const you = /(^|[^а-яё])(ты|тебя|тебе|тобой|твой|твоя|твоё|твои|твою)([^а-яё]|$)/i;
  const person = /(этот|этого|этому|этим|этом) человек/i;
  const words = { any: person, self: person };
  for (const q of ru.questions.filter((x) => x.type === 'guess')) {
    const target = !q.about || q.about === 'answerer' ? (q.answerer || 'self') : q.about;
    if (q.form === 'you') assert.match(q.text, you, `${q.id}: form you — на «ты»`);
    else assert.match(q.text, words[target], `${q.id}: «${q.text}» не каже, про кого (${target})`);
  }
});

