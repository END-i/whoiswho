import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createShell, backAction } from '../src/lib/shell.js';

test('createShell: на сайті моста немає; у застосунку — екран і «Поділитися» йдуть до оболонки', async () => {
  assert.equal(createShell({}), null);
  assert.equal(createShell(undefined), null);
  const sent = [];
  const shell = createShell({ ReactNativeWebView: { postMessage: (m) => sent.push(JSON.parse(m)) } });
  const lock = await shell.nav.wakeLock.request('screen');
  await lock.release();
  assert.deepEqual(sent.splice(0), [{ type: 'awake', on: true }, { type: 'awake', on: false }]);
  // картинка більша за один шматок (8192) доходить без втрат
  const bytes = Uint8Array.from({ length: 20000 }, (_, i) => i % 256);
  assert.equal(shell.nav.canShare(), true);
  await shell.nav.share({ files: [new File([bytes], 'whoiswho.png')] });
  assert.equal(sent[0].type, 'share');
  assert.equal(sent[0].name, 'whoiswho.png');
  assert.deepEqual(new Uint8Array(Buffer.from(sent[0].data, 'base64')), bytes);
});

test('confirm: кожне питання отримує свою відповідь від оболонки', async () => {
  const sent = [];
  const win = { ReactNativeWebView: { postMessage: (m) => sent.push(JSON.parse(m)) } };
  const { confirm } = createShell(win);
  const a = confirm('Перше?', { yes: 'Так', no: 'Скасувати' }), b = confirm('Друге?', { yes: 'Так', no: 'Скасувати' });
  assert.deepEqual(sent[0], { type: 'confirm', id: 1, text: 'Перше?', yes: 'Так', no: 'Скасувати' });
  win.__answer(2, false); win.__answer(1, true); win.__answer(9, true); // невідомий номер — нічого
  assert.deepEqual([await a, await b], [true, false]);
});

test('backAction: куди веде «Назад» на кожному екрані', () => {
  assert.equal(backAction({ screen: 'categories', sheet: true }), 'sheet');
  assert.equal(backAction({ screen: 'grid' }), 'categories');
  assert.equal(backAction({ screen: 'grid', card: true }), 'stay');
  for (const screen of ['history', 'install', 'about', 'rules']) assert.equal(backAction({ screen }), 'screen');
  assert.equal(backAction({ screen: 'setup', inGame: true }), 'game');
  for (const screen of ['setup', 'categories', 'summary']) assert.equal(backAction({ screen }), null);
});
