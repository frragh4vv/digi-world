import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STOPS, VERDICTS, leadTo, nextStop, skipStop, standBy, stopsDone } from '../src/guide.js';
import { MAPS, isMapTileSolid } from '../src/mapConfig.js';
import { QUESTS } from '../src/quests.js';

const CAT = { col: 16, row: 5 };

test('every stop leads somewhere from every map, with room for Raghav beside it', () => {
  for (const stop of STOPS) for (const here of Object.keys(MAPS)) {
    const lead = leadTo(stop, here, MAPS, CAT);
    assert.ok(lead.goal && lead.gyaan.length, `${stop.id} from ${here}`);
    if (here === 'beach') continue; // he stays on his rocks there
    assert.ok(lead.point, `${stop.id} from ${here}`);
    const at = standBy(lead, (c, r) => isMapTileSolid(here, c, r), { col: 7, row: 6 });
    assert.ok(at && !isMapTileSolid(here, at.col, at.row), `${stop.id} from ${here}`);
  }
});

test('the tour covers the map you are on first and ends at the guestbook', () => {
  const progress = {};
  assert.equal(nextStop(progress, [], 'town').id, 'town-chai');
  const order = [];
  let here = 'room', stop;
  while ((stop = nextStop(progress, [], here))) { here = stop.map; order.push(stop.id); progress[`seen.${stop.id}`] = 1; }
  assert.deepEqual(order, STOPS.map(s => s.id));
  assert.equal(stopsDone(progress, []), STOPS.length);
});

test('from town the beach comes before going back to the room', () => {
  assert.equal(nextStop({}, STOPS.filter(s => s.map === 'town').map(s => s.id), 'town').map, 'beach');
});

test('skipping a walk to another map skips that map', () => {
  const town = STOPS.find(s => s.id === 'town-chai');
  assert.deepEqual(skipStop(town, 'town'), ['town-chai']);
  assert.equal(nextStop({}, [...STOPS.filter(s => s.map === 'room' && !s.last).map(s => s.id), ...skipStop(town, 'room')], 'room').map, 'beach');
});

test('Raghav has something to say about every quest', () => {
  for (const q of [...QUESTS, { id: 'main' }]) assert.ok(VERDICTS[q.id], q.id);
});
