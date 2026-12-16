// Side quests. Progress is a flat { key: count } object: the quest id, or
// `id.part` for quests made of different things. Also used by worker/index.js
// to count how many a saved player has done, so keep this file free of imports.

export const QUESTS = [
  { id: 'cat', icon: '🐈', place: 'room', title: 'Pspspsps', text: 'Pet the cat three times. It moves around.', goal: 3 },
  { id: 'chai-run', icon: '🫖', place: 'room', title: 'Chai Delivery', text: 'Buy a chai for Raghav at the tapri and carry it home to him.' },
  { id: 'trivia', icon: '🕹️', place: 'room', title: 'Manga Lore Master', text: 'Get three manga questions right in a row.' },
  { id: 'pool', icon: '🎱', place: 'room', title: 'Corner Pocket', text: 'Beat Raghav at 8-ball. Casual counts.' },
  { id: 'takes', icon: '🌶️', place: 'room', title: 'Spicy Listener', text: 'Pull five hot takes out of the jar.', goal: 5 },
  { id: 'card', icon: '🃏', place: 'room', title: 'Is This Your Card?', text: 'Let Raghav finish his card trick.' },
  { id: 'world', icon: '🔒', place: 'room', title: 'Region Locked', text: 'Try to look abroad on the map on the wall.' },
  { id: 'sign', icon: '✍️', place: 'room', title: 'I Was Here', text: 'Sign the guestbook.' },
  { id: 'goals', icon: '⚽', place: 'town', title: 'Did a Messi', text: 'Score three goals against Raghav.', goal: 3 },
  { id: 'lap', icon: '🏍️', place: 'town', title: 'Full Throttle', text: 'Finish one lap on the red motorcycle.' },
  { id: 'climb', icon: '🧗', place: 'town', title: 'Send the V4', text: 'Climb the boulder to the top. Same grade as his best.' },
  { id: 'hang', icon: '🏋️', place: 'town', title: 'Professional Hanger', text: 'Hang on the bar three times. Call it calisthenics.', goal: 3 },
  { id: 'camp', icon: '🔥', place: 'town', title: 'Campfire Story', text: 'Listen to the whole story at Camp Corner.' },
  { id: 'grave', icon: '🪦', place: 'town', title: 'Press F', text: 'Pay your respects to @frraghavv.' },
  { id: 'sunset', icon: '🌅', place: 'beach', title: 'Endings Can Be Beautiful', text: 'Sit with Raghav on the rocks and hear him out, five times.', goal: 5 },
  { id: 'bhutta-run', icon: '🌽', place: 'beach', title: 'One for Him Too', text: 'Buy Raghav a bhutta and take it to the rocks.' },
  { id: 'kairi', icon: '🥭', place: 'beach', title: 'One Eye Closed', text: 'Eat a kacchi kairi. Keep a straight face.' },
  { id: 'ship', icon: '🛳️', place: 'beach', title: 'Videsh Can Wait', text: 'Try to board the ship to abroad.' },
  { id: 'corn', icon: '🍿', place: 'all', title: 'Corn Royalty', text: 'Have corn both ways: off the coals at the beach, and popped in the kitchen.', parts: ['bhutta', 'popcorn'] },
  { id: 'panda', icon: '🐼', place: 'all', title: 'Panda Rematch', text: 'Three little pandas are hiding, one in each place.', parts: ['room', 'town', 'beach'] },
  { id: 'konami', icon: '🤫', place: 'all', title: 'Old Cheat Code', text: 'You typed a cheat code in the year 2026.', secret: true },
  { id: 'boiled', icon: '🫕', place: 'beach', title: 'Minus One Respect', text: 'You bought the boiled corn.', secret: true },
];

export const questGoal = (q) => (q.parts ? q.parts.length : q.goal || 1);
export const questCount = (q, progress) => (q.parts
  ? q.parts.filter(p => progress[`${q.id}.${p}`]).length
  : Math.min(progress[q.id] || 0, questGoal(q)));
export const isQuestDone = (q, progress) => questCount(q, progress) >= questGoal(q);
export const questsDone = (progress) => QUESTS.filter(q => isQuestDone(q, progress)).length;
