import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hashCode, newCode, parsePlayer } from '../worker/index.js';
import { mergeProgress, tidyCode } from '../src/save.js';

test('save codes are readable and never repeat', () => {
  const codes = Array.from({ length: 200 }, newCode);
  for (const code of codes) assert.match(code, /^[A-HJKMNP-Z2-9]{4}(-[A-HJKMNP-Z2-9]{4}){2}$/);
  assert.equal(new Set(codes).size, codes.length);
});

test('a code works however it is typed', async () => {
  const code = newCode();
  const hash = await hashCode(code);
  assert.match(hash, /^[0-9a-f]{64}$/);
  assert.equal(await hashCode(code.toLowerCase().replaceAll('-', ' ')), hash);
  assert.equal(tidyCode(` ${code.toLowerCase().replaceAll('-', '')} `), code);
});

test('things that are not codes have no hash', async () => {
  for (const bad of ['nope', '', undefined, 42, '0000-0000-0000']) assert.equal(await hashCode(bad), null);
});

test('names are trimmed and checked', () => {
  assert.equal(parsePlayer({ name: '  Asha ' }).player.name, 'Asha');
  for (const name of [undefined, '', 'a'.repeat(15), 'http://x.co']) assert.ok(parsePlayer({ name }).error);
});

test('only known, safe values of a look are kept', () => {
  const look = (raw) => parsePlayer({ name: 'Asha', look: raw }).player.look;
  assert.deepEqual(look({ hat: '#123456', evil: '#123456' }), { hat: '#123456' });
  assert.deepEqual(look({ hat: 'red', hairStyle: '<b>' }), {});
});

test('progress is cleaned and limited', () => {
  const progress = (raw) => parsePlayer({ name: 'Asha', progress: raw }).player.progress;
  assert.deepEqual(progress({ cat: 3, hang: 5000, a: 0, b: -1, c: 1.5, d: '3', 'BAD KEY': 1 }), { cat: 3, hang: 999 });
  const many = Object.fromEntries(Array.from({ length: 150 }, (_, i) => [`k${i}`, 1]));
  assert.equal(Object.keys(progress(many)).length, 100);
});

test('merging keeps the higher count of each', () => {
  assert.deepEqual(mergeProgress({ cat: 3, lap: 1 }, { cat: 1, pool: 2 }), { cat: 3, lap: 1, pool: 2 });
});
