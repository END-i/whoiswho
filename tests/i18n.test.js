import { test } from 'node:test';
import assert from 'node:assert/strict';
import { translate, paramsOf, cleanLang, startLang, LANGS, LANG_NAMES, LOCALES } from '../src/lib/i18n.js';
import { TYPES, ROLES } from '../src/lib/questions.js';
import { TEMPLATES } from '../src/lib/templates.js';
import { DICTS } from './dicts.js';
import { langFiles } from './packs.js';

const { uk } = DICTS;
// множина: українська, російська й польська — три форми (1, 2–4, 5+), решта — дві (1, інше)
const FORMS = { uk: 3, ru: 3, pl: 3 };

test('словники: однакові ключі, однакові параметри, множина — три чи дві форми, порожніх немає', () => {
  for (const [lang, d] of Object.entries(DICTS)) {
    assert.deepEqual(Object.keys(d).sort(), Object.keys(uk).sort(), `${lang}: ключі як в uk`);
    for (const [k, v] of Object.entries(d)) {
      if (Array.isArray(v)) {
        assert.equal(v.length, FORMS[lang] || 2, `${lang} ${k}: форми множини`);
        assert.equal(Array.isArray(uk[k]), true, `${k}: множина в обох мовах`);
      } else assert.equal(typeof v, 'string', `${lang} ${k}`);
      assert.ok((Array.isArray(v) ? v : [v]).every((x) => x.trim()), `${lang} ${k}: порожньо`);
      assert.deepEqual(paramsOf(v), paramsOf(uk[k]), `${lang} ${k}: параметри як в uk`);
    }
  }
});

test('словники: є переклад для кожної ролі, типу картки, шаблону й групи шаблонів', () => {
  for (const d of Object.values(DICTS)) {
    for (const r of ROLES) assert.ok(d[`role.${r}`], `role.${r}`);
    for (const ty of TYPES) assert.ok(d[`type.${ty}`], `type.${ty}`);
    for (const tpl of TEMPLATES) assert.ok(d[`tpl.${tpl.id}`], `tpl.${tpl.id}`);
    for (const kind of new Set(TEMPLATES.map((x) => x.kind))) assert.ok(d[`photo.group.${kind}`], kind);
  }
});

test('translate: параметри, множина за n, невідомий параметр лишається, немає ключа — сам ключ', () => {
  const d = { hi: 'Привіт, {name}!', cards: ['{n} картка', '{n} картки', '{n} карток'], raw: 'a {x} b' };
  assert.equal(translate(d, 'hi', { name: 'Оля' }), 'Привіт, Оля!');
  assert.deepEqual([1, 3, 5, 11, 21].map((n) => translate(d, 'cards', { n })), ['1 картка', '3 картки', '5 карток', '11 карток', '21 картка']);
  assert.equal(translate(d, 'cards'), '{n} карток', 'без n — форма як для нуля, параметр не підставлено');
  assert.equal(translate({ pts: ['{n} punkt', '{n} punkty', '{n} punktów'] }, 'pts', { n: 21 }, 'pl'), '21 punktów', 'мова гри передається в множину');
  assert.equal(translate(d, 'raw'), 'a {x} b');
  assert.equal(translate(d, 'nope'), 'nope');
  assert.deepEqual(paramsOf('{a} і {b}, знову {a}'), ['{a}', '{b}']);
  assert.deepEqual(paramsOf(['{n} x', '{n} y', 'z']), ['{n}']);
});

test('cleanLang: лише відомі мови, інакше українська; у кожної мови є назва', () => {
  assert.equal(cleanLang('ru'), 'ru');
  for (const bad of [undefined, 'ja', '', null]) assert.equal(cleanLang(bad), 'uk');
  for (const l of LANGS) assert.ok(LANG_NAMES[l] && LOCALES[l]?.startsWith(`${l}-`), l);
});

// Власник 23.11: гра не знає роду гравця й не відмінює імена — тексти мають читатися з будь-яким ім'ям.
test('словники й правила наборів: без роду й відмінків для імені гравця', async () => {
  const packRules = (lang) => Object.values(langFiles[lang] || {}).flatMap((p) => p.meta.rules);
  const RULES = {
    uk: { prep: /(для|про|від|до|у|в|з|біля|Прогноз|Прибрати) \{(name|who)\}/, pron: /(^|[^а-яіїєґ'])(його|її|йому|їй|нього|неї)([^а-яіїєґ']|$)/i, past: /(^|[^а-яіїєґ'])(Вгадав|Вгадала|Відповів|Відповіла)([^а-яіїєґ']|$)/ }, // \b не бачить кирилиці
    ru: { prep: /(для|о|от|до|у|с|Прогноз|Убрать) \{(name|who)\}/, pron: /(^|[^а-яё])(его|её|ее|ему|ей)([^а-яё]|$)/i, past: /(^|[^а-яё])(Угадал|Угадала|Ответил|Ответила)([^а-яё]|$)/ },
    // в англійській імена не відмінюються й дієслова роду не мають — лишаються займенники
    en: { prep: null, past: null, pron: /\b(he|she|him|her|his|hers)\b/i },
    // в іспанській імена теж не відмінюються, минулий час роду не має; межі слів — \p{L}, бо \b не знає «é», «ñ»
    es: { prep: null, past: null, pron: /(?<!\p{L})(él|ella)(?!\p{L})/iu },
    // німецька: імена не відмінюємо (без родового «Annas»), минулий час роду не має — лишаються займенники
    de: { prep: null, past: null, pron: /(?<!\p{L})(er|ihn|ihm|sein|seine|seinen|seinem|seiner)(?!\p{L})/iu },
    // французька: імена не відмінюються; рід мають займенники, а прикметники й дієприкметники — у GENDERED
    fr: { prep: null, past: null, pron: /(?<!\p{L})(il|elle|lui)(?!\p{L})/iu },
    // португальська (Бразилія): імена не відмінюються, минулий час роду не має; рід мають займенники, прикметники — у GENDERED
    pt: { prep: null, past: null, pron: /(?<!\p{L})(ele|ela|dele|dela|nele|nela)(?!\p{L})/iu },
    // польська: ім'я після прийменника треба відмінювати, тож прийменників перед {name} немає; минулий час і займенники мають рід
    pl: { prep: /(dla|od|do|u|z|o|za|przez|przy|na) \{(name|who)\}/i, past: /(?<!\p{L})\p{L}+(łeś|łaś)(?!\p{L})|\{(name|who)\} \p{L}+ła?(?!\p{L})/u, pron: /(?<!\p{L})(on|ona|jego|jej|niego|niej|mu|go)(?!\p{L})/iu },
    // італійська: імена не відмінюються; рід мають займенники, прикметники й дієприкметники з «essere» — у GENDERED
    it: { prep: null, past: null, pron: /(?<!\p{L})(lui|lei|gli|suo|sua)(?!\p{L})/iu },
    // болгарська без відмінків, але минулий час і займенники мають рід
    bg: { prep: null, past: /(?<!\p{L})(позна|отговори|направи)(л|ла)(?!\p{L})/iu, pron: /(?<!\p{L})(той|тя|него|нея|му|ѝ|негов|нейн)(?!\p{L})/iu },
  };
  for (const [lang, d] of Object.entries(DICTS)) {
    assert.ok(RULES[lang] && GENDERED[lang], `${lang}: опиши, як у цій мові виглядає рід і відмінок (RULES, GENDERED)`);
    const texts = [...Object.entries(d).flatMap(([k, v]) => (Array.isArray(v) ? v : [v]).map((x) => [k, x])), ...packRules(lang).map((x) => ['rules', x])];
    for (const [k, v] of texts) {
      if (RULES[lang].prep) assert.doesNotMatch(v, RULES[lang].prep, `${lang} ${k}: ім'я після прийменника треба відмінювати`);
      if (RULES[lang].past) assert.doesNotMatch(v, RULES[lang].past, `${lang} ${k}: дієслово в минулому часі має рід`);
      if (/\{(name|who)\}/.test(v)) assert.doesNotMatch(v, RULES[lang].pron, `${lang} ${k}: займенник має рід`);
      assert.doesNotMatch(v, GENDERED[lang], `${lang} ${k}: слово має рід гравця`);
    }
  }
});

// «сам вибираєш», «вийшов з гри», «чи влучив», «справжнього тебе» — гравець може бути ким завгодно
const GENDERED = {
  uk: /(^|[^а-яіїєґ'ʼ])(сам|вийшов з|вийшла з|влучив|влучила|справжнього|справжню|сусід|сусідка)([^а-яіїєґ'ʼ]|$)/i,
  ru: /(^|[^а-яё])(сам|вышел из|вышла из|настоящий|настоящая|сосед|соседка)([^а-яё]|$)/i,
  en: /\b(he|she|him|her|his|hers|himself|herself)\b/i,
  de: /(?<!\p{L})(Spielerin|der Spieler|die Spielerin|Gewinnerin|Partnerin|der Partner)(?!\p{L})/iu,
  fr: /(?<!\p{L})(prêt|prête|seul|seule|content|contente|fier|fière|heureux|heureuse|amoureux|amoureuse|le joueur|la joueuse|gagnant|gagnante)(?!\p{L})/iu,
  pt: /(?<!\p{L})(obrigad[oa]|sozinh[oa]|pront[oa]|cansad[oa]|orgulhos[oa]|junt[oa]s|apaixonad[oa]|vencedora?|o jogador|a jogadora|o participante|a participante)(?!\p{L})/iu,
  pl: /(?<!\p{L})(\p{L}+łeś|\p{L}+łaś|\p{L}+łbyś|\p{L}+łabyś|gotowy|gotowa|sam|sama|dumny|dumna|zmęczony|zmęczona|szczęśliwy|szczęśliwa|gracz|graczka|zwycięzca|zwyciężczyni)(?!\p{L})/iu,
  it: /(?<!\p{L})(pront[oa]|stanc[oa]|content[oa]|orgoglios[oa]|fier[oa]|innamorat[oa]|da sol[oa]|sei stat[oa]|il giocatore|la giocatrice|vincitore|vincitrice|tutti)(?!\p{L})/iu,
  bg: /(?<!\p{L})(сам|сама|готов|готова|излезе от играта като|съсед|съседка|истинския теб|истинската теб)(?!\p{L})/iu,
  es: /(?<!\p{L})(orgullos[oa]s?|cansad[oa]s?|nosotr[oa]s|ganadora?|el jugador|la jugadora)(?!\p{L})/iu,
};
// в описах наборів і категорій про інших гравців — «інша людина», «хтось інший», а не «він», «інший гравець», «друг»
// (у словнику «він» буває про речі: «шаблон … і він зникне», тому тут, а не в GENDERED)
const PLAYER = {
  uk: /(^|[^а-яіїєґ'ʼ])(він|іншого|гравець|гравця|друга|другу)([^а-яіїєґ'ʼ]|$)/i,
  ru: /(^|[^а-яё])(он|игрок|игрока|о друге|о другом,)([^а-яё]|$)/i,
  en: /\b(he|she|him|his|player|friend)\b/i,
  de: /(?<!\p{L})(er|sie|ihn|ihm|Spieler|Spielerin|Freund|Freundin)(?!\p{L})/iu,
  fr: /(?<!\p{L})(il|elle|lui|joueur|joueuse|ami|amie)(?!\p{L})/iu,
  pt: /(?<!\p{L})(ele|ela|dele|dela|jogador|jogadora|amigo|amiga)(?!\p{L})/iu,
  pl: /(?<!\p{L})(on|ona|jego|jej|gracz|gracza|graczka|przyjaciel|przyjaciółka)(?!\p{L})/iu,
  it: /(?<!\p{L})(lui|lei|giocatore|giocatrice|amico|amica|amici)(?!\p{L})/iu,
  bg: /(?<!\p{L})(той|тя|него|нея|играч|играча|приятел|приятелка)(?!\p{L})/iu,
  es: /(?<!\p{L})(él|ella|jugador|jugadora|amigo|amiga)(?!\p{L})/iu,
};

test('описи наборів і категорій: без роду гравця', async () => {
  for (const lang of Object.keys(DICTS)) {
    assert.ok(PLAYER[lang], `${lang}: опиши PLAYER`);
    for (const [p, d] of Object.entries(langFiles[lang])) {
      const texts = [['pack', d.meta.pack.description], ...d.meta.rules.map((r) => ['rules', r]), ...d.categories.map((c) => [c.id, c.description])];
      assert.ok(texts.length > 2 && texts.every(([, v]) => typeof v === 'string' && v), `${lang} ${p}: є тексти`);
      for (const [k, v] of texts) {
        assert.doesNotMatch(v, GENDERED[lang], `${lang} ${p} ${k}: «${v}» — рід гравця`);
        assert.doesNotMatch(v, PLAYER[lang], `${lang} ${p} ${k}: «${v}» — «інша людина» замість «гравця»`);
      }
    }
  }
});

test('startLang: хто вже грав — мова з налаштувань, мова телефону не важить', () => {
  assert.equal(startLang({ settings: { lang: 'es' } }, ['bg-BG']), 'es');
  // старе збереження без мови — українська, а не раптом мова телефону
  assert.equal(startLang({ players: [] }, ['en-US']), 'uk');
  assert.equal(startLang({ settings: { lang: 'ja' } }, ['en']), 'uk');
});

test('startLang: перший запуск — перша знайома мова телефону, без регіону й регістру', () => {
  assert.equal(startLang(null, ['en-GB', 'uk']), 'en');
  assert.equal(startLang(null, ['ja-JP', 'zh', 'BG-bg']), 'bg');
  assert.equal(startLang(null, ['es_MX']), 'es');
  assert.equal(startLang(null, ['pt-BR']), 'pt');
  assert.equal(startLang(null, ['pl-PL']), 'pl');
  assert.equal(startLang(null, ['it-IT']), 'it');
  assert.equal(startLang(null, ['pt-PT']), 'pt'); // європейська португальська теж зрозуміє бразильську
  assert.equal(startLang(null, ['es-419']), 'es');
  assert.equal(startLang(null, ['ru']), 'ru');
  assert.equal(startLang(null, ['ja', 'zh']), 'uk', 'жодної знайомої — українська');
  assert.equal(startLang(null, []), 'uk');
  assert.equal(startLang(null), 'uk');
  assert.equal(startLang(null, [undefined]), 'uk');
});
