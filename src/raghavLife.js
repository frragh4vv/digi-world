// What makes Raghav feel like he lives here: habits by the hour and things to say.

// He lives in India, whatever time it is for the visitor
export const raghavHour = (now = new Date()) =>
  Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Kolkata' }).format(now));

// station = index in RAGHAV_STATIONS (InteractiveAvatar.jsx)
const HABITS = [
  { from: 0, to: 2, station: 4, thought: '🎮 last match, I swear' },
  { from: 2, to: 5, station: 3, thought: '😴 fell asleep reading' },
  { from: 5, to: 8, station: 3, thought: '😴 five more minutes' },
  { from: 8, to: 11, station: 1, thought: '☕ chai first, then people' },
  { from: 11, to: 13, station: 0, thought: '⌨️ it worked yesterday…' },
  { from: 13, to: 15, station: 1, thought: "🍛 lunch o'clock" },
  { from: 15, to: 18, station: 0, thought: '⌨️ one tiny bug left' },
  { from: 18, to: 20, station: 7, thought: '🎱 warming up' },
  { from: 20, to: 22, station: 1, thought: '🍜 dinner, second round' },
  { from: 22, to: 24, station: 4, thought: '🎮 FIFA 17, one last match' },
];
export const routine = (hour = raghavHour()) => HABITS.find(h => hour >= h.from && hour < h.to);

const pick = (list) => list[Math.floor(Math.random() * list.length)];

// A thought when the player walks up to him
export function noticed({ name, smoking, tipsy }) {
  if (smoking) return '😷 you smell like a tapri';
  if (tipsy) return '🍺 okay, sit down';
  return pick([`👀 oh, hey ${name}`, '😄 need something?', '🙌 there you are', '👋 hi again']);
}

// Everything he could say right now, mostly his own words from content.json
export function smallTalk({ name, smoking, tipsy, content, note }) {
  if (smoking) return ['You smell like a tapri. Was it worth it?', 'Stick to the chai next time. Please.'];
  if (tipsy) return ['You are walking in zigzags. Sit. Drink water.', 'How many beers are left in that fridge? Wait, don\'t tell me.'];
  const hour = raghavHour();
  const time = `${hour % 12 || 12} ${hour < 12 ? 'AM' : 'PM'}`;
  const lines = [
    `It is around ${time} here in India. ${hour < 5 ? 'I should be asleep.' : hour < 11 ? 'Chai first, then we talk.' : hour < 18 ? 'I should be working.' : 'The good part of the day.'}`,
    `So, ${name}, did you find the map yet? It is above the turntable.`,
    'The cat owns this room. I just pay for it.',
    'When I need quiet, I sit on the rocks at the beach. Road on the right side of town.',
    'I go outside and hang on a bar. I call it calisthenics.',
    'My Clash of Clans base has better walls than this house.',
  ];
  const mine = [
    ...content.takes.map(t => `Hot take: ${t.text}`),
    ...content.stories.map(s => s.text),
    ...(note?.lines || []).map(l => `${l.title}: ${l.text}. That is me these days.`),
    ...content.anime.filter(a => a.status === 'peak').map(a => `If you only watch one thing, make it ${a.title}.`),
    ...content.fails.map(f => `See the wall over there? "${f.title}". Yes, that happened.`),
  ];
  // his own words come up twice as often as the standard ones
  return mine.length && Math.random() < 0.67 ? mine : lines;
}

// What he says on the rocks while the sun goes down
export const SUNSET_QUOTES = [
  'Endings can be beautiful too.',
  'The sun leaves every single day. It always comes back.',
  'Nobody ever rushes a sunset.',
  'Slow days count too.',
  'The best view in Mumbai is free.',
  'Some goodbyes are golden.',
  'Not everything needs a caption.',
  'Let it go down. It knows the way.',
  'Bad day? It ends like this too.',
  'The tide takes the footprints. Walk anyway.',
  'You do not have to figure it all out today.',
  'Same sun, new colours. Every evening.',
];
export const shuffled = (list) => list.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(p => p[1]);
