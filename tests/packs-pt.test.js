// Португальські (бразильські) набори: те, що властиве саме португальській (загальне для всіх мов — packs-langs.test.js).
// З родом гравця узгоджуються прикметники й дієприкметники («obrigado/obrigada», «você está cansado/cansada»),
// «você mesmo/mesma», «sozinho», «juntos», «um ao outro» — тексти обходять їх іменниками й іншими дієсловами.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { langFiles, questionsOf } from './packs.js';

const texts = () => questionsOf('pt').flatMap((q) => [q.text, q.answer, q.tip].filter(Boolean).map((s) => [q.id, s]));

test('португальські тексти: без слів, що мають рід гравця', () => {
  const gendered = /(?<!\p{L})(obrigad[oa]s?|sozinh[oa]s?|junt[oa]s|ambos|ambas|vocês dois|vocês duas|um ao outro|uma à outra|um para o outro|você mesm[oa]|si mesm[oa]|o mais novo|a mais nova|o primeiro a|a primeira a)(?!\p{L})/iu;
  assert.deepEqual(texts().filter(([, s]) => gendered.test(s)), []);
});

test('португальські тексти: без прикметників після «você é / está / fica»', () => {
  const adjective = /(?<!\p{L})(você )?(é|está|estava|fica|ficou|ficaria|se sente|se sentiu|seria) (mais |muito |tão )?(pront|cansad|orgulhos|apaixonad|famos|nervos|ciument|tímid|sério|séria|feliz demais|bonit|lind|corajos|preocupad|animad|envergonhad|assustad|chatead|surpres)[oa]?s?(?!\p{L})/iu;
  const bad = texts().filter(([, s]) => adjective.test(s) && !/(essa pessoa|dessa pessoa|a sua cara-metade) (é|está|fica)/.test(s));
  assert.deepEqual(bad, []);
});

test('португальські «вгадай»: про кого — «essa pessoa», у парах — «sua cara-metade»', () => {
  for (const [name, pack] of Object.entries(langFiles.pt || {})) {
    const who = new RegExp(`essa pessoa|${pack.meta.pack.roleNames?.any || 'essa pessoa'}`, 'i');
    for (const q of pack.questions.filter((x) => x.type === 'guess')) assert.match(q.text, who, `${name} ${q.id}`);
  }
});

test('португальська — бразильський варіант: «você» і «celular», а не «tu» і «telemóvel»', () => {
  const european = /(?<!\p{L})(tu|telemóvel|telemóveis|autocarro|pequeno-almoço|casa de banho|frigorífico)(?!\p{L})/iu;
  assert.deepEqual(texts().filter(([, s]) => european.test(s)), []);
});
