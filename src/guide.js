// Raghav as a tour guide who explains everything, asked or not (gyaan mode).
// `id` is a spot id from mapConfig.js (or 'cat'). A stop is done once that thing
// has been used, which the save keeps as `seen.<id>`.

export const STOPS = [
  { id: 'cat', skip: "Not a cat person? Okay. Do not tell her, she takes it personally.", map: 'room', goal: 'Pet the cat', point: '🐈 this one', gyaan: [
    'See, a cat chooses you. You walk up, press the button, and act like you do not care.',
    'A slow blink means trust. I read one article, so I am basically a vet.',
    'Cats sleep sixteen hours a day. I aim for that, I reach five.',
  ] },
  { id: 'takes', skip: "Skipping the hot takes? That is the coldest take of all.", map: 'room', goal: 'Pull a hot take out of the jar', point: '🌶️ take one', gyaan: [
    'This jar is full of opinions nobody asked for. My core skill.',
    'Technically a hot take is only hot if you say it with full confidence. Facts are optional.',
    'Pull one out and argue with it. That is how the jar works. I have explained jars now.',
  ] },
  { id: 'travel', skip: "No map? Fair. I never look at it either, that is why I get lost.", map: 'room', goal: 'Look at the map on the wall', point: '🗺️ up here', gyaan: [
    'This is a map. It shows where things are. You are welcome.',
    'Every pin is a trip. Zoom out and you will see how much I have not seen.',
    'The hollow pins are places I still want to see. Hollow, like my wallet.',
  ] },
  { id: 'kitchen', skip: "Not hungry? More for me. I was going to eat it anyway.", map: 'room', goal: 'Cook something in the kitchen', point: '🍳 hungry?', gyaan: [
    'Popcorn pops because the water inside turns to steam. Nobody asked, I know.',
    'Food gives you energy. In the game too, but I meant in general.',
    'Chai is also cooking. I will not be taking questions on this.',
  ] },
  { id: 'anime', skip: "Okay, okay, no anime. I will save my Hunter x Hunter speech for later.", map: 'room', goal: 'Open the manga shelf', point: '📚 my thesis', gyaan: [
    'Okay so, Hunter x Hunter. Do you have forty minutes?',
    'Get three trivia questions right in a row and I will treat you as an equal.',
    'Subbed, not dubbed. I am not going to explain why. Okay, I will explain why.',
  ] },
  { id: 'pool', skip: "Scared of the pool table? Smart. I would have won anyway.", map: 'room', goal: 'Play me at pool', point: '🎱 you break', gyaan: [
    'Pool is ninety percent geometry. The other ten is blaming the table.',
    'Aim at where the ball should go. Groundbreaking, I know.',
    'Chalk the cue. I do not know why either, but everyone does it, so it must matter.',
  ] },
  { id: 'town-chai', skip: "No chai?! Fine. I will pretend I did not hear that.", map: 'town', goal: 'Order something at the tapri', point: '☕ order here', gyaan: [
    'Cutting chai means half a glass. Half the chai, full confidence.',
    'Buy one extra and bring it to me. That is a side quest, and also good manners.',
    'A tapri is a small tea stall. Small stall, big decisions. Most of my plans start here.',
  ] },
  { id: 'bouldering', skip: "Skipping the climb? Your fingers thank you.", map: 'town', goal: 'Climb the boulder', point: '🧗 up you go', gyaan: [
    'Climbing is all in the feet. Everyone says this right before falling.',
    'V4 is a grade. It goes higher, but let us not talk about that.',
    'Chalk keeps your hands dry. It also gets everywhere. Everywhere.',
  ] },
  { id: 'tacticboard', skip: "It is okay, do not worry. I will not nutmeg you. This time.", map: 'town', goal: 'Challenge me to a 1v1', point: '⚽ 1v1?', gyaan: [
    'Football is about space. I have never found any, but it is about space.',
    'Three goals against me is a quest. I will explain the offside rule while you score.',
    'Messi was not tall, and look at him. I am not tall either. The rest is still loading.',
  ] },
  { id: 'trekking', skip: "Oh, enough yap already? Fair. We can save the story for later.", map: 'town', goal: 'Sit down at the campfire', point: '🔥 sit, sit', gyaan: [
    'Three rules of trekking: carry water, wear good shoes, do not follow me.',
    'Fire needs heat, fuel and oxygen. And someone who will not stop telling stories.',
    'Carry more water than you think. Then carry a bit more. Then a bit more.',
  ] },
  { id: 'beach-corn', skip: "No bhutta? Okay. Corn is patient, corn will wait.", map: 'beach', goal: 'Visit the bhutta stall', gyaan: [
    'Bhutta: coals, nimbu, masala. Boiled corn is a separate conversation.',
    'The corn stall is on the right. I would walk you there, but the sunset needs supervision.',
    'Kacchi kairi is raw mango. Sour enough to close one eye. Try it, it is a quest.',
  ] },
  { id: 'beach-boat', skip: "Right, the ship is closed anyway. You saved us both the heartbreak.", map: 'beach', goal: 'Try to board the ship', gyaan: [
    'Let me explain economics. No money, no ship.',
    'It sails everywhere. Tokyo, Barcelona. We are at step one, which is standing near it.',
    'Dubai, Tokyo, Barcelona. All on the list, right after "money".',
  ] },
  { id: 'beach-rocks', skip: "No sitting? That is okay. The sun sets without us too. It always does.", map: 'beach', goal: 'Sit with me on the rocks', gyaan: [
    'Come, sit. I will be quiet. That is a lie.',
    'The sun is not going down. We are turning. Think about that.',
    'Sunsets look orange because the light goes through more air. You are welcome. Again.',
  ] },
  { id: 'bulletin', skip: "Not signing? It is fine. I will just look at the empty page. It is fine.", map: 'room', goal: 'Sign the guestbook', last: true, point: '📖 sign here', gyaan: [
    'Signing also saves your character and gives you a code for your other devices. Two birds, one book.',
    'Write something nice. Or something true.',
    'Signing a guestbook is an old internet tradition. Like loading bars, and waiting.',
  ] },
];

// What he says on the way to another place
const WAY = {
  room: { skip: 'Not going home yet? Okay. The room is not going anywhere.', goal: 'Go back to the room', point: '🚪 home', gyaan: ['Home is through the house door. The thing is called a door.'] },
  town: { skip: 'Staying in? Respect. Outside is overrated anyway.', goal: 'Go to B-Town', point: '🚪 this way', gyaan: ['Let us step outside. Fresh air has oxygen in it. Science.', 'Doors work both ways. Very few people think about this.'] },
  beach: { skip: 'No beach? Okay. The sunset will be there tomorrow. It always is.', goal: 'Take the road to the beach', point: '🌅 this way', gyaan: ['The beach is down the road, on the right. Right matlab woh wala right.', 'It is always sunset there. I could explain why, but it is because I said so.'] },
};

// The first stop left on map `here`, then on the other maps, and the guestbook last
// `guide` is { skipped, visited, fresh }: a fresh tour (started again) only counts
// what was visited on it, not everything the player had already seen.
const passed = (s, progress, { skipped = [], visited = [], fresh } = {}) =>
  skipped.includes(s.id) || visited.includes(s.id) || (!fresh && Boolean(progress[`seen.${s.id}`]));
export const nextStop = (progress, guide, here) => {
  const left = STOPS.filter(s => !passed(s, progress, guide));
  return left.find(s => s.map === here && !s.last) 
    || (here === 'town' && left.find(s => s.map === 'beach')) // close by, before walking back
    || left[0] || null;
};
// Skipping on the way to another map skips all of that map, or the goal would stay the same
export const skipStop = (stop, here) =>
  (stop.map === here ? [stop.id] : STOPS.filter(s => s.map === stop.map).map(s => s.id));
export const stopsDone = (progress, guide) => STOPS.filter(s => passed(s, progress, guide)).length;

// The next place to stand on the way to `stop` from map `here`: the spot itself,
// or the door towards it (the room and the beach both open onto the town).
// { key, col, row, goal, point, gyaan }
export function leadTo(stop, here, maps, cat) {
  if (stop.map === here) {
    const at = stop.id === 'cat' ? cat : maps[here].spots.find(s => s.id === stop.id);
    return { ...stop, key: `${stop.id}@${at.col},${at.row}`, col: at.col, row: at.row };
  }
  const doors = maps[here].warps.filter(w => !w.quiet);
  const door = doors.find(w => w.to === stop.map) || doors.find(w => w.to === 'town');
  return { ...WAY[door.to], key: `door:${door.to}`, col: door.col, row: door.row };
}

// A free square next to a spot for him to stand on, so he doesn't block it.
// `isSolid(col, row)`, `from` is where he comes from.
export function standBy({ col, row }, isSolid, from) {
  const c = Math.floor(col + 0.5), r = Math.floor(row + 0.5);
  const far = (t) => Math.hypot(t.col - from.col, t.row - from.row);
  return [[1, 0], [-1, 0], [0, 1], [1, 1], [-1, 1], [0, -1], [1, -1], [-1, -1]]
    .map(([dc, dr]) => ({ col: c + dc, row: r + dr }))
    .filter(t => !isSolid(t.col, t.row) && Math.hypot(t.col - col, t.row - row) >= 0.75)
    .sort((a, b) => far(a) - far(b))[0] || null;
}

// What he says about a finished quest, on the done screen (src/quests.js ids)
export const VERDICTS = {
  cat: 'The cat has approved you. It took me two years.',
  'chai-run': 'You delivered chai without spilling. Physics calls that skill.',
  trivia: 'Three in a row. Fine. You may speak about anime in this room.',
  pool: 'I let you win. That is my official statement.',
  takes: 'Five opinions heard, zero asked for. That is how I live.',
  card: 'A magician never explains. I will explain it later.',
  world: 'You looked abroad. That is step one. I am also on step one.',
  sign: 'Your name is in the book now. Technically, you are history.',
  goals: 'Three goals. The keeper was also me, so do not get excited.',
  lap: 'One full lap. The trick is turning before the wall.',
  climb: 'V4! It took me months. I am very happy for you. Very.',
  hang: 'You held a bar three times. That is an entire workout plan.',
  camp: 'You listened to the whole story. Nobody has ever done that.',
  grave: 'Thank you. He would have posted a story about this.',
  sunset: 'Five quotes and you stayed. You are a patient person.',
  'bhutta-run': 'For me? Okay. You have understood the whole game.',
  kairi: 'One eye closed, zero regrets. That is the correct technique.',
  ship: 'Denied boarding. Welcome to the club, we have chai.',
  corn: 'Coals and popcorn. You now have a degree in corn.',
  panda: 'All three pandas. I had explained exactly where they were. In my head.',
  konami: 'An old code for old people. Respect.',
  boiled: 'You bought boiled corn. It counts as a quest. I am not proud.',
  main: 'All five landmarks. You have officially seen my personality.',
};

// The visitor's choice: { on, skipped, visited, fresh } in this browser, or null before they chose
const KEY = 'raghav_rpg_guide';
export function readGuide() {
  try {
    const g = JSON.parse(localStorage.getItem(KEY));
    const list = (v) => (Array.isArray(v) ? v : []);
    return g ? { on: Boolean(g.on), skipped: list(g.skipped), visited: list(g.visited), fresh: Boolean(g.fresh) } : null;
  } catch { return null; }
}
export function writeGuide(guide) {
  try { localStorage.setItem(KEY, JSON.stringify(guide)); } catch { /* storage blocked: lasts this session */ }
}
