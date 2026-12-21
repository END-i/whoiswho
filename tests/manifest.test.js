// Маніфест для кожної мови: назва під іконкою — мовою гри, а застосунок для телефону — той самий (спільний id).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LANGS } from '../src/lib/i18n.js';
import { MANIFEST_BASE, manifestFile, webManifest, manifestsPlugin } from '../src/lib/manifest.js';
import { DICTS } from './dicts.js';

test('маніфест мовою словника: назва гри, опис, мова й спільні поля', () => {
  for (const lang of LANGS) {
    const m = webManifest(DICTS[lang], lang);
    assert.equal(m.short_name, DICTS[lang]['app.title'], lang);
    assert.equal(m.name, DICTS[lang]['app.title'], lang);
    assert.equal(m.description, DICTS[lang]['app.description'], lang);
    assert.equal(m.lang, lang);
    assert.deepEqual({ ...m, name: undefined, short_name: undefined, description: undefined, lang: undefined },
      { ...MANIFEST_BASE, name: undefined, short_name: undefined, description: undefined, lang: undefined });
  }
  assert.equal(webManifest(DICTS.de, 'de').short_name, 'Wer ist wer');
});

test('назва під іконкою коротка — до 15 символів, щоб телефон не обрізав її', () => {
  for (const lang of LANGS) assert.ok(DICTS[lang]['app.title'].length <= 15, `${lang}: «${DICTS[lang]['app.title']}»`);
});

test('усі мови — той самий застосунок: id і start_url спільні', () => {
  assert.equal(MANIFEST_BASE.id, '/');
  assert.equal(MANIFEST_BASE.start_url, '/');
  assert.ok(MANIFEST_BASE.icons.some((i) => i.purpose === 'maskable'));
});

test('плагін збірки кладе manifest-<мова>.webmanifest для кожної мови', () => {
  const files = [];
  manifestsPlugin({ uk: DICTS.uk, pl: DICTS.pl }).generateBundle.call({ emitFile: (f) => files.push(f) });
  assert.deepEqual(files.map((f) => f.fileName), ['manifest-uk.webmanifest', 'manifest-pl.webmanifest']);
  assert.equal(files[0].type, 'asset');
  assert.equal(JSON.parse(files[1].source).short_name, 'Kto jest kim');
  assert.equal(manifestFile('it'), 'manifest-it.webmanifest');
});
