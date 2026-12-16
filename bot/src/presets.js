// Preset statuses. `place` tells the website where Raghav shows up:
//   room-*  somewhere in the bedroom   town-*  somewhere in town   away  not in the world
// `ask` = the bot asks one follow-up question and stores the answer as `detail`.
export const PRESETS = [
  { id: 'home',     emoji: '🏠', text: 'Chilling at home',            place: 'room' },
  { id: 'cooking',  emoji: '🍳', text: 'Cooking something',           place: 'room-kitchen' },
  { id: 'gaming',   emoji: '🎮', text: 'Gaming',                      place: 'room-gaming', ask: 'Which game? (BGMI, CR, FIFA…) or send - to skip' },
  { id: 'music',    emoji: '🎵', text: 'Lost in music',               place: 'room-music' },
  { id: 'crochet',  emoji: '🧶', text: 'Learning to crochet',         place: 'room-craft' },
  { id: 'reels',    emoji: '🎬', text: 'Making a reel',               place: 'room-craft' },
  { id: 'coding',   emoji: '💻', text: 'Building something',          place: 'room-desk' },
  { id: 'anime',    emoji: '📺', text: 'Watching anime',              place: 'room-lounge', ask: 'Which anime? or send - to skip' },
  { id: 'football', emoji: '⚽', text: 'Playing football',            place: 'town-pitch' },
  { id: 'workout',  emoji: '🏋️', text: 'Working out',                 place: 'town-park' },
  { id: 'climbing', emoji: '🧗', text: 'Climbing',                    place: 'town-park' },
  { id: 'boys',     emoji: '🛵', text: 'Roaming with the boys',       place: 'town-chai' },
  { id: 'travel',   emoji: '✈️', text: 'On a trip',                   place: 'away', ask: 'Where to? (e.g. Rajasthan)' },
  { id: 'sleeping', emoji: '😴', text: 'Asleep',                      place: 'room-bed' },
];

export const presetById = (id) => PRESETS.find(p => p.id === id) || null;

// How long a status stays up. null = until changed.
export const DURATIONS = [
  { id: '2h', label: '2 hours', ms: 2 * 3600e3 },
  { id: '6h', label: '6 hours', ms: 6 * 3600e3 },
  { id: 'today', label: 'Rest of today', ms: 'today' },
  { id: '3d', label: '3 days', ms: 3 * 86400e3 },
  { id: '7d', label: '1 week', ms: 7 * 86400e3 },
  { id: 'none', label: 'Until I change it', ms: null },
];

// Expiry timestamp (ms) for a duration id, or null for "until changed".
// "today" ends at midnight India time (UTC+5:30).
export function expiryFor(durationId, now = Date.now()) {
  const d = DURATIONS.find(x => x.id === durationId);
  if (!d || d.ms === null) return null;
  if (d.ms === 'today') {
    const IST = 5.5 * 3600e3;
    const istNow = new Date(now + IST);
    const istMidnight = Date.UTC(istNow.getUTCFullYear(), istNow.getUTCMonth(), istNow.getUTCDate() + 1);
    return istMidnight - IST;
  }
  return now + d.ms;
}

// "for 3d" / "for 5h" at the end of a custom status -> { text, until }
export function parseCustom(input, now = Date.now()) {
  const m = input.match(/\s+for\s+(\d+)\s*(h|d)\s*$/i);
  if (!m) return { text: input.trim(), until: null };
  const n = Number(m[1]);
  const ms = m[2].toLowerCase() === 'h' ? n * 3600e3 : n * 86400e3;
  return { text: input.slice(0, m.index).trim(), until: now + ms };
}

// "/note Watching: Frieren" (one "Label: text" per line) applied to the lines
// already on the sticky note. "Label: -" removes that line.
const NOTE_LINES = 6;
export function parseNote(raw, old = []) {
  let lines = [...old];
  for (const row of raw.split('\n').map(r => r.trim()).filter(Boolean)) {
    const m = /^([^:]{1,24}):\s*(.+)$/.exec(row);
    if (!m) return { error: `Write it as "Label: text", like "Watching: Frieren". I didn't get: ${row.slice(0, 60)}` };
    const title = m[1].trim(), text = m[2].trim().slice(0, 100);
    const i = lines.findIndex(l => l.title.toLowerCase() === title.toLowerCase());
    if (text === '-') lines = lines.filter((_, j) => j !== i);
    else if (i >= 0) lines[i] = { title, text };
    else lines.push({ title, text });
  }
  if (lines.length > NOTE_LINES) return { error: `The note fits ${NOTE_LINES} lines. Remove one first, like "/note ${lines[0].title}: -"` };
  return { lines };
}
