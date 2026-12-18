// Англійські набори: те, що властиве саме англійській (загальне для всіх мов — packs-langs.test.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { langFiles, questionsOf } from './packs.js';
import { DICTS } from './dicts.js';

const en = langFiles.en || {};
const texts = () => questionsOf('en').flatMap((q) => [q.text, q.answer, q.tip].filter(Boolean).map((s) => [q.id, s]));

test('англійські тексти: без he/she/him/her/his — гра не знає роду гравця', () => {
  const gendered = /\b(he|she|him|her|his|hers|himself|herself)\b/i;
  assert.deepEqual(texts().filter(([, s]) => gendered.test(s)), []);
});

test('англійська — американський правопис, однаково всюди', () => {
  const british = /\b(colour|favourite|neighbour|honour|centre|metre|litre|theatre|moustache|organise|realise|apologise|grey|mum)s?\b/i;
  const dict = Object.entries(DICTS.en || {}).flatMap(([k, v]) => (Array.isArray(v) ? v : [v]).map((s) => [k, s]));
  assert.deepEqual([...texts(), ...dict].filter(([, s]) => british.test(s)), []);
});

test('англійські «вгадай»: про кого — словами («this person», у парах — «your partner») або на «you» з form: you', () => {
  for (const [name, pack] of Object.entries(en)) {
    const role = pack.meta.pack.roleNames?.any;
    const person = new RegExp(`this person|${role || 'this person'}`, 'i');
    for (const q of pack.questions.filter((x) => x.type === 'guess')) {
      if (q.form === 'you') assert.match(q.text, /\byou(r)?\b/i, `${name} ${q.id}: form you`);
      else assert.match(q.text, person, `${name} ${q.id}: «${q.text}» не каже, про кого`);
    }
  }
});
