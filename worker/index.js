// Cloudflare Worker behind the website. Static files are served from dist/;
// this only handles what visitors leave behind, stored in D1 (binding DB).
//   GET  /api/guestbook  latest entries, newest first
//   POST /api/guestbook  sign it: { name, class, colors, review, code? }
//   GET  /api/trophies   who beat Raghav on Real Life, newest first
//   POST /api/trophies   { name, game: 'pool' | 'football' }
//   POST /api/player        save a new character: { name, look, progress }, returns its save code
//   POST /api/player/load   { code }, returns the character
//   POST /api/player/save   { code, name, look, progress }
// A save code is the whole login: no email, no password. Only its hash is stored.

import { questsDone } from '../src/quests.js';

const MAX_ENTRIES = 100;
const MAX_BODY = 4000;
const GAMES = ['pool', 'football'];
const LIMITS = { name: 14, class: 40, review: 100 };

// Sprite look saved with an entry (see Sprite.jsx): hex colors and style ids
const COLOR_KEYS = ['hat', 'skin', 'shirt', 'pants', 'shoes'];
const STYLE_KEYS = ['gender', 'hairStyle', 'faceStyle', 'outfitType', 'pantsType'];

const json = (data, status = 200) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

// One line of plain text: no control or invisible direction characters
const clean = value =>
  typeof value === 'string'
    ? value.replace(/[\p{Cc}​‎‏‪-‮⁦-⁩]+/gu, ' ').replace(/\s+/g, ' ').trim()
    : '';

export function parseEntry(body) {
  if (!body || typeof body !== 'object') return { error: 'Invalid entry.' };
  const entry = { name: clean(body.name), class: clean(body.class) || 'Explorer', review: clean(body.review) };
  if (!entry.name) return { error: 'Name is missing.' };
  if (!entry.review) return { error: 'Write something first.' };
  for (const [key, max] of Object.entries(LIMITS)) {
    if (entry[key].length > max) return { error: `${key} is too long (max ${max}).` };
  }
  if (/https?:|www\./i.test(`${entry.name} ${entry.review}`)) return { error: 'No links in the guestbook, please.' };

  entry.colors = parseLook(body.colors);
  return { entry };
}

// Only the known keys, only safe values
function parseLook(raw) {
  const from = raw && typeof raw === 'object' ? raw : {};
  const look = {};
  for (const k of COLOR_KEYS) if (typeof from[k] === 'string' && /^#[0-9a-f]{6}$/i.test(from[k])) look[k] = from[k];
  for (const k of STYLE_KEYS) if (typeof from[k] === 'string' && /^[\w-]{1,20}$/.test(from[k])) look[k] = from[k];
  return look;
}

// ── Saved characters ──
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O, 1/I/L: people copy these by hand
const CODE_LENGTH = 12; // about 59 bits, far too many to guess
const MAX_PROGRESS_KEYS = 100;

export function newCode() {
  let code = '';
  while (code.length < CODE_LENGTH) {
    for (const byte of crypto.getRandomValues(new Uint8Array(CODE_LENGTH))) {
      // skip the top of the range, so every character is equally likely
      if (byte < 248 && code.length < CODE_LENGTH) code += CODE_CHARS[byte % CODE_CHARS.length];
    }
  }
  return code.match(/.{4}/g).join('-');
}

// The hash to look a typed code up by, or null if it can't be one
export async function hashCode(value) {
  const code = typeof value === 'string' ? value.toUpperCase().replace(/[\s-]/g, '') : '';
  if (code.length !== CODE_LENGTH || [...code].some(c => !CODE_CHARS.includes(c))) return null;
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code));
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export function parsePlayer(body) {
  const name = clean(body?.name);
  if (!name || name.length > LIMITS.name || /https?:|www\./i.test(name)) return { error: 'Invalid name.' };
  const progress = {};
  const from = body.progress && typeof body.progress === 'object' ? Object.entries(body.progress) : [];
  for (const [key, value] of from.slice(0, MAX_PROGRESS_KEYS)) {
    if (/^[a-z][a-z0-9.-]{0,31}$/.test(key) && Number.isInteger(value) && value > 0) progress[key] = Math.min(value, 999);
  }
  return { player: { name, look: parseLook(body.look), progress } };
}

const findPlayer = async (env, code) => {
  const hash = await hashCode(code);
  return hash && env.DB.prepare('SELECT id, name, look, progress FROM players WHERE code_hash = ?').bind(hash).first();
};
const NO_PLAYER = { error: 'No character has that save code. Check it and try again.' };

async function createPlayer(request, env) {
  const { body, refused } = await readPost(request, env);
  if (refused) return refused;
  const { player, error } = parsePlayer(body);
  if (error) return json({ error }, 400);
  const code = newCode(), now = Date.now();
  const { meta } = await env.DB.prepare(
    'INSERT INTO players (code_hash, name, look, progress, quests, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).bind(await hashCode(code), player.name, JSON.stringify(player.look), JSON.stringify(player.progress), questsDone(player.progress), now, now).run();
  return json({ code, player: { id: meta.last_row_id, ...player } }, 201);
}

async function loadPlayer(request, env) {
  const { body, refused } = await readPost(request, env, env.SAVE_LIMIT);
  if (refused) return refused;
  const row = await findPlayer(env, body?.code);
  if (!row) return json(NO_PLAYER, 404);
  return json({ player: { id: row.id, name: row.name, look: JSON.parse(row.look), progress: JSON.parse(row.progress) } });
}

async function savePlayer(request, env) {
  const { body, refused } = await readPost(request, env, env.SAVE_LIMIT);
  if (refused) return refused;
  const { player, error } = parsePlayer(body);
  if (error) return json({ error }, 400);
  const row = await findPlayer(env, body.code);
  if (!row) return json(NO_PLAYER, 404);
  // Keep the higher count of each, so two devices never undo each other's quests
  const progress = JSON.parse(row.progress);
  for (const [key, value] of Object.entries(player.progress)) {
    if (key in progress || Object.keys(progress).length < MAX_PROGRESS_KEYS) progress[key] = Math.max(value, progress[key] || 0);
  }
  await env.DB.prepare('UPDATE players SET name = ?, look = ?, progress = ?, quests = ?, updated_at = ? WHERE id = ?')
    .bind(player.name, JSON.stringify(player.look), JSON.stringify(progress), questsDone(progress), Date.now(), row.id).run();
  return json({ player: { id: row.id, name: player.name, look: player.look, progress } });
}

async function listEntries(env) {
  const { results } = await env.DB.prepare(
    `SELECT g.id, g.name, g.class, g.colors, g.review, g.created_at, g.player_id AS playerId, p.quests
     FROM guestbook g LEFT JOIN players p ON p.id = g.player_id
     WHERE g.hidden = 0 ORDER BY g.id DESC LIMIT ?`
  ).bind(MAX_ENTRIES).all();
  return json({ entries: results.map(({ created_at, colors, ...r }) => ({ ...r, colors: JSON.parse(colors), createdAt: created_at })) });
}

// The posted JSON as { body }, or { refused: Response }
async function readPost(request, env, limiter = env.SIGN_LIMIT) {
  // Requiring JSON also stops other sites from posting through a visitor's browser
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) return { refused: json({ error: 'Send JSON.' }, 415) };

  const ip = request.headers.get('CF-Connecting-IP') || 'local';
  const { success } = await limiter.limit({ key: ip });
  if (!success) return { refused: json({ error: 'Too many tries at once. Wait a minute.' }, 429) };

  if (Number(request.headers.get('Content-Length')) > MAX_BODY) return { refused: json({ error: 'Entry is too big.' }, 413) };
  const raw = await request.text();
  if (raw.length > MAX_BODY) return { refused: json({ error: 'Entry is too big.' }, 413) };
  try { return { body: JSON.parse(raw) }; } catch { return { refused: json({ error: 'Invalid entry.' }, 400) }; }
}

async function listTrophies(env) {
  const { results } = await env.DB.prepare(
    'SELECT id, name, game, created_at AS createdAt FROM trophies WHERE hidden = 0 ORDER BY id DESC LIMIT ?'
  ).bind(MAX_ENTRIES).all();
  return json({ trophies: results });
}

export function parseTrophy(body) {
  const name = clean(body?.name);
  if (!name || name.length > LIMITS.name || /https?:|www\./i.test(name)) return { error: 'Invalid name.' };
  if (!GAMES.includes(body.game)) return { error: 'Invalid game.' };
  return { trophy: { name, game: body.game } };
}

async function addTrophy(request, env) {
  const { body, refused } = await readPost(request, env);
  if (refused) return refused;
  const { trophy, error } = parseTrophy(body);
  if (error) return json({ error }, 400);
  await env.DB.prepare('INSERT INTO trophies (name, game, created_at) VALUES (?, ?, ?)').bind(trophy.name, trophy.game, Date.now()).run();
  return json({ trophy }, 201);
}

const ROUTES = {
  '/api/guestbook': { GET: (_, env) => listEntries(env), POST: addEntry },
  '/api/player': { POST: createPlayer },
  '/api/player/load': { POST: loadPlayer },
  '/api/player/save': { POST: savePlayer },
  '/api/trophies': { GET: (_, env) => listTrophies(env), POST: addTrophy },
};

async function addEntry(request, env) {
  const { body, refused } = await readPost(request, env);
  if (refused) return refused;
  const { entry, error } = parseEntry(body);
  if (error) return json({ error }, 400);

  // Signed by a saved character: the note shows their side quests
  let player = null;
  if (body.code) {
    player = await findPlayer(env, body.code);
    if (!player) return json(NO_PLAYER, 404);
  }

  const createdAt = Date.now();
  const { meta } = await env.DB.prepare(
    'INSERT INTO guestbook (name, class, colors, review, created_at, player_id) VALUES (?, ?, ?, ?, ?, ?)'
  ).bind(entry.name, entry.class, JSON.stringify(entry.colors), entry.review, createdAt, player?.id ?? null).run();
  return json({ entry: {
    id: meta.last_row_id, ...entry, createdAt,
    playerId: player?.id ?? null, quests: player ? questsDone(JSON.parse(player.progress)) : null,
  } }, 201);
}

export default {
  async fetch(request, env) {
    const route = ROUTES[new URL(request.url).pathname];
    if (!route) return json({ error: 'Not found.' }, 404);
    if (!Object.hasOwn(route, request.method)) return json({ error: 'Method not allowed.' }, 405);
    try {
      return await route[request.method](request, env);
    } catch (err) {
      console.error(`${request.method} ${request.url} failed`, err);
      return json({ error: 'Something broke on our side. Try again later.' }, 500);
    }
  },
};
