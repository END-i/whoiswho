import { test } from 'node:test';
import assert from 'node:assert/strict';
import { answerScript, ASK_BACK, cameraDir, parseMessage, routeUrl, splitQuestion } from '../src/bridge.ts';
import { buildNumber } from '../version.ts';

test('parseMessage: лише відомі повідомлення; ім\'я файлу — без шляхів', () => {
  assert.deepEqual(parseMessage('{"type":"awake","on":true}'), { type: 'awake', on: true });
  assert.deepEqual(parseMessage('{"type":"back","handled":false}'), { type: 'back', handled: false });
  assert.deepEqual(parseMessage('{"type":"share","name":"a.png","data":"iVB"}'), { type: 'share', name: 'a.png', data: 'iVB' });
  const ask = { type: 'confirm', id: 1, text: 'Завершити гру?', yes: 'Так', no: 'Скасувати' };
  assert.deepEqual(parseMessage(JSON.stringify(ask)), ask);
  for (const bad of ['', 'null', '{"type":"confirm","id":"1);x(","text":"","yes":"","no":""}', '{"type":"confirm","id":1,"text":"x"}', '{"type":"awake"}', '{"type":"share","name":"../a.png","data":"x"}', '{"type":"share","name":"a.png"}', '{"type":"x"}']) assert.equal(parseMessage(bad), null, bad);
});

test('ASK_BACK: питає гру; немає __back — не оброблено', () => {
  const ask = (win: object) => { let out = ''; new Function('window', ASK_BACK)({ ...win, ReactNativeWebView: { postMessage: (m: string) => { out = m; } } }); return parseMessage(out); };
  assert.deepEqual(ask({}), { type: 'back', handled: false });
  assert.deepEqual(ask({ __back: () => true }), { type: 'back', handled: true });
});

test('answerScript: відповідь доходить до гри; гра ще не завантажилась — без помилки', () => {
  const got: unknown[] = [];
  new Function('window', answerScript(3, true))({ __answer: (...a: unknown[]) => got.push(a) });
  new Function('window', answerScript(4, false))({});
  assert.deepEqual(got, [[3, true]]);
});

test('splitQuestion: питання — у заголовок, пояснення — нижче', () => {
  assert.deepEqual(splitQuestion('Завершити гру? Вона збережеться в історії.'), ['Завершити гру?', 'Вона збережеться в історії.']);
  assert.deepEqual(splitQuestion('«Хто? Я» — прибрати з гри? Бали лишаться.'), ['«Хто? Я» — прибрати з гри?', 'Бали лишаться.']);
  assert.deepEqual(splitQuestion('Усе?'), ['Усе?', undefined]);
});

test('cameraDir: тека знімків саме цього застосунку; незнайомий шлях — null', () => {
  assert.equal(cameraDir('file:///data/user/10/com.x.y/cache/'), 'file:///storage/emulated/10/Android/data/com.x.y/files/');
  assert.equal(cameraDir('file:///var/mobile/Containers/Data/cache/'), null);
});

test('routeUrl: гра лишається, https — у браузер, решта — ні', () => {
  const dir = 'file:///android_asset/www/';
  assert.equal(routeUrl(`${dir}index.html`, dir), 'stay');
  assert.equal(routeUrl('https://github.com/END-i/whoiswho', dir), 'browser');
  assert.equal(routeUrl('file:///data/secret', dir), 'block');
  assert.equal(routeUrl('intent://x', dir), 'block');
});

test('buildNumber: росте з версією', () => {
  assert.equal(buildNumber('1.12.1'), 11201);
  assert.ok(buildNumber('2.0.0') > buildNumber('1.99.99'));
  assert.throws(() => buildNumber('1.100.0'));
});
