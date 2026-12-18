// Іспанські набори: те, що властиве саме іспанській (загальне для всіх мов — packs-langs.test.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { langFiles, questionsOf } from './packs.js';
import { DICTS } from './dicts.js';

const texts = () => [
  ...questionsOf('es').flatMap((q) => [q.text, q.answer, q.tip].filter(Boolean).map((s) => [q.id, s])),
  ...Object.entries(DICTS.es || {}).flatMap(([k, v]) => (Array.isArray(v) ? v : [v]).map((s) => [k, s])),
];

test('іспанські тексти: прикметники не узгоджуються з гравцем («¿estás listo?», «te sientes orgullosa») — гра не знає роду', () => {
  const adj = /(?<!\p{L})(estás|eres|estabas|fuiste|te sientes|te sentiste|sientes|te pones|te quedas)\s+(muy\s+|más\s+|tan\s+)?(list|orgullos|cansad|enamorad|nervios|content|celos|tímid|dormid|famos|preocupad|enfadad|aburrid|emocionad|sol|valient)[oa]s?(?!\p{L})/iu;
  assert.deepEqual(texts().filter(([, s]) => adj.test(s)), []);
});

test('іспанська — без «vosotros»: її розуміють і в Іспанії, і в Латинській Америці', () => {
  // межі слів — з \p{L}: \b не вважає «ñ» літерою, і «sueños» давало «os»
  const vosotros = /(?<!\p{L})(?!(?:diec|veint)iséis)(vosotros|vosotras|os|\p{L}+áis|\p{L}+éis|escuchad|dad|ayudad|jugad|señalad|mirad|decid|acordadlo)(?!\p{L})/iu;
  assert.deepEqual(texts().filter(([, s]) => vosotros.test(s)), []);
});

test('іспанські «вгадай»: про кого — «esta persona», у парах — «tu pareja»', () => {
  for (const [name, pack] of Object.entries(langFiles.es || {})) {
    const person = new RegExp(`esta persona|${pack.meta.pack.roleNames?.any || 'esta persona'}`, 'i');
    for (const q of pack.questions.filter((x) => x.type === 'guess')) assert.match(q.text, person, `${name} ${q.id}`);
  }
});
