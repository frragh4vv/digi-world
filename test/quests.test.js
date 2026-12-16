import { test } from 'node:test';
import assert from 'node:assert/strict';
import { QUESTS, isQuestDone, questCount, questGoal, questsDone } from '../src/quests.js';

const byId = (id) => QUESTS.find(q => q.id === id);

test('ids are unique and every place exists', () => {
  assert.equal(new Set(QUESTS.map(q => q.id)).size, QUESTS.length);
  for (const q of QUESTS) assert.ok(['room', 'town', 'beach', 'all'].includes(q.place), q.id);
});

test('a counted quest needs its whole goal', () => {
  assert.equal(questsDone({}), 0);
  assert.equal(questCount(byId('cat'), { cat: 2 }), 2);
  assert.equal(isQuestDone(byId('cat'), { cat: 2 }), false);
  assert.equal(questCount(byId('cat'), { cat: 9 }), 3);
  assert.equal(isQuestDone(byId('cat'), { cat: 9 }), true);
});

test('a quest of different parts needs each of them', () => {
  const corn = byId('corn');
  assert.equal(questCount(corn, { 'corn.bhutta': 5 }), 1);
  assert.equal(isQuestDone(corn, { 'corn.bhutta': 5 }), false);
  assert.equal(isQuestDone(corn, { 'corn.bhutta': 5, 'corn.popcorn': 1 }), true);
});

test('landmarks seen do not count as quests', () => {
  assert.equal(questsDone({ 'seen.profile': 1 }), 0);
});

test('every quest can be finished', () => {
  const all = {};
  for (const q of QUESTS) {
    if (q.parts) q.parts.forEach(p => { all[`${q.id}.${p}`] = 1; });
    else all[q.id] = questGoal(q);
  }
  assert.equal(questsDone(all), QUESTS.length);
});
