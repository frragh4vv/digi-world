import { test } from 'node:test';
import assert from 'node:assert/strict';
import { expiryFor, parseCustom, parseNote, PRESETS } from '../src/presets.js';

const NOW = Date.UTC(2026, 10, 7, 10, 0); // 15:30 IST

test('rest of today ends at midnight India time', () => {
  // 7 Nov 2026 24:00 IST = 7 Nov 18:30 UTC
  assert.equal(expiryFor('today', NOW), Date.UTC(2026, 10, 7, 18, 30));
});

test('fixed durations and until-changed', () => {
  assert.equal(expiryFor('2h', NOW), NOW + 2 * 3600e3);
  assert.equal(expiryFor('none', NOW), null);
});

test('custom status reads a trailing "for 3d"', () => {
  assert.deepEqual(parseCustom('Exploring forts in Jaipur for 3d', NOW), { text: 'Exploring forts in Jaipur', until: NOW + 3 * 86400e3 });
  assert.deepEqual(parseCustom('just vibing', NOW), { text: 'just vibing', until: null });
});

test('callback data fits Telegram 64-byte limit', () => {
  for (const p of PRESETS) assert.ok(Buffer.byteLength(`p:${p.id}`) <= 64);
});

test('sticky note lines are added, replaced and removed', () => {
  const one = parseNote('Watching: Frieren\nAnnoyed by: CSS').lines;
  assert.deepEqual(one, [{ title: 'Watching', text: 'Frieren' }, { title: 'Annoyed by', text: 'CSS' }]);
  assert.deepEqual(parseNote('watching: One Piece', one).lines[0], { title: 'watching', text: 'One Piece' });
  assert.deepEqual(parseNote('Annoyed by: -', one).lines, [one[0]]);
  assert.deepEqual(parseNote('Nothing: -', one).lines, one);
  assert.ok(parseNote('no label').error);
  assert.ok(parseNote('a: 1\nb: 1\nc: 1\nd: 1\ne: 1', one).error);
});
