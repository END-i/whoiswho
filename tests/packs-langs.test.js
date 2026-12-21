// Набори іншими мовами (src/data/packs/<мова>): ті самі питання, що й українські, лише текст інший.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validate, loadPacks } from '../src/lib/questions.js';
import { packFiles, langFiles, questionsOf } from './packs.js';

// переписані українською, ще не перекладені: доки id тут, іншою мовою — старий текст і будова
const PENDING = JSON.parse(readFileSync(new URL('../src/data/translation-pending.json', import.meta.url)));
const pendingOf = (lang) => new Set(PENDING[lang] || []);

// літери, яких у мові немає: знайшлися — щось лишилось неперекладеним
const FOREIGN = {
  ru: /[іїєґІЇЄҐ]/,
  bg: /[іїєґыэёІЇЄҐЫЭЁ]/,
  en: /[а-яёіїєґ]/i,
  es: /[а-яёіїєґ]/i,
  de: /[а-яёіїєґñ]/i,
  fr: /[а-яёіїєґñßäö]/i,
  pt: /[а-яёіїєґñßäöèùœ]/i,
  pl: /[а-яёіїєґñßäöüàèçãõ]/i,
  it: /[а-яёіїєґñßäöüçãõąęłńśźż]/i,
};

const TEXT = new Set(['text', 'answer', 'tip']);
const shape = (q) => Object.fromEntries(Object.entries(q).filter(([k]) => !TEXT.has(k)));
const LANGS = Object.keys(langFiles).filter((l) => l !== 'uk');

test('є хоча б одна мова, крім української', () => assert.ok(LANGS.includes('ru')));

for (const lang of LANGS) {
  const files = langFiles[lang];
  const PEND = pendingOf(lang);

  test(`${lang}: кожен набір має українську пару, усі набори перекладені й проходять перевірку`, () => {
    assert.deepEqual(Object.keys(files), Object.keys(packFiles), 'ті самі файли наборів');
    for (const [name, pack] of Object.entries(files)) assert.deepEqual(validate(pack), [], name);
    assert.deepEqual(loadPacks({ ...packFiles, ...files }).errors, []);
  });

  test(`${lang}: ті самі id у тому самому порядку, та сама структура; змінюються лише тексти`, () => {
    for (const [name, tr] of Object.entries(files)) {
      const uk = packFiles[name];
      assert.deepEqual(tr.questions.map((q) => q.id), uk.questions.map((q) => q.id), `${name}: id`);
      const done = (list) => list.filter((q) => !PEND.has(q.id));
      assert.deepEqual(done(tr.questions).map(shape), done(uk.questions).map(shape), `${name}: питання`);
      assert.deepEqual(done(tr.questions).map((q) => Object.keys(q).sort()), done(uk.questions).map((q) => Object.keys(q).sort()), `${name}: поля`);
      // і в тих, що чекають перекладу, — та сама категорія й тип (картка лишається в тій самій колоді)
      for (const q of tr.questions.filter((x) => PEND.has(x.id))) {
        const u = uk.questions.find((x) => x.id === q.id);
        assert.deepEqual([q.category, q.type], [u.category, u.type], q.id);
      }
      assert.deepEqual(tr.categories.map((c) => [c.id, c.emoji]), uk.categories.map((c) => [c.id, c.emoji]), `${name}: категорії`);
      const { title, description, roleNames, ...pack } = tr.meta.pack;
      const { title: t2, description: d2, roleNames: r2, ...packUk } = uk.meta.pack;
      assert.deepEqual(pack, packUk, `${name}: опис набору`);
      assert.deepEqual(Object.keys(roleNames || {}), Object.keys(r2 || {}), `${name}: ролі`);
      assert.deepEqual(tr.meta.scoringCategories, uk.meta.scoringCategories);
      assert.equal(tr.meta.rules.length, uk.meta.rules.length);
    }
  });

  test(`${lang}: немає чужих літер (нічого не забули перекласти)`, () => {
    assert.ok(FOREIGN[lang], `${lang}: опиши FOREIGN — літери, яких у мові немає`);
    const strings = Object.entries(files).flatMap(([name, p]) => [
      p.meta.title, p.meta.pack.title, p.meta.pack.description, ...Object.values(p.meta.pack.roleNames || {}), ...p.meta.rules,
      ...p.categories.flatMap((c) => [c.title, c.description]),
      ...p.questions.flatMap((q) => [q.text, q.answer, q.tip].filter(Boolean).map((s) => `${q.id}: ${s}`)),
    ].map((s) => `${name} ${s}`));
    assert.deepEqual(strings.filter((s) => FOREIGN[lang].test(s)), []);
  });

  test(`${lang}: без повторів і подвійних пробілів, питання закінчуються розділовим знаком`, () => {
    const seen = new Map();
    for (const q of questionsOf(lang)) {
      assert.ok(/[.?!…»"”“)]$/.test(q.text), `${q.id}: закінчення`);
      assert.ok(!/ {2}/.test(q.text), `${q.id}: подвійний пробіл`);
      const k = q.text.toLowerCase();
      assert.ok(!seen.has(k), `${q.id}: такий самий текст, як у ${seen.get(k)}`);
      seen.set(k, q.id);
    }
  });

  test(`${lang}: чекають перекладу лише справжні id`, () => {
    const uk = new Set(Object.values(packFiles).flatMap((p) => p.questions).map((q) => q.id));
    const tr = new Set(questionsOf(lang).map((q) => q.id));
    for (const id of PEND) assert.ok(uk.has(id) && tr.has(id), id);
  });
}

test('translation-pending.json: лише відомі мови', () => {
  for (const k of Object.keys(PENDING).filter((x) => x !== '_')) assert.ok(LANGS.includes(k), k);
});

// латинська літера посеред кириличного слова (с/c, о/o, і/i) — у тексті не видно, а голос і пошук спотикаються
test('кириличні мови: жодної латинської літери всередині кириличного слова', () => {
  const mixed = /\p{Script=Cyrillic}[a-zA-Z]|[a-zA-Z]\p{Script=Cyrillic}/u;
  for (const lang of ['uk', 'ru', 'bg'].filter((l) => langFiles[l])) {
    const bad = questionsOf(lang).flatMap((q) => [q.text, q.answer, q.tip].filter(Boolean).map((s) => [q.id, s])).filter(([, s]) => mixed.test(s));
    assert.deepEqual(bad, [], lang);
  }
});
