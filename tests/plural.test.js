import { test } from 'node:test';
import assert from 'node:assert/strict';
import { plural } from '../src/lib/plural.js';

test('plural: 1 гравець, 2–4 гравці, 5+ гравців; 11–14 — завжди «гравців»; 21, 22, 101', () => {
  const f = (n) => `${n} ${plural(n, ['гравець', 'гравці', 'гравців'])}`;
  assert.deepEqual([0, 1, 2, 4, 5, 8, 11, 12, 14, 21, 22, 25, 101, 111, -2].map(f),
    ['0 гравців', '1 гравець', '2 гравці', '4 гравці', '5 гравців', '8 гравців', '11 гравців', '12 гравців', '14 гравців', '21 гравець', '22 гравці', '25 гравців', '101 гравець', '111 гравців', '-2 гравці']);
});

test('plural: польська — 21, 31, 101 уже «багато», 22–24 — «кілька», 12–14 — «багато»', () => {
  const f = (n) => `${n} ${plural(n, ['punkt', 'punkty', 'punktów'], 'pl')}`;
  assert.deepEqual([0, 1, 2, 4, 5, 11, 12, 14, 21, 22, 25, 31, 101, 112, -1].map(f),
    ['0 punktów', '1 punkt', '2 punkty', '4 punkty', '5 punktów', '11 punktów', '12 punktów', '14 punktów', '21 punktów', '22 punkty', '25 punktów', '31 punktów', '101 punktów', '112 punktów', '-1 punkt']);
});

test('plural: дві форми (англійська, іспанська, болгарська) — лише 1 однина, решта множина', () => {
  const f = (n) => `${n} ${plural(n, ['player', 'players'])}`;
  assert.deepEqual([0, 1, 2, 5, 11, 21, 101, -1].map(f),
    ['0 players', '1 player', '2 players', '5 players', '11 players', '21 players', '101 players', '-1 player']);
});
