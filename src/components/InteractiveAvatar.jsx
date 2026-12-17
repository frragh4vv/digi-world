import React, { useEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import Sprite from './Sprite';
import PixelProp from './PixelProp';
import Pool from './Pool';
import Album from './Album';
import AnimeShelf from './AnimeShelf';
import GameOver from './GameOver';
import TravelMap from './TravelMap';
import NowNote from './NowNote';
import QuestLog from './QuestLog';
import GoTo from './GoTo';
import TitleScreen from './TitleScreen';
import SaveCode from './SaveCode';
import QuestDone from './QuestDone';
import Intro from './Intro';
import GuideCard from './GuideCard';
import { QUESTS, questGoal, questsDone } from '../quests';
import { nextStop, skipStop, stopsDone, leadTo, standBy, readGuide, writeGuide } from '../guide';
import { getAudioCtx, setMusicOn, setMusicTrack, readSound, writeSound } from '../music';
import { pandaUrl } from '../panda';
import { mergeProgress } from '../save';
import Trophies, { TROPHIES_URL } from './Trophies';
import { routine, smallTalk, noticed, SUNSET_QUOTES, shuffled } from '../raghavLife';
import { useContent, storiesAt, getContent, ALBUMS, albumEntries } from '../content';
import { SOCCER_DIFFICULTY, SOCCER_LEVELS, chase, kick } from '../soccer';
import { goLandscape, useWrongWayUp } from './RotateGate';
import { useGameState } from './GameStateContext';
import { useLiveStatus, useIsNight, timeAgo } from './useLiveStatus';
import { 
  MAP_COLS, 
  MAP_ROWS, 
  isBlocked,
  FEET,
  isRoomTileSolid,
  setStraightWalls,
  isMapTileSolid,
  getFurnitureDialogue,
  MAPS,
  setActiveMap,
  getWarpAt,
  getZoneAt
} from '../mapConfig';
import GridOverlay, { GRID_ALLOWED } from './GridOverlay';

// ── Raghav NPC "mini-AI" ────────────────────────────────────────────────────
// Walkable standing tiles next to each activity, the way Raghav should face once
// there, and what he "thinks"/does. He wanders between these, acting out his life.
const RAGHAV_STATIONS = [
  // He only ships code sitting down: `seat` is where he ends up, on the chair
  { col: 10, row: 8,  dir: 'up',    thought: '⌨️ shipping code…', seat: { col: 9.85, row: 7.55 } },
  { col: 10, row: 5,  dir: 'up',    thought: '🍳 cooking street eats' },
  { col: 6,  row: 5,  dir: 'up',    thought: '🎵 vibing to vinyl' },
  { col: 13, row: 5,  dir: 'up',    thought: '📚 re-reading HxH' },
  { col: 16, row: 12, dir: 'up',    thought: '🎮 one more FIFA match' },
  { col: 4,  row: 10, dir: 'up',    thought: '📷 sorting old photos' },
  { col: 3,  row: 11, dir: 'down',  thought: '🧶 crochet attempt #2' },
  { col: 12, row: 11, dir: 'left',  thought: '🎱 lining up the 8-ball' },
  { col: 4,  row: 5,  dir: 'up',    thought: '🗺️ where to next?' },
  { col: 16, row: 4,  dir: 'up',    thought: '🖼️ that one still hurts' },
  { col: 7,  row: 9,  dir: 'down',  thought: '🌶️ one more for the jar' },
];

const PLACE_STATION = {
  'room-desk': 0, 'room-kitchen': 1, 'room-music': 2, 'room-lounge': 3,
  'room-gaming': 4, 'room-craft': 5, 'room-bed': 3, // no bed any more: he naps on the beanbag
};

// Where Raghav adds his own photos and stories. Not part of the live site.
const MyStuff = import.meta.env.DEV ? React.lazy(() => import('./MyStuff')) : null;

// The campfire story Raghav tells at the camp in town, one line per A press
const CAMP_STORY = [
  "🔥 [Raghav]: Oh, you found the camp! Sit down, I'll tell you a trek story.",
  '🏔️ [Raghav]: The hardest one was Harishchandragad.',
  "📖 [Raghav]: The rest is in my trek log. A to open it, B if you'd rather keep exploring.",
];
// His own campfire stories replace the standard ones; the first and last line stay
const campLines = () => {
  const own = storiesAt('trekking').map(s => `🔥 [Raghav]: ${s}`);
  return own.length ? [CAMP_STORY[0], ...own, CAMP_STORY[CAMP_STORY.length - 1]] : CAMP_STORY;
};
const CAMP_SEAT = { col: 16, row: 12, dir: 'up' }; // where Raghav sits by the fire
const TOWN_DOOR = { col: 3, row: 6 };              // he walks out of the house

// Which way to face to look from `from` toward `to`
const faceToward = (from, to) => {
  const dc = to.col - from.col, dr = to.row - from.row;
  return Math.abs(dc) > Math.abs(dr) ? (dc > 0 ? 'right' : 'left') : (dr > 0 ? 'down' : 'up');
};

// Breadth-first path over walkable tiles. Returns the list of step cells from
// just-after-start through goal, or null if unreachable.
function findPath(start, goal, isSolid = isRoomTileSolid) {
  const k = (c, r) => `${c},${r}`;
  if (isSolid(goal.col, goal.row) || isSolid(start.col, start.row)) return null;
  const came = new Map([[k(start.col, start.row), null]]);
  const queue = [start];
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let found = false;
  while (queue.length) {
    const cur = queue.shift();
    if (cur.col === goal.col && cur.row === goal.row) { found = true; break; }
    for (const [dc, dr] of dirs) {
      const nc = cur.col + dc, nr = cur.row + dr;
      if (nc < 0 || nr < 0 || nc >= MAP_COLS || nr >= MAP_ROWS) continue;
      if (isSolid(nc, nr)) continue;
      const key = k(nc, nr);
      if (came.has(key)) continue;
      came.set(key, cur);
      queue.push({ col: nc, row: nr });
    }
  }
  if (!found) return null;
  const path = [];
  let cur = goal;
  while (cur) { path.unshift(cur); cur = came.get(k(cur.col, cur.row)); }
  path.shift(); // drop the start cell
  return path;
}

// Walking route for the player on any map: breadth-first over half-cells, then
// shortcuts wherever a straight line is free. If the target itself is taken
// (furniture) it ends at the nearest point the player can actually reach.
function findRoute(mapId, from, to) {
  const COLS = MAP_COLS * 2, ROWS = MAP_ROWS * 2;
  const at = (i) => ({ col: (i % COLS + 0.5) / 2, row: (Math.floor(i / COLS) + 0.5) / 2 });
  const dist = (a, b) => Math.hypot(a.col - b.col, a.row - b.row);
  const clear = (a, b) => {
    const n = Math.ceil(dist(a, b) / 0.1);
    for (let s = 1; s <= n; s++) {
      if (isBlocked(mapId, a.col + (b.col - a.col) * s / n, a.row + (b.row - a.row) * s / n, 0.04)) return false;
    }
    return true;
  };
  const came = new Int16Array(COLS * ROWS).fill(-2);
  const queue = [];
  // Start from the half-cells around the player that can be stepped to
  for (let i = 0; i < came.length; i++) if (dist(at(i), from) < 0.75 && clear(from, at(i))) { came[i] = -1; queue.push(i); }
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q], c = i % COLS;
    for (const [ok, j] of [[c < COLS - 1, i + 1], [c > 0, i - 1], [true, i + COLS], [true, i - COLS]]) {
      if (ok && j >= 0 && j < came.length && came[j] === -2 && clear(at(i), at(j))) { came[j] = i; queue.push(j); }
    }
  }
  if (!queue.length) return [];
  let end = queue[0];
  for (const i of queue) if (dist(at(i), to) < dist(at(end), to)) end = i;
  const points = [];
  for (let i = end; i >= 0; i = came[i]) points.unshift(at(i));
  if (clear(points[points.length - 1], to)) points.push(to);
  const route = [];
  let here = from;
  while (points.length) {
    let k = points.length - 1;
    while (k > 0 && !clear(here, points[k])) k--;
    here = points[k];
    route.push(here);
    points.splice(0, k + 1);
  }
  return route;
}

// ── Shared menu data (used by both the rendered UI and the D-pad navigator) ──
const FOCUS_RING = {
  outline: '3px solid #ffd166',
  outlineOffset: '2px',
  boxShadow: '0 0 12px rgba(255, 209, 102, 0.65)',
};

// What the tapri in B-Town serves. `say` is what you hear while you have it.
const TAPRI_MENU = [
  { id: 'cutting-chai', emoji: '☕', title: 'Cutting Chai', desc: 'Half a glass, full power. Ginger, no questions.', effect: '+50 Energy & 15s speed',
    energy: 50, speed: 15, say: '☕ One cutting, boss! "Five more minutes." That was an hour ago.' },
  { id: 'bun-maska', emoji: '🥯', title: 'Bun Maska', desc: 'More butter than bun. Dip it in the chai.', effect: '+35 Energy',
    energy: 35, say: '🥯 Butter everywhere. "The Goa trip is confirmed." It is not confirmed.' },
  { id: 'chai-raghav', emoji: '🫖', title: 'Chai for Raghav', desc: 'To go. No sipping on the way.', effect: 'Carry it to him',
    energy: 0, carry: 'chai', say: '🫖 One chai, parcel. Find Raghav at home, or on the rocks at the beach, before it gets cold.' },
  { id: 'sutta', emoji: '🚬', title: 'Sutta', desc: 'Everyone says it is the last one. Smoking kills.', effect: 'Nothing good', energy: 0 },
];
const FRIDGE_MENU = [
  { id: 'beer', emoji: '🍺', title: 'Cold Beer', desc: 'One is fine. Count them.', effect: '+10 Energy', energy: 10 },
  { id: 'cheese', emoji: '🧀', title: 'Cheese', desc: 'A proper block. No one will notice.', effect: '+20 Energy',
    energy: 20, say: '🧀 You bite straight into the block. No regrets.' },
  { id: 'leftovers', emoji: '🥡', title: 'Mystery Leftovers', desc: "Labelled 'DO NOT EAT'.", effect: '+5 Energy', energy: 5 },
];
const STALL_MENU = [
  { id: 'bhutta', emoji: '🌽', title: 'Bhutta on Coal', desc: 'Lime, salt, mirchi. The only right way.', effect: '+30 Energy',
    energy: 30, badge: 'Corn Lover', quest: 'corn.bhutta', say: '🌽 Smoky, sour, spicy. I have loved corn since I was a kid, and this is why.' },
  { id: 'kairi', emoji: '🥭', title: 'Kacchi Kairi', desc: 'Raw mango, cut like a flower, salt and mirchi on top.', effect: '+20 Energy & one eye closed',
    energy: 20, quest: 'kairi', say: '🥭 So sour that one eye closes on its own. You want another one.' },
  { id: 'boiled-corn', emoji: '🫕', title: 'Boiled Corn', desc: 'He sells it. We do not talk about it.', effect: '+5 Energy, -1 respect',
    energy: 5, quest: 'boiled', say: '🫕 [Raghav]: Boiled? There are coals RIGHT THERE.' },
  { id: 'bhutta-raghav', emoji: '🎁', title: 'Bhutta for Raghav', desc: 'He is on the rocks. Extra masala.', effect: 'Take it to him',
    energy: 0, carry: 'bhutta', say: '🎁 One bhutta, wrapped in its own leaf. The rocks are right there. Do not eat it.' },
];
const LEFTOVERS = [
  "🥪 Half a sandwich labelled 'RAGHAV'S, DO NOT'. You ate it.",
  '🧃 One suspicious mango juice box, expiry date smudged. Delicious.',
  '🍮 A hidden caramel pudding behind the vegetables. Crime pays.',
];
const CARDS = ['7 of hearts', 'queen of spades', 'ace of diamonds', '4 of clubs', 'jack of hearts', '10 of spades'];

const KITCHEN_MENU = [
  { id: 'popcorn', quest: 'corn.popcorn', type: 'dbt-popcorn', title: 'DBT Popcorn', desc: 'Warm, airy kernels puffed with tandoori butter!', effect: '+25 Stamina' },
  { id: 'shwarma', type: 'shwarma', title: 'Lebanese Shwarma', desc: 'Spicy wraps full of garlic-mustard goodness!', effect: '+25 Stamina' },
  { id: 'chaap', type: 'chaap', title: 'Soya Chaap Skewer', desc: 'Flame-grilled spicy protein pieces!', effect: '+25 Stamina' },
  { id: 'garlic-bread', type: 'garlic-bread', title: 'Garlic Bread', desc: 'Warm, toasted golden garlic butter slices!', effect: '+25 Stamina' },
  { id: 'thumbs-up', type: 'thumbs-up', title: 'Thumbs Up Bottle', desc: 'Cold glass bottle cola with fizzy tingle!', effect: '+25 Stamina' },
  { id: 'coffee', type: 'coffee', title: 'Hot Coffee Mug', desc: 'Espresso shot. Grants 15s CAFFEINE SPEED surge!', effect: '+25 Stamina & Speedup' }
];

const FOOD_PLACES = {
  kitchen: { title: '🍳 CYBER BISTRO KITCHEN', menu: KITCHEN_MENU, verb: 'PREPARE', wait: 'SIZZLING IN ACTION...',
    intro: 'Select a classic retro street treat to cook and consume instantly! Restores energy and unlocks boosts.' },
  tapri: { title: '☕ THE TAPRI', menu: TAPRI_MENU, verb: 'ORDER', wait: 'ONE MINUTE, BOSS...',
    intro: 'Bhaiya, ek cutting! Order something and listen to the boys.' },
  'beach-stall': { title: '🌽 BHUTTA & KAIRI', menu: STALL_MENU, verb: 'BUY', wait: 'ON THE COALS...',
    intro: 'Bhaiya, thoda aur masala. Best eaten with your feet in the sand.' },
  'fridge-raid': { title: '🧊 THE FRIDGE', menu: FRIDGE_MENU, verb: 'TAKE', wait: 'NOBODY SAW ANYTHING...',
    intro: 'Quietly. Raghav counts these.' },
};

// Character-creation option rows (Option A: Layered Procedural Customizer)
export const HAIR_STYLES = [
  { id: 'spiky', label: '⚡ Spiky' },
  { id: 'afro', label: '☁️ Afro' },
  { id: 'messy', label: '🌊 Curtains' },
  { id: 'cap', label: '🧢 Cap/Beanie' },
  { id: 'long', label: '✨ Long' }
];

export const OUTFIT_TYPES = [
  { id: 'hoodie', label: '🧥 Hoodie' },
  { id: 'tshirt', label: '👕 Graphic Tee' },
  { id: 'jersey', label: '⚽ Sport Jersey' },
  { id: 'jacket', label: '🕶️ Cyber Jacket' }
];

export const PANTS_TYPES = [
  { id: 'jeans', label: '👖 Denim Jeans' },
  { id: 'cargo', label: '🪖 Cargo Pants' },
  { id: 'trackpants', label: '🏃 Joggers' },
  { id: 'shorts', label: '🩳 Shorts' }
];

export const FACE_STYLES = [
  { id: 'classic', label: '😊 Classic' },
  { id: 'glasses', label: '👓 Specs' },
  { id: 'visor', label: '🕶️ Visor' },
  { id: 'cute', label: '🌸 Blush' }
];

// Curated high-contrast aesthetic colors (4-5 distinct tones)
export const SKIN_COLORS = ['#ffd8b8', '#e8a87c', '#a56336', '#5c3826'];
export const HAIR_COLORS = ['#181820', '#f4c542', '#7c3f1d', '#00f0ff', '#ff4d8d'];
export const SHIRT_COLORS = ['#e63946', '#06d6a0', '#2a6fdb', '#22223b', '#fca311'];
export const PANTS_COLORS = ['#2b4162', '#6c584c', '#1a1a24', '#dcd6cd', '#4f5d2f'];


// D-pad row map: 
// 0: hairStyle (5) · 1: outfitType (4) · 2: pantsType (4) · 3: faceStyle (4) · 4: skin (4) 
// · 5: hairCol (5) · 6: shirtCol (5) · 7: pantsCol (5) · 8: START
const CREATION_ROW_SIZES = [5, 4, 4, 4, 4, 5, 5, 5, 1];
const CREATION_START_ROW = 8;

// 🔧 DEV-ONLY TILE NUMBERS ───────────────────────────────────────────────────

// Touch-first device (phone/tablet): prompts name the on-screen A button, not E
const IS_TOUCH = typeof window !== 'undefined' && window.matchMedia?.('(hover: none) and (pointer: coarse)').matches;

// How close (in cells) the player must be before something reacts
const SPOT_RANGE = 0.45;
const RAGHAV_RANGE = 0.7;
// Soccer pitch: a few two-pixel grass tufts on a 48x48 tile
const PITCH_TUFTS = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" shape-rendering="crispEdges">' +
  '<path fill="#57b35a" d="M6 8h1v2h-1zM8 7h1v3h-1zM31 19h1v2h-1zM33 18h1v3h-1zM17 38h1v2h-1zM19 37h1v3h-1z"/>' +
  '<path fill="#2f7c39" d="M22 11h2v1h-2zM41 33h2v1h-2zM8 27h2v1h-2zM36 5h2v1h-2z"/></svg>'
)}")`;

const GLOW_RANGE = 2; // rings light up from here

// Characters move by writing to the DOM directly. Going through React state would
// re-render the whole game on every step, which phones can't keep up with.
// The element covers the map, so percentages of itself are percentages of the map.
const actorStyle = (col, row) => ({
  transform: `translate3d(${(col / MAP_COLS) * 100}%, ${(row / MAP_ROWS) * 100}%, 0)`,
  zIndex: Math.floor(row * 10) + 5,
});
const moveActor = (el, col, row) => { if (el) Object.assign(el.style, actorStyle(col, row)); };

// Raghav's walking, in fixed 33 ms steps. Steps missed on a slow frame are made up
// on the next one: a plain setInterval starves on a busy phone and he stands still.
// Returns a function that stops it.
const STEP_MS = 33;
const everyStep = (step) => {
  let last = performance.now(), owed = 0, stopped = false;
  let frameId;
  const loop = () => {
    frameId = requestAnimationFrame(loop);
    const now = performance.now();
    owed = Math.min(owed + now - last, 500); // after a long pause: no leap across the room
    last = now;
    for (; owed >= STEP_MS && !stopped; owed -= STEP_MS) step();
  };
  frameId = requestAnimationFrame(loop);
  return () => { stopped = true; cancelAnimationFrame(frameId); };
};

// Climbing QTE holds. Touch screens have no Space key, so skip it there and
// label holds with the on-screen D-pad / A button the player actually taps.
const QTE_KEYS = IS_TOUCH ? ['w', 'a', 's', 'd', 'e'] : ['w', 'a', 's', 'd', 'e', 'space'];
const QTE_TOUCH_LABELS = { w: '▲', a: '◀', s: '▼', d: '▶', e: 'A' };
const qteLabel = (k) => (IS_TOUCH ? QTE_TOUCH_LABELS[k] : k.toUpperCase());

// Web Audio Synth Sound Engine
let globalAudioEnabled = false;
let lastThump = 0;

// One soft synth note (pool table clicks and pots)
const playNote = (freq, seconds) => {
  if (!globalAudioEnabled) return;
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.16, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  } catch { /* audio unavailable */ }
};

const playSound = (type, force = false) => {
  if (!globalAudioEnabled && !force) return;
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    
    if (type === 'thump') {
      if (ctx.currentTime - lastThump < 0.35 && ctx.currentTime >= lastThump) return; // walking against a wall asks every frame
      lastThump = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(100, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(30, ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.12);
    } else if (type === 'chime') {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      osc1.type = 'square';
      osc2.type = 'square';
      osc1.frequency.setValueAtTime(523.25, ctx.currentTime); 
      osc1.frequency.setValueAtTime(659.25, ctx.currentTime + 0.08); 
      osc2.frequency.setValueAtTime(783.99, ctx.currentTime + 0.16); 
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);
      osc1.start();
      osc2.start(ctx.currentTime + 0.08);
      osc1.stop(ctx.currentTime + 0.35);
      osc2.stop(ctx.currentTime + 0.35);
    } else if (type === 'gulp') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(150, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.15);
      osc.frequency.setValueAtTime(150, ctx.currentTime + 0.18);
      osc.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.33);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } else if (type === 'stadium') {
      const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51, 1567.98];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.06);
        gain.gain.setValueAtTime(0.08, ctx.currentTime + idx * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.06 + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.06);
        osc.stop(ctx.currentTime + idx * 0.06 + 0.35);
      });
    } else if (type === 'konami') {
      const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.07);
        gain.gain.setValueAtTime(0.06, ctx.currentTime + idx * 0.07);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.07 + 0.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.07);
        osc.stop(ctx.currentTime + idx * 0.07 + 0.2);
      });
    } else if (type === 'meow') {
      // Two quick rising sine chirps — close enough to a pixel cat
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(620, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(900, ctx.currentTime + 0.09);
      osc.frequency.exponentialRampToValueAtTime(540, ctx.currentTime + 0.22);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.28);
    } else if (type === 'step') {
      const bufferSize = ctx.sampleRate * 0.04;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1000;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.025, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start();
      noise.stop(ctx.currentTime + 0.04);
    }
  } catch (e) {
    // blocked
  }
};

// Glowing rings on a map's activity spots, shown only when the player is close
const at = (col, row) => ({ left: `${((col + 0.5) / MAP_COLS) * 100}%`, top: `${((row + 0.5) / MAP_ROWS) * 100}%` });

// A small fan of playing cards (decor kind 'cards')
const CardsDecor = () => (
  <svg viewBox="0 0 24 18" width="100%" height="100%" shapeRendering="crispEdges" aria-hidden="true">
    <g transform="rotate(-18 12 16)"><rect x="6" y="3" width="8" height="12" fill="#fff" stroke="#000" /><rect x="8" y="5" width="2" height="2" fill="#e63946" /></g>
    <g><rect x="8" y="2" width="8" height="12" fill="#fff" stroke="#000" /><rect x="10" y="4" width="2" height="2" fill="#111" /></g>
    <g transform="rotate(18 12 16)"><rect x="10" y="3" width="8" height="12" fill="#fff" stroke="#000" /><rect x="14" y="11" width="2" height="2" fill="#e63946" /></g>
  </svg>
);

// A grave with a camera on the stone and a note pinned below (decor kind 'grave')
const GraveDecor = () => (
  <svg viewBox="0 0 28 30" width="100%" height="100%" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="#3b2415" d="M3 24h22v1h1v3h-1v1H3v-1H2v-3h1z" /><path fill="#7a4e2d" d="M4 24h20v1h1v2h-1v1H4v-1H3v-2h1z" /><path fill="#95643c" d="M6 25h5v1H6zM15 26h6v1h-6z" />
    <path fill="#26242e" d="M9 1h10v1h2v1h1v1h1v21H5V4h1V3h1V2h2z" /><path fill="#9a9ba8" d="M9 2h10v1h2v1h1v20H6V4h1V3h2z" /><path fill="#c2c3cd" d="M9 2h10v1H9zM7 3h2v1H7zM6 4h1v19H6z" /><path fill="#777885" d="M21 4h1v20h-1z" />
    <path fill="#d62f7f" d="M10 5h8v1h1v7h-1v1h-8v-1H9V6h1z" /><path fill="#f5a03c" d="M9 10h2v2h2v2h-3v-1H9z" /><path fill="#fff" d="M12 7h4v1h1v4h-1v1h-4v-1h-1V8h1z" /><path fill="#d62f7f" d="M12 8h4v4h-4z" /><path fill="#fff" d="M13 9h2v2h-2zM17 6h1v1h-1z" />
    <path fill="#8a7a50" d="M8 16h12v7H8z" /><path fill="#fff6d8" d="M8 15h12v7H8z" /><path fill="#6b5a3a" d="M10 17h8v1h-8zM10 19h6v1h-6z" /><path fill="#e63946" d="M13 14h2v2h-2z" />
    <path fill="#3f7a35" d="M24 22h1v4h-1zM3 23h1v3H3z" /><path fill="#ff8fb3" d="M23 20h3v2h-3z" /><path fill="#ffd166" d="M2 21h3v2H2z" />
  </svg>
);

const MapLayers = React.memo(function MapLayers({ map, nearId, closeSpots }) {
  return (<>
    {(map.decor || []).map((d, i) => (
      <div key={`decor-${i}`} className={`map-decor decor-${d.kind}`} style={at(d.col, d.row)} aria-hidden="true">
        {d.kind === 'cards' && <CardsDecor />}
        {d.kind === 'grave' && <GraveDecor />}
      </div>
    ))}
    {map.spots.map(s => (
      <div
        key={`spot-${s.id}`}
        className={`activity-marker${closeSpots.includes(s.id) ? ' close' : ''}${nearId === s.id ? ' active' : ''}`}
        style={at(s.col, s.row)}
        aria-hidden="true"
      />
    ))}
  </>);
});

export default function InteractiveAvatar() {
  const {
    playerName, setPlayerName,
    playerClass, setPlayerClass,
    playerStats, setPlayerStats,
    playerColors, setPlayerColors,
    energyLevel, setEnergyLevel,
    inspectedItems, handleInspect, markSeen,
    save, progress, bump, playAs,
    konamiUnlocked, setKonamiUnlocked,
    soccerScore, setSoccerScore,
    bikingBestLap, setBikingBestLap,
    triviaStreak, setTriviaStreak,
    equippedBadges, unlockBadge,
    guestbookEntries, guestbookStatus, loadGuestbook, addGuestbookEntry,
    caffeineTimer, setCaffeineTimer,
    activeItemId, setActiveItemId,
    isPaused: menuPaused
  } = useGameState();
  // Phones held upright pause the game behind the "turn your phone" screen
  const wrongWayUp = useWrongWayUp();
  const isPaused = menuPaused || wrongWayUp;

  // Spawning Customizer states
  const [customName, setCustomName] = useState("");
  const [nameMissing, setNameMissing] = useState(false);
  const nameInputRef = useRef(null);
  const startGameRef = useRef(null); // always the latest handleStartGame, for the key handler
  const [raghavDirection, setRaghavDirection] = useState('down');
  // Raghav NPC "mini-AI" — autonomous position + current thought bubble
  const raghavElRef = useRef(null);
  const [raghavThought, setRaghavThought] = useState(null);
  const raghavBrain = useRef({ pos: { col: 13, row: 7 }, path: [], mode: 'idle', actUntil: 0, stationIdx: 0, script: [], current: null });
  const greetedBackRef = useRef(false);
  const talkRef = useRef({ count: 0, last: '' }); // what he said last, so he doesn't repeat himself
  const noticedAtRef = useRef(0);                 // when he last looked up at the player
  const movedAtRef = useRef(0);                   // when the player last moved or pressed something
  const askedIdleRef = useRef(false);
  const moodRef = useRef({});                     // what he can tell about the player
  const popupRef = useRef(false);
  // Campfire story in town: null | { phase: 'arriving' | 'telling' | 'leaving', line }
  const [campStory, setCampStory] = useState(null);
  const campStoryRef = useRef(null);
  campStoryRef.current = campStory;
  const [sunsetQuote, setSunsetQuote] = useState(null);
  const [townRaghav, setTownRaghav] = useState(null); // { col, row, dir, thought } while he is outside
  const [gameStarted, setGameStarted] = useState(false);
  const [onTitle, setOnTitle] = useState(true); // the title screen, before the character creator
  const editingRef = useRef(false); // in the creator to change a saved character's look
  // Always-ticking frame for static sprite previews (creation screen, gallery, guestbook)
  const [previewFrame, setPreviewFrame] = useState(0);

  // ── Game Boy-style menu navigation ─────────────────────────────────────
  // Arrow keys / D-pad move a gold highlight across the options of whichever
  // selection screen is open; A (E / Enter) confirms it; B / Esc backs out.
  const [menuRow, setMenuRow] = useState(0);
  const [menuCol, setMenuCol] = useState(0);

  // ── Quest toast notifications (top-center popups) ───────────────────────
  const [toasts, setToasts] = useState([]);
  const toastSeq = useRef(0);
  const pushToast = (text, color = 'var(--rpg-highlight)') => {
    const id = ++toastSeq.current;
    setToasts(t => [...t.slice(-2), { id, text, color }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500);
  };

  // Counts a step of a side quest (src/quests.js) and celebrates when it is done
  const quest = (key) => {
    const q = bump(key);
    if (!q) return;
    if (q.done) celebrate(q);
    else pushToast(`${q.icon} ${q.title}: ${q.count}/${questGoal(q)}`, '#ffd166');
  };
  // The done screen (QuestDone.jsx) comes up a moment later, so his last line can be
  // read, and never over a game or popup: there a toast says it until you are out.
  const [doneQuests, setDoneQuests] = useState([]);
  const celebrate = (q) => {
    if (popupRef.current) pushToast(`📜 Quest done: ${q.title}!`, '#ffd166');
    setTimeout(() => {
      setDoneQuests(list => [...list, q]);
      if (q.total === QUESTS.length) unlockBadge('Legend of B-Town');
    }, 1500);
  };
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const [carrying, setCarrying] = useState(null); // something bought for Raghav: 'chai' | 'bhutta'
  const carryingRef = useRef(null);
  carryingRef.current = carrying;
  // Hands over what the player carries. Returns false if there is nothing for him.
  const deliver = () => {
    const what = carryingRef.current;
    if (!what) return false;
    setCarrying(null);
    carryingRef.current = null;
    quest(`${what}-run`);
    setDialogueText(what === 'chai'
      ? '🫖 [Raghav]: You carried this all the way here? Still warm. Okay, you can stay.'
      : '🌽 [Raghav]: For me? Extra masala? You get it. You really get it.');
    return true;
  };

  // ── Easter eggs: wandering cat, marshmallow roasting, fridge raids ──────
  const CAT_SPOTS = [
    { col: 16, row: 5 }, { col: 8, row: 9 }, { col: 13, row: 11 },
    { col: 5, row: 6 }, { col: 13, row: 13 },
  ];
  const [catSpot, setCatSpot] = useState(0);
  const catSpotRef = useRef(0);
  catSpotRef.current = catSpot;
  const [petCount, setPetCount] = useState(0);
  const [raidCount, setRaidCount] = useState(0);

  // Hands-on Handheld Arcade Portal System states
  const [activeGameStation, setActiveGameStation] = useState(null);
  const [showFullscreenSoccer, setShowFullscreenSoccer] = useState(false);
  const [showFullscreenBiking, setShowFullscreenBiking] = useState(false);

  // 1v1 Soccer Game States & loading screens
  const [soccerLoading, setSoccerLoading] = useState(true);
  const [soccerProgress, setSoccerProgress] = useState(0);
  const [soccerPlayerScore, setSoccerPlayerScore] = useState(0);
  const [soccerAIScore, setSoccerAIScore] = useState(0);
  const [fsSoccerTimer, setFsSoccerTimer] = useState(90);
  const [soccerMatchEnd, setSoccerMatchEnd] = useState(false);
  const [soccerResult, setSoccerResult] = useState('');
  const [fsSoccerCountdown, setFsSoccerCountdown] = useState(null);
  const [fsAIPlayerPos, setFsAIPlayerPos] = useState({ col: 75, row: 50 });
  const [fsAIDirection, setFsAIDirection] = useState('left');
  const [fsAIFrame, setFsAIFrame] = useState(0);

  // 1v1 Motorbike Race States & vehicle selections
  const [bikeSelected, setBikeSelected] = useState(false);
  const [selectedMotorbike, setSelectedMotorbike] = useState('shine'); // 'shine' | 'mt15'
  const [fsAIBikePos, setFsAIBikePos] = useState({ col: 50, row: 20 });
  const [playerLaps, setPlayerLaps] = useState(0);
  const [lapTimer, setLapTimer] = useState(0.0);
  const [showLapComplete, setShowLapComplete] = useState(false);
  const [lastLapTime, setLastLapTime] = useState(0.0);
  const [showGoalFlash, setShowGoalFlash] = useState(false);
  // 3-2-1 shown on the race track itself (the dialogue box is hidden under it)
  const [raceCountdown, setRaceCountdown] = useState(0);
  const [aiLaps, setAiLaps] = useState(0);
  const [motorbikeMatchEnd, setMotorbikeMatchEnd] = useState(false);
  const [motorbikeResult, setMotorbikeResult] = useState('');

  // Dedicated fullscreen game loops positions and states
  const [fsPlayerPos, setFsPlayerPos] = useState({ col: 20, row: 50 });
  const [fsBallPos, setFsBallPos] = useState({ col: 50, row: 50 });
  const [fsDirection, setFsDirection] = useState('down');
  const [fsFrame, setFsFrame] = useState(0);

  const [fsBikingCheckpoint, setFsBikingCheckpoint] = useState(1);

  // Option A: Layered Character Styling Options
  const [hairStyle, setHairStyle] = useState('spiky');
  const [outfitType, setOutfitType] = useState('hoodie');
  const [pantsType, setPantsType] = useState('jeans');
  const [faceStyle, setFaceStyle] = useState('classic');
  const [selectedSkinColor, setSelectedSkinColor] = useState('#ffd8b8');
  const [selectedHatColor, setSelectedHatColor] = useState('#181820');
  const [selectedShirtColor, setSelectedShirtColor] = useState('#e63946');
  const [selectedPantsColor, setSelectedPantsColor] = useState('#2b4162');

  // Travel Diary Modal State
  const [album, setAlbum] = useState(null); // open photo album, a key of ALBUMS
  const [showMyStuff, setShowMyStuff] = useState(false);
  const [sheet, setSheet] = useState(null); // open popup: 'travel' | 'now' | 'trophies'
  const content = useContent();

  // Dynamic Thematic Corner Modals & Climbing QTE states
  const [showClimbingQTE, setShowClimbingQTE] = useState(false);
  const [boulderingTab, setBoulderingTab] = useState('climb'); // 'climb' | 'hangboard'
  const [qteKey, setQteKey] = useState('');
  const [qteProgress, setQteProgress] = useState(0);
  const [qteStatus, setQteStatus] = useState('playing'); // 'playing' | 'success' | 'fail'
  
  const [showTacticalBlueprints, setShowTacticalBlueprints] = useState(false);
  const [soccerDifficulty, setSoccerDifficulty] = useState('competitive'); // see ../soccer.js
  const [showPCProjects, setShowPCProjects] = useState(false);
  const [pcActiveProject, setPcActiveProject] = useState('scraper'); // 'scraper' | 'rpg' | 'tactics'
  const [simulatedLogs, setSimulatedLogs] = useState([]);

  // Player continuous coordinates and direction
  const playerElRef = useRef(null);
  const [closeSpots, setCloseSpots] = useState(''); // ids of the spots within GLOW_RANGE
  const [direction, setDirection] = useState('down');
  const [frame, setFrame] = useState(0);
  const [dialogueText, setDialogueText] = useState("");
  const [displayedText, setDisplayedText] = useState("");
  const [nearObject, setNearObject] = useState(null);
  const [isAudioEnabled, setIsAudioEnabled] = useState(readSound);

  // 📍 Section discovery popup states (3s show, 10s re-entry cooldown)
  const [activeSectionBanner, setActiveSectionBanner] = useState(null);
  const sectionBannerTimerRef = useRef(null);
  const currentSectionIdRef = useRef(null);
  const lastSectionTimesRef = useRef({});

  // Overworld bike riding (faster walking)
  const [isRiding, setIsRiding] = useState(false);

  const [showKitchen, setShowKitchen] = useState(false);
  const [foodPlace, setFoodPlace] = useState('kitchen'); // key of FOOD_PLACES
  const food = FOOD_PLACES[foodPlace];
  // What you had, and what it does to you. The refs feed the game loop.
  const [suttas, setSuttas] = useState(0);
  const [beers, setBeers] = useState(0);
  const [smoking, setSmoking] = useState(0); // 0, or when the last one was lit
  const [slowed, setSlowed] = useState(false);
  const [tipsy, setTipsy] = useState(0);     // 0 sober, 2 tipsy, 3+ very tipsy
  const [dead, setDead] = useState(false);
  const slowedRef = useRef(false);
  const tipsyRef = useRef(0);
  slowedRef.current = slowed;
  tipsyRef.current = tipsy;
  useEffect(() => {
    if (!smoking) return;
    const t = setTimeout(() => setSmoking(0), 15000);
    return () => clearTimeout(t);
  }, [smoking]);
  useEffect(() => {
    if (!slowed) return;
    const t = setTimeout(() => setSlowed(false), 40000);
    return () => clearTimeout(t);
  }, [slowed]);
  useEffect(() => {
    if (!tipsy) return;
    const t = setTimeout(() => { setTipsy(0); setBeers(0); }, 30000);
    return () => clearTimeout(t);
  }, [tipsy]);
  const [showPool, setShowPool] = useState(false);
  const [cookingItem, setCookingItem] = useState(null);
  const [cookingProgress, setCookingProgress] = useState(0);

  // Wall-mounted Gilded Photo Frame Visitor Gallery states
  const [showVisitorGallery, setShowVisitorGallery] = useState(false);
  const [selectedGalleryProfile, setSelectedGalleryProfile] = useState(null);

  // Manga Lounge & Trivia Cabinet Game States
  const [showMangaLounge, setShowMangaLounge] = useState(false);
  const [showTrivia, setShowTrivia] = useState(false);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [correctStreak, setCorrectStreak] = useState(0);
  const [triviaResult, setTriviaResult] = useState(null); // 'correct' | 'wrong'
  // 🧠 Intellect perk: a once-per-question hint that greys out two wrong answers
  const [triviaHidden, setTriviaHidden] = useState([]);
  const [triviaHintUsed, setTriviaHintUsed] = useState(false);

  // Polaroid Projector Media Carousel states
  const [showCarousel, setShowCarousel] = useState(false);
  const [carouselIdx, setCarouselIdx] = useState(0);

  // Guestbook Bulletin submit states
  const [showGuestbookSubmit, setShowGuestbookSubmit] = useState(false);
  const [guestbookText, setGuestbookText] = useState("");
  const [guestbookError, setGuestbookError] = useState("");
  const [guestbookSending, setGuestbookSending] = useState(false);
  const [signed, setSigned] = useState(false); // just signed: show the save code

  // Fetch the latest notes each time the wall is opened
  useEffect(() => {
    if (showVisitorGallery) loadGuestbook();
  }, [showVisitorGallery, loadGuestbook]);
  // Load once up front so the guestbook button can show how many have signed
  useEffect(() => { loadGuestbook(); }, [loadGuestbook]);
  const [selectedVisitorReview, setSelectedVisitorReview] = useState(null); // to read a past guest NPC review

  const keysPressed = useRef({});
  // Directions that were held while going through a door. Ignored until let go:
  // both doors face up, so a held key would bounce the player back and forth.
  const heldThroughDoor = useRef({});
  const [showGrid, setShowGrid] = useState(false);
  const playerCoords = useRef({ col: 7.5, row: 6.5 });
  const lastStepSound = useRef(0);
  const clickTarget = useRef(null);
  // Remaining waypoints of a tap-to-walk route (tile centres)
  const clickPath = useRef([]);
  const konamiKeyHistory = useRef([]);

  // Soccer Ball Physics Refs

  // Raghav signature colors for Raghav NPC
  const raghavColors = {
    hat: '#e53935', 
    skin: '#ffb6c1',
    shirt: '#000000',
    pants: '#1e88e5',
    shoes: '#ffffff'
  };

  // Convert custom specs back into custom color & style specs for Sprite
  // Puts a saved look back on
  const wear = (look) => {
    const set = {
      hat: setSelectedHatColor, skin: setSelectedSkinColor, shirt: setSelectedShirtColor, pants: setSelectedPantsColor,
      hairStyle: setHairStyle, outfitType: setOutfitType, pantsType: setPantsType, faceStyle: setFaceStyle,
    };
    for (const [k, v] of Object.entries(look)) set[k]?.(v);
  };
  const customColors = {
    hat: selectedHatColor,
    skin: selectedSkinColor,
    shirt: selectedShirtColor,
    pants: selectedPantsColor,
    shoes: '#ffffff',
    hairStyle,
    outfitType,
    pantsType,
    faceStyle
  };

  // Coordinated loop references
  const isAudioEnabledRef = useRef(isAudioEnabled);
  const nearObjectRef = useRef(null);
  const directionRef = useRef('down');
  // Which map the player is on (see MAPS in mapConfig) and the door fade
  const [mapId, setMapId] = useState('room');
  const mapIdRef = useRef('room');
  const [isWarping, setIsWarping] = useState(false);
  // Live status from Telegram (bot/) and day/night by the visitor's clock
  const { status: liveStatus, song: liveSong, note: liveNote } = useLiveStatus();
  // The sticky note: whichever is newer, sent from Telegram or saved in MY STUFF
  const savedNote = { lines: content.now, since: Math.max(0, ...content.now.map(n => Number(n.at) || 0)) };
  const note = liveNote && liveNote.since >= savedNote.since ? liveNote : savedNote;
  const isNight = useIsNight();
  const raghavAway = liveStatus?.place === 'away' || Boolean(liveStatus?.place?.startsWith('town'));
  // ── Raghav's tour (../guide.js): where he leads the player next ──────────
  const [guide, setGuide] = useState(readGuide); // { on, skipped }, null until they chose
  const [introOpen, setIntroOpen] = useState(false);
  const touring = gameStarted && !introOpen && Boolean(guide?.on);
  const stop = touring ? nextStop(progress, guide, mapId) : null;
  const guideRef = useRef(null);
  guideRef.current = guide;
  const lead = stop && leadTo(stop, mapId, MAPS, CAT_SPOTS[catSpot]);
  const leadRef = useRef(null);
  leadRef.current = lead;
  const guideStepRef = useRef(null); // where he waits for the player in the room
  const townPosRef = useRef(null);   // where he is in town, while he's outside
  const liveStatusRef = useRef(null);
  liveStatusRef.current = liveStatus;
  const liveSongRef = useRef(null);
  liveSongRef.current = liveSong;
  const warpingRef = useRef(false);
  const loreIdxRef = useRef({});
  const activityRef = useRef(null); // the activity just opened (spot id)
  const cardRef = useRef(CARDS[0]);
  const stepAccumulator = useRef(0);
  const energyLevelRef = useRef(100);

  useEffect(() => {
    isAudioEnabledRef.current = isAudioEnabled;
    globalAudioEnabled = isAudioEnabled;
    setMusicOn(isAudioEnabled);
  }, [isAudioEnabled]);
  useEffect(() => {
    setMusicTrack(showFullscreenSoccer || (showFullscreenBiking && bikeSelected) ? 'match' : mapId);
  }, [mapId, showFullscreenSoccer, showFullscreenBiking, bikeSelected]);

  // START menu pause, readable from the soccer / bike race loops and timers
  // (they live in long-running effects, so they can't read state directly)
  const isPausedRef = useRef(false);
  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  // The SOUND toggle lives on the console's button panel (App renders an
  // empty #console-sound-slot next to START); we portal the button into it so
  // the audio logic stays here. Looked up after mount, once App's DOM exists.
  const [soundSlot, setSoundSlot] = useState(null);
  useEffect(() => {
    setSoundSlot(document.getElementById('console-sound-slot'));
  }, []);

  // Drive idle sprite-preview animation (creation screen + gallery cards)
  useEffect(() => {
    const tick = setInterval(() => setPreviewFrame(f => (f + 1) % 4), 220);
    return () => clearInterval(tick);
  }, []);

  // Reset the menu highlight whenever a selection screen opens / changes page
  useEffect(() => {
    setMenuRow(0);
    setMenuCol(0);
  }, [activeGameStation, showTrivia, showKitchen, showVisitorGallery, showPCProjects, currentQuestionIdx, gameStarted]);

  // New trivia question → fresh hint
  useEffect(() => {
    setTriviaHidden([]);
    setTriviaHintUsed(false);
  }, [currentQuestionIdx, showTrivia]);

  // 🧠 Intellect perk — grey out two wrong answers (once per question)
  const useTriviaHint = () => {
    if (triviaHintUsed || triviaResult) return;
    const ans = triviaQuestions[currentQuestionIdx].ans;
    const wrong = [0, 1, 2, 3].filter(i => i !== ans);
    // deterministic-ish pick: hide the first two wrong options
    setTriviaHidden(wrong.slice(0, 2));
    setTriviaHintUsed(true);
    playSound('chime');
    setDialogueText('🧠 [Intellect]: Two suspicious options fade away…');
  };

  // Shared handler for the game-station choice menu (mouse + D-pad)
  const stationChoose = (idx) => {
    const station = activeGameStation;
    if (!station) return;
    setActiveGameStation(null);
    if (idx === 0) {
      if (station === 'football') handleInspect('football');
      if (station === 'bike') {
        setIsRiding(r => !r);
        setDialogueText(isRiding
          ? '🏍️ Hopped off the bike.'
          : '🏍️ Riding! Press B any time to hop off.');
        playSound('chime');
      }
      if (station === 'arcade') handleInspect('anime');
    } else if (idx === 1) {
      if (station === 'football') setShowFullscreenSoccer(true);
      if (station === 'bike') setShowFullscreenBiking(true);
      if (station === 'arcade') {
        setShowTrivia(true);
        setCurrentQuestionIdx(0);
        setCorrectStreak(0);
        setTriviaResult(null);
      }
    }
  };

  // Shared handler for PC project selection (mouse + D-pad)
  const PC_PROJECTS = [
    { id: 'tech', title: '🧰 Tech Stack', desc: 'What I build with.' },
    { id: 'scraper', title: '🔮 Jujutsu Stock Scraper', desc: 'Node.js web scraper indexing fandom stock prices.' },
    { id: 'rpg', title: '🏡 Cozy RPG Room Engine', desc: 'React single page game engine. Layout shifts: 0!' },
    { id: 'tactics', title: '⚽ UEFA Tactics Backtracker', desc: 'Graph algorithm mapping Champions League formations.' }
  ];
  const selectPcProject = (projectId) => {
    playSound('chime');
    setPcActiveProject(projectId);
    if (projectId === 'scraper') {
      setSimulatedLogs([
        "🚀 Initiating Jujutsu Stock Tracker Scraper Daemon v1.0.4...",
        "📡 Spawning cluster workers at Kyoto School and Tokyo School endpoints...",
        "🔑 Authentication handshake: SUCCESS. Node cluster active.",
        "📊 Fetching baseline Cursed Energy Indexes...",
        "⚡ Cursed Energy Index: 2,450.40 (+1.25%) | Gojo Satoru Market Cap: ∞"
      ]);
    } else if (projectId === 'rpg') {
      setSimulatedLogs([
        "🏡 Cozy RPG Space Engine Bootstrapping...",
        "🧱 Bounding collision maps (SOLID_TILES loaded: 36 nodes)...",
        "🎭 Character sprite custom colors injected successfully.",
        "🔊 Audio Web Synths: READY (Triangle & Square waves bound).",
        "🚀 Dev Server status: RUNNING. Layout shift counts: 0."
      ]);
    } else if (projectId === 'tactics') {
      setSimulatedLogs([
        "⚽ Loading UEFA Backtrack Tactics matrix...",
        "🧬 Parsing Graph vertex configurations (4-3-3 inverted)...",
        "📐 Core defense entities layered: decoupled from UI viewports.",
        "🏃 Midfield dispatchers compiled. Attack routines: bound.",
        "🔥 Tactical analysis optimal: System decoupled."
      ]);
    }
  };

  // Apply a creation-screen choice for (row, col) — used by clicks AND the D-pad
  const applyCreationChoice = (row, col) => {
    if (row === 0) setHairStyle(HAIR_STYLES[col].id);
    else if (row === 1) setOutfitType(OUTFIT_TYPES[col].id);
    else if (row === 2) setPantsType(PANTS_TYPES[col].id);
    else if (row === 3) setFaceStyle(FACE_STYLES[col].id);
    else if (row === 4) setSelectedSkinColor(SKIN_COLORS[col]);
    else if (row === 5) setSelectedHatColor(HAIR_COLORS[col]);
    else if (row === 6) setSelectedShirtColor(SHIRT_COLORS[col]);
    else if (row === 7) setSelectedPantsColor(PANTS_COLORS[col]);
  };

  // ── GLOBAL GAME BOY CONTROLS ──────────────────────────────────────────────
  // One window-level listener makes the whole site console-playable:
  //  · B / Esc      → close the topmost open screen (no modal can trap you)
  //  · Arrow D-pad  → move the gold focus highlight on whichever menu is open
  //  · A (E/Enter)  → confirm the focused option
  useEffect(() => {
    const handler = (e) => {
      const tag = e.target && e.target.tagName;
      const typing = tag === 'INPUT' || tag === 'TEXTAREA';
      const k = (e.key || '').toLowerCase();
      const isBack = k === 'b' || e.key === 'Escape';
      const isConfirm = k === 'e' || e.key === 'Enter';
      const isArrow = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k);
      if (typing && e.key !== 'Escape' && e.key !== 'Enter') return;

      // Campfire story: A = next line (the last one opens the trek log), B = leave
      const cs = campStoryRef.current;
      if (cs && cs.phase !== 'leaving' && (isConfirm || isBack)) {
        e.preventDefault();
        const lines = campLines();
        const last = cs.line + 1 >= lines.length;
        if (cs.phase === 'telling' && isConfirm && !last) {
          const line = cs.line + 1;
          setCampStory({ phase: 'telling', line });
          setDialogueText(lines[line]);
          playSound('step');
        } else if (cs.phase === 'telling' || isBack) {
          const openDiary = isConfirm && cs.phase === 'telling';
          setCampStory({ phase: 'leaving', line: 0 });
          setDialogueText(openDiary ? '📖 Raghav hands you his trek log and heads back home.' : '🔥 [Raghav]: Catch you later!');
          if (openDiary) { setAlbum('treks'); quest('camp'); }
        }
        return;
      }

      // Fullscreen minigames own their keys (incl. B/Esc to quit)…
      if (showFullscreenSoccer) return;
      if (showFullscreenBiking) {
        // …except the garage vehicle-select screen, which the D-pad drives here
        // (the race's own key handler only mounts once a bike is selected).
        if (!bikeSelected) {
          if (k === 'arrowleft' || k === 'arrowright') {
            e.preventDefault();
            playSound('step');
            setSelectedMotorbike(m => (m === 'shine' ? 'mt15' : 'shine'));
          } else if (isConfirm) {
            e.preventDefault();
            playSound('chime');
            setBikeSelected(true);
          } else if (isBack) {
            e.preventDefault();
            playSound('thump');
            setShowFullscreenBiking(false);
          }
        }
        return;
      }

      // B / Esc — close the topmost overlay, strictly one per press
      if (isBack) {
        let closed = true;
        keysPressed.current = {};
        clickTarget.current = null;
        if (showGuestbookSubmit) setShowGuestbookSubmit(false);
        else if (selectedGalleryProfile) setSelectedGalleryProfile(null);
        else if (selectedVisitorReview) setSelectedVisitorReview(null);
        else if (showVisitorGallery) setShowVisitorGallery(false);
        else if (showCarousel) setShowCarousel(false);
        else if (showKitchen) { setShowKitchen(false); setCookingItem(null); setCookingProgress(0); }
        else if (showTrivia) setShowTrivia(false);
        else if (showClimbingQTE) setShowClimbingQTE(false);
        else if (showTacticalBlueprints) setShowTacticalBlueprints(false);
        else if (showPCProjects) setShowPCProjects(false);
        else if (activeGameStation) setActiveGameStation(null);
        else if (activeItemId) setActiveItemId(null);
        else if (isRiding && gameStarted) {
          // B anywhere in the overworld gets you off the bike
          setIsRiding(false);
          setDialogueText('🏍️ Hopped off the bike. Press A at the motorcycle to ride again.');
        }
        else if (!gameStarted && !onTitle) setOnTitle(true);
        else closed = false;
        if (closed) {
          e.preventDefault();
          playSound('thump');
        }
        return;
      }

      // During the climbing QTE, letters/arrows are game inputs — leave them be
      if (showClimbingQTE) return;

      // ── D-pad + A on each selection screen ──
      if (activeGameStation) {
        if (k === 'arrowup' || k === 'arrowdown') {
          e.preventDefault();
          playSound('step');
          setMenuRow(r => (r + (k === 'arrowdown' ? 1 : 2)) % 3);
        } else if (isConfirm) {
          e.preventDefault();
          playSound('chime');
          stationChoose(menuRow);
        }
        return;
      }

      if (showTrivia) {
        if (k === 'arrowup' || k === 'arrowdown') {
          e.preventDefault();
          playSound('step');
          setMenuRow(r => {
            let n = r;
            for (let i = 0; i < 4; i++) {
              n = (n + (k === 'arrowdown' ? 1 : 3)) % 4;
              if (!triviaHidden.includes(n)) break;
            }
            return n;
          });
        } else if (isConfirm && !triviaResult) {
          e.preventDefault();
          if (!triviaHidden.includes(menuRow)) handleTriviaAnswer(menuRow);
        } else if (k === 'h') {
          e.preventDefault();
          useTriviaHint();
        }
        return;
      }

      if (showKitchen && !cookingItem) {
        if (isArrow) {
          e.preventDefault();
          playSound('step');
          const jump = food.menu.length > 3 ? 2 : 1;
          const d = k === 'arrowleft' ? -1 : k === 'arrowright' ? 1 : k === 'arrowup' ? -jump : jump;
          setMenuRow(i => (i + d + food.menu.length) % food.menu.length);
        } else if (isConfirm) {
          e.preventDefault();
          handleCookFood(food.menu[menuRow]);
        }
        return;
      }


      if (showPCProjects) {
        if (k === 'arrowup' || k === 'arrowdown') {
          e.preventDefault();
          const cur = PC_PROJECTS.findIndex(p => p.id === pcActiveProject);
          selectPcProject(PC_PROJECTS[(cur + (k === 'arrowdown' ? 1 : PC_PROJECTS.length - 1)) % PC_PROJECTS.length].id);
        }
        return;
      }

      if (showTacticalBlueprints) {
        if (k === 'arrowleft' || k === 'arrowright') {
          // ◀ ▶ pick the match difficulty
          e.preventDefault();
          playSound('step');
          setSoccerDifficulty(d => {
            const i = SOCCER_LEVELS.indexOf(d) + (k === 'arrowright' ? 1 : -1);
            return SOCCER_LEVELS[Math.max(0, Math.min(SOCCER_LEVELS.length - 1, i))];
          });
        } else if (isConfirm) {
          e.preventDefault();
          playSound('chime');
          setShowTacticalBlueprints(false);
          setShowFullscreenSoccer(true);
        }
        return;
      }

      if (showCarousel) {
        if (k === 'arrowleft' || k === 'arrowright') {
          e.preventDefault();
          playSound('step');
          setCarouselIdx(p => (k === 'arrowleft' ? (p === 0 ? polaroids.length - 1 : p - 1) : (p === polaroids.length - 1 ? 0 : p + 1)));
        }
        return;
      }

      if (showVisitorGallery && !selectedGalleryProfile && !showGuestbookSubmit) {
        if (k === 'arrowleft' || k === 'arrowright') {
          e.preventDefault();
          playSound('step');
          setMenuRow(i => (i + (k === 'arrowright' ? 1 : guestbookEntries.length - 1)) % Math.max(1, guestbookEntries.length));
        } else if (isConfirm && guestbookEntries[menuRow]) {
          e.preventDefault();
          playSound('chime');
          setSelectedGalleryProfile(guestbookEntries[menuRow]);
        }
        return;
      }

      // ── Character-creation screen: full D-pad walkthrough ──
      if (!gameStarted) {
        if (onTitle) return; // the title screen has its own keys
        const rows = CREATION_ROW_SIZES.length;
        if (isArrow) {
          e.preventDefault();
          if (k === 'arrowup' || k === 'arrowdown') {
            playSound('step');
            setMenuRow(r => {
              const n = (r + (k === 'arrowdown' ? 1 : rows - 1)) % rows;
              setMenuCol(c => Math.min(c, CREATION_ROW_SIZES[n] - 1));
              return n;
            });
          } else {
            const dir = k === 'arrowright' ? 1 : -1;
            if (menuRow < CREATION_START_ROW) {
              playSound('step');
              const size = CREATION_ROW_SIZES[menuRow];
              const next = (menuCol + dir + size) % size;
              setMenuCol(next);
              applyCreationChoice(menuRow, next);
            }
          }
        } else if (isConfirm) {
          if (typing && e.key !== 'Enter') return;
          e.preventDefault();
          // A / E / Enter always enters the room, as the "ENTER ROOM [A]"
          // button promises — ◀ ▶ already apply the highlighted option, so A
          // re-applying it did nothing visible (on phones A never started)
          startGameRef.current();
        }
        return;
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [gameStarted, onTitle, menuRow, menuCol, activeGameStation, showTrivia, triviaResult, triviaHidden, triviaHintUsed,
      showKitchen, foodPlace, cookingItem, showCarousel, showVisitorGallery, selectedGalleryProfile,
      selectedVisitorReview, showGuestbookSubmit, showPCProjects, pcActiveProject,
      showTacticalBlueprints, showMangaLounge, showClimbingQTE, showFullscreenSoccer, showFullscreenBiking,
      bikeSelected, activeItemId, guestbookEntries, currentQuestionIdx, playerStats, isRiding]);

  // ── Raghav NPC brain: wander → act → repeat ──────────────────────────────
  // Picks a random activity station, paths there avoiding walls, faces it, shows
  // a thought bubble for a few seconds, then heads to the next one.
  useEffect(() => {
    if (!gameStarted) return;
    let lastDir = 'down';
    return everyStep(() => {
      const s = raghavBrain.current;
      const SPEED = s.current?.hurry ? 0.17 : s.current?.guide ? 0.12 : 0.07; // cells per tick

      const me = playerCoords.current;
      const together = mapIdRef.current === 'room' && !popupRef.current;
      const gap = Math.hypot(s.pos.col + 0.5 - me.col, s.pos.row + 0.5 - me.row);

      // Standing still for a minute: he comes over to check on you
      if (!together || !movedAtRef.current) movedAtRef.current = Date.now();
      else if (!askedIdleRef.current && !s.script.length && !s.current && Date.now() - movedAtRef.current > 60000) {
        askedIdleRef.current = true;
        Object.assign(s, { mode: 'idle', path: [], script: [{ goal: 'player', face: 'player', thought: '🫣 you okay?', ms: 5000,
          say: '🧑‍💻 [Raghav]: You have been standing there for a minute. You okay?' }] });
        setRaghavThought(null);
      }

      if (s.mode === 'acting') {
        if (Date.now() >= s.actUntil) { s.mode = 'idle'; if (!guideStepRef.current) setRaghavThought(null); }
        // You walk up while he's busy: he looks up and says something
        else if (together && !guideStepRef.current && !s.script.length && gap < 1.9 && s.actUntil - Date.now() > 1500 && Date.now() - noticedAtRef.current > 30000) {
          noticedAtRef.current = Date.now();
          setRaghavDirection(faceToward({ col: s.pos.col + 0.5, row: s.pos.row + 0.5 }, me));
          setRaghavThought(noticed(moodRef.current));
          s.actUntil = Date.now() + 3000;
        }
        return;
      }

      // Reached a scripted step: face, say the line, hold for a moment
      const arriveScripted = () => {
        const st = s.current;
        s.current = null;
        const dir = st.face === 'player' ? faceToward(s.pos, playerCoords.current)
          : st.face === 'cat' ? faceToward(s.pos, CAT_SPOTS[catSpotRef.current]) : st.dir;
        if (st.face) noticedAtRef.current = Date.now();
        setRaghavDirection(dir);
        lastDir = dir;
        setRaghavThought(st.thought);
        if (st.say && !nearObjectRef.current) setDialogueText(st.say);
        s.mode = 'acting';
        s.actUntil = Date.now() + (st.ms || 3500);
      };

      if (s.mode === 'idle' || s.path.length === 0) {
        const start = { col: Math.round(s.pos.col), row: Math.round(s.pos.row) };
        if (!s.script.length && guideStepRef.current) s.script.push(guideStepRef.current);
        // Scripted steps (greeting the player, showing them around) come first
        if (s.script.length) {
          const step = s.script.shift();
          let goal = step;
          if (step.goal) {
            // a free tile next to the player (or the cat), nearest to Raghav
            const cat = CAT_SPOTS[catSpotRef.current];
            const pc = step.goal === 'cat' ? cat.col : Math.floor(playerCoords.current.col);
            const pr = step.goal === 'cat' ? cat.row : Math.floor(playerCoords.current.row);
            goal = [[1, 0], [-1, 0], [0, 1], [0, -1]]
              .map(([dc, dr]) => ({ col: pc + dc, row: pr + dr }))
              .filter(t => !isRoomTileSolid(t.col, t.row))
              .sort((a, b) => Math.hypot(a.col - start.col, a.row - start.row) - Math.hypot(b.col - start.col, b.row - start.row))[0];
          }
          const path = goal && findPath(start, { col: goal.col, row: goal.row });
          if (!path) { if (step.guide) guideStepRef.current = null; return; } // can't reach it: skip this step
          s.current = step;
          s.path = path;
          s.mode = 'walking';
          if (path.length === 0) arriveScripted(); // already standing there
          return;
        }
        let idx;
        const pinned = PLACE_STATION[liveStatusRef.current?.place];
        const habit = Math.random() < 0.45 ? routine() : null; // what he usually does at this hour
        s.habit = null;
        if (pinned !== undefined) idx = pinned;
        else if (Math.random() < 0.12) {
          s.script.push({ goal: 'cat', face: 'cat', thought: '🐈 pspspsps', ms: 4500 });
          return;
        } else if (habit && habit.station !== s.stationIdx) {
          idx = habit.station;
          s.habit = habit.thought;
        } else {
          do { idx = Math.floor(Math.random() * RAGHAV_STATIONS.length); }
          while (idx === s.stationIdx && RAGHAV_STATIONS.length > 1);
        }
        const goal = RAGHAV_STATIONS[idx];
        const path = findPath(start, { col: goal.col, row: goal.row });
        if (!path || path.length === 0) { s.mode = 'idle'; return; }
        s.current = null;
        s.stationIdx = idx;
        s.path = path;
        s.mode = 'walking';
        return;
      }

      // walking toward the next waypoint
      const next = s.path[0];
      const dc = next.col - s.pos.col;
      const dr = next.row - s.pos.row;
      const dist = Math.hypot(dc, dr) || 1;
      let dir = lastDir;
      if (Math.abs(dc) > Math.abs(dr)) dir = dc > 0 ? 'right' : 'left';
      else dir = dr > 0 ? 'down' : 'up';
      if (dir !== lastDir) { lastDir = dir; setRaghavDirection(dir); }

      if (dist < SPEED) {
        s.pos = { col: next.col, row: next.row };
        s.path.shift();
        if (s.path.length === 0 && s.current) {
          arriveScripted();
        } else if (s.path.length === 0) {
          const st = RAGHAV_STATIONS[s.stationIdx];
          setRaghavDirection(st.dir);
          lastDir = st.dir;
          const ls = liveStatusRef.current;
          setRaghavThought(PLACE_STATION[ls?.place] === s.stationIdx ? `${ls.emoji} ${ls.text}` : s.habit || st.thought);
          if (st.seat) s.pos = { ...st.seat };
          s.mode = 'acting';
          s.actUntil = Date.now() + (st.seat ? 4000 : 0) + 3500 + Math.random() * 2500;
        }
      } else {
        s.pos = { col: s.pos.col + (dc / dist) * SPEED, row: s.pos.row + (dr / dist) * SPEED };
      }
      moveActor(raghavElRef.current, s.pos.col + 0.5, s.pos.row + 0.5);
    });
  }, [gameStarted]);

  // The tour in the room: his brain walks him to the next stop and keeps him there
  useEffect(() => {
    const s = raghavBrain.current;
    const at = lead && mapId === 'room' && !raghavAway && standBy(lead, isRoomTileSolid, s.pos);
    const wasGuiding = Boolean(guideStepRef.current);
    guideStepRef.current = at ? { ...at, face: 'player', thought: lead.point, ms: 2500, guide: true } : null;
    if (!at && !wasGuiding) return;
    if (s.script.some(step => !step.guide) || (s.current && !s.current.guide)) return; // he finishes what he was saying
    Object.assign(s, { mode: 'idle', path: [], current: null, script: [] });
    setRaghavThought(null);
  }, [lead?.key, mapId, raghavAway]);

  // The tour in town: he walks ahead of the player. (On the beach he is on his rocks.)
  useEffect(() => {
    if (mapId !== 'town' || !lead || campStory || liveStatus?.place === 'away') return;
    const solid = (c, r) => isMapTileSolid('town', c, r);
    const me = playerCoords.current;
    let pos = townPosRef.current || standBy({ col: me.col - 0.5, row: me.row - 0.5 }, solid, TOWN_DOOR) || TOWN_DOOR;
    const from = { col: Math.round(pos.col), row: Math.round(pos.row) };
    const to = standBy(lead, solid, from);
    const path = (to && findPath(from, to, solid)) || [];
    setTownRaghav({ ...pos, dir: 'down', thought: null });
    const halt = everyStep(() => {
      if (isPausedRef.current) return;
      const next = path[0];
      if (!next) {
        halt();
        const p = playerCoords.current;
        setTownRaghav({ ...pos, dir: faceToward({ col: pos.col + 0.5, row: pos.row + 0.5 }, p), thought: lead.point });
        return;
      }
      const SPEED = 0.12, dc = next.col - pos.col, dr = next.row - pos.row, dist = Math.hypot(dc, dr) || 1;
      const dir = faceToward(pos, next);
      if (dist < SPEED) { pos = { col: next.col, row: next.row }; path.shift(); }
      else pos = { col: pos.col + (dc / dist) * SPEED, row: pos.row + (dr / dist) * SPEED };
      townPosRef.current = pos;
      setTownRaghav({ ...pos, dir, thought: null });
    });
    return halt;
  }, [lead?.key, mapId, Boolean(campStory), liveStatus?.place === 'away']);

  const saveGuide = (next) => { setGuide(next); writeGuide(next); };
  // Saying yes in the introduction gets the full welcome speech, one line at a time
  const YAP = [
    '🗣️ [Yap]: Excellent choice. Follow me, I have so much to tell you.',
    '🗣️ [Yap]: First, some history. This room was built. Then I moved in. Then the cat moved in and took over.',
    '🗣️ [Yap]: Second, walking. Left foot, right foot, repeat. You are already doing great.',
    '🗣️ [Yap]: Third, the card in the corner says where we go next. I will also say it. Many times.',
    '🗣️ [Yap]: If it ever gets too much, there is a button for that. It will not get too much. Probably.',
  ];
  const yapTimers = useRef([]);
  const stopYapping = () => { yapTimers.current.forEach(clearTimeout); yapTimers.current = []; };
  useEffect(() => stopYapping, []);
  const setTour = (on, welcome = false) => {
    stopYapping();
    const over = touring && !stop; // he had nothing left to say anyway
    const left = guide && nextStop(progress, guide, mapId);
    saveGuide(on && !left ? { on, skipped: [], visited: [], fresh: false } : { skipped: [], visited: [], ...guide, on });
    setIntroOpen(false);
    if (on) {
      setDialogueText(YAP[0]);
      if (welcome) {
        let wait = 0;
        YAP.slice(1).forEach((line, i) => {
          wait += 1500 + YAP[i].length * 45; // time to read the one before
          yapTimers.current.push(setTimeout(() => setDialogueText(line), wait));
        });
      }
      return;
    }
    guideStepRef.current = null;
    setDialogueText(over ? '🗣️ [Yap]: My work here is done.'
      : `😤 [Raghav]: Theek hai, theek hai. Roam free. ${IS_TOUCH ? 'Open the 📜 list' : 'Press H'} when you miss me.`);
    if (mapId === 'room') callRaghav(over ? '🎓 proud of you' : '🤐 okay, okay');
    else if (mapId === 'town' && townRaghav) setCampStory({ phase: 'leaving', line: 0 });
  };
  // Skipping a stop: he takes it well, in his own words
  const skipLead = () => {
    if (!stop) return;
    stopYapping();
    saveGuide({ ...guide, skipped: [...guide.skipped, ...skipStop(stop, mapId)] });
    setDialogueText(`🗣️ [Yap]: ${lead.skip}`);
  };
  // From the top: every stop again, even ones seen before
  const restartTour = () => {
    stopYapping();
    saveGuide({ on: true, skipped: [], visited: [], fresh: true });
    setDialogueText('🗣️ [Yap]: From the top! I was hoping you would ask.');
  };
  // A stop counts on a fresh tour once it is used on it
  const visit = (id) => {
    const g = guideRef.current;
    if (g?.on && g.fresh && !g.visited.includes(id)) saveGuide({ ...g, visited: [...g.visited, id] });
  };
  const [introAgain, setIntroAgain] = useState(false);

  // Sunset quotes: one for seven seconds, then a little quiet
  useEffect(() => {
    if (!MAPS[mapId].raghav) return;
    const order = shuffled(SUNSET_QUOTES);
    let i = 0, timer;
    const speak = () => {
      setSunsetQuote(order[i++ % order.length]);
      timer = setTimeout(() => { setSunsetQuote(null); timer = setTimeout(speak, 2500); }, 7000);
    };
    timer = setTimeout(speak, 1800);
    return () => { clearTimeout(timer); setSunsetQuote(null); };
  }, [mapId]);

  // Campfire story walk: out of the house to the fire, then back home
  const campPhase = campStory?.phase;
  useEffect(() => {
    if (campPhase !== 'arriving' && campPhase !== 'leaving') return;
    const leaving = campPhase === 'leaving';
    if (leaving && touring) { setCampStory(null); return; } // no going home yet, the tour goes on
    const was = townPosRef.current; // already outside: on tour, or by the fire
    const from = was ? { col: Math.round(was.col), row: Math.round(was.row) } : leaving ? CAMP_SEAT : TOWN_DOOR;
    const to = leaving ? TOWN_DOOR : CAMP_SEAT;
    const path = findPath(from, to, (c, r) => isMapTileSolid('town', c, r)) || [];
    let pos = { col: from.col, row: from.row };
    setTownRaghav({ ...pos, dir: 'down', thought: leaving ? null : '🔥 coming!' });
    const SPEED = 0.12;
    const stop = everyStep(() => {
      if (isPausedRef.current) return;
      const next = path[0];
      if (!next) {
        stop();
        if (leaving) { setTownRaghav(null); townPosRef.current = null; setCampStory(null); }
        else {
          setTownRaghav({ ...pos, dir: CAMP_SEAT.dir, thought: null });
          setCampStory({ phase: 'telling', line: 0 });
          setDialogueText(CAMP_STORY[0]);
          playSound('chime');
        }
        return;
      }
      const dc = next.col - pos.col, dr = next.row - pos.row;
      const dist = Math.hypot(dc, dr) || 1;
      const dir = faceToward(pos, next);
      if (dist < SPEED) { pos = { col: next.col, row: next.row }; path.shift(); }
      else pos = { col: pos.col + (dc / dist) * SPEED, row: pos.row + (dr / dist) * SPEED };
      townPosRef.current = pos;
      setTownRaghav(t => t && { ...t, ...pos, dir });
    });
    return stop;
  }, [campPhase]);

  // Keep the collision map in step with the map on screen (a remount or hot
  // reload resets mapId to 'room' while mapConfig still had the old map)
  useEffect(() => { setActiveMap(mapId); mapIdRef.current = mapId; }, [mapId]);

  useEffect(() => {
    energyLevelRef.current = energyLevel;
  }, [energyLevel]);

  // ── Quest toasts: celebrate progress the moment it happens ───────────────
  const prevInspectedCount = useRef(0);
  useEffect(() => {
    const MAIN_LANDMARKS = ['profile', 'bouldering', 'anime', 'trekking', 'tacticboard'];
    if (inspectedItems.length === prevInspectedCount.current + 1) { // more at once: a loaded save
      const newest = inspectedItems[inspectedItems.length - 1];
      if (MAIN_LANDMARKS.includes(newest)) {
        const done = MAIN_LANDMARKS.filter(m => inspectedItems.includes(m)).length;
        if (done === MAIN_LANDMARKS.length) {
          celebrate({ id: 'main', icon: '🏆', title: 'All 5 Landmarks', total: questsDone(progressRef.current) });
          unlockBadge('Overworld Explorer');
        } else {
          pushToast(`📜 Main quest: landmark inspected (${done}/5)`);
          playSound('chime');
        }
      }
    }
    prevInspectedCount.current = inspectedItems.length;
  }, [inspectedItems]);

  const prevBadgeCount = useRef(0);
  useEffect(() => {
    if (equippedBadges.length > prevBadgeCount.current) {
      pushToast(`🏅 Badge unlocked: ${equippedBadges[equippedBadges.length - 1]}`, '#ffd166');
      playSound('stadium');
    }
    prevBadgeCount.current = equippedBadges.length;
  }, [equippedBadges]);

  // 🐈 The cat occasionally relocates on its own (cats answer to no one)
  useEffect(() => {
    if (!gameStarted) return;
    const wander = setInterval(() => {
      if (leadRef.current?.id !== 'cat' && Math.random() < 0.5) setCatSpot(s => (s + 1) % CAT_SPOTS.length);
    }, 14000);
    return () => clearInterval(wander);
  }, [gameStarted]);

  // Real-world photography images for projector carousel
  const polaroids = [
    { src: '/bouldering.webp', caption: "Climbing. Best so far: V4." },
    { src: '/trekking.webp', caption: "Somewhere in the Sahyadris, hopefully on the right trail." },
    { src: '/anime.webp', caption: "Cataloging the ancient weeb archives." },
    { src: '/football.webp', caption: "Champions League tactical backseat backseat driver boards." },
    { src: '/profile.webp', caption: "Main Spawning Spooky Workspace command deck." }
  ];

  // Manga Multiple Choice questions
  const triviaQuestions = [
    {
      q: "Which pirate captain wears the legendary Straw Hat and is searching for the One Piece?",
      options: ["Roronoa Zoro", "Monkey D. Luffy", "Portgas D. Ace", "Marshall D. Teach"],
      ans: 1
    },
    {
      q: "What is the magical life energy system utilized by Hunters in Hunter x Hunter?",
      options: ["Chakra", "Ki", "Nen", "Haki"],
      ans: 2
    },
    {
      q: "In Attack on Titan, what wall protects the outer perimeter of the human territory?",
      options: ["Wall Rose", "Wall Sina", "Wall Maria", "Wall Outer"],
      ans: 2
    }
  ];

  // Typewriter effect (deterministic slice so first character 'W' is never dropped)
  useEffect(() => {
    // Leave out a "🔥 [Raghav]: " at the start before typing, or it flashes by.
    // Whole characters at a time: half an emoji shows as a different one.
    const text = dialogueText.replace(/^\S+\s\[[^\]]*\]:\s*/, '');
    const chars = window.Intl?.Segmenter ? Array.from(new Intl.Segmenter().segment(text), s => s.segment) : Array.from(text);
    let currentLen = 0;
    setDisplayedText("");
    const typingInterval = setInterval(() => {
      currentLen++;
      setDisplayedText(chars.slice(0, currentLen).join(''));
      if (currentLen >= chars.length) {
        clearInterval(typingInterval);
      }
    }, 18);
    return () => clearInterval(typingInterval);
  }, [dialogueText]);

  // The text box empties itself: nothing lingers once you've had time to read it.
  // Standing at a spot (or hearing the campfire story) keeps its text up.
  useEffect(() => {
    if (!dialogueText || nearObject || campStory) return;
    const t = setTimeout(() => setDialogueText(''), 2200 + dialogueText.length * 45);
    return () => clearTimeout(t);
  }, [dialogueText, nearObject, campStory]);

  // The quest board turns to its next notice by itself; pressing A does it sooner
  useEffect(() => {
    if (!nearObject?.rotate || isPaused) return;
    const t = setTimeout(() => {
      const i = loreIdxRef.current[nearObject.id] || 0;
      setDialogueText(nearObject.lore[i % nearObject.lore.length]);
      loreIdxRef.current[nearObject.id] = i + 1;
    }, dialogueText === nearObject.dialogue ? 2500 : 8000);
    return () => clearTimeout(t);
  }, [dialogueText, nearObject, isPaused]);

  // Proximity triggers and Raghav NPC AI
  const checkProximity = (col, row) => {
    const map = MAPS[mapIdRef.current];
    const c = Math.floor(col), r = Math.floor(row);
    const within = (o, range) => Math.hypot(o.col + 0.5 - col, o.row + 0.5 - row) <= range;
    setCloseSpots(map.spots.filter(sp => within(sp, GLOW_RANGE)).map(sp => sp.id).join(' '));
    let foundNearby = map.spots.find(sp => within(sp, SPOT_RANGE)) || warpSpotAt(col, row);

    if (mapIdRef.current === 'room') {
      // 🐈 Easter egg: the wandering cat (standing on cat tile)
      const cat = CAT_SPOTS[catSpot];
      if (within(cat, SPOT_RANGE)) {
        foundNearby = {
          id: 'cat',
          title: '??? · A Cat',
          symbol: '🐈',
          dialogue: "It owns this room.",
          inspectPrompt: 'PET THE CAT'
        };
      }

      // Inspect Raghav himself (standing next to him, when he's home)
      const rp = raghavBrain.current.pos;
      const ls = liveStatusRef.current;
      const home = !(ls?.place === 'away' || ls?.place?.startsWith('town'));
      if (!foundNearby && home && within(rp, rp.col === 9.85 ? 1.1 : RAGHAV_RANGE)) {
        foundNearby = {
          id: 'profile',
          title: 'Raghav · The Developer',
          symbol: '🧑‍💻',
          dialogue: ls ? `Right now: ${ls.emoji} ${ls.text}${ls.detail ? ` (${ls.detail})` : ''}` : "That's me. Say hi!",
          inspectPrompt: 'TALK'
        };
      }
    }

    if (foundNearby) {
      if (nearObjectRef.current?.id !== foundNearby.id) {
        setDialogueText(foundNearby.dialogue);
        nearObjectRef.current = foundNearby;
        setNearObject(foundNearby);
      }
    } else {
      if (nearObjectRef.current !== null) {
        setDialogueText('');
        nearObjectRef.current = null;
        setNearObject(null);
      }
    }

    // 📍 Section discovery notification: shows for 3s, reappears only after 10s cooldown upon re-entering
    const currentSection = getZoneAt(c, r);
    const newSectionId = currentSection ? currentSection.id : null;

    if (newSectionId !== currentSectionIdRef.current) {
      currentSectionIdRef.current = newSectionId;
      if (currentSection) {
        const lastTime = lastSectionTimesRef.current[currentSection.id] || 0;
        const now = Date.now();
        if (now - lastTime >= 10000) {
          lastSectionTimesRef.current[currentSection.id] = now;
          setActiveSectionBanner(currentSection);
          if (sectionBannerTimerRef.current) clearTimeout(sectionBannerTimerRef.current);
          sectionBannerTimerRef.current = setTimeout(() => {
            setActiveSectionBanner(null);
          }, 3000);
        }
      }
    }
  };

  // Light up whatever is close to where the player starts
  useEffect(() => {
    if (gameStarted) checkProximity(playerCoords.current.col, playerCoords.current.row);
  }, [gameStarted]);

  // A door's standing tile acts like an activity spot: A/E walks through it
  const warpSpotAt = (col, row) => {
    const warp = getWarpAt(col, row);
    if (!warp) return null;
    const dest = MAPS[warp.to];
    return {
      id: `warp:${warp.to}`,
      warp,
      title: dest.name,
      symbol: '🚪',
      dialogue: `🚪 ${warp.label}: walk ${warp.dir} or press A to go to ${dest.name}.`,
      inspectPrompt: warp.label,
    };
  };

  // Walk through a door: fade out, swap the map, place the player, fade in
  const doWarp = (warp) => {
    if (warpingRef.current) return;
    warpingRef.current = true;
    setIsWarping(true);
    if (isAudioEnabledRef.current) playSound('chime');
    clickTarget.current = null;
    heldThroughDoor.current = { ...keysPressed.current };
    keysPressed.current = {};
    setTimeout(() => {
      const dest = MAPS[warp.to];
      for (const w of dest.warps) new Image().src = MAPS[w.to].background; // so the next door opens at once
      // leaving town mid-story: Raghav goes home too
      if (campStoryRef.current) setCampStory(null);
      setTownRaghav(null);
      townPosRef.current = null;
      if (warp.to === 'room' && !greetedBackRef.current) {
        greetedBackRef.current = true;
        Object.assign(raghavBrain.current, {
          mode: 'idle', path: [], current: null,
          script: [{ goal: 'player', face: 'player', thought: '👋 welcome back!', ms: 2500 }],
        });
      }
      setActiveMap(warp.to);
      mapIdRef.current = warp.to;
      setMapId(warp.to);
      playerCoords.current = { col: warp.toCol + 0.5, row: warp.toRow + 0.5 };
      directionRef.current = warp.toDir;
      setDirection(warp.toDir);
      nearObjectRef.current = null;
      setNearObject(null);
      currentSectionIdRef.current = null;
      setDialogueText('');
      checkProximity(playerCoords.current.col, playerCoords.current.row);
      setActiveSectionBanner({ id: `map-${warp.to}`, name: dest.name, icon: dest.icon });
      if (sectionBannerTimerRef.current) clearTimeout(sectionBannerTimerRef.current);
      sectionBannerTimerRef.current = setTimeout(() => setActiveSectionBanner(null), 3000);
      setTimeout(() => { setIsWarping(false); warpingRef.current = false; }, 250);
    }, 250);
  };

  // Talking to him: something he really thinks, out of what he wrote in MY STUFF
  const talk = () => {
    const t = talkRef.current;
    const lines = smallTalk({ ...moodRef.current, content: getContent() }).filter(l => l !== t.last);
    if (lines.length) t.last = lines[Math.floor(Math.random() * lines.length)];
    setDialogueText(`🧑‍💻 [Raghav]: ${t.last}`);
    callRaghav('💬');
    if (isAudioEnabledRef.current) playSound('chime');
  };

  // Beating him on Real Life puts your name on the trophy, for everyone to see
  const winTrophy = async (game) => {
    unlockBadge('Beat Raghav IRL');
    try {
      const res = await fetch(TROPHIES_URL, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: playerName, game }),
      });
      if (!res.ok) throw new Error(res.status);
      pushToast('🏆 You beat him for real! Your name is on the trophy', '#ffd166');
    } catch { pushToast("🏆 You beat him for real! (The engraver is out: your name wasn't saved)", '#ffd166'); }
  };
  useEffect(() => {
    if (soccerMatchEnd && soccerDifficulty === 'real' && soccerPlayerScore > soccerAIScore) winTrophy('football');
  }, [soccerMatchEnd]);

  // Raghav walks up to the player (or turns round if he's already there) and stays a while
  const callRaghav = (thought) => {
    const place = liveStatusRef.current?.place;
    if (place === 'away' || place?.startsWith('town')) return;
    const s = raghavBrain.current, p = playerCoords.current;
    const coming = [s.script[0], s.current].find(step => step?.goal === 'player');
    if (coming) { coming.thought = thought; return; } // already on his way
    if (Math.hypot(s.pos.col + 0.5 - p.col, s.pos.row + 0.5 - p.row) > 1.7) {
      Object.assign(s, { mode: 'idle', path: [], current: null, script: [{ goal: 'player', face: 'player', thought, ms: 9000, hurry: true }] });
      setRaghavThought(null);
      return;
    }
    s.mode = 'acting';
    s.actUntil = Date.now() + 9000;
    setRaghavDirection(faceToward({ col: s.pos.col + 0.5, row: s.pos.row + 0.5 }, p));
    setRaghavThought(thought);
  };

  const respawn = () => {
    setDead(false); setSuttas(0); setBeers(0); setSmoking(0); setSlowed(false); setTipsy(0);
    setIsRiding(false);
    setEnergyLevel(100);
    doWarp({ to: 'room', toCol: 7, toRow: 5, toDir: 'down' });
    pushToast('☕ Second life. Chai only this time.');
  };

  const campSeated = campStory?.phase === 'arriving' || campStory?.phase === 'telling';
  const otherPopup = !gameStarted || introOpen || isPaused || campSeated || showFullscreenSoccer || showFullscreenBiking || dead || showMyStuff || Boolean(album) || Boolean(sheet) || showCarousel || showPool || showVisitorGallery || showKitchen || showTrivia || showMangaLounge || showGuestbookSubmit || showClimbingQTE || showTacticalBlueprints || showPCProjects || Boolean(activeGameStation) || Boolean(selectedGalleryProfile) || Boolean(selectedVisitorReview) || Boolean(activeItemId);
  const questDone = otherPopup ? null : doneQuests[0];
  const isModalOpen = otherPopup || Boolean(questDone);
  useEffect(() => { if (questDone) playSound('stadium'); }, [questDone]);

  // Closing an activity: Raghav tells one of his own stories about it, if he wrote any
  useEffect(() => {
    if (isModalOpen || !activityRef.current) return;
    const spot = activityRef.current;
    activityRef.current = null;
    const lines = spot === 'trekking' ? [] : storiesAt(spot); // the campfire has its own way
    if (!lines.length) return;
    const i = loreIdxRef.current[spot] || 0;
    loreIdxRef.current[spot] = i + 1;
    setDialogueText(`🧑‍💻 [Raghav]: ${lines[i % lines.length]}`);
  }, [isModalOpen]);

  popupRef.current = isModalOpen;
  moodRef.current = { name: playerName, smoking: Boolean(smoking), tipsy: Boolean(tipsy), note };

  // Tell the page when an in-game popup (trivia, kitchen, diary, minigames…)
  // is open. On phones, index.css then expands the game screen to fill the
  // display — popups are positioned inside it and were cramped into ~300px.
  // (the item-inspect card is App's own fixed overlay, so it doesn't count)
  const popupOpen = gameStarted && isModalOpen && !isPaused && !activeItemId && !campSeated;
  useEffect(() => {
    document.body.classList.toggle('game-popup-open', popupOpen);
    return () => document.body.classList.remove('game-popup-open');
  }, [popupOpen]);

  // ── 3D view (V or the corner button). three.js only loads once it's wanted. ──
  const [view3D, setView3D] = useState(() => {
    try { return localStorage.getItem('raghav_rpg_view') === '3d'; } catch { return false; }
  });
  const [World3D, setWorld3D] = useState(null);
  const [gpuResets, setGpuResets] = useState(0); // part of the key: a reset rebuilds the 3D view
  const in3D = view3D && Boolean(World3D);

  // The room's left wall is straight in 3D and slanted in the painting. Going back
  // to 2D from the corner behind the slant, step to the nearest free floor.
  useEffect(() => {
    setStraightWalls(in3D);
    const p = playerCoords.current;
    if (in3D || !isBlocked(mapIdRef.current, p.col, p.row)) return;
    let best = null;
    for (let col = 0.5; col < MAP_COLS; col += 0.25) for (let row = 0.5; row < MAP_ROWS; row += 0.25) {
      const d = Math.hypot(col - p.col, row - p.row);
      if ((!best || d < best.d) && !isBlocked(mapIdRef.current, col, row)) best = { col, row, d };
    }
    if (!best) return;
    playerCoords.current = { col: best.col, row: best.row };
    moveActor(playerElRef.current, best.col, best.row);
  }, [in3D]);

  const switchView = (to3D) => {
    setView3D(to3D);
    try { localStorage.setItem('raghav_rpg_view', to3D ? '3d' : '2d'); } catch { /* storage blocked: lasts this session */ }
  };
  // Back to 2D for now. The saved choice stays 3D, so the next visit tries again.
  const fail3D = (reason) => {
    setView3D(false);
    pushToast(reason === 'webgl'
      ? '🕹️ 3D needs WebGL. Turn on hardware acceleration in your browser'
      : "🕹️ 3D didn't load. Reload the page to try again");
  };
  // The graphics chip was reset (sleep, driver restart, too many tabs): rebuild, give up after 3
  const lost3D = () => (gpuResets < 3 ? setGpuResets(n => n + 1) : fail3D('load'));

  useEffect(() => {
    if (!view3D || World3D || !gameStarted) return;
    let cancelled = false;
    const load = () => import('./World3D');
    load()
      .catch(() => new Promise(ok => setTimeout(ok, 1200)).then(load))
      .then(m => { if (!cancelled) setWorld3D(() => m.default); })
      .catch(() => { if (!cancelled) fail3D('load'); });
    return () => { cancelled = true; };
  }, [view3D, World3D, gameStarted]);

  useEffect(() => {
    if (isModalOpen) return;
    const onKey = (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (['INPUT', 'TEXTAREA'].includes(e.target?.tagName)) return;
      const key = (e.key || '').toLowerCase();
      if (key === 'v') switchView(!view3D);
      if (key === 'q') setSheet('quests');
      if (key === 't') setSheet('goto');
      if (key === 'h') setTour(!touring);
      if (key === 'n') skipLead();
      if (key === 'm') toggleAudio();
      if (key === 'g' && GRID_ALLOWED) setShowGrid(on => !on);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isModalOpen, view3D, guide, lead?.key, isAudioEnabled, Boolean(townRaghav)]);

  // Dev-only console hook for testing: __dw.warp({to, toCol, toRow, toDir}), __dw.pos.current
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    window.__dw = { warp: doWarp, pos: playerCoords, mapId: mapIdRef, raghav: raghavBrain };
  });

  // Clear any stuck inputs when modal opens or closes
  useEffect(() => {
    keysPressed.current = {};
    clickTarget.current = null;
    setFrame(0);
  }, [isModalOpen]);

  // Keyboard controls listener
  useEffect(() => {
    if (!gameStarted) return;

    const handleKeyDown = (e) => {
      const key = e.key.toLowerCase();
      
      // Game keys must not scroll the page underneath the console — while
      // walking or inside any popup (e.g. the football chalkboard has no
      // arrow navigation, so arrows fell through and scrolled the page).
      // Text fields keep their arrows; focused buttons keep Space.
      const tag = e.target && e.target.tagName;
      const typing = tag === 'INPUT' || tag === 'TEXTAREA';
      const onControl = typing || tag === 'BUTTON' || tag === 'SELECT';
      if ((e.key.startsWith('Arrow') && !typing) || (e.key === ' ' && !onControl)) e.preventDefault();

      if (isModalOpen) {
        // Paused: arrows & WASD navigate selection menus, never move character
        keysPressed.current = {};
        clickTarget.current = null;
        return;
      }

      if (e.key === 'ArrowUp') keysPressed.current['w'] = true;
      if (e.key === 'ArrowDown') keysPressed.current['s'] = true;
      if (e.key === 'ArrowLeft') keysPressed.current['a'] = true;
      if (e.key === 'ArrowRight') keysPressed.current['d'] = true;
      
      if (e.key.startsWith('Arrow')) clickTarget.current = null; // steering drops a tapped route
      if (['w', 'a', 's', 'd'].includes(key)) {
        keysPressed.current[key] = true;
        clickTarget.current = null;
      }
      
      if (['e', ' ', 'b'].includes(key)) {
        keysPressed.current[key] = true;
      }

      // Konami wwssadadba
      konamiKeyHistory.current.push(key);
      if (konamiKeyHistory.current.length > 10) {
        konamiKeyHistory.current.shift();
      }
      const seq = konamiKeyHistory.current.join('');
      if (seq === 'wwssadadba') {
        playSound('konami');
        setDialogueText("✨ SECRET KONAMI CODE UNLOCKED! Cheats Activated: +99 Charisma. Side Quest Complete!");
        setKonamiUnlocked(true);
        quest('konami');
      }
    };

    const handleKeyUp = (e) => {
      const key = e.key.toLowerCase();
      if (e.key === 'ArrowUp') keysPressed.current['w'] = false;
      if (e.key === 'ArrowDown') keysPressed.current['s'] = false;
      if (e.key === 'ArrowLeft') keysPressed.current['a'] = false;
      if (e.key === 'ArrowRight') keysPressed.current['d'] = false;
      if (['w', 'a', 's', 'd', 'e', ' ', 'b'].includes(key)) {
        keysPressed.current[key] = false;
      }
      heldThroughDoor.current[{ arrowup: 'w', arrowdown: 's', arrowleft: 'a', arrowright: 'd' }[key] || key] = false;
    };

    // Alt-tab / switching tabs while holding a key never delivers its keyup —
    // drop all held keys so the avatar doesn't keep walking on return.
    const handleBlur = () => {
      keysPressed.current = {};
      heldThroughDoor.current = {};
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [gameStarted, isModalOpen]);

  // Continuous game loop
  useEffect(() => {
    if (!gameStarted) return;
    let animId;
    let lastTime = performance.now();

    const gameLoop = () => {
      // Speeds below are tuned per 60fps frame; scale by real elapsed time so
      // walking pace is the same on 30fps phones and 120Hz screens. Capped at
      // 3 frames so a long hitch can't step the player through a wall.
      const now = performance.now();
      const dt = Math.min(3, (now - lastTime) / (1000 / 60));
      lastTime = now;

      // Pause character when reading or in any modal
      if (isModalOpen) {
        keysPressed.current = {};
        clickTarget.current = null;
        animId = requestAnimationFrame(gameLoop);
        return;
      }

      // 1. Calculate dynamic player speed (caffeine boost, bike, ⚡ Reflexes stat)
      // Reflexes perk: each point above 5 = +2% move speed (15 pts → +20%).
      const reflexMult = 1 + (playerStats.reflexes - 5) * 0.02;
      // Stamina perk: each point above 5 drains the energy bar 6% slower.
      const drainMult = Math.max(0.4, 1 - (playerStats.stamina - 5) * 0.06);
      let baseSpeed = 0.08 * reflexMult;
      if (caffeineTimer > 0) {
        baseSpeed = 0.12 * reflexMult; // 1.5x speed boost from Caffeine Surge!
      }

      if (isRiding) {
        baseSpeed = (caffeineTimer > 0 ? 0.20 : 0.16) * reflexMult; // Even faster if caffeinated!
        // Drains energyLevel faster when biking!
        if (Math.random() < 0.008 * drainMult * dt) {
          setEnergyLevel(prev => {
            const next = Math.max(0, prev - 1);
            if (next === 0) {
              setIsRiding(false); // dismount bike if out of energy!
              setDialogueText("💤 [Exhausted]: You ran out of Stamina/Energy! Dismounted bike.");
              playSound('thump');
            }
            return next;
          });
        }
      } else {
        // slow normal walking energyLevel drain (💪 Stamina makes it slower)
        if (Math.random() < 0.002 * drainMult * dt) {
          setEnergyLevel(prev => Math.max(0, prev - 1));
        }
      }
      if (slowedRef.current) baseSpeed *= 0.45; // two suttas: no lungs left
      baseSpeed *= dt;

      let dx = 0;
      let dy = 0;
      let newDir = directionRef.current;
      let isMoving = false;
      if (clickTarget.current || Object.values(keysPressed.current).some(Boolean)) {
        movedAtRef.current = Date.now();
        askedIdleRef.current = false;
      }

      // WASD / Arrow
      const steering = (k) => keysPressed.current[k] && !heldThroughDoor.current[k];
      if (steering('w')) { dy = -baseSpeed; newDir = 'up'; isMoving = true; }
      else if (steering('s')) { dy = baseSpeed; newDir = 'down'; isMoving = true; }
      
      if (steering('a')) { dx = -baseSpeed; newDir = 'left'; isMoving = true; }
      else if (steering('d')) { dx = baseSpeed; newDir = 'right'; isMoving = true; }

      if (dx && dy) { dx *= Math.SQRT1_2; dy *= Math.SQRT1_2; } // diagonals aren't faster
      if (tipsyRef.current && isMoving) { // two beers: no straight lines
        const a = Math.sin(now / 480) * (tipsyRef.current > 2 ? 1 : 0.55);
        [dx, dy] = [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)];
      }

      // Interact inspect (Intercept Bike, Soccer Net, Arcade Cabinet for choice selections)
      if (keysPressed.current['e'] || keysPressed.current[' ']) {
        if (nearObjectRef.current) {
          const near = nearObjectRef.current;
          const type = near.action || near.id;
          if (near.action && type !== 'cards' && type !== 'takes') activityRef.current = near.id; // he may have a story about it
          const own = near.album && albumEntries(ALBUMS[near.album], getContent()).length > 0;

          if (!near.warp) { markSeen(near.id); visit(near.id); }
          if (near.warp) {
            doWarp(near.warp);
            keysPressed.current['e'] = false;
            keysPressed.current[' '] = false;
          }
          else if (near.link) {
            // Runs a frame after the key/tap, which still counts as a user
            // gesture; if a strict browser blocks the tab anyway, show the URL
            // (no 'noopener' feature: it makes window.open return null even on
            // success, so the opener is cut by hand instead)
            const tab = window.open(near.link, '_blank');
            if (tab) tab.opener = null;
            setDialogueText(tab === null
              ? `📮 Your browser blocked the new tab. Find Raghav at ${near.link.replace(/^https:\/\/(www\.)?/, '')}`
              : (near.linkDone || near.dialogue));
            keysPressed.current['e'] = false;
            keysPressed.current[' '] = false;
          }
          else if (type === 'panda') {
            const here = mapIdRef.current, had = progressRef.current;
            if (had[`panda.${here}`]) setDialogueText('🐼 Just the dent where the panda was sitting. You have it already.');
            else {
              quest(`panda.${here}`);
              const found = ['room', 'town', 'beach'].filter(m => m === here || had[`panda.${m}`]).length;
              setDialogueText(`🐼 You found a little panda! ${found} of 3. Raghav won one just like it at Imagicaa, first try.`);
              if (isAudioEnabledRef.current) playSound('chime');
            }
            keysPressed.current['e'] = false;
            keysPressed.current[' '] = false;
          }
          else if (type === 'cards') {
            // A card trick, one step per press. Raghav comes over to do it.
            const i = loreIdxRef.current[near.id] || 0;
            if (i % 4 === 1) cardRef.current = CARDS[Math.floor(Math.random() * CARDS.length)];
            const card = cardRef.current;
            setDialogueText([
              '🃏 [Raghav]: Wait, I have to show you this. Pick a card, any card!',
              `🃏 You take the ${card}, put it back, and he shuffles far too well.`,
              `🃏 [Raghav]: Don't tell me… the ${card}?`,
              '🃏 It is your card. No, he will not tell you how it works.',
            ][i % 4]);
            loreIdxRef.current[near.id] = i + 1;
            if (i % 4 === 3) quest('card');
            callRaghav(['🃏 pick a card!', '🔀 shuffling…', '🤔 hmm…', '😏 magic.'][i % 4]);
            if (isAudioEnabledRef.current) playSound('chime');
            keysPressed.current['e'] = false;
            keysPressed.current[' '] = false;
          }
          else if (type === 'takes') {
            const takes = getContent().takes.map(t => t.text);
            const fresh = takes.filter(t => t !== talkRef.current.last);
            const take = fresh.length ? fresh[Math.floor(Math.random() * fresh.length)] : takes[0];
            talkRef.current.last = take;
            setDialogueText(take ? `🌶️ "${take}"` : '🌶️ The jar is empty. Raghav is still choosing which fight to start.');
            if (take) quest('takes');
            if (take && isAudioEnabledRef.current) playSound('chime');
            keysPressed.current['e'] = false;
            keysPressed.current[' '] = false;
          }
          else if (['travel', 'now', 'trophies'].includes(type)) {
            setSheet(type);
            keysPressed.current['e'] = false;
            keysPressed.current[' '] = false;
          }
          else if (type === 'album' || own) {
            setAlbum(near.album);
            keysPressed.current['e'] = false;
            keysPressed.current[' '] = false;
          }
          else if (near.id === 'beach-rocks' && deliver()) {
            keysPressed.current['e'] = false;
            keysPressed.current[' '] = false;
          }
          else if (near.lore) {
            // Lore spots: each press shows the next line, then loops
            const i = loreIdxRef.current[near.id] || 0;
            const lines = near.id === 'beach-rocks' // a new order every time round
              ? [near.lore[0], ...SUNSET_QUOTES.map(q => `🌅 [Raghav]: ${q}`)]
              : [...storiesAt(near.id), ...near.lore]; // his own stories first
            if (near.id === 'music' && liveSongRef.current) lines.unshift(`🎵 On repeat right now: ${liveSongRef.current.title}`);
            setDialogueText(lines[i % lines.length]);
            loreIdxRef.current[near.id] = i + 1;
            if (near.energy) setEnergyLevel(e => Math.max(0, Math.min(100, e + near.energy)));
            if (near.badge) unlockBadge(near.badge);
            if (near.quest) quest(near.quest);
            if (isAudioEnabledRef.current) playSound('chime');
            keysPressed.current['e'] = false;
            keysPressed.current[' '] = false;
          }
          else if (type.startsWith('project:')) {
            setShowPCProjects(true);
            selectPcProject(type.slice('project:'.length));
            keysPressed.current['e'] = false;
            keysPressed.current[' '] = false;
          }
          else
          
          if (type === 'bike') {
            setActiveGameStation('bike');
            keysPressed.current['e'] = false;
            keysPressed.current[' '] = false;
          }
          else if (type === 'football' || type === 'tacticboard') {
            setShowTacticalBlueprints(true);
            keysPressed.current['e'] = false;
            keysPressed.current[' '] = false;
          }
          else if (type === 'arcade' || type === 'anime') {
            setShowMangaLounge(true);
            keysPressed.current['e'] = false;
            keysPressed.current[' '] = false;
          }
          else if (type === 'gallery' || type === 'bulletin') {
            // Open Photo Frame Wall Gallery & Guestbook
            setShowVisitorGallery(true);
            keysPressed.current['e'] = false;
            keysPressed.current[' '] = false;
          }
          else if (type === 'pool') {
            setShowPool(true);
            keysPressed.current['e'] = false;
            keysPressed.current[' '] = false;
          }
          else if (type === 'trekking') {
            // Campfire story: Raghav walks out of the house to tell it. If his
            // live status says he is away, go straight to the trek log.
            if (liveStatusRef.current?.place === 'away') {
              setAlbum('treks');
            } else if (!campStoryRef.current) {
              setCampStory({ phase: 'arriving', line: 0 });
              setDialogueText(townPosRef.current ? '⛺ You sit down by the fire. Raghav clears his throat.' : '⛺ You sit down by the fire… the door of the house opens.');
            }
            keysPressed.current['e'] = false;
            keysPressed.current[' '] = false;
          }
          else if (FOOD_PLACES[type]) {
            // Open Cyber Bistro Kitchen Menu!
            setFoodPlace(type);
            setShowKitchen(true);
            keysPressed.current['e'] = false;
            keysPressed.current[' '] = false;
          }
          else if (type === 'bouldering') {
            // Start QTE Climbing minigame / Hangboard stats
            setQteProgress(0);
            setQteStatus('playing');
            const keysList = QTE_KEYS;
            const initialRandom = keysList[Math.floor(Math.random() * keysList.length)];
            setQteKey(initialRandom);
            setBoulderingTab('climb');
            setShowClimbingQTE(true);
            keysPressed.current['e'] = false;
            keysPressed.current[' '] = false;
          }
          else if (type === 'computerglowing') {
            // Open PC live showcase!
            setShowPCProjects(true);
            selectPcProject('tech');
            keysPressed.current['e'] = false;
            keysPressed.current[' '] = false;
          }
          else if (type === 'profile') {
            // The first press opens his character file, after that he talks
            if (deliver()) callRaghav('😌 finally');
            else if (talkRef.current.count++ % 6 === 0) handleInspect('profile');
            else talk();
            keysPressed.current['e'] = false;
            keysPressed.current[' '] = false;
          }
          else if (type === 'cat') {
            // 🐈 Pet the cat — it has opinions, then relocates.
            playSound('meow');
            const catLines = [
              "🐈 Mrrrp! The cat headbutts your hand approvingly.",
              "🐈 Purrrrrr… the cat kneads the floor like dough.",
              "🐈 The cat flops over and shows its belly. It's a trap.",
              "🐈 The cat slow-blinks at you. In cat, that means 'I love you'.",
              "🐈 The cat bites you gently, then licks the same spot. Cats.",
            ];
            setDialogueText(catLines[petCount % catLines.length]);
            const nextPets = petCount + 1;
            setPetCount(nextPets);
            quest('cat');
            if (nextPets === 5) {
              unlockBadge('Cat Whisperer');
            }
            // After a couple of pets the cat saunters off to a new spot
            if (nextPets % 2 === 0) {
              setCatSpot(s => (s + 1) % CAT_SPOTS.length);
            }
            keysPressed.current['e'] = false;
            keysPressed.current[' '] = false;
          }
          else {
            handleInspect(nearObjectRef.current.id);
            keysPressed.current['e'] = false;
            keysPressed.current[' '] = false;
          }
        }
      }

      // Click pathing
      if (clickTarget.current && !isMoving) {
        const destC = clickTarget.current.col;
        const destR = clickTarget.current.row;
        const diffX = destC - playerCoords.current.col;
        const diffY = destR - playerCoords.current.row;
        const dist = Math.sqrt(diffX * diffX + diffY * diffY);

        if (dist > 0.1) {
          isMoving = true;
          // Straight at the waypoint: findRoute checked that this line is free
          dx = (diffX / dist) * Math.min(baseSpeed, dist);
          dy = (diffY / dist) * Math.min(baseSpeed, dist);
          if (Math.abs(diffX) > Math.abs(diffY)) newDir = dx > 0 ? 'right' : 'left';
          else newDir = dy > 0 ? 'down' : 'up';
        } else {
          // reached this waypoint: head for the next one on the route
          clickTarget.current = clickPath.current.shift() || null;
        }
      }

      if (isMoving) {
        if (newDir !== directionRef.current) {
          directionRef.current = newDir;
          setDirection(newDir);
        }
        
        // One axis at a time, so the player slides along furniture
        const pos = playerCoords.current;
        const stuck = isBlocked(mapIdRef.current, pos.col, pos.row); // then let them walk out
        const tryMove = (mx, my) => {
          if (!mx && !my) return;
          if (stuck || !isBlocked(mapIdRef.current, pos.col + mx, pos.row + my)) {
            pos.col = Math.min(MAP_COLS - 0.5, Math.max(0.5, pos.col + mx));
            pos.row = Math.min(MAP_ROWS - 0.5, Math.max(0.5, pos.row + my));
            return;
          }
          const text = getFurnitureDialogue(Math.floor(pos.col + Math.sign(mx) * 0.4), Math.floor(pos.row + FEET + Math.sign(my) * 0.4));
          if (text) setDialogueText(text);
          if (isAudioEnabledRef.current && Math.abs(mx + my) > 0.01) playSound('thump');
          // Grazing a corner on a tapped route: slide past it, give up if really stopped
          if (clickTarget.current && Math.abs(mx + my) > baseSpeed * 0.7) clickTarget.current = null;
        };
        tryMove(dx, 0);
        tryMove(0, dy);

        stepAccumulator.current += baseSpeed;
        setFrame(Math.floor(stepAccumulator.current / 0.25) % 4);

        const now = Date.now();
        if (isAudioEnabledRef.current && now - lastStepSound.current > 350) {
          playSound('step');
          lastStepSound.current = now;
        }

        moveActor(playerElRef.current, playerCoords.current.col, playerCoords.current.row);
        checkProximity(playerCoords.current.col, playerCoords.current.row);

        // 🚪 Doors: walking toward the door from its standing tile goes through
        const warp = getWarpAt(playerCoords.current.col, playerCoords.current.row);
        if (warp && newDir === warp.dir && !clickTarget.current) doWarp(warp);
      } else {
        setFrame(0);
      }

      animId = requestAnimationFrame(gameLoop);
    };

    animId = requestAnimationFrame(gameLoop);
    return () => cancelAnimationFrame(animId);
    // isModalOpen must be a dependency: the loop reads it from this closure, and
    // if the loop was last rebuilt while a popup was open (e.g. the cat moved
    // meanwhile) it kept "seeing" the popup and froze the player after closing
  }, [gameStarted, isModalOpen, isRiding, caffeineTimer, playerStats, catSpot, petCount, raidCount]);
  // --- standalone ⚽ 1V1 SOCCER DUEL ARCADE PORTAL SYSTEM ---
  useEffect(() => {
    if (!showFullscreenSoccer) return;
    let animId;
    let timerInterval;
    let isLoaded = false;
    let isMatchEnded = false;
    let kickoffCountdown = 3;
    let inKickoff = true;
    let countdownTimer = null;

    // Grid percentage metrics
    let pCol = 9; 
    let pRow = 50;
    let aiCol = 89;
    let aiRow = 50;
    let bCol = 50; 
    let bRow = 50;
    let bVelCol = 0; 
    let bVelRow = 0;
    let fsFrameAccumulator = 0;
    let aiFrameAccumulator = 0;
    let aiThinkFrames = 0;
    let decidedAiDx = 0;
    let decidedAiDy = 0;
    let decidedAiDir = 'left';
    let decidedAiMoving = false;

    const resetPlayersAndBall = () => {
      pCol = 9;
      pRow = 50;
      aiCol = 89;
      aiRow = 50;
      bCol = 50;
      bRow = 50;
      bVelCol = 0;
      bVelRow = 0;
      aiThinkFrames = 0;
      decidedAiDx = 0;
      decidedAiDy = 0;
      decidedAiDir = 'left';
      decidedAiMoving = false;
      setFsPlayerPos({ col: 9, row: 50 });
      setFsAIPlayerPos({ col: 89, row: 50 });
      setFsBallPos({ col: 50, row: 50 });
    };

    const runKickoff = () => {
      inKickoff = true;
      kickoffCountdown = 3;
      resetPlayersAndBall();
      setFsSoccerCountdown(3);
      setDialogueText("🚦 READY... 3");
      
      if (countdownTimer) clearInterval(countdownTimer);
      
      countdownTimer = setInterval(() => {
        if (isPausedRef.current) return;
        kickoffCountdown -= 1;
        if (kickoffCountdown === 2) {
          setFsSoccerCountdown(2);
          setDialogueText("🚦 READY... 2");
        } else if (kickoffCountdown === 1) {
          setFsSoccerCountdown(1);
          setDialogueText("🚦 READY... 1");
        } else if (kickoffCountdown <= 0) {
          clearInterval(countdownTimer);
          setFsSoccerCountdown("GO!");
          inKickoff = false;
          setDialogueText("⚽ PLAY! Match in action!");
          setTimeout(() => setFsSoccerCountdown(null), 850);
        }
      }, 1000);
    };

    // Loading screen progression timer
    setSoccerLoading(true);
    setSoccerProgress(0);
    setSoccerMatchEnd(false);
    setSoccerPlayerScore(0);
    setSoccerAIScore(0);
    setFsSoccerTimer(90);
    resetPlayersAndBall();

    const loadInterval = setInterval(() => {
      setSoccerProgress(p => {
        if (p >= 100) {
          clearInterval(loadInterval);
          setSoccerLoading(false);
          isLoaded = true;
          runKickoff(); // Start initial kickoff countdown!
          
          // Match timer ticks down every second
          timerInterval = setInterval(() => {
            if (!inKickoff && !isMatchEnded && !isPausedRef.current) {
              setFsSoccerTimer(t => {
                if (t <= 1) {
                  clearInterval(timerInterval);
                  setSoccerMatchEnd(true);
                  isMatchEnded = true;
                  // Calculate match result
                  setSoccerPlayerScore(currPlayer => {
                    setSoccerAIScore(currAI => {
                      // Real Raghav never loses: he nicks a last-second winner
                      if (SOCCER_DIFFICULTY[soccerDifficulty].unbeatable && currPlayer >= currAI) {
                        setSoccerResult('DEFEAT');
                        setDialogueText("⏱️ Raghav scores a last-second winner. Real Raghav does not lose.");
                        return currPlayer + 1;
                      }
                      if (currPlayer > currAI) setSoccerResult('VICTORY');
                      else if (currPlayer < currAI) setSoccerResult('DEFEAT');
                      else setSoccerResult('DRAW');
                      return currAI;
                    });
                    return currPlayer;
                  });
                  return 0;
                }
                return t - 1;
              });
            }
          }, 1000);
          
          return 100;
        }
        return p + 10;
      });
    }, 150);

    const keys = {};
    const handleDown = (e) => {
      const k = e.key.toLowerCase();
      if (['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright'].includes(k)) {
        e.preventDefault(); // arrows must steer, not scroll the page
        keys[k] = true;
      }
      if (e.key === 'Escape' || k === 'b') {
        setShowFullscreenSoccer(false);
      }
    };
    const handleUp = (e) => {
      keys[e.key.toLowerCase()] = false;
    };
    
    window.addEventListener('keydown', handleDown);
    window.addEventListener('keyup', handleUp);
    
    const tick = () => {
      // Check if loading or game ended or in kickoff countdown (or START-paused)
      if (!isLoaded || isMatchEnded || inKickoff || isPausedRef.current) {
        if (isPausedRef.current) for (const k in keys) keys[k] = false;
        animId = requestAnimationFrame(tick);
        return;
      }

      // 1. Dynamic player speed (slower deliberately as requested)
      let speed = caffeineTimer > 0 ? 0.95 : 0.65;
      let dx = 0;
      let dy = 0;
      let moving = false;
      let dir = fsDirection;
      
      if (keys['w'] || keys['arrowup']) { dy = -speed; dir = 'up'; moving = true; }
      else if (keys['s'] || keys['arrowdown']) { dy = speed; dir = 'down'; moving = true; }
      if (keys['a'] || keys['arrowleft']) { dx = -speed; dir = 'left'; moving = true; }
      else if (keys['d'] || keys['arrowright']) { dx = speed; dir = 'right'; moving = true; }
      
      if (moving) {
        fsFrameAccumulator += 0.25;
        setFsFrame(Math.floor(fsFrameAccumulator / 0.55) % 4);
        setFsDirection(dir);
      } else {
        setFsFrame(0);
      }
      
      // Move player and keep bounded in fullscreen field coordinates
      pCol = Math.max(7, Math.min(88, pCol + dx));
      pRow = Math.max(12, Math.min(88, pRow + dy));

      // 2. Opponent Sprite (Raghav in red/black jersey) chases ball. Speed and
      // reaction delay come from how serious he is (../soccer.js)
      aiThinkFrames += 1;
      if (aiThinkFrames >= SOCCER_DIFFICULTY[soccerDifficulty].think) {
        aiThinkFrames = 0;
        const move = chase(soccerDifficulty, { col: aiCol, row: aiRow }, { col: bCol, row: bRow, vc: bVelCol, vr: bVelRow });
        decidedAiDx = move.dc;
        decidedAiDy = move.dr;
        decidedAiDir = move.dir;
        decidedAiMoving = move.moving;
      }

      aiCol = Math.max(7, Math.min(88, aiCol + decidedAiDx));
      aiRow = Math.max(12, Math.min(88, aiRow + decidedAiDy));

      if (decidedAiMoving) {
        aiFrameAccumulator += 0.25;
        setFsAIFrame(Math.floor(aiFrameAccumulator / 0.55) % 4);
        setFsAIDirection(decidedAiDir);
      } else {
        setFsAIFrame(0);
      }
      
      // 3. Ball Decelerating roll friction (increased dampening friction to 0.915 for "heavy/harder" rolling feel)
      bVelCol *= 0.915;
      bVelRow *= 0.915;
      
      let nextBallC = bCol + bVelCol;
      let nextBallR = bRow + bVelRow;
      
      // 4. Soccer Ball wall bounces and BOTH Goal Nets check
      // Player Goal: Left (col <= 6), AI Goal: Right (col >= 94)
      if (nextBallC <= 6) {
        // Left Goal (Player Goal Net Y: 35% to 65%)
        if (nextBallR >= 35 && nextBallR <= 65) {
          playSound('thump');
          setSoccerAIScore(prev => {
            const next = prev + 1;
            if (next >= 3) {
              setSoccerMatchEnd(true);
              isMatchEnded = true;
              setSoccerResult('DEFEAT');
              clearInterval(timerInterval);
            }
            return next;
          });
          setDialogueText("🥅 Raghav scored in your Left Goal! Resetting kickoff...");
          runKickoff();
          nextBallC = 50;
          nextBallR = 50;
        } else {
          bVelCol = -bVelCol * 0.72;
          nextBallC = bCol + bVelCol;
        }
      }
      else if (nextBallC >= 94) {
        // Right Goal (AI Goal Net Y: 35% to 65%)
        if (nextBallR >= 35 && nextBallR <= 65 && SOCCER_DIFFICULTY[soccerDifficulty].unbeatable) {
          // Real Raghav clears every shot off the line
          playSound('thump');
          setDialogueText("🧤 Raghav clears it off the line. Nobody scores on real Raghav.");
          bVelCol = -Math.abs(bVelCol) * 1.1 - 1.2;
          bVelRow = (Math.random() - 0.5) * 1.5;
          nextBallC = 90;
        } else if (nextBallR >= 35 && nextBallR <= 65) {
          playSound('stadium');
          setShowGoalFlash(true);
          quest('goals');
          setSoccerPlayerScore(prev => {
            const next = prev + 1;
            if (next >= 3) {
              setSoccerMatchEnd(true);
              isMatchEnded = true;
              setSoccerResult('VICTORY');
              unlockBadge("Goal King");
              clearInterval(timerInterval);
            }
            return next;
          });
          setDialogueText("⚽ GOAL!!! You scored in Raghav's Right Goal!");
          setTimeout(() => setShowGoalFlash(false), 1600);
          
          runKickoff();
          nextBallC = 50;
          nextBallR = 50;
        } else {
          bVelCol = -bVelCol * 0.72;
          nextBallC = bCol + bVelCol;
        }
      }
      
      if (nextBallR < 12 || nextBallR > 88) {
        bVelRow = -bVelRow * 0.72;
        nextBallR = bRow + bVelRow;
      }
      
      bCol = nextBallC;
      bRow = nextBallR;
      
      // 5. Conserves Momentum transfer on Player approach collisions
      const distCol = bCol - pCol;
      const distRow = bRow - pRow;
      const dist = Math.sqrt(distCol*distCol + distRow*distRow);
      
      if (dist < 6.5) {
        const approach = Math.sqrt(dx*dx + dy*dy);
        // Boosted player kick power to make scoring satisfying and accessible
        const force = 1.30 + approach * 1.30;
        bVelCol = (distCol / (dist || 1)) * force;
        bVelRow = (distRow / (dist || 1)) * force;
        playSound('step');
      }

      // 6. Conserves Momentum transfer on Raghav approach collisions
      const aiDistCol = bCol - aiCol;
      const aiDistRow = bRow - aiRow;
      const aiDist = Math.sqrt(aiDistCol*aiDistCol + aiDistRow*aiDistRow);

      if (aiDist < 6.0) {
        // Raghav shoots at the left goal
        const shot = kick(soccerDifficulty, { col: bCol, row: bRow }, { col: pCol, row: pRow });
        bVelCol = shot.vc;
        bVelRow = shot.vr;
        playSound('step');
        setDialogueText(shot.scuffed ? "🧠 Raghav scuffs the kick!" : "🧠 Raghav takes a shot!");
      }
      
      setFsPlayerPos({ col: pCol, row: pRow });
      setFsAIPlayerPos({ col: aiCol, row: aiRow });
      setFsBallPos({ col: bCol, row: bRow });
      
      animId = requestAnimationFrame(tick);
    };
    
    tick();
    
    return () => {
      cancelAnimationFrame(animId);
      clearInterval(loadInterval);
      clearInterval(timerInterval);
      window.removeEventListener('keydown', handleDown);
      window.removeEventListener('keyup', handleUp);
    };
  }, [showFullscreenSoccer]);

  // --- standalone 🏍️ 1V1 MOTORBIKE CHAMPIONSHIP LOOP ---
  useEffect(() => {
    if (!showFullscreenBiking || !bikeSelected) return;
    let animId;
    let lapStart = Date.now();
    let timerInterval;
    let isRaceEnded = false;

    // Reset race states
    setPlayerLaps(0);
    setAiLaps(0);
    setLapTimer(0.0);
    setMotorbikeMatchEnd(false);
    
    let pCol = 50; 
    let pRow = 20; 
    let aiCol = 50;
    let aiRow = 23; // side by side start!
    
    let pVelC = 0;
    let pVelR = 0;
    let aiVelC = 0;
    let aiVelR = 0;
    
    let cpActive = 1; 
    let aiCpActive = 1;
    let fsFrameAccumulator = 0;
    let aiFrameAccumulator = 0;
    
    // AI Waypoint node indexes
    const waypoints = [
      { col: 15, row: 20 },
      { col: 15, row: 80 },
      { col: 85, row: 80 },
      { col: 85, row: 20 }
    ];
    let aiNodeIdx = 0;

    const keys = {};
    const handleDown = (e) => {
      const k = e.key.toLowerCase();
      if (['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright'].includes(k)) {
        e.preventDefault(); // arrows must steer, not scroll the page
        keys[k] = true;
      }
      if (e.key === 'Escape' || k === 'b') setShowFullscreenBiking(false);
    };
    const handleUp = (e) => {
      keys[e.key.toLowerCase()] = false;
    };
    
    window.addEventListener('keydown', handleDown);
    window.addEventListener('keyup', handleUp);

    // Countdown before race begins
    let countdownSec = 3;
    let goFlash;
    setRaceCountdown(countdownSec);
    setDialogueText(`🚦 RACE STARTING IN: ${countdownSec}...`);
    const countdownInterval = setInterval(() => {
      if (isPausedRef.current) return;
      countdownSec -= 1;
      setRaceCountdown(countdownSec > 0 ? countdownSec : -1); // -1 = "GO!"
      if (countdownSec <= 0) {
        clearInterval(countdownInterval);
        goFlash = setTimeout(() => setRaceCountdown(0), 700);
        setDialogueText("🟢 GO!!! GO!!! RACE STARTED!");
        lapStart = Date.now();
        
        // Start stopwatch ticking
        timerInterval = setInterval(() => {
          if (isPausedRef.current) return;
          setLapTimer(t => Number((t + 0.1).toFixed(1)));
        }, 100);
      } else {
        setDialogueText(`🚦 READY... ${countdownSec}...`);
      }
    }, 1000);

    let pausedAt = 0;
    const tick = () => {
      if (isRaceEnded) {
        animId = requestAnimationFrame(tick);
        return;
      }

      // START-paused: freeze the race, and on resume shift the lap start
      // forward so the paused time doesn't count toward the lap
      if (isPausedRef.current) {
        if (!pausedAt) pausedAt = Date.now();
        for (const k in keys) keys[k] = false;
        animId = requestAnimationFrame(tick);
        return;
      }
      if (pausedAt) {
        lapStart += Date.now() - pausedAt;
        pausedAt = 0;
      }

      // Check if race has started
      const raceHasBegun = (countdownSec <= 0);

      // --- PLAYER PHYSICS AND DRIFT CONTROLS ---
      let maxSpeed = selectedMotorbike === 'mt15' ? 1.75 : 1.4;
      // apply hot coffee speedup surge buff
      if (caffeineTimer > 0) {
        maxSpeed = selectedMotorbike === 'mt15' ? 2.1 : 1.9;
      }

      let dx = 0;
      let dy = 0;
      let moving = false;
      let dir = fsDirection;

      if (raceHasBegun) {
        if (keys['w'] || keys['arrowup']) { dy = -maxSpeed; dir = 'up'; moving = true; }
        else if (keys['s'] || keys['arrowdown']) { dy = maxSpeed; dir = 'down'; moving = true; }
        if (keys['a'] || keys['arrowleft']) { dx = -maxSpeed; dir = 'left'; moving = true; }
        else if (keys['d'] || keys['arrowright']) { dx = maxSpeed; dir = 'right'; moving = true; }
      }

      // Dirt Outside Slowdown Check
      const onDirt = (pCol < 10 || pCol > 90 || pRow < 15 || pRow > 85);
      if (onDirt) {
        dx *= 0.50;
        dy *= 0.50;
        maxSpeed *= 0.50;
      }

      // Inertia slide adjustment (MT15 is drifty, Shine is responsive)
      const slideFactor = selectedMotorbike === 'mt15' ? 0.12 : 0.85; 
      pVelC += (dx - pVelC) * slideFactor;
      pVelR += (dy - pVelR) * slideFactor;

      let nextPlayerC = pCol + pVelC;
      let nextPlayerR = pRow + pVelR;

      // Tire Center Island Collision boundary check (Blocked X: 28 to 72, Y: 32 to 68)
      if (nextPlayerC >= 28 && nextPlayerC <= 72 && nextPlayerR >= 32 && nextPlayerR <= 68) {
        pVelC = -pVelC * 0.4;
        pVelR = -pVelR * 0.4;
        nextPlayerC = pCol + pVelC;
        nextPlayerR = pRow + pVelR;
        playSound('thump');
        setDialogueText("💥 Collided with central Safety Tyres!");
      }

      pCol = Math.max(5, Math.min(95, nextPlayerC));
      pRow = Math.max(10, Math.min(90, nextPlayerR));

      if (moving) {
        fsFrameAccumulator += 0.28;
        setFsFrame(Math.floor(fsFrameAccumulator / 0.5) % 4);
        setFsDirection(dir);
      } else {
        setFsFrame(0);
      }

      // --- AI RACER WAYPOINT PATHING ---
      let aiBikeType = selectedMotorbike === 'shine' ? 'mt15' : 'shine';
      let aiMaxSpeed = aiBikeType === 'mt15' ? 1.45 : 0.95; // AI speed settings
      
      let aiDx = 0;
      let aiDy = 0;
      let aiMoving = false;
      let aiDir = 'left';

      if (raceHasBegun) {
        const targetNode = waypoints[aiNodeIdx];
        const angleC = targetNode.col - aiCol;
        const angleR = targetNode.row - aiRow;
        const distToNode = Math.sqrt(angleC*angleC + angleR*angleR);

        if (distToNode > 6.0) {
          aiDx = (angleC / distToNode) * aiMaxSpeed;
          aiDy = (angleR / distToNode) * aiMaxSpeed;
          aiMoving = true;
          
          if (Math.abs(aiDx) > Math.abs(aiDy)) {
            aiDir = aiDx > 0 ? 'right' : 'left';
          } else {
            aiDir = aiDy > 0 ? 'down' : 'up';
          }
        } else {
          // arrived at node, pick next target node sequential
          aiNodeIdx = (aiNodeIdx + 1) % 4;
        }
      }

      aiVelC += (aiDx - aiVelC) * 0.2;
      aiVelR += (aiDy - aiVelR) * 0.2;

      let nextAIC = aiCol + aiVelC;
      let nextAIR = aiRow + aiVelR;

      // AI center tire island collision prevent
      if (nextAIC >= 28 && nextAIC <= 72 && nextAIR >= 32 && nextAIR <= 68) {
        nextAIC = aiCol - aiVelC;
        nextAIR = aiRow - aiVelR;
        aiNodeIdx = (aiNodeIdx + 1) % 4; // recalculate node
      }

      aiCol = Math.max(5, Math.min(95, nextAIC));
      aiRow = Math.max(10, Math.min(90, nextAIR));

      if (aiMoving) {
        aiFrameAccumulator += 0.28;
        setFsAIFrame(Math.floor(aiFrameAccumulator / 0.5) % 4);
        setFsAIDirection(aiDir);
      }

      // --- PLAYER CHECKPOINTS AND LAP COUNTING ---
      if (cpActive === 1) {
        const d1 = Math.sqrt(Math.pow(15 - pCol, 2) + Math.pow(50 - pRow, 2));
        if (d1 < 16.0) {
          playSound('chime');
          cpActive = 2;
        }
      } else if (cpActive === 2) {
        const d2 = Math.sqrt(Math.pow(50 - pCol, 2) + Math.pow(85 - pRow, 2));
        if (d2 < 16.0) {
          playSound('chime');
          cpActive = 3;
        }
      } else if (cpActive === 3) {
        const d3 = Math.sqrt(Math.pow(85 - pCol, 2) + Math.pow(50 - pRow, 2));
        if (d3 < 16.0) {
          playSound('stadium');
          cpActive = 1;
          const lapTime = (Date.now() - lapStart) / 1000;
          lapStart = Date.now();
          setLastLapTime(lapTime);
          setShowLapComplete(true);
          quest('lap');
          
          if (bikingBestLap === 0 || lapTime < bikingBestLap) {
            setBikingBestLap(lapTime);
            unlockBadge("Speed Demon");
          }
          
          setPlayerLaps(l => {
            const nextL = l + 1;
            if (nextL >= 5) {
              setMotorbikeMatchEnd(true);
              isRaceEnded = true;
              setMotorbikeResult('VICTORY');
              clearInterval(timerInterval);
            }
            return nextL;
          });
          
          setDialogueText(`🏁 Lap Completed in ${lapTime.toFixed(1)}s! New Quest record!`);
          setTimeout(() => setShowLapComplete(false), 2000);
        }
      }

      // --- AI CHECKPOINTS AND LAP COUNTING ---
      if (aiCpActive === 1) {
        const d1 = Math.sqrt(Math.pow(15 - aiCol, 2) + Math.pow(50 - aiRow, 2));
        if (d1 < 10.0) aiCpActive = 2;
      } else if (aiCpActive === 2) {
        const d2 = Math.sqrt(Math.pow(50 - aiCol, 2) + Math.pow(85 - aiRow, 2));
        if (d2 < 10.0) aiCpActive = 3;
      } else if (aiCpActive === 3) {
        const d3 = Math.sqrt(Math.pow(85 - aiCol, 2) + Math.pow(50 - aiRow, 2));
        if (d3 < 10.0) {
          aiCpActive = 1;
          setAiLaps(l => {
            const nextL = l + 1;
            if (nextL >= 5) {
              setMotorbikeMatchEnd(true);
              isRaceEnded = true;
              setMotorbikeResult('DEFEAT');
              clearInterval(timerInterval);
            }
            return nextL;
          });
        }
      }
      
      setFsPlayerPos({ col: pCol, row: pRow });
      setFsAIBikePos({ col: aiCol, row: aiRow });
      setFsBikingCheckpoint(cpActive);
      
      animId = requestAnimationFrame(tick);
    };
    
    tick();
    
    return () => {
      cancelAnimationFrame(animId);
      clearInterval(countdownInterval);
      clearInterval(timerInterval);
      clearTimeout(goFlash);
      setRaceCountdown(0);
      window.removeEventListener('keydown', handleDown);
      window.removeEventListener('keyup', handleUp);
    };
  }, [showFullscreenBiking, bikeSelected]);

  // Climbing QTE Game keydown input listener
  useEffect(() => {
    if (!showClimbingQTE || qteStatus !== 'playing') return;

    const handleQTEKeyDown = (e) => {
      const pressed = e.key.toLowerCase();
      // Map arrow keys as well for seamless accessibility
      let keyToCheck = pressed;
      if (e.key === 'ArrowUp') keyToCheck = 'w';
      else if (e.key === 'ArrowDown') keyToCheck = 's';
      else if (e.key === 'ArrowLeft') keyToCheck = 'a';
      else if (e.key === 'ArrowRight') keyToCheck = 'd';
      else if (e.key === ' ') keyToCheck = 'space';

      const target = qteKey.toLowerCase();
      
      if (keyToCheck === target) {
        // Success hit!
        playSound('chime');
        const nextProgress = qteProgress + 1;
        setQteProgress(nextProgress);
        
        if (nextProgress >= 5) {
          setQteStatus('success');
          unlockBadge("Climber Elite");
          quest('climb');
          setDialogueText("🧗 [Bouldering]: You sent the V4! That is as hard as Raghav has ever climbed. Climber Elite badge unlocked!");
        } else {
          // select next random hold key
          const keysList = QTE_KEYS;
          const nextRandom = keysList[Math.floor(Math.random() * keysList.length)];
          setQteKey(nextRandom);
        }
      } else {
        // Fail hit / penalty
        playSound('thump');
        setQteProgress(0);
        setQteStatus('fail');
        setTimeout(() => {
          setQteStatus('playing');
          // reset key
          const keysList = QTE_KEYS;
          const nextRandom = keysList[Math.floor(Math.random() * keysList.length)];
          setQteKey(nextRandom);
        }, 1200);
      }
    };

    window.addEventListener('keydown', handleQTEKeyDown);
    return () => window.removeEventListener('keydown', handleQTEKeyDown);
  }, [showClimbingQTE, qteKey, qteProgress, qteStatus]);

  // PC Stock market scraper simulated logs stream
  useEffect(() => {
    if (!showPCProjects || pcActiveProject !== 'scraper') return;

    const logPhrases = [
      "📡 Pulling cursed index from Jujutsu High data nodes...",
      "📈 Ryomen Sukuna stock surged +12.4% after finger ingestion!",
      "⚡ Fushiguro Megumi stock halted: Ten Shadows summon threat detected.",
      "🔒 Executing sandbox backtest on Cursed Speech API rates...",
      "💾 Web scraper successfully compiled 420 stock market listings.",
      "🟢 GCP cloud compute cluster running: Status Optimal.",
      "📊 Okkotsu Yuta stock cap reaches 9.4 Trillion Yen.",
      "🔍 Deep crawling Jujutsu Kaisen fandom wiki for cursed inventory databases...",
      "🕷️ Scraping completed in 420ms. Restructuring data buffers..."
    ];

    const logInterval = setInterval(() => {
      setSimulatedLogs(prev => {
        const next = [...prev, logPhrases[Math.floor(Math.random() * logPhrases.length)]];
        if (next.length > 7) next.shift(); // keep screen compact
        return next;
      });
    }, 1800);

    return () => clearInterval(logInterval);
  }, [showPCProjects, pcActiveProject]);

  const handleCookFood = (item) => {
    playSound('chime');
    setCookingItem(item);
    setCookingProgress(0);

    let progress = 0;
    // 🧠 Intellect perk: efficient chefs cook faster (80ms/tick at 5 → 40ms at 15)
    const tickMs = Math.max(40, 80 - (playerStats.intellect - 5) * 4);
    const interval = setInterval(() => {
      progress += 10;
      setCookingProgress(progress);
      if (progress >= 100) {
        clearInterval(interval);
        
        // Consume food!
        playSound('gulp');
        setEnergyLevel(e => Math.min(100, e + (item.energy ?? 25)));
        if (item.quest) quest(item.quest);
        if (item.carry) setCarrying(item.carry);
        if (item.speed) setCaffeineTimer(item.speed);
        
        if (foodPlace === 'fridge-raid') {
          setRaidCount(raidCount + 1);
          if (raidCount + 1 === 3) unlockBadge('Midnight Snacker');
        }
        if (item.id === 'sutta') {
          const n = suttas + 1;
          setSuttas(n);
          setSmoking(Date.now());
          if (n === 2) { setSlowed(true); setCaffeineTimer(0); }
          if (n >= 3) setDead(true);
          else setDialogueText(n === 1
            ? '🚬 *cough* Smoke everywhere. The boys say it gets easier. It does not.'
            : '🚬 Second one. Your chest is tight and your legs feel like lead. Stop here.');
        } else if (item.id === 'beer') {
          const n = beers + 1;
          setBeers(n);
          if (n >= 2) setTipsy(n);
          setDialogueText(n === 1 ? '🍺 Cold. Perfect. One is enough, right?'
            : n === 2 ? '🍺 Second one. Was the floor always this soft?'
              : '🍺 You love everyone in this room. Even the cat. Especially the cat.');
        } else if (item.id === 'leftovers') setDialogueText(LEFTOVERS[raidCount % LEFTOVERS.length]);
        else if (item.say) { setDialogueText(item.say); if (item.badge) unlockBadge(item.badge); }
        else if (item.id === 'coffee') {
          setCaffeineTimer(15); // 15 seconds of Caffeine speed surge!
          setDialogueText("☕ Drank Hot Coffee! Restored +25 Stamina and gained CAFFEINE SURGE speed boost!");
        } else if (item.id === 'popcorn') {
          setDialogueText("🍿 Ate DBT Popcorn! Restored +25 Stamina. Smells absolutely buttery delicious!");
        } else if (item.id === 'shwarma') {
          setDialogueText("🌯 Ate Spicy Lebanese Shwarma! Restored +25 Stamina. Full of garlic flavor!");
        } else if (item.id === 'chaap') {
          setDialogueText("🍢 Ate Hot Soya Chaap! Restored +25 Stamina. Classic tandoori protein!");
        } else if (item.id === 'garlic-bread') {
          setDialogueText("🧄 Ate crispy Garlic Bread! Restored +25 Stamina. Warm, toasted, and buttery!");
        } else if (item.id === 'thumbs-up') {
          setDialogueText("🍾 Drank Thumbs Up! Restored +25 Stamina. Gained the ultimate glass bottle cola fizz!");
        }
        
        setCookingItem(null);
        setCookingProgress(0);
        setShowKitchen(false);
      }
    }, tickMs); // ~800ms cook at 5 INT, down to ~400ms at 15 INT
  };

  const handleStartGame = () => {
    if (!customName.trim()) {
      setNameMissing(true);
      nameInputRef.current?.focus();
      return;
    }
    // a changed look keeps its quests and save code
    enterWorld({ ...(editingRef.current ? save : {}), name: customName.trim(), look: customColors });
  };

  const enterWorld = (character) => {
    if (IS_TOUCH) goLandscape();

    playSound('chime');

    // Set GameState contexts. (playerStats stays at the neutral 5/5/5/5
    // default — the attribute allocator was removed from this screen.)
    playAs(character);
    setPlayerName(character.name);
    setPlayerColors(character.look);
    setCustomName(character.name);
    wear(character.look);

    setGameStarted(true);
    // A new character gets the introduction, and so does one that never did a thing
    const first = !character.progress || (!readGuide() && !questsDone(character.progress));
    if (first) { setGuide(null); setIntroOpen(true); }
    // Raghav walks over to say hi, then shows where the guestbook is
    const name = character.name;
    let visits = 1;
    try {
      visits = (Number(localStorage.getItem('raghav_rpg_visits')) || 0) + 1;
      localStorage.setItem('raghav_rpg_visits', visits);
    } catch { /* storage blocked: everyone is new */ }
    const hour = new Date().getHours();
    const hello = hour >= 2 && hour < 5 ? `${name}, it is ${hour} AM. Why are you awake? Why am I awake?`
      : visits > 1 ? `${name}! You came back. Visit number ${visits}, I counted.`
        : `Hey ${name}! Press A on anything that glows.`;
    Object.assign(raghavBrain.current, {
      mode: 'idle', path: [], current: null,
      script: first ? [] : [
        { goal: 'player', face: 'player', thought: visits > 1 ? '👋 you again!' : `👋 hey ${name}!`, ms: 4200,
          say: `🧑‍💻 [Raghav]: ${hello}` },
        { col: 13, row: 8, dir: 'right', thought: '📖 sign here!', ms: 4500,
          say: '🧑‍💻 [Raghav]: Sign the guestbook before you go!' },
      ].slice(0, guide?.on ? 1 : 2),
    });
    setTimeout(() => {
      window.focus();
      if (!first) pushToast(`🎒 Welcome back, ${name}! ${questsDone(character.progress)}/${QUESTS.length} side quests done`);
    }, 400);
  };

  startGameRef.current = handleStartGame;

  const submitGuestbookReview = async () => {
    if (!guestbookText.trim() || guestbookSending) return;
    setGuestbookError("");
    setGuestbookSending(true);
    try {
      await addGuestbookEntry(playerName, playerClass, playerColors, guestbookText);
    } catch (err) {
      setGuestbookError(err.message);
      return;
    } finally {
      setGuestbookSending(false);
    }
    playSound('stadium');
    quest('sign');
    setDialogueText('🪧 Signed! Your character is saved now. The code is how you get back in.');
    setGuestbookText("");
    setSigned(true);
  };

  const handleTriviaAnswer = (optionIdx) => {
    const currentQ = triviaQuestions[currentQuestionIdx];
    if (optionIdx === currentQ.ans) {
      playSound('chime');
      setTriviaResult('correct');
      const nextStreak = correctStreak + 1;
      setCorrectStreak(nextStreak);
      
      if (nextStreak >= 3) {
        unlockBadge("Manga Lore Master");
        quest('trivia');
      }

      setTimeout(() => {
        if (currentQuestionIdx < triviaQuestions.length - 1) {
          setCurrentQuestionIdx(p => p + 1);
          setTriviaResult(null);
        } else {
          // Finished all trivia questions!
          setDialogueText("🕹️ Trivia Cabinet Defeated! You are a Manga Lore Master!");
          setShowTrivia(false);
        }
      }, 1000);
    } else {
      playSound('thump');
      setTriviaResult('wrong');
      setCorrectStreak(0);
      setTimeout(() => {
        setTriviaResult(null);
        setCurrentQuestionIdx(0); // reset
      }, 1200);
    }
  };

  // Tap to walk (col/row are fractional: the player's position, not the feet)
  const walkTo = (col, row) => {
    if (!gameStarted || isModalOpen) return;
    // A tap on or near a glowing spot means that spot
    const spot = MAPS[mapId].spots
      .map(s => ({ col: s.col + 0.5, row: s.row + 0.5 }))
      .find(s => Math.hypot(s.col - col, s.row - FEET / 2 - row) < 0.65);
    clickPath.current = findRoute(mapId, playerCoords.current, spot || { col, row });
    clickTarget.current = clickPath.current.shift() || null;
  };

  // Raghav's sprite + thought bubble: in the room, and in town for the campfire story
  // (37px x 44px, 15% larger than the player)
  // The lost panda of this map, until it is found
  const panda = !progress[`panda.${mapId}`] && MAPS[mapId].spots.find(s => s.panda);

  // Under a guestbook name: side quests for saved characters, the old class otherwise
  const signedAs = (entry) => {
    if (!entry.playerId) return entry.class;
    const me = entry.playerId === save?.id;
    return `📜 ${me ? questsDone(progress) : entry.quests}/${QUESTS.length} side quests${me ? ' · YOU' : ''}`;
  };

  // On the beach he sits on the rocks and lets a quote go by now and then
  const beachRaghav = MAPS[mapId].raghav && { ...MAPS[mapId].raghav, quote: true, thought: sunsetQuote };

  // The arrow over the next stop, until the player stands there. The card steps
  // aside when the player walks behind it.
  const arrowAt = lead && nearObject?.id !== lead.id && lead.key !== `door:${nearObject?.warp?.to}` ? lead : null;
  const behindCard = !in3D && playerCoords.current.col < 8.5 && playerCoords.current.row < 5.9;

  const renderNpc = (npc, ref) => (
  <div className="actor" ref={ref} style={actorStyle(npc.col + 0.5, npc.row + 0.5)}>
  <div
    className="room-npc"
    style={{
      position: 'absolute',
      transform: 'translate(-50%, -60%)',
      display: 'flex',
      alignItems: 'flex-end',
      justifyContent: 'center',
      width: '37px',
      height: '44px'
    }}
  >
    {npc.sitting && <span className="sit-shadow" />}
    {/* Thought bubble while acting at a station */}
    {npc.thought && (
      <div
        className={`pixel-header animate-bob room-thought${npc.quote ? ' quote' : ''}`}
        style={{
          position: 'absolute',
          top: '-34px',
          background: '#fff',
          color: '#111',
          border: '2px solid #000',
          padding: '3px 7px',
          fontSize: '0.62rem',
          borderRadius: '6px',
          whiteSpace: 'nowrap',
          boxShadow: '0 3px 0 #000',
          zIndex: 16
        }}
      >
        {npc.thought}
        <span style={{ position: 'absolute', bottom: '-6px', left: '10px', width: 0, height: 0, borderLeft: '4px solid transparent', borderRight: '4px solid transparent', borderTop: '6px solid #000' }} />
      </div>
    )}
    <div className={npc.sitting ? 'sitting' : undefined} style={npc.sitting ? undefined : { display: 'contents' }}>
    <Sprite
      direction={npc.dir}
      frame={npc.thought || npc.sitting ? 0 : previewFrame}
      customColors={raghavColors}
      isRaghav={true}
    />
    </div>
  </div>
  </div>
  );

  const toggleAudio = (e) => {
    e?.stopPropagation();
    const next = !isAudioEnabled;
    writeSound(next);
    setIsAudioEnabled(next);
    globalAudioEnabled = next;
    isAudioEnabledRef.current = next;
    const ctx = getAudioCtx();
    if (next) {
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().then(() => playSound('chime', true)).catch(() => playSound('chime', true));
      } else {
        playSound('chime', true);
      }
      pushToast("🔊 Sound Unmuted", "#4caf50");
    } else {
      pushToast("🔇 Sound Muted", "#f44336");
    }
  };

  // SOUND pill on the console button panel, next to START (see soundSlot)
  const soundPortal = soundSlot && createPortal(
    <>
      <button
        onClick={toggleAudio}
        className={`system-pill-btn sound-pill${isAudioEnabled ? ' on' : ''}`}
        title={isAudioEnabled ? 'Sound on — click to mute' : 'Sound muted — click to unmute'}
        aria-label={isAudioEnabled ? 'Mute sound' : 'Unmute sound'}
        aria-pressed={isAudioEnabled}
      />
      <span className="system-pill-label">{isAudioEnabled ? 'SOUND' : 'MUTED'}</span>
    </>,
    soundSlot
  );

  // --- RENDERING COZY CHARACTER CUSTOMIZER STARTUP SCREEN ---
  if (!gameStarted && onTitle) {
    const create = (editing) => {
      editingRef.current = editing;
      setCustomName(editing ? save.name : '');
      if (editing) wear(save.look);
      setMenuRow(0); setMenuCol(0);
      setOnTitle(false);
    };
    return (<>
      {soundPortal}
      <TitleScreen
        save={save} raghav={raghavColors} frame={previewFrame}
        onContinue={() => enterWorld(save)}
        onNew={() => create(false)}
        onEdit={() => create(true)}
        onLoaded={(loaded) => playAs({ ...loaded, progress: save?.code === loaded.code ? mergeProgress(save.progress, loaded.progress) : loaded.progress })}
      />
    </>);
  }

  if (!gameStarted) {
    // Gold ring marking the D-pad focus position (see CREATION_ROW_SIZES map)
    const ring = (r, c) => (menuRow === r && menuCol === c ? FOCUS_RING : {});

    return (
      <div
        className="creator-screen"
        style={{
          width: '100%',
          height: '100%',
          background: '#0a0a10',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'flex-start',
          padding: '16px 14px 28px',
          boxSizing: 'border-box',
          position: 'relative',
          overflowY: 'auto'
        }}
      >
        {soundPortal}
        <div style={{ textAlign: 'center', marginBottom: '14px' }}>
          <h2 className="pixel-header" style={{ fontSize: '1.15rem', color: 'var(--rpg-highlight)', margin: '0 0 6px 0', textShadow: '0 0 12px rgba(0,255,255,0.45)' }}>
            {editingRef.current ? '🪞 CHANGE YOUR LOOK' : '🪞 WHO IS VISITING?'}
          </h2>
          <p className="pixel-text" style={{ fontSize: '1.15rem', color: '#7a7a8a', margin: 0 }}>
            Pick a look and a name. A room, a town and a beach are waiting.
          </p>
        </div>

        <div className="creator-columns">

          {/* Left panel: Live Sprite Preview, Name & Quick Enter Button.
              Sticky (see .creator-preview-panel) so the preview stays in view
              while the options on the right scroll. */}
          <div className="creator-preview-panel">
            {/* Light "stage" (see .sprite-stage) so dark hair / outfits stay visible */}
            <div className="rpg-box sprite-stage creator-sprite-stage" style={{ border: '3px solid var(--rpg-text)', boxShadow: '0 0 18px rgba(0,255,102,0.45)' }}>
              <div className="creator-sprite-box">
                <Sprite direction="down" frame={previewFrame} customColors={customColors} />
              </div>
            </div>

            <p className="pixel-text" style={{ fontSize: '1.3rem', color: 'var(--rpg-highlight)', textAlign: 'center', margin: 0, fontWeight: 'bold' }}>
              {customName.trim() || '???'}
            </p>
            <p className="pixel-text creator-preview-hint" style={{ fontSize: '0.95rem', color: '#888', textAlign: 'center', margin: 0 }}>
              Live preview · animates as you walk
            </p>

            {/* Explorer Name Input */}
            <div style={{ width: '100%' }}>
              <label className="pixel-header" style={{ fontSize: '0.68rem', color: 'var(--rpg-text)', display: 'block', marginBottom: '4px', textAlign: 'center' }}>
                ✍️ YOUR NAME:
              </label>
              <input 
                type="text" 
                value={customName} 
                ref={nameInputRef}
                onChange={(e) => { setCustomName(e.target.value.slice(0, 14)); setNameMissing(false); }}
                aria-label="Your name"
                aria-invalid={nameMissing}
                required
                autoComplete="nickname"
                className="pixel-text"
                placeholder="Type your name"
                style={{
                  background: '#000',
                  border: `2px solid var(${nameMissing ? '--rpg-accent' : '--rpg-text'})`,
                  color: '#fff',
                  fontSize: '1.3rem',
                  padding: '5px 8px',
                  width: '100%',
                  textAlign: 'center',
                  outline: 'none',
                  boxSizing: 'border-box',
                  borderRadius: '4px'
                }}
              />
              {nameMissing && (
                <p role="alert" className="pixel-text" style={{ color: 'var(--rpg-accent)', fontSize: '1.1rem', textAlign: 'center', margin: '4px 0 0' }}>Enter your name first.</p>
              )}
            </div>

            {/* Quick Action Start Button */}
            <button
              onClick={handleStartGame}
              className="pixel-header animate-bob creator-start-btn"
              style={{
                width: '100%',
                marginTop: '4px',
                background: 'var(--rpg-accent)',
                color: '#fff',
                border: '3px solid #000',
                padding: '10px 14px',
                fontSize: '0.85rem',
                cursor: 'pointer',
                boxShadow: '0 3px 0 #000',
                outline: 'none',
                ...(menuRow === CREATION_START_ROW ? FOCUS_RING : {})
              }}
            >
              🎮 ENTER [A]
            </button>
          </div>

          {/* Right panel: Customization Presets */}
          <div className="creator-options-panel">

            {/* 1. Hairstyle choices (Row 0) */}
            <div className="rpg-box" style={{ padding: '8px 12px', background: '#050508' }}>
              <span className="pixel-header" style={{ fontSize: '0.62rem', display: 'block', marginBottom: '6px', color: 'var(--rpg-highlight)' }}>✂️ HAIRSTYLE & CUT:</span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(88px, 1fr))', gap: '6px' }}>
                {HAIR_STYLES.map((h, idx) => (
                  <button
                    key={h.id}
                    onClick={() => setHairStyle(h.id)}
                    className="pixel-header"
                    style={{
                      background: hairStyle === h.id ? 'var(--rpg-text)' : '#111',
                      color: hairStyle === h.id ? '#000' : '#fff',
                      border: '2px solid var(--rpg-text)',
                      padding: '5px 2px',
                      cursor: 'pointer',
                      fontSize: '0.6rem',
                      ...ring(0, idx)
                    }}
                  >
                    {h.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Outfit / Top choices (Row 1) */}
            <div className="rpg-box" style={{ padding: '8px 12px', background: '#050508' }}>
              <span className="pixel-header" style={{ fontSize: '0.62rem', display: 'block', marginBottom: '6px', color: 'var(--rpg-highlight)' }}>🧥 TOP / OUTFIT TYPE:</span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '6px' }}>
                {OUTFIT_TYPES.map((o, idx) => (
                  <button
                    key={o.id}
                    onClick={() => setOutfitType(o.id)}
                    className="pixel-header"
                    style={{
                      background: outfitType === o.id ? 'var(--rpg-text)' : '#111',
                      color: outfitType === o.id ? '#000' : '#fff',
                      border: '2px solid var(--rpg-text)',
                      padding: '5px 0',
                      cursor: 'pointer',
                      fontSize: '0.6rem',
                      ...ring(1, idx)
                    }}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 3. Pants / Jeans choices (Row 2) */}
            <div className="rpg-box" style={{ padding: '8px 12px', background: '#050508' }}>
              <span className="pixel-header" style={{ fontSize: '0.62rem', display: 'block', marginBottom: '6px', color: 'var(--rpg-highlight)' }}>👖 PANTS / BOTTOMS TYPE:</span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '6px' }}>
                {PANTS_TYPES.map((p, idx) => (
                  <button
                    key={p.id}
                    onClick={() => setPantsType(p.id)}
                    className="pixel-header"
                    style={{
                      background: pantsType === p.id ? 'var(--rpg-text)' : '#111',
                      color: pantsType === p.id ? '#000' : '#fff',
                      border: '2px solid var(--rpg-text)',
                      padding: '5px 0',
                      cursor: 'pointer',
                      fontSize: '0.6rem',
                      ...ring(2, idx)
                    }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 4. Face Styles / Accessories (Row 3) */}
            <div className="rpg-box" style={{ padding: '8px 12px', background: '#050508' }}>
              <span className="pixel-header" style={{ fontSize: '0.62rem', display: 'block', marginBottom: '6px', color: 'var(--rpg-highlight)' }}>🕶️ FACE STYLE / ACCESSORY:</span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '6px' }}>
                {FACE_STYLES.map((style, idx) => (
                  <button
                    key={style.id}
                    onClick={() => setFaceStyle(style.id)}
                    className="pixel-header"
                    style={{
                      background: faceStyle === style.id ? 'var(--rpg-accent)' : '#111',
                      color: '#fff',
                      border: `2px solid ${faceStyle === style.id ? 'var(--rpg-accent)' : '#444'}`,
                      padding: '4px 0',
                      cursor: 'pointer',
                      fontSize: '0.62rem',
                      ...ring(3, idx)
                    }}
                  >
                    {style.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 5. Skin Colors grid (Row 4) */}
            <div className="rpg-box" style={{ padding: '8px 12px', background: '#050508' }}>
              <span className="pixel-header" style={{ fontSize: '0.62rem', display: 'block', marginBottom: '6px', color: 'var(--rpg-highlight)' }}>🤚 SKIN COMPLEXION TONE:</span>
              <div style={{ display: 'flex', gap: '12px' }}>
                {SKIN_COLORS.map((color, idx) => (
                  <div
                    key={color}
                    onClick={() => setSelectedSkinColor(color)}
                    style={{
                      width: '28px',
                      height: '28px',
                      background: color,
                      border: `3px solid ${selectedSkinColor === color ? '#ffffff' : '#000000'}`,
                      cursor: 'pointer',
                      borderRadius: '50%',
                      boxShadow: selectedSkinColor === color ? '0 0 8px #fff' : 'none',
                      ...ring(4, idx)
                    }}
                  />
                ))}
              </div>
            </div>

            {/* 6. Curated Color Presets (Rows 5, 6, 7) */}
            <div className="rpg-box" style={{ padding: '8px 12px', background: '#050508', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <span className="pixel-header" style={{ fontSize: '0.62rem', display: 'block', color: 'var(--rpg-highlight)' }}>🎨 CURATED COLOR PALETTES:</span>
              
              <div>
                <span className="pixel-header" style={{ fontSize: '0.52rem', color: '#888', display: 'block', marginBottom: '4px' }}>• Hair & Cap Color:</span>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {HAIR_COLORS.map((color, idx) => (
                    <div
                      key={color}
                      onClick={() => setSelectedHatColor(color)}
                      style={{ width: '22px', height: '22px', borderRadius: '4px', background: color, border: selectedHatColor === color ? '2px solid #fff' : '1px solid #000', cursor: 'pointer', ...ring(5, idx) }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <span className="pixel-header" style={{ fontSize: '0.52rem', color: '#888', display: 'block', marginBottom: '4px' }}>• Shirt & Jacket Color:</span>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {SHIRT_COLORS.map((color, idx) => (
                    <div
                      key={color}
                      onClick={() => setSelectedShirtColor(color)}
                      style={{ width: '22px', height: '22px', borderRadius: '4px', background: color, border: selectedShirtColor === color ? '2px solid #fff' : '1px solid #000', cursor: 'pointer', ...ring(6, idx) }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <span className="pixel-header" style={{ fontSize: '0.52rem', color: '#888', display: 'block', marginBottom: '4px' }}>• Pants & Jeans Color:</span>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {PANTS_COLORS.map((color, idx) => (
                    <div
                      key={color}
                      onClick={() => setSelectedPantsColor(color)}
                      style={{ width: '22px', height: '22px', borderRadius: '4px', background: color, border: selectedPantsColor === color ? '2px solid #fff' : '1px solid #000', cursor: 'pointer', ...ring(7, idx) }}
                    />
                  ))}
                </div>
              </div>
            </div>

          </div>

        </div>

        {/* Start Game Action Button (D-pad row CREATION_START_ROW) */}
        <button
          onClick={handleStartGame}
          className="pixel-header animate-bob"
          style={{
            marginTop: '20px',
            background: 'var(--rpg-accent)',
            color: '#fff',
            border: '4px solid #000',
            padding: '12px 30px',
            fontSize: '0.95rem',
            cursor: 'pointer',
            boxShadow: '3px 3px 0 #000',
            outline: 'none',
            ...(menuRow === CREATION_START_ROW ? FOCUS_RING : {})
          }}
        >
          🎮 ENTER THE WORLD [A]
        </button>

        <p className="pixel-text" style={{ fontSize: '1.05rem', color: '#666', marginTop: '12px', textAlign: 'center' }}>
          🎮 D-pad ▲▼: pick a row · ◀ ▶: change it · A / Enter: enter · B: back
        </p>

      </div>
    );
  }

  // --- RENDERING FULL GAME BOARD PLAY SCREEN ---
  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', position: 'relative' }}>
      
      {soundPortal}

      {/* 🍞 Quest / badge toast stack (top-center popups) — wraps, so long
          toasts aren't cut off */}
      <div style={{ position: 'absolute', top: '12px', left: '50%', transform: 'translateX(-50%)', width: 'calc(100% - 24px)', zIndex: 300, display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'center', pointerEvents: 'none' }}>
        {toasts.map(t => (
          <div
            key={t.id}
            className="pixel-header animate-bob game-toast"
            style={{
              background: 'rgba(10, 10, 18, 0.92)',
              color: t.color,
              border: `2px solid ${t.color}`,
              padding: '6px 14px',
              fontSize: '0.7rem',
              borderRadius: '4px',
              boxShadow: '0 4px 0 rgba(0,0,0,0.6)',
              maxWidth: '100%',
              textAlign: 'center',
              lineHeight: 1.5
            }}
          >
            {t.text}
          </div>
        ))}
      </div>

      {/* Grid Canvas */}
      <div 
        className={`map-grid map-${mapId}${in3D ? ' in-3d' : isNight && !isModalOpen && !MAPS[mapId].sunset ? ' is-night' : ''}${tipsy > 2 ? ' tipsy very' : tipsy ? ' tipsy' : ''}`}
        style={{
          gridTemplateColumns: `repeat(${MAP_COLS}, 1fr)`,
          gridTemplateRows: `repeat(${MAP_ROWS}, 1fr)`
        }}
      >
        {/* Floating 3-second Section Discovery Banner */}
        {activeSectionBanner && (
          <div
            className="pixel-header animate-bob section-banner"
            style={{
              position: 'absolute',
              top: '12px',
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 35,
              background: 'rgba(10, 10, 16, 0.94)',
              border: '2px solid var(--rpg-highlight)',
              borderRadius: '20px',
              padding: '5px 16px',
              color: '#fff',
              fontSize: '0.74rem',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: '0 4px 16px rgba(0, 255, 255, 0.4)',
              pointerEvents: 'none'
            }}
          >
            <span style={{ fontSize: '1rem' }}>{activeSectionBanner.icon}</span>
            <span style={{ color: 'var(--rpg-highlight)', letterSpacing: '1px' }}>
              {activeSectionBanner.name}
            </span>
          </div>
        )}

        {in3D && (
          <World3D
            key={`${mapId}-${gpuResets}`}
            map={MAPS[mapId]}
            playerRef={playerCoords}
            direction={direction}
            frame={frame}
            colors={customColors}
            isRiding={isRiding}
            isSmoking={Boolean(smoking) && mapId !== 'room'}
            npc={mapId === 'town' ? townRaghav : beachRaghav ? beachRaghav : mapId !== 'room' || raghavAway ? null : { dir: raghavDirection, thought: raghavThought }}
            npcBrain={mapId === 'room' ? raghavBrain : null}
            npcFrame={beachRaghav || (mapId === 'town' ? townRaghav?.thought : raghavThought) ? 0 : previewFrame}
            npcColors={raghavColors}
            cat={mapId === 'room' ? CAT_SPOTS[catSpot] : null}
            panda={panda || null}
            goal={arrowAt}
            nearId={nearObject?.id}
            promptBelow={Boolean(nearObject?.promptBelow)}
            prompt={nearObject && `${IS_TOUCH ? '[A]' : '[E]'} ${nearObject.inspectPrompt || 'INSPECT'}`}
            isNight={isNight && !MAPS[mapId].sunset}
            onTap={walkTo}
            onFail={fail3D}
            onLost={lost3D}
          />
        )}
        {touring && !isModalOpen && !behindCard && (
          <GuideCard lead={lead} done={stopsDone(progress, guide)} touch={IS_TOUCH} onSkip={skipLead} onOff={() => setTour(false)} />
        )}
        {!in3D && mapId === 'room' && !isModalOpen && (
          // Always-on tag over the guestbook stand so visitors can find it
          <button type="button" className="guestbook-tag pixel-header" style={at(14, 8)} onClick={() => setShowVisitorGallery(true)}>
            📖 SIGN THE GUESTBOOK
          </button>
        )}
        {!in3D && arrowAt && !isModalOpen && (
          <div className="guide-arrow" style={at(arrowAt.col, arrowAt.row)} aria-hidden="true" />
        )}
        {!isModalOpen && (
          <button type="button" className="view-toggle guestbook-open pixel-header" onClick={() => setShowVisitorGallery(true)} aria-label="Open the guestbook">
            📖 GUESTBOOK
            <span className="guestbook-open-tip">{guestbookEntries.length ? `${guestbookEntries.length} visitors signed. See who!` : 'See who visited and sign it!'}</span>
          </button>
        )}
        {MyStuff && !isModalOpen && (
          <button type="button" className="view-toggle my-stuff-open pixel-header" onClick={() => setShowMyStuff(true)}>✏️ MY STUFF</button>
        )}
        {!isModalOpen && (
          <div className="hud-corner">
          <button
            type="button"
            className="view-toggle quest-chip pixel-header"
            aria-label={`Side quests: ${questsDone(progress)} of ${QUESTS.length} done`}
            onClick={(e) => { e.currentTarget.blur(); setSheet('quests'); }}
          >📜 {questsDone(progress)}/{QUESTS.length}{{ chai: ' 🫖', bhutta: ' 🌽' }[carrying]}{IS_TOUCH ? '' : ' [Q]'}</button>
          <button type="button" className="view-toggle pixel-header" onClick={(e) => { e.currentTarget.blur(); setSheet('goto'); }}>🧭 GO TO{IS_TOUCH ? '' : ' [T]'}</button>
          <button
            type="button"
            className="view-toggle pixel-header"
            aria-label={view3D ? 'Switch to 2D view' : 'Switch to 3D view'}
            // blur: otherwise Enter/E would press this again instead of the game's A button
            onClick={(e) => { e.currentTarget.blur(); switchView(!view3D); }}
          >{view3D && !World3D ? '…' : view3D ? '2D' : '3D'}{IS_TOUCH ? '' : ' [V]'}</button>
          </div>
        )}

        {!in3D && (<>
        {/* Maps outside the bedroom: tiled ground, props, spot rings */}
        <MapLayers map={MAPS[mapId]} nearId={nearObject?.id} closeSpots={closeSpots} />
        {panda && (
          <div className="actor" style={actorStyle(panda.col + 0.5, panda.row + 0.2)} aria-hidden="true">
            <i className="lost-panda" style={{ backgroundImage: `url(${pandaUrl()})` }} />
          </div>
        )}

        {/* Door arrows on every map */}
        {MAPS[mapId].warps.filter(w => !w.quiet).map(w => (
          <div
            key={`door-${w.col}-${w.row}`}
            className={`door-marker door-${w.dir}${nearObject?.id === `warp:${w.to}` ? ' active' : ''}`}
            style={{
              left: `${((w.col + 0.5) / MAP_COLS) * 100}%`,
              top: `${((w.row + 0.5) / MAP_ROWS) * 100}%`
            }}
            aria-hidden="true"
          >{w.dir === 'up' ? '▲' : w.dir === 'down' ? '▼' : w.dir === 'left' ? '◀' : '▶'}</div>
        ))}

        {showGrid && <GridOverlay mapId={mapId} />}

        {/* Tap to walk: the feet go where you tap */}
        <div
          className="map-tap"
          onClick={(e) => {
            const b = e.currentTarget.getBoundingClientRect();
            walkTo(((e.clientX - b.left) / b.width) * MAP_COLS, ((e.clientY - b.top) / b.height) * MAP_ROWS - FEET);
          }}
        />

        {mapId === 'room' && (<>
        {/* 🐈 Easter-egg cat — loafs around, relocates when it pleases */}
        <div
          className="room-cat"
          style={{
            position: 'absolute',
            left: `${((CAT_SPOTS[catSpot].col + 0.5) / MAP_COLS) * 100}%`,
            top: `${((CAT_SPOTS[catSpot].row + 0.5) / MAP_ROWS) * 100}%`,
            transform: 'translate(-50%, -60%)',
            zIndex: Math.floor(CAT_SPOTS[catSpot].row * 10) + 4,
            width: '30px',
            height: '30px',
            transition: 'left 1.4s ease-in-out, top 1.4s ease-in-out',
            pointerEvents: 'none'
          }}
        >
          <PixelProp type="cat" />
        </div>

        {!raghavAway && renderNpc({ ...raghavBrain.current.pos, dir: raghavDirection, thought: raghavThought }, raghavElRef)}

        </>)}
        </>)}

        {!in3D && mapId === 'town' && townRaghav && renderNpc(townRaghav)}
        {!in3D && beachRaghav && renderNpc(beachRaghav)}

        {/* 📍 Live status pill (set from Telegram) */}
        {(liveStatus || liveSong) && (
          <div className="live-status" role="status">
            {liveStatus && (
              <span className="live-status-line">
                <span className="live-dot" aria-hidden="true" />
                RIGHT NOW: {liveStatus.emoji} {liveStatus.text}{liveStatus.detail ? ` · ${liveStatus.detail}` : ''}
                <span className="live-ago"> · {timeAgo(liveStatus.since)}</span>
              </span>
            )}
            {liveSong && (
              liveSong.url
                ? <a className="live-status-line live-song" href={liveSong.url} target="_blank" rel="noopener noreferrer">🎵 {liveSong.title}</a>
                : <span className="live-status-line live-song">🎵 {liveSong.title}</span>
            )}
          </div>
        )}

        {/* Door fade to black */}
        <div className={`map-fade${isWarping ? ' on' : ''}`} aria-hidden="true" />

        {/* Custom Player Avatar Sprite — increased by 15% to 52px x 52px */}
        {!in3D && <div className="actor" ref={playerElRef} style={actorStyle(playerCoords.current.col, playerCoords.current.row)}>
        <div
          className="room-player"
          style={{
            position: 'absolute',
            transform: 'translate(-50%, -60%)',
            pointerEvents: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '52px',
            height: '52px',
            transition: 'none'
          }}
        >
          {nearObject && (
            <div
              className={`pixel-header animate-bob room-prompt${nearObject.promptBelow ? ' below' : ''}`}
              style={{
                position: 'absolute',
                top: nearObject.promptBelow ? '48px' : '-45px',
                // Centered over the player, but near a side wall grow inward
                // instead — the room clips anything past its edge
                ...(playerCoords.current.col < 4 ? { left: 0 } : playerCoords.current.col > MAP_COLS - 4 ? { right: 0 } : {}),
                background: 'var(--rpg-accent)',
                color: '#fff',
                border: '2px solid #000',
                padding: '3px 8px',
                fontSize: '0.7rem',
                borderRadius: '4px',
                whiteSpace: 'nowrap',
                boxShadow: '0 4px 0 #000',
                zIndex: 15
              }}
            >
              {IS_TOUCH ? '[A]' : '[E]'} {nearObject.inspectPrompt || "INSPECT"}
            </div>
          )}

          {/* Glowing coffee cup power-up overlay if speed buff is active! */}
          {caffeineTimer > 0 && (
            <div 
              className="pixel-header"
              style={{
                position: 'absolute',
                top: '-20px',
                background: 'var(--rpg-highlight)',
                color: '#000',
                border: '1.5px solid #000',
                padding: '2px 4px',
                fontSize: '0.55rem',
                borderRadius: '2px',
                whiteSpace: 'nowrap',
                zIndex: 14
              }}
            >
              ☕ BUFF: {caffeineTimer}s
            </div>
          )}

          {Boolean(smoking) && mapId !== 'room' && <div className="smoke" aria-hidden="true"><i /><i /><i /><i /><i /></div>}

          {/* Render small bike beneath player if isRiding is true! */}
          {isRiding && (
            <div style={{ width: '40px', height: '40px', position: 'absolute', bottom: '-8px', zIndex: 9 }}>
              <PixelProp type="bike" />
            </div>
          )}
          
          <Sprite direction={direction} frame={frame} customColors={customColors} isRaghav={false} />
        </div></div>}

      </div>

      {/* Parchment-scroll RPG dialogue box matching reference design */}
      {/* Box size, padding and font sizes live in index.css (.dialogue-*) so
          phones can shrink the scroll's wide decorative margins */}
      <div className={`dialogue-parchment${dialogueText || nearObject ? '' : ' idle'}`}>
        <div className="dialogue-head">
        <span className="pixel-header dialogue-title">
          {dialogueText.startsWith('🗣️ [Yap]') ? "🗣️ RAGHAV IS YAPPING" : nearObject ? `${nearObject.symbol} ${nearObject.title.toUpperCase()}` : `${MAPS[mapId].icon} ${MAPS[mapId].name}`}
        </span>
        {nearObject && (
          <button
            onClick={() => {
              keysPressed.current['e'] = true;
            }}
            className="pixel-header dialogue-action"
            style={{
              background: '#b83226',
              color: '#fdf3dd',
              border: '2px solid #3a150c',
              padding: '3px 10px',
              fontSize: '0.62rem',
              cursor: 'pointer',
              boxShadow: '2px 2px 0 #3a150c',
              borderRadius: '3px'
            }}
          >
            ACTION [A]
          </button>
        )}
        </div>
        <p className={`pixel-text dialogue-text${dialogueText ? ' typing-cursor' : ''}`}>
          {displayedText}
        </p>
      </div>

      {/* --- POPUP MODAL OVERLAYS --- */}

      {showPool && (
        <Pool
          playerName={playerName}
          playNote={playNote}
          onWin={(level) => { unlockBadge('Pool Shark'); quest('pool'); if (level === 'real') winTrophy('pool'); else pushToast('🎱 You beat Raghav at pool!'); }}
          onClose={() => setShowPool(false)}
        />
      )}

      {/* A. 🕹️ Manga Trivia Cabinet Arcade Multiple-Choice Game */}
      {showTrivia && (
        <div style={{
          position: 'absolute',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.9)',
          zIndex: 150,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div className="rpg-box" style={{ width: '100%', maxWidth: '500px', display: 'flex', flexDirection: 'column', gap: '15px', borderColor: 'var(--rpg-highlight)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '3px solid var(--rpg-highlight)', paddingBottom: '8px' }}>
              <span className="pixel-header" style={{ fontSize: '0.9rem', color: 'var(--rpg-highlight)' }}>🕹️ MANGA ARCADE CABINET</span>
              <span className="pixel-header" style={{ fontSize: '0.9rem' }}>Streak: {correctStreak}</span>
            </div>

            <p className="pixel-text" style={{ fontSize: '1.4rem', color: '#888', margin: 0 }}>
              Question {currentQuestionIdx + 1} of 3:
            </p>
            <p className="pixel-header" style={{ fontSize: '0.9rem', color: '#fff', margin: 0, lineHeight: '1.4' }}>
              {triviaQuestions[currentQuestionIdx].q}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px' }}>
              {triviaQuestions[currentQuestionIdx].options.map((opt, idx) => {
                const hidden = triviaHidden.includes(idx);
                return (
                  <button
                    key={idx}
                    onClick={() => !hidden && handleTriviaAnswer(idx)}
                    className="pixel-text"
                    disabled={hidden}
                    style={{
                      background: '#000',
                      color: hidden ? '#333' : 'var(--rpg-text)',
                      border: `2px solid ${hidden ? '#222' : 'var(--rpg-text)'}`,
                      padding: '10px',
                      fontSize: '1.2rem',
                      cursor: hidden ? 'default' : 'pointer',
                      textAlign: 'left',
                      textDecoration: hidden ? 'line-through' : 'none',
                      ...(menuRow === idx && !hidden ? FOCUS_RING : {})
                    }}
                  >
                    {idx + 1}. {opt}
                  </button>
                );
              })}
            </div>

            {/* 🧠 One hint per question (was an Intellect ≥ 7 perk; the stat
                allocator was removed, so everyone gets it) */}
            {(
              <button
                onClick={useTriviaHint}
                disabled={triviaHintUsed || !!triviaResult}
                className="pixel-header"
                style={{
                  alignSelf: 'flex-start',
                  background: triviaHintUsed ? '#222' : '#1a233a',
                  color: triviaHintUsed ? '#555' : '#ffd166',
                  border: `2px solid ${triviaHintUsed ? '#333' : '#ffd166'}`,
                  padding: '5px 12px',
                  cursor: triviaHintUsed ? 'default' : 'pointer',
                  fontSize: '0.65rem'
                }}
              >
                🧠 {triviaHintUsed ? 'HINT USED' : 'USE HINT [H]'}
              </button>
            )}

            {/* Answer Result Banner */}
            {triviaResult === 'correct' && (
              <div style={{ background: '#1b3c1a', color: '#00ff66', padding: '8px', textAlign: 'center', fontSize: '1.2rem' }}>
                🎉 CORRECT!
              </div>
            )}
            {triviaResult === 'wrong' && (
              <div style={{ background: '#4a1515', color: '#ff0000', padding: '8px', textAlign: 'center', fontSize: '1.2rem' }}>
                ❌ WRONG! Resetting streak.
              </div>
            )}

            <button 
              onClick={() => setShowTrivia(false)} 
              className="pixel-header"
              style={{ alignSelf: 'flex-end', background: 'var(--rpg-accent)', color: '#fff', border: '2px solid #000', padding: '5px 15px', cursor: 'pointer', fontSize: '0.75rem' }}
            >
              QUIT GAME [B]
            </button>
          </div>
        </div>
      )}

      {/* B. 📽️ Polaroid Projector Full-screen Media Carousel */}
      {showCarousel && (
        <div 
          onClick={() => setShowCarousel(false)}
          style={{
            position: 'absolute',
            top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0,0,0,0.92)',
            zIndex: 150,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px'
          }}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="rpg-box"
            style={{ 
              width: '100%', 
              maxWidth: '600px', 
              display: 'flex', 
              flexDirection: 'column', 
              gap: '15px', 
              borderColor: 'var(--rpg-highlight)',
              position: 'relative'
            }}
          >
            {/* Projector Lens light reflection overlay shader */}
            <div style={{
              position: 'absolute',
              top: 0, left: 0, right: 0, bottom: 0,
              background: 'linear-gradient(135deg, rgba(255,255,255,0.03) 0%, rgba(0,0,0,0) 80%)',
              pointerEvents: 'none'
            }} />

            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '3px solid var(--rpg-highlight)', paddingBottom: '8px' }}>
              <span className="pixel-header" style={{ fontSize: '0.9rem', color: 'var(--rpg-highlight)' }}>📽️ PHOTO PROJECTOR CAROUSEL</span>
              <button 
                onClick={() => setShowCarousel(false)}
                className="pixel-header" 
                style={{ background: 'var(--rpg-accent)', color: '#fff', border: '2px solid #000', padding: '3px 8px', fontSize: '0.7rem', cursor: 'pointer' }}
              >
                CLOSE [B]
              </button>
            </div>

            {/* Slider image with high resolution and vintage scanline filter */}
            <div style={{ position: 'relative', width: '100%', height: '280px', border: '4px solid #111', background: '#000', overflow: 'hidden' }}>
              <img 
                src={polaroids[carouselIdx].src} 
                alt="Projected slide" 
                style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'brightness(1.1) contrast(1.05)' }}
              />
              {/* Scanline shader overlay inside picture */}
              <div style={{
                position: 'absolute',
                top: 0, left: 0, right: 0, bottom: 0,
                background: 'linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.25) 50%)',
                backgroundSize: '100% 4px',
                pointerEvents: 'none'
              }} />
            </div>

            <p className="pixel-text" style={{ fontSize: '1.4rem', color: '#fff', margin: 0, textAlign: 'center', minHeight: '40px' }}>
              {polaroids[carouselIdx].caption}
            </p>

            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <button 
                onClick={() => setCarouselIdx(p => (p === 0 ? polaroids.length - 1 : p - 1))}
                className="pixel-header"
                style={{ background: '#000', color: 'var(--rpg-text)', border: '2px solid var(--rpg-text)', padding: '8px 15px', cursor: 'pointer', fontSize: '0.75rem' }}
              >
                ◀ PREV
              </button>
              <button 
                onClick={() => setCarouselIdx(p => (p === polaroids.length - 1 ? 0 : p + 1))}
                className="pixel-header"
                style={{ background: '#000', color: 'var(--rpg-text)', border: '2px solid var(--rpg-text)', padding: '8px 15px', cursor: 'pointer', fontSize: '0.75rem' }}
              >
                NEXT ▶
              </button>
            </div>
          </div>
        </div>
      )}


      {/* E. 🖼️ Gilded Wall Photo Frame: Visitor Gallery Modal */}
      {showVisitorGallery && (
        <div style={{
          position: 'absolute',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(5, 5, 10, 0.95)',
          zIndex: 150,
          display: 'flex',
          flexDirection: 'column',
          overflowY: 'auto',
          padding: '20px',
          border: '4px solid var(--rpg-highlight)',
          boxSizing: 'border-box'
        }}>
          <div className="crt-scanline" style={{ pointerEvents: 'none' }} />
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '3px solid var(--rpg-highlight)', paddingBottom: '10px', marginBottom: '20px' }}>
            <span className="pixel-header" style={{ fontSize: '0.9rem', color: 'var(--rpg-highlight)', textShadow: '0 0 10px rgba(0,255,255,0.4)' }}>🖼️ GALLERY OF EXPLORERS</span>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button 
                onClick={() => {
                  setGuestbookError("");
                  setSigned(false);
                  setShowGuestbookSubmit(true);
                }}
                className="pixel-header"
                style={{ background: 'var(--rpg-text)', color: '#000', border: '2px solid #000', padding: '5px 12px', fontSize: '0.7rem', cursor: 'pointer', fontWeight: 'bold' }}
              >
                + SIGN THE WALL
              </button>
              <button 
                onClick={() => setShowVisitorGallery(false)}
                className="pixel-header" 
                style={{ background: 'var(--rpg-accent)', color: '#fff', border: '2px solid #000', padding: '5px 12px', fontSize: '0.7rem', cursor: 'pointer' }}
              >
                CLOSE [B]
              </button>
            </div>
          </div>

          {/* Grid of Polaroid Cards */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '20px', justifyContent: 'center', alignItems: 'flex-start', alignContent: 'flex-start', flex: 1, overflowY: 'auto', paddingBottom: '30px' }}>
            {guestbookEntries.length === 0 && (
              <p className="pixel-text" role="status" style={{ fontSize: '1.4rem', color: '#fff', alignSelf: 'center', textAlign: 'center' }}>
                {guestbookStatus === 'loading' ? 'Loading the wall…'
                  : guestbookStatus === 'error' ? "Couldn't load the guestbook. Close it and try again."
                  : 'No notes yet. Be the first to sign!'}
              </p>
            )}
            {guestbookEntries.map((visitor, idx) => (
              <div
                key={visitor.id}
                onClick={() => setSelectedGalleryProfile(visitor)}
                className="rpg-box"
                style={{
                  width: '180px',
                  background: '#fff', // Classic Polaroid white paper look!
                  color: '#111',
                  border: '1px solid #ddd',
                  borderRadius: '2px',
                  padding: '10px 10px 18px 10px',
                  boxShadow: '0 8px 16px rgba(0,0,0,0.5)',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  transition: 'transform 0.2s',
                  transformOrigin: 'bottom center',
                  ...(menuRow === idx ? FOCUS_RING : {})
                }}
              >
                {/* Photo cutout containing animated sprite */}
                <div style={{ width: '100%', height: '110px', background: '#111', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid #222', position: 'relative' }}>
                  <div style={{ width: '64px', height: '64px' }}>
                    <Sprite direction="down" frame={previewFrame} customColors={visitor.colors} />
                  </div>
                  <div style={{ position: 'absolute', top: '5px', left: '5px', background: 'rgba(255,255,255,0.15)', width: '3px', height: '3px', borderRadius: '50%' }} />
                </div>
                
                {/* Written text style */}
                <div style={{ textAlign: 'center', fontFamily: 'monospace', fontSize: '0.9rem', lineHeight: '1.2' }}>
                  <div style={{ fontWeight: 'bold', color: '#000', textTransform: 'uppercase', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{visitor.name}</div>
                  <div style={{ color: '#666', fontSize: '0.65rem', marginBottom: '4px' }}>{signedAs(visitor)}</div>
                  <div style={{
                    fontStyle: 'italic',
                    color: '#333',
                    fontSize: '0.72rem',
                    minHeight: '32px',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    borderTop: '1px dotted #ccc',
                    paddingTop: '4px'
                  }}>
                    "{visitor.review}"
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* F. Deep Profile Cardflip Detail View Modal */}
      {selectedGalleryProfile && (
        <div 
          onClick={() => setSelectedGalleryProfile(null)}
          style={{
            position: 'absolute',
            top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0,0,0,0.92)',
            zIndex: 160,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px'
          }}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="rpg-box"
            style={{ 
              width: '100%', 
              maxWidth: '480px', 
              display: 'flex', 
              flexDirection: 'column', 
              gap: '15px', 
              borderColor: 'var(--rpg-highlight)',
              boxShadow: '0 0 25px var(--rpg-highlight)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '3px solid var(--rpg-highlight)', paddingBottom: '8px' }}>
              <span className="pixel-header" style={{ fontSize: '0.85rem', color: 'var(--rpg-highlight)' }}>🔍 DETAILED PROFILE SHEET</span>
              <button 
                onClick={() => setSelectedGalleryProfile(null)}
                className="pixel-header"
                style={{ background: 'var(--rpg-accent)', color: '#fff', border: '2px solid #000', padding: '3px 8px', fontSize: '0.65rem', cursor: 'pointer' }}
              >
                BACK [B]
              </button>
            </div>

            <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
              {/* Large Sprite preview frame */}
              <div className="rpg-box" style={{ width: '110px', height: '110px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#000', border: '3px solid var(--rpg-highlight)' }}>
                <div style={{ width: '72px', height: '72px' }}>
                  <Sprite direction="down" frame={previewFrame} customColors={selectedGalleryProfile.colors} />
                </div>
              </div>

              {/* Header profile data */}
              <div style={{ flex: 1 }}>
                <h3 className="pixel-header" style={{ fontSize: '0.95rem', color: '#fff', margin: '0 0 5px 0' }}>{selectedGalleryProfile.name}</h3>
                <span className="pixel-header" style={{ fontSize: '0.65rem', color: 'var(--rpg-text)' }}>{signedAs(selectedGalleryProfile)}</span>
                <div style={{ fontSize: '1.1rem', color: '#888', marginTop: '10px' }}>Pinned: {new Date(selectedGalleryProfile.createdAt).toLocaleDateString()}</div>
              </div>
            </div>


            {/* Full Guestbook review Pinned comment */}
            <div className="rpg-box" style={{ background: '#111', fontSize: '1.4rem', color: '#fff', padding: '12px', borderColor: 'var(--rpg-text)' }}>
              <div className="pixel-header" style={{ fontSize: '0.55rem', color: 'var(--rpg-text)', marginBottom: '5px' }}>PINNED REVIEW:</div>
              "{selectedGalleryProfile.review}"
            </div>
          </div>
        </div>
      )}

      {/* 🪧 Guestbook Bulletin Submit review Modal — renders above the gallery modal with zIndex 350 */}
      {showGuestbookSubmit && (
        <div style={{
          position: 'absolute',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.92)',
          zIndex: 350,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div className="rpg-box" style={{ width: '100%', maxWidth: '500px', display: 'flex', flexDirection: 'column', gap: '15px', borderColor: 'var(--rpg-highlight)', boxShadow: '0 0 30px rgba(0,255,255,0.4)' }}>
            <h3 className="pixel-header" style={{ fontSize: '1rem', color: 'var(--rpg-highlight)', borderBottom: '3px solid var(--rpg-highlight)', paddingBottom: '8px', margin: 0 }}>
              {signed ? '🎉 YOU ARE ON THE WALL' : '🪧 SIGN THE GUESTBOOK'}
            </h3>

            {signed ? (<>
              <p className="pixel-text" style={{ fontSize: '1.3rem', color: '#fff', margin: 0 }}>
                {playerName} is saved, quests and all. This device remembers you. For any other one, keep this code:
              </p>
              <SaveCode />
              <button type="button" onClick={() => setShowGuestbookSubmit(false)} className="sheet-btn pixel-header" style={{ alignSelf: 'flex-end' }}>DONE [B]</button>
            </>) : (<>

            <p className="pixel-text" style={{ fontSize: '1.4rem', color: '#fff', margin: 0 }}>
              Leave a note, {playerName}. Every visitor sees it, with your character and your side quests. {save?.code ? 'It is signed as your saved character.' : 'Signing also saves your character, so you can come back as you.'}
            </p>

            <textarea
              value={guestbookText}
              onChange={(e) => setGuestbookText(e.target.value.slice(0, 100))}
              className="pixel-text"
              placeholder="Leave a short retro review... (max 100 chars)"
              style={{
                background: '#000',
                border: '3px solid var(--rpg-text)',
                color: '#fff',
                fontSize: '1.4rem',
                padding: '10px',
                width: '100%',
                height: '80px',
                outline: 'none',
                boxSizing: 'border-box',
                resize: 'none'
              }}
            />

            {guestbookError && (
              <p className="pixel-text" role="alert" style={{ fontSize: '1.2rem', color: 'var(--rpg-accent)', margin: 0 }}>{guestbookError}</p>
            )}

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button 
                onClick={() => setShowGuestbookSubmit(false)}
                className="pixel-header"
                style={{ background: '#000', color: '#888', border: '2px solid #555', padding: '8px 15px', cursor: 'pointer', fontSize: '0.75rem' }}
              >
                CANCEL
              </button>
              <button 
                onClick={submitGuestbookReview}
                disabled={guestbookSending}
                className="pixel-header"
                style={{ background: 'var(--rpg-text)', color: '#000', border: '2px solid #000', padding: '8px 15px', cursor: 'pointer', fontSize: '0.75rem' }}
              >
                {guestbookSending ? 'PINNING…' : 'SIGN IT'}
              </button>
            </div>
            </>)}
          </div>
        </div>
      )}

      {/* Choice Menu Selection Overlay */}
      {activeGameStation && (
        <div style={{
          position: 'absolute',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.85)',
          zIndex: 140,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div className="rpg-box" style={{ width: '100%', maxWidth: '400px', display: 'flex', flexDirection: 'column', gap: '15px', borderColor: 'var(--rpg-highlight)' }}>
            <h3 className="pixel-header" style={{ fontSize: '1rem', color: 'var(--rpg-highlight)', borderBottom: '3px solid var(--rpg-highlight)', paddingBottom: '8px', margin: 0, textTransform: 'uppercase' }}>
              🕹️ {activeGameStation === 'football' ? 'Soccer Stadium' : activeGameStation === 'bike' ? 'Red Motorcycle' : 'Manga Arcade'}
            </h3>
            <p className="pixel-text" style={{ fontSize: '1.4rem', color: '#fff', margin: 0, lineHeight: '1.4' }}>
              Choose your interaction:
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <button
                onClick={() => stationChoose(0)}
                className="pixel-text"
                style={{ background: '#000', color: 'var(--rpg-text)', border: '2px solid var(--rpg-text)', padding: '10px', fontSize: '1.3rem', cursor: 'pointer', textAlign: 'left', ...(menuRow === 0 ? FOCUS_RING : {}) }}
              >
                {activeGameStation === 'bike'
                  ? (isRiding ? '[1] Get off the bike' : '[1] Ride around (B to hop off)')
                  : '[1] Inspect Landmark Spec (Read Lore)'}
              </button>
              <button
                onClick={() => stationChoose(1)}
                className="pixel-text"
                style={{ background: 'var(--rpg-highlight)', color: '#000', border: '2px solid #000', padding: '10px', fontSize: '1.3rem', cursor: 'pointer', fontWeight: 'bold', textAlign: 'left', ...(menuRow === 1 ? FOCUS_RING : {}) }}
              >
                {activeGameStation === 'bike' ? '[2] Race the AI (5 laps)' : '[2] Play Minigame (Launch Fullscreen)'}
              </button>
            </div>
            <button
              onClick={() => setActiveGameStation(null)}
              className="pixel-header"
              style={{ alignSelf: 'flex-end', background: 'var(--rpg-accent)', color: '#fff', border: '2px solid #000', padding: '5px 12px', cursor: 'pointer', fontSize: '0.75rem', ...(menuRow === 2 ? FOCUS_RING : {}) }}
            >
              CANCEL [B]
            </button>
            <p className="pixel-text" style={{ fontSize: '0.95rem', color: '#666', margin: 0, textAlign: 'center' }}>
              ▲▼ navigate · A select · B back
            </p>
          </div>
        </div>
      )}

      {/* ⚽ Fullscreen Soccer Stadium Modal Overlay */}
      {showFullscreenSoccer && (
        <div style={{
          position: 'absolute',
          top: 0, left: 0, right: 0, bottom: 0,
          background: '#143618',
          zIndex: 150,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          border: '4px solid var(--rpg-highlight)',
          boxSizing: 'border-box'
        }}>
          <div className="crt-scanline" style={{ pointerEvents: 'none' }} />
          
          {showGoalFlash && <div className="pixel-header race-countdown">GOAL!</div>}

          {/* Mini Loading Screen Overlay */}
          {soccerLoading && (
            <div style={{
              position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
              background: '#09090e', zIndex: 200,
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              padding: '20px'
            }}>
              <h2 className="pixel-header" style={{ color: 'var(--rpg-highlight)', fontSize: '1.2rem', marginBottom: '8px', animation: 'pulse-glow 1s infinite alternate' }}>
                ⚽ SOCCER 1V1 STADIUM
              </h2>
              <h3 className="pixel-header" style={{ color: '#fff', fontSize: '0.8rem', marginBottom: '20px' }}>
                Raghav warming up...
              </h3>
              
              {/* Retro progress bar */}
              <div style={{ width: '80%', maxWidth: '400px', height: '24px', border: '3px solid var(--rpg-text)', background: '#000', padding: '2px', boxSizing: 'border-box', marginBottom: '30px' }}>
                <div style={{ width: `${soccerProgress}%`, height: '100%', background: 'var(--rpg-text)', transition: 'width 0.15s' }} />
              </div>

              {/* Game play tips */}
              <div className="rpg-box" style={{ width: '80%', maxWidth: '400px', background: '#000', borderColor: '#444', textAlign: 'center' }}>
                <div className="pixel-header" style={{ fontSize: '0.6rem', color: 'var(--rpg-highlight)', marginBottom: '5px' }}>GAMEPLAY TIPS:</div>
                <p className="pixel-text" style={{ fontSize: '1.1rem', color: '#888', margin: 0 }}>
                  {soccerProgress < 40 ? "💡 Drive into the ball to kick it towards Raghav's Right Goal!" : 
                   soccerProgress < 80 ? "💡 Raghav will actively chase the ball and boot it back!" :
                   "💡 Drink Coffee in the Cyber Diner for a caffeine speed buff inside the match!"}
                </p>
              </div>
            </div>
          )}

          <div className="arena-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#000', padding: '10px 15px', borderBottom: '3px solid var(--rpg-highlight)' }}>
            <span className="pixel-header" style={{ fontSize: '0.75rem', color: 'var(--rpg-highlight)' }}>⚽ 1V1 SOCCER DUEL</span>
            <span className="pixel-header" style={{ fontSize: '0.75rem', color: '#fff' }}>MATCH TIMER: {fsSoccerTimer}s · {SOCCER_DIFFICULTY[soccerDifficulty].label}</span>
            <span className="pixel-header" style={{ fontSize: '0.75rem', color: 'var(--rpg-accent)' }}>YOU: {soccerPlayerScore} - RAGHAV: {soccerAIScore}</span>
            <button 
              onClick={() => setShowFullscreenSoccer(false)}
              className="pixel-header" 
              style={{ background: 'var(--rpg-accent)', color: '#fff', border: '2px solid #000', padding: '2px 8px', fontSize: '0.6rem', cursor: 'pointer' }}
            >
              QUIT [B]
            </button>
          </div>

          <div style={{
            flex: 1,
            position: 'relative',
            // Mown stripes lined up with the pitch markings (10 across, halfway line on
            // an edge), with a few pixel grass tufts; calm enough to follow the ball
            background: `${PITCH_TUFTS} 0 0 / 96px 96px, repeating-linear-gradient(90deg, #3f9b46 5% 14%, #378d40 14% 23%)`,
            imageRendering: 'pixelated',
            overflow: 'hidden'
          }}>
            {/* Field outline */}
            <div style={{ position: 'absolute', top: '10%', bottom: '10%', left: '5%', right: '5%', border: '3px solid rgba(255,255,255,0.85)', boxShadow: '0 0 0 400px rgba(8,40,24,0.38)' }} />
            {/* Halfway line */}
            <div style={{ position: 'absolute', top: '10%', bottom: '10%', left: '50%', borderLeft: '3px solid rgba(255,255,255,0.85)' }} />
            {/* Centre circle */}
            <div style={{ position: 'absolute', top: '40%', left: '44%', width: '12%', height: '20%', border: '3px solid rgba(255,255,255,0.85)', borderRadius: '50%' }} />
            {/* Centre spot */}
            <div style={{ position: 'absolute', top: '49.2%', left: '49.6%', width: '0.8%', height: '1.4%', background: 'rgba(255,255,255,0.9)', borderRadius: '50%' }} />

            {/* Penalty boxes */}
            <div style={{ position: 'absolute', top: '28%', bottom: '28%', left: '5%', width: '12%', border: '3px solid rgba(255,255,255,0.85)', borderLeft: 'none' }} />
            <div style={{ position: 'absolute', top: '28%', bottom: '28%', right: '5%', width: '12%', border: '3px solid rgba(255,255,255,0.85)', borderRight: 'none' }} />
            
            {/* LEFT GOAL Net (PLAYER GOAL) */}
            <div style={{
              position: 'absolute',
              top: '28%',
              bottom: '28%',
              left: '0.6%',
              width: '6.5%',
              border: '3px solid #ffffff',
              borderLeft: '4px solid #fff',
              background: 'repeating-linear-gradient(45deg, rgba(255,255,255,0.22) 0px, rgba(255,255,255,0.22) 1.5px, transparent 1.5px, transparent 8px), repeating-linear-gradient(-45deg, rgba(255,255,255,0.22) 0px, rgba(255,255,255,0.22) 1.5px, transparent 1.5px, transparent 8px), rgba(0,0,0,0.3)',
              boxShadow: 'inset 4px 0 10px rgba(0,0,0,0.6)',
              borderRadius: '2px 0 0 2px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 8
            }}>
              <span className="pixel-header" style={{ transform: 'rotate(-90deg)', fontSize: '0.48rem', color: 'rgba(255,255,255,0.75)', letterSpacing: '1px' }}>YOUR GOAL</span>
            </div>

            {/* RIGHT GOAL Net (AI GOAL) */}
            <div style={{
              position: 'absolute',
              top: '28%',
              bottom: '28%',
              right: '0.6%',
              width: '6.5%',
              border: '3px solid #ffffff',
              borderRight: '4px solid #fff',
              background: 'repeating-linear-gradient(45deg, rgba(255,255,255,0.22) 0px, rgba(255,255,255,0.22) 1.5px, transparent 1.5px, transparent 8px), repeating-linear-gradient(-45deg, rgba(255,255,255,0.22) 0px, rgba(255,255,255,0.22) 1.5px, transparent 1.5px, transparent 8px), rgba(0,0,0,0.3)',
              boxShadow: 'inset -4px 0 10px rgba(0,0,0,0.6)',
              borderRadius: '0 2px 2px 0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 8
            }}>
              <span className="pixel-header" style={{ transform: 'rotate(90deg)', fontSize: '0.48rem', color: 'rgba(255,255,255,0.75)', letterSpacing: '1px' }}>RAGHAV GOAL</span>
            </div>

            {/* Giant Retro Kickoff Countdown Overlay */}
            {fsSoccerCountdown && (
              <div style={{
                position: 'absolute',
                top: '50%', left: '50%',
                transform: 'translate(-50%, -50%)',
                fontSize: '4.5rem',
                color: fsSoccerCountdown === 'GO!' ? 'var(--rpg-text)' : 'var(--rpg-highlight)',
                fontFamily: 'monospace',
                fontWeight: 'bold',
                textShadow: '0 0 15px currentColor, 4px 4px 0 #000',
                zIndex: 100,
                pointerEvents: 'none',
                animation: 'scale-up-goal 0.5s infinite alternate'
              }}>
                {fsSoccerCountdown}
              </div>
            )}

            {/* Soccer Ball */}
            <div style={{
              position: 'absolute',
              left: `${fsBallPos.col}%`,
              top: `${fsBallPos.row}%`,
              transform: 'translate(-50%, -50%)',
              width: '24px',
              height: '24px',
              zIndex: 9
            }}>
              <PixelProp type="ball" />
            </div>

            {/* Player Sprite */}
            <div style={{
              position: 'absolute',
              left: `${fsPlayerPos.col}%`,
              top: `${fsPlayerPos.row}%`,
              transform: 'translate(-50%, -50%)',
              width: '45px',
              height: '45px',
              zIndex: 11
            }}>
              <Sprite direction={fsDirection} frame={fsFrame} customColors={customColors} />
              <div style={{ position: 'absolute', bottom: '-15px', background: '#000', color: '#00ffff', fontSize: '0.45rem', padding: '1px 3px', border: '1px solid #777', whiteSpace: 'nowrap' }}>YOU</div>
            </div>

            {/* Opponent Sprite (Raghav in red/black jersey) */}
            <div style={{
              position: 'absolute',
              left: `${fsAIPlayerPos.col}%`,
              top: `${fsAIPlayerPos.row}%`,
              transform: 'translate(-50%, -50%)',
              width: '45px',
              height: '45px',
              zIndex: 11
            }}>
              <Sprite direction={fsAIDirection} frame={fsAIFrame} customColors={{ hat: '#e53935', skin: '#ffb6c1', shirt: '#111111', pants: '#111111', shoes: '#ffffff' }} />
              <div style={{ position: 'absolute', bottom: '-15px', background: '#000', color: '#ff007f', fontSize: '0.45rem', padding: '1px 3px', border: '1px solid #777', whiteSpace: 'nowrap' }}>RAGHAV</div>
            </div>

            {/* Match Over Banner popup */}
            {soccerMatchEnd && (
              <div style={{
                position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
                background: 'rgba(0,0,0,0.85)', zIndex: 100,
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'
              }}>
                <div className="rpg-box" style={{ width: '320px', textAlign: 'center', borderColor: 'var(--rpg-highlight)', boxShadow: '0 0 20px var(--rpg-accent)' }}>
                  <h2 className="pixel-header" style={{ fontSize: '1.2rem', color: soccerResult === 'VICTORY' ? 'var(--rpg-text)' : soccerResult === 'DEFEAT' ? 'var(--hp-bar)' : 'var(--rpg-highlight)', marginBottom: '10px' }}>
                    {soccerResult === 'VICTORY' ? "🎉 VICTORY!" : soccerResult === 'DEFEAT' ? "💀 DEFEAT!" : "🤝 MATCH DRAW!"}
                  </h2>
                  <p className="pixel-text" style={{ fontSize: '1.4rem', color: '#fff', marginBottom: '20px' }}>
                    {soccerResult === 'VICTORY' ? "You outplayed Developer Raghav in the 1v1!" : 
                     soccerResult === 'DEFEAT' ? "Raghav out-dribbled you. Git gud!" :
                     "A tightly contested match ends in a tie!"}
                  </p>
                  <p className="pixel-header" style={{ fontSize: '0.8rem', color: 'var(--rpg-highlight)', marginBottom: '25px' }}>
                    FINAL SCORE:<br/> YOU: {soccerPlayerScore} - RAGHAV: {soccerAIScore}
                  </p>
                  <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
                    <button 
                      onClick={() => {
                        setShowFullscreenSoccer(false);
                        setTimeout(() => setShowFullscreenSoccer(true), 50);
                      }}
                      className="pixel-header"
                      style={{ background: 'var(--rpg-text)', color: '#000', border: '2px solid #000', padding: '6px 12px', fontSize: '0.7rem', cursor: 'pointer', fontWeight: 'bold' }}
                    >
                      REPLAY
                    </button>
                    <button 
                      onClick={() => setShowFullscreenSoccer(false)}
                      className="pixel-header"
                      style={{ background: 'var(--rpg-accent)', color: '#fff', border: '2px solid #000', padding: '6px 12px', fontSize: '0.7rem', cursor: 'pointer' }}
                    >
                      EXIT
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 🚲 Fullscreen Biking Time-Trial Modal Speedway */}
      {showFullscreenBiking && (
        <div style={{
          position: 'absolute',
          top: 0, left: 0, right: 0, bottom: 0,
          background: '#1b2612',
          zIndex: 150,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          border: '4px solid var(--rpg-highlight)',
          boxSizing: 'border-box'
        }}>
          <div className="crt-scanline" style={{ pointerEvents: 'none' }} />
          
          {/* VEHICLE SELECTION GARAGE PANEL */}
          {!bikeSelected && (
            <div className="garage" style={{
              position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
              background: '#09090e', zIndex: 180,
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              padding: '20px'
            }}>
              <h2 className="pixel-header" style={{ color: 'var(--rpg-highlight)', fontSize: '1.2rem', marginBottom: '25px', textShadow: '0 0 10px rgba(0,255,255,0.4)', textAlign: 'center' }}>
                🏍️ RAGHAV'S MOTORBIKE GARAGE
              </h2>
              
              <div style={{ display: 'flex', gap: '20px', width: '100%', maxWidth: '640px', flexWrap: 'wrap', justifyContent: 'center', marginBottom: '30px' }}>
                
                {/* 1. Shine Cruiser Card */}
                <div 
                  onClick={() => setSelectedMotorbike('shine')}
                  className="rpg-box"
                  style={{
                    width: '260px', cursor: 'pointer',
                    background: '#05050c',
                    borderColor: selectedMotorbike === 'shine' ? 'var(--rpg-text)' : '#333',
                    transform: selectedMotorbike === 'shine' ? 'scale(1.02)' : 'none',
                    boxShadow: selectedMotorbike === 'shine' ? '0 0 15px var(--rpg-text)' : 'none'
                  }}
                >
                  <div style={{ width: '80px', height: '80px', margin: '0 auto 10px auto' }}>
                    <PixelProp type="motorbike-shine" />
                  </div>
                  <h3 className="pixel-header" style={{ fontSize: '0.85rem', color: '#fff', textAlign: 'center', margin: '0 0 10px 0' }}>SHINE CRUISER</h3>
                  <div style={{ fontSize: '1.1rem', color: '#888', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <div>🚀 Speed: <span style={{ color: '#ffb300' }}>Comfortable (50mph)</span></div>
                    <div>⚡ Control: <span style={{ color: 'var(--rpg-text)' }}>Excellent (Instant)</span></div>
                    <div style={{ fontSize: '0.9rem', color: '#666', borderTop: '1px dotted #333', paddingTop: '6px', marginTop: '6px', textAlign: 'center' }}>
                      Easy to steer. Perfect for clean lines!
                    </div>
                  </div>
                </div>

                {/* 2. MT15 Sports Card */}
                <div 
                  onClick={() => setSelectedMotorbike('mt15')}
                  className="rpg-box"
                  style={{
                    width: '260px', cursor: 'pointer',
                    background: '#05050c',
                    borderColor: selectedMotorbike === 'mt15' ? 'var(--rpg-highlight)' : '#333',
                    transform: selectedMotorbike === 'mt15' ? 'scale(1.02)' : 'none',
                    boxShadow: selectedMotorbike === 'mt15' ? '0 0 15px var(--rpg-highlight)' : 'none'
                  }}
                >
                  <div style={{ width: '80px', height: '80px', margin: '0 auto 10px auto' }}>
                    <PixelProp type="motorbike-mt15" />
                  </div>
                  <h3 className="pixel-header" style={{ fontSize: '0.85rem', color: '#fff', textAlign: 'center', margin: '0 0 10px 0' }}>MT15 SPORT</h3>
                  <div style={{ fontSize: '1.1rem', color: '#888', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <div>🚀 Speed: <span style={{ color: 'var(--rpg-accent)' }}>Blazing (95mph)</span></div>
                    <div>⚡ Control: <span style={{ color: 'var(--hp-bar)' }}>Drifty (Inertia Slide)</span></div>
                    <div style={{ fontSize: '0.9rem', color: '#666', borderTop: '1px dotted #333', paddingTop: '6px', marginTop: '6px', textAlign: 'center' }}>
                      Aggressive speeds with slide physics!
                    </div>
                  </div>
                </div>

              </div>

              <div style={{ display: 'flex', gap: '15px' }}>
                <button 
                  onClick={() => setBikeSelected(true)}
                  className="pixel-header"
                  style={{ background: 'var(--rpg-text)', color: '#000', border: '3px solid #000', padding: '10px 20px', fontSize: '0.8rem', cursor: 'pointer', fontWeight: 'bold', boxShadow: '2px 2px 0 #000' }}
                >
                  START RACE [A]
                </button>
                <button 
                  onClick={() => setShowFullscreenBiking(false)}
                  className="pixel-header"
                  style={{ background: '#000', color: '#888', border: '2px solid #555', padding: '10px 20px', fontSize: '0.8rem', cursor: 'pointer' }}
                >
                  CANCEL [B]
                </button>
              </div>
            </div>
          )}

          <div className="arena-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#000', padding: '10px 15px', borderBottom: '3px solid var(--rpg-highlight)' }}>
            <span className="pixel-header" style={{ fontSize: '0.75rem', color: 'var(--rpg-highlight)' }}>🏍️ 1V1 MOTORBIKE CHAMPIONSHIP</span>
            <span className="pixel-header" style={{ fontSize: '0.75rem', color: '#fff' }}>LAP TIMER: {lapTimer}s</span>
            <span className="pixel-header" style={{ fontSize: '0.75rem', color: 'var(--rpg-text)' }}>YOU LAP: {playerLaps}/5 - AI LAP: {aiLaps}/5</span>
            <button 
              onClick={() => setShowFullscreenBiking(false)}
              className="pixel-header" 
              style={{ background: 'var(--rpg-accent)', color: '#fff', border: '2px solid #000', padding: '2px 8px', fontSize: '0.6rem', cursor: 'pointer' }}
            >
              QUIT [B]
            </button>
          </div>

          <div style={{ flex: 1, position: 'relative', background: '#1b2612', overflow: 'hidden' }}>
            {showLapComplete && (
              <div className="pixel-header race-lap-toast">LAP DONE · {lastLapTime}s</div>
            )}
            {bikeSelected && raceCountdown !== 0 && (
              <div className="pixel-header race-countdown" aria-live="assertive">
                {raceCountdown > 0 ? raceCountdown : 'GO!'}
              </div>
            )}
            {/* Dirt Outside Flashing Slowdown Warning */}
            {(fsPlayerPos.col < 10 || fsPlayerPos.col > 90 || fsPlayerPos.row < 15 || fsPlayerPos.row > 85) && (
              <div style={{
                position: 'absolute', top: '10px', left: '50%', transform: 'translateX(-50%)',
                background: 'rgba(229,57,53,0.85)', border: '2px solid #000', color: '#fff',
                padding: '4px 10px', fontSize: '1.2rem', fontFamily: 'monospace', zIndex: 90,
                borderRadius: '4px', boxShadow: '0 4px 6px rgba(0,0,0,0.4)', animation: 'pulse-glow 0.8s infinite alternate'
              }}>
                ⚠️ DIRT PENALTY -50% SPEED
              </div>
            )}

            {/* Asphalt Loop Track (Large Grey Donut oval) */}
            <div style={{
              position: 'absolute',
              top: '12%', bottom: '12%', left: '8%', right: '8%',
              background: '#333',
              borderRadius: '80px',
              border: '6px double #ffd700'
            }} />
            
            {/* Center island block of Safety Tyres (X: 28 to 72, Y: 32 to 68) */}
            <div style={{
              position: 'absolute',
              top: '32%', bottom: '32%', left: '28%', right: '28%',
              background: '#1b2612',
              borderRadius: '50px',
              border: '10px solid #111', // represent solid tyre ring walls
              boxShadow: 'inset 0 0 15px rgba(0,0,0,0.8)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '10px'
            }}>
              {/* Visual stack of tires for increased width */}
              <div style={{ position: 'absolute', top: '-14px', left: '5%', right: '5%', display: 'flex', justifyContent: 'space-between', fontSize: '1.4rem', pointerEvents: 'none' }}>🛞🛞🛞🛞🛞</div>
              <div style={{ position: 'absolute', bottom: '-14px', left: '5%', right: '5%', display: 'flex', justifyContent: 'space-between', fontSize: '1.4rem', pointerEvents: 'none' }}>🛞🛞🛞🛞🛞</div>

              <div className="pixel-header" style={{ fontSize: '0.55rem', textAlign: 'center', color: '#fff', zIndex: 5 }}>
                🏆 BEST LAP RECORD:<br/>
                <span style={{ color: 'var(--rpg-highlight)', fontSize: '0.8rem' }}>
                  {bikingBestLap > 0 ? `${bikingBestLap.toFixed(1)}s` : 'No record'}
                </span>
              </div>
            </div>

            {/* Checkpoint Gate 1 */}
            <div style={{ position: 'absolute', left: '15%', top: '50%', transform: 'translate(-50%, -50%)', width: '32px', height: '32px', zIndex: 12, opacity: fsBikingCheckpoint === 1 ? 1 : 0.4 }}>
              <PixelProp type="checkpoint" />
              <div className="pixel-header" style={{ position: 'absolute', top: '-15px', left: '50%', transform: 'translateX(-50%)', fontSize: '0.45rem', background: '#000', padding: '1px 2px', whiteSpace: 'nowrap' }}>CP 1</div>
            </div>

            {/* Checkpoint Gate 2 */}
            <div style={{ position: 'absolute', left: '50%', top: '85%', transform: 'translate(-50%, -50%)', width: '32px', height: '32px', zIndex: 12, opacity: fsBikingCheckpoint === 2 ? 1 : 0.4 }}>
              <PixelProp type="checkpoint" />
              <div className="pixel-header" style={{ position: 'absolute', top: '-15px', left: '50%', transform: 'translateX(-50%)', fontSize: '0.45rem', background: '#000', padding: '1px 2px', whiteSpace: 'nowrap' }}>CP 2</div>
            </div>

            {/* Checkpoint Gate 3 / Finish */}
            <div style={{ position: 'absolute', left: '85%', top: '50%', transform: 'translate(-50%, -50%)', width: '32px', height: '32px', zIndex: 12, opacity: fsBikingCheckpoint === 3 ? 1 : 0.4 }}>
              <PixelProp type="checkpoint" />
              <div className="pixel-header" style={{ position: 'absolute', top: '-15px', left: '50%', transform: 'translateX(-50%)', fontSize: '0.45rem', background: '#000', padding: '1px 2px', whiteSpace: 'nowrap' }}>FINISH</div>
            </div>

            {/* Player Motorbike Sprite */}
            <div style={{
              position: 'absolute',
              left: `${fsPlayerPos.col}%`,
              top: `${fsPlayerPos.row}%`,
              transform: 'translate(-50%, -50%)',
              width: '45px',
              height: '45px',
              zIndex: 15
            }}>
              <div style={{ width: '42px', height: '42px', position: 'absolute', bottom: '-8px', zIndex: 9 }}>
                <PixelProp type={selectedMotorbike === 'shine' ? 'motorbike-shine' : 'motorbike-mt15'} />
              </div>
              <Sprite direction={fsDirection} frame={fsFrame} customColors={customColors} />
              <div style={{ position: 'absolute', top: '-18px', left: '50%', transform: 'translateX(-50%)', background: '#000', color: 'var(--rpg-highlight)', fontSize: '0.45rem', padding: '1px 3px', border: '1px solid #777', whiteSpace: 'nowrap', zIndex: 16 }}>YOU</div>
            </div>

            {/* AI Opponent Motorbike Sprite */}
            <div style={{
              position: 'absolute',
              left: `${fsAIBikePos.col}%`,
              top: `${fsAIBikePos.row}%`,
              transform: 'translate(-50%, -50%)',
              width: '45px',
              height: '45px',
              zIndex: 14
            }}>
              <div style={{ width: '42px', height: '42px', position: 'absolute', bottom: '-8px', zIndex: 9 }}>
                <PixelProp type={selectedMotorbike === 'shine' ? 'motorbike-mt15' : 'motorbike-shine'} />
              </div>
              <Sprite direction={fsAIDirection} frame={fsAIFrame} customColors={{ hat: '#e53935', skin: '#ffb6c1', shirt: '#111', pants: '#111', shoes: '#fff' }} />
              <div style={{ position: 'absolute', top: '-18px', left: '50%', transform: 'translateX(-50%)', background: '#000', color: 'var(--rpg-accent)', fontSize: '0.45rem', padding: '1px 3px', border: '1px solid #777', whiteSpace: 'nowrap', zIndex: 16 }}>AI RAGHAV</div>
            </div>

            {/* Championship Finish Overlay Banner */}
            {motorbikeMatchEnd && (
              <div style={{
                position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
                background: 'rgba(0,0,0,0.85)', zIndex: 200,
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'
              }}>
                <div className="rpg-box" style={{ width: '320px', textAlign: 'center', borderColor: 'var(--rpg-highlight)', boxShadow: '0 0 20px var(--rpg-accent)' }}>
                  <h2 className="pixel-header" style={{ fontSize: '1.2rem', color: motorbikeResult === 'VICTORY' ? 'var(--rpg-text)' : 'var(--hp-bar)', marginBottom: '10px' }}>
                    {motorbikeResult === 'VICTORY' ? "🏆 GOLD MEDAL!" : "💀 SILVER MEDAL!"}
                  </h2>
                  <p className="pixel-text" style={{ fontSize: '1.4rem', color: '#fff', marginBottom: '20px' }}>
                    {motorbikeResult === 'VICTORY' ? "Superb riding! You out-raced Raghav's AI!" : 
                     "AI Raghav crossed the finish line first! Try again!"}
                  </p>
                  <p className="pixel-header" style={{ fontSize: '0.75rem', color: 'var(--rpg-highlight)', marginBottom: '25px' }}>
                    FINAL RESULTS:<br/> YOU LAPS: {playerLaps} - AI LAPS: {aiLaps}
                  </p>
                  <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
                    <button 
                      onClick={() => {
                        setBikeSelected(false);
                        setMotorbikeMatchEnd(false);
                      }}
                      className="pixel-header"
                      style={{ background: 'var(--rpg-text)', color: '#000', border: '2px solid #000', padding: '6px 12px', fontSize: '0.7rem', cursor: 'pointer', fontWeight: 'bold' }}
                    >
                      GARAGE
                    </button>
                    <button 
                      onClick={() => setShowFullscreenBiking(false)}
                      className="pixel-header"
                      style={{ background: 'var(--rpg-accent)', color: '#fff', border: '2px solid #000', padding: '6px 12px', fontSize: '0.7rem', cursor: 'pointer' }}
                    >
                      EXIT
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 🍳 Cyber Bistro Kitchen Modal Overlay */}
      {showKitchen && (
        <div style={{
          position: 'absolute',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(9, 9, 14, 0.95)',
          zIndex: 220,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          border: '4px solid var(--rpg-highlight)',
          boxSizing: 'border-box',
          padding: '20px'
        }}>
          <div className="crt-scanline" style={{ pointerEvents: 'none' }} />
          
          <div className="rpg-box" style={{ width: '95%', maxWidth: '620px', display: 'flex', flexDirection: 'column', gap: '15px', position: 'relative', background: '#05050a', borderColor: 'var(--rpg-highlight)' }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '3px solid var(--rpg-highlight)', paddingBottom: '8px' }}>
              <h2 className="pixel-header" style={{ fontSize: '1.1rem', color: 'var(--rpg-highlight)', margin: 0 }}>
                {food.title}
              </h2>
              <button 
                onClick={() => {
                  setShowKitchen(false);
                  setCookingItem(null);
                  setCookingProgress(0);
                }}
                className="pixel-header"
                style={{ background: 'var(--rpg-accent)', color: '#fff', border: '2px solid #000', padding: '2px 8px', fontSize: '0.65rem', cursor: 'pointer' }}
              >
                CLOSE [B]
              </button>
            </div>

            {cookingItem ? (
              /* Cooking Progress Screen */
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '30px 10px' }}>
                <h3 className="pixel-header" style={{ fontSize: '0.9rem', color: '#fff', marginBottom: '15px', animation: 'pulse-glow 0.8s infinite alternate' }}>
                  ⚡ Preparing {cookingItem.title}...
                </h3>
                <div style={{ width: '80px', height: '80px', marginBottom: '20px' }}>
                  {cookingItem.emoji ? <span style={{ fontSize: '60px', lineHeight: '80px' }}>{cookingItem.emoji}</span> : <PixelProp type={cookingItem.type} />}
                </div>
                {/* Cooking progress bar */}
                <div style={{ width: '80%', height: '16px', border: '2px solid var(--rpg-text)', background: '#000', padding: '2px', boxSizing: 'border-box', marginBottom: '20px' }}>
                  <div style={{ width: `${cookingProgress}%`, height: '100%', background: 'var(--rpg-text)', transition: 'width 0.08s' }} />
                </div>
                <span className="pixel-header" style={{ fontSize: '0.65rem', color: 'var(--rpg-highlight)' }}>{food.wait}</span>
              </div>
            ) : (
              /* Kitchen Menu List */
              <>
                <p className="pixel-text" style={{ fontSize: '1.2rem', color: '#aaa', margin: '0 0 10px 0', textAlign: 'center' }}>
                  {food.intro}
                </p>
                
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                  gap: '12px',
                  maxHeight: '320px',
                  overflowY: 'auto',
                  paddingRight: '4px'
                }}>
                  {food.menu.map((item, idx) => (
                    <div
                      key={idx}
                      className="rpg-box"
                      style={{
                        background: '#040409',
                        padding: '10px',
                        display: 'flex',
                        gap: '12px',
                        alignItems: 'center',
                        borderColor: '#222',
                        ...(menuRow === idx ? FOCUS_RING : {})
                      }}
                    >
                      <div style={{ width: '48px', height: '48px', flexShrink: 0 }}>
                        {item.emoji ? <span style={{ fontSize: '36px', lineHeight: '48px' }}>{item.emoji}</span> : <PixelProp type={item.type} />}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <h4 className="pixel-header" style={{ fontSize: '0.75rem', color: '#fff', margin: '0 0 3px 0' }}>{item.title}</h4>
                        <p className="pixel-text" style={{ fontSize: '1.0rem', color: '#888', margin: '0 0 5px 0', lineHeight: '1.2', whiteSpace: 'normal' }}>{item.desc}</p>
                        <span className="pixel-header" style={{ fontSize: '0.55rem', color: 'var(--rpg-highlight)' }}>EFFECT: {item.effect}</span>
                      </div>
                      <button
                        onClick={() => handleCookFood(item)}
                        className="pixel-header"
                        style={{
                          background: 'var(--rpg-text)',
                          color: '#000',
                          border: '2px solid #000',
                          padding: '4px 8px',
                          fontSize: '0.6rem',
                          cursor: 'pointer',
                          fontWeight: 'bold',
                          flexShrink: 0
                        }}
                      >
                        {food.verb}
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* 1. 🧗 QTE Bouldering Wall Minigame */}
      {showClimbingQTE && (
        <div style={{
          position: 'absolute',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(5, 5, 12, 0.95)',
          zIndex: 220,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div className="crt-scanline" style={{ pointerEvents: 'none' }} />
          <div className="rpg-box" style={{ width: '92%', maxWidth: '520px', maxHeight: '85%', overflowY: 'auto', background: '#08080f', borderColor: 'var(--rpg-highlight)', boxShadow: '0 0 20px rgba(0, 255, 255, 0.3)', padding: '14px 16px' }}>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid var(--rpg-highlight)', paddingBottom: '8px', marginBottom: '12px' }}>
              <span className="pixel-header" style={{ fontSize: '0.78rem', color: 'var(--rpg-highlight)' }}>🧗 BOULDERING & HANGBOARD</span>
              <button 
                onClick={() => setShowClimbingQTE(false)}
                className="pixel-header"
                style={{ background: 'var(--rpg-accent)', color: '#fff', border: '2px solid #000', padding: '2px 8px', fontSize: '0.62rem', cursor: 'pointer' }}
              >
                CLOSE [B]
              </button>
            </div>

            {/* Segmented tab buttons: Climb Wall vs Grip Stats */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
              <button
                onClick={() => { playSound('blip'); setBoulderingTab('climb'); }}
                className="pixel-header"
                style={{
                  flex: 1,
                  background: boulderingTab === 'climb' ? 'var(--rpg-highlight)' : '#1a1a24',
                  color: boulderingTab === 'climb' ? '#000' : '#aaa',
                  border: '2px solid ' + (boulderingTab === 'climb' ? 'var(--rpg-highlight)' : '#333'),
                  padding: '6px 0',
                  fontSize: '0.68rem',
                  cursor: 'pointer'
                }}
              >
                🧗 CLIMB WALL
              </button>
              <button
                onClick={() => { playSound('blip'); setBoulderingTab('hangboard'); }}
                className="pixel-header"
                style={{
                  flex: 1,
                  background: boulderingTab === 'hangboard' ? '#2196f3' : '#1a1a24',
                  color: boulderingTab === 'hangboard' ? '#fff' : '#aaa',
                  border: '2px solid ' + (boulderingTab === 'hangboard' ? '#2196f3' : '#333'),
                  padding: '6px 0',
                  fontSize: '0.68rem',
                  cursor: 'pointer'
                }}
              >
                💪 GRIP & STATS
              </button>
            </div>

            {boulderingTab === 'climb' ? (
              <>
                <div style={{ display: 'flex', gap: '15px', alignItems: 'stretch' }}>
                  {/* Vertical Wall Climbing Progress Bar (Left side) */}
                  <div style={{ width: '50px', background: '#1c1917', border: '2px solid #78716c', position: 'relative', display: 'flex', flexDirection: 'column-reverse', padding: '3px' }}>
                    {[...Array(5)].map((_, i) => {
                      const filled = qteProgress > i;
                      return (
                        <div 
                          key={i} 
                          style={{ 
                            height: '28px', 
                            margin: '2px 0', 
                            background: filled ? '#00e5ff' : '#333', 
                            border: '1px solid #111',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '0.8rem',
                            transition: 'background 0.2s'
                          }}
                        >
                          {filled ? '🧗' : '◽'}
                        </div>
                      );
                    })}
                  </div>

                  {/* Action instructions and prompts (Right side) */}
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '10px' }}>
                    <p className="pixel-text" style={{ fontSize: '1.15rem', color: '#ccc', margin: 0, lineHeight: 1.35 }}>
                      Conquer the V4 overhang, Raghav's best grade! Press the matching key hold highlighted below when prompted. Hit 5 in a row!
                    </p>

                    {qteStatus === 'playing' && (
                      <div style={{ textAlign: 'center', background: '#000', padding: '10px', border: '2px solid var(--rpg-text)', borderRadius: '4px' }}>
                        <div className="pixel-header" style={{ fontSize: '0.58rem', color: '#ffb700', marginBottom: '4px' }}>NEXT HOLD TO GRAB:</div>
                        <div className="pixel-header animate-bob" style={{ fontSize: '1.6rem', color: 'var(--rpg-highlight)', textShadow: '0 0 10px var(--rpg-highlight)' }}>
                          {qteLabel(qteKey)}
                        </div>
                      </div>
                    )}

                    {qteStatus === 'success' && (
                      <div style={{ background: '#1b3c1a', border: '2px solid #00ff66', color: '#00ff66', padding: '10px', textAlign: 'center', borderRadius: '4px' }}>
                        <h4 className="pixel-header" style={{ fontSize: '0.75rem', margin: '0 0 4px 0' }}>🏆 WALL CLIMBED!</h4>
                        <p className="pixel-text" style={{ fontSize: '1.1rem', margin: 0 }}>
                          Scaled the slab. Gained +15 Grip Power. Climber Elite active!
                        </p>
                      </div>
                    )}

                    {qteStatus === 'fail' && (
                      <div style={{ background: '#4a1515', border: '2px solid #ff1744', color: '#ff1744', padding: '10px', textAlign: 'center', borderRadius: '4px' }}>
                        <h4 className="pixel-header" style={{ fontSize: '0.75rem', margin: '0 0 4px 0' }}>❌ FALLEN!</h4>
                        <p className="pixel-text" style={{ fontSize: '1.1rem', margin: 0 }}>
                          Slipped off the sloper. Re-chalking hands...
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #333', marginTop: '12px', paddingTop: '8px' }}>
                  <span className="pixel-header" style={{ fontSize: '0.55rem', color: '#888' }}>Hold streak: {qteProgress} / 5</span>
                  {qteStatus !== 'playing' && (
                    <button
                      onClick={() => {
                        setQteProgress(0);
                        setQteStatus('playing');
                      }}
                      className="pixel-header"
                      style={{ background: 'var(--rpg-text)', color: '#000', border: '2px solid #000', padding: '4px 10px', fontSize: '0.62rem', cursor: 'pointer' }}
                    >
                      RETRY
                    </button>
                  )}
                </div>
              </>
            ) : (
              /* Hangboard & Grip stats view */
              <div style={{ background: '#12243d', color: '#fff', borderRadius: '4px', border: '2px solid #2196f3', padding: '12px', position: 'relative', overflow: 'hidden' }}>
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '10px' }}>
                  <div style={{ width: '44px', height: '44px', background: '#000', border: '2px solid #fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.6rem' }}>
                    🧗
                  </div>
                  <div>
                    <h3 className="pixel-header" style={{ fontSize: '0.8rem', color: '#ffd700', margin: '0 0 2px 0' }}>RAGHAV CLIMBER</h3>
                    <span className="pixel-header" style={{ fontSize: '0.5rem', color: '#90caf9' }}>Class: V4 Climber</span>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.72rem', borderTop: '1px solid rgba(255,255,255,0.15)', paddingTop: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>🏅 Climbing Level:</span> <span style={{ color: '#ffd700', fontWeight: 'bold' }}>V4 (sent two or three)</span></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>📍 Home Wall:</span> <span style={{ color: '#ffd700' }}>TIBC, Mumbai</span></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>💪 Pull-up Rep Max:</span> <span style={{ color: '#ffd700' }}>Next question</span></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>✊ Hanging on a Bar:</span> <span style={{ color: '#ffd700' }}>10 / 10 (the whole workout)</span></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>🔋 Core Stability:</span> <span style={{ color: '#90caf9' }}>Powered by corn</span></div>
                </div>

                <div style={{ marginTop: '10px', borderTop: '1px dashed rgba(255,255,255,0.15)', paddingTop: '8px', fontSize: '0.65rem', color: '#cfd8dc', lineHeight: 1.35 }}>
                  <strong style={{ color: '#ffd700' }}>Current Training Regimen:</strong><br/>
                  • Hang on the bar. Call it calisthenics.<br/>
                  • Get lost on a trek every now and then, for cardio.
                </div>
              </div>
            )}

          </div>
        </div>
      )}

      {/* 4. 📋 Tactical chalk Board Blueprint Modal */}
      {showTacticalBlueprints && (
        <div style={{
          position: 'absolute',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(5, 5, 12, 0.95)',
          zIndex: 220,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div className="crt-scanline" style={{ pointerEvents: 'none' }} />
          <div className="rpg-box" style={{ width: '95%', maxWidth: '540px', maxHeight: '85%', overflowY: 'auto', background: '#0a100a', borderColor: '#4caf50', boxShadow: '0 0 25px rgba(76, 175, 80, 0.3)', padding: '14px 16px' }}>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #4caf50', paddingBottom: '6px', marginBottom: '10px' }}>
              <span className="pixel-header" style={{ fontSize: '0.75rem', color: '#4caf50' }}>📋 RAGHAV'S FOOTBALL CHALKBOARD</span>
              <button 
                onClick={() => setShowTacticalBlueprints(false)}
                className="pixel-header"
                style={{ background: 'var(--rpg-accent)', color: '#fff', border: '2px solid #000', padding: '2px 8px', fontSize: '0.62rem', cursor: 'pointer' }}
              >
                CLOSE [B]
              </button>
            </div>

            {/* Chalkboard styling */}
            <div style={{ background: '#1c361e', border: '3px solid #8d6e63', padding: '10px 12px', color: '#eceff1', borderRadius: '4px', boxShadow: 'inset 0 0 16px rgba(0,0,0,0.8)' }}>

              <div style={{ borderBottom: '1px dashed rgba(255,255,255,0.25)', paddingBottom: '6px', marginBottom: '8px', textAlign: 'center' }}>
                <h3 className="pixel-header" style={{ fontSize: '0.72rem', color: '#ffeb3b', margin: 0 }}>
                  FC BARCELONA — MÉS QUE UN CLUB
                </h3>
                <span style={{ fontSize: '0.55rem', fontFamily: 'monospace', color: '#81c784' }}>Raghav's one and only football religion</span>
              </div>

              {/* Fandom columns */}
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                {/* Chalkboard Drawing */}
                <div style={{ flex: '0 0 120px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <div style={{ width: '120px', height: '80px' }}>
                    <PixelProp type="tacticboard" />
                  </div>
                </div>

                {/* Club / Player / Loyalty details */}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '0.7rem', lineHeight: '1.3', fontFamily: 'monospace' }}>
                  <div>
                    <span style={{ color: '#4fc3f7', fontWeight: 'bold' }}>🔵🔴 CLUB — FC Barcelona:</span>
                    <span style={{ color: '#ccc', marginLeft: '4px' }}>The Blaugrana. Tiki-taka purists, La Masia philosophy — style over everything.</span>
                  </div>
                  <div>
                    <span style={{ color: '#ffeb3b', fontWeight: 'bold' }}>🐐 PLAYER — Lionel Messi:</span>
                    <span style={{ color: '#ccc', marginLeft: '4px' }}>The GOAT. Pure inspiration from the #10 whose left foot rewrote football history.</span>
                  </div>
                  <div>
                    <span style={{ color: '#ffd54f', fontWeight: 'bold' }}>💛 LOYALTY — Visca Barça:</span>
                    <span style={{ color: '#ccc', marginLeft: '4px' }}>Through trebles & heartbreak, a culer for life. One club, forever.</span>
                  </div>
                </div>
              </div>

            </div>

            {/* Match difficulty (◀ ▶ on the D-pad, or tap) */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '10px' }}>
              <span className="pixel-header" style={{ fontSize: '0.6rem', color: '#9de2c8', marginRight: '4px' }}>◀ HOW SERIOUS? ▶</span>
              {SOCCER_LEVELS.map(level => (
                <button
                  key={level}
                  onClick={() => { playSound('step'); setSoccerDifficulty(level); }}
                  className="pixel-header"
                  aria-pressed={soccerDifficulty === level}
                  style={{
                    flex: 1,
                    padding: '6px 4px',
                    fontSize: '0.6rem',
                    cursor: 'pointer',
                    background: soccerDifficulty === level ? '#ffd166' : '#14261a',
                    color: soccerDifficulty === level ? '#000' : '#9de2c8',
                    border: `2px solid ${soccerDifficulty === level ? '#000' : '#2e5a3a'}`
                  }}
                >
                  {SOCCER_DIFFICULTY[level].label}
                </button>
              ))}
            </div>

            {/* Play Match call-to-action */}
            <button
              onClick={() => { setShowTacticalBlueprints(false); setShowFullscreenSoccer(true); }}
              className="pixel-header"
              style={{ marginTop: '10px', width: '100%', background: 'var(--rpg-highlight)', color: '#000', border: '2px solid #000', padding: '8px', fontSize: '0.75rem', fontWeight: 'bold', cursor: 'pointer', boxShadow: '2px 2px 0 #000' }}
            >
              ⚽ PLAY A MATCH — 1V1 SOCCER DUEL ({SOCCER_DIFFICULTY[soccerDifficulty].label}) [A]
            </button>

          </div>
        </div>
      )}

      {/* 4B. 📚 Manga & Anime Lounge Overview Modal (Matches Football Chalkboard Layout) */}
      {showMangaLounge && (
        <AnimeShelf
          onClose={() => setShowMangaLounge(false)}
          onTrivia={() => {
            playSound('chime');
            setShowMangaLounge(false);
            setShowTrivia(true);
            setCurrentQuestionIdx(0);
            setCorrectStreak(0);
            setTriviaResult(null);
          }}
        />
      )}

      {album && (
        <Album
          title={ALBUMS[album].title}
          entries={albumEntries(ALBUMS[album], content)}
          shuffle={ALBUMS[album].shuffle}
          empty={ALBUMS[album].empty}
          onClose={() => setAlbum(null)}
        />
      )}

      {sheet === 'travel' && <TravelMap onClose={() => setSheet(null)} onWorld={() => quest('world')} />}
      {sheet === 'now' && <NowNote note={note} song={liveSong} onClose={() => setSheet(null)} />}
      {sheet === 'quests' && <QuestLog onClose={() => setSheet(null)} touring={touring} onTour={setTour} onRestartTour={restartTour} onReplayIntro={() => { setIntroAgain(true); setIntroOpen(true); }} />}
      {sheet === 'goto' && <GoTo here={mapId} onClose={() => setSheet(null)} onGo={(warp) => { setSheet(null); doWarp(warp); }} />}
      {sheet === 'trophies' && <Trophies onClose={() => setSheet(null)} />}

      {introOpen && <Intro name={playerName} touch={IS_TOUCH} raghav={raghavColors} frame={previewFrame} onChoose={(on) => { if (on && introAgain) restartTour(); else setTour(on, true); setIntroAgain(false); setIntroOpen(false); }} />}
      {questDone && (
        <QuestDone
          key={questDone.id}
          done={questDone}
          onClose={() => setDoneQuests(list => list.slice(1))}
          onLog={() => { setDoneQuests(list => list.slice(1)); setSheet('quests'); }}
        />
      )}

      {dead && <GameOver onRespawn={respawn} />}

      {MyStuff && showMyStuff && (
        <React.Suspense fallback={null}><MyStuff onClose={() => setShowMyStuff(false)} /></React.Suspense>
      )}

      {/* 5. 🖥️ PC Projects Monitor Terminal Modal */}
      {showPCProjects && (
        <div style={{
          position: 'absolute',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(5, 5, 12, 0.95)',
          zIndex: 220,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div className="crt-scanline" style={{ pointerEvents: 'none' }} />
          <div className="rpg-box" style={{
            width: '95%',
            maxWidth: '680px',
            maxHeight: '85%',
            overflowY: 'auto',
            background: '#050508',
            borderColor: '#00e5ff',
            boxShadow: '0 0 25px rgba(0, 229, 255, 0.3)',
            padding: '14px 16px'
          }}>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '3px solid #00e5ff', paddingBottom: '8px', marginBottom: '12px' }}>
              <span className="pixel-header" style={{ fontSize: '0.85rem', color: '#00e5ff' }}>🖥️ RAGHAV'S GLOWING COMMAND DECK</span>
              <button 
                onClick={() => setShowPCProjects(false)}
                className="pixel-header"
                style={{ background: 'var(--rpg-accent)', color: '#fff', border: '2px solid #000', padding: '2px 8px', fontSize: '0.65rem', cursor: 'pointer' }}
              >
                CLOSE [B]
              </button>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(200px, 240px) 1fr',
              gap: '12px',
              alignItems: 'stretch'
            }}>
              {/* Left Column: Project Selection Terminal */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', background: '#111', padding: '10px', borderRadius: '4px', border: '2px solid #333' }}>
                <span className="pixel-header" style={{ fontSize: '0.52rem', color: '#888', marginBottom: '4px', display: 'block' }}>📁 ACTIVE PROJECTS DICTIONARY:</span>
                {PC_PROJECTS.map(project => (
                  <button
                    key={project.id}
                    onClick={() => selectPcProject(project.id)}
                    className="pixel-text"
                    style={{
                      background: pcActiveProject === project.id ? '#1a233a' : '#050508',
                      color: pcActiveProject === project.id ? '#00e5ff' : '#aaa',
                      border: `2px solid ${pcActiveProject === project.id ? '#00e5ff' : '#444'}`,
                      padding: '8px',
                      fontSize: '1.15rem',
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'all 0.15s'
                    }}
                  >
                    <strong style={{ display: 'block', fontSize: '0.62rem', fontFamily: 'monospace', textTransform: 'uppercase', marginBottom: '2px' }}>{project.title}</strong>
                    {project.desc}
                  </button>
                ))}
              </div>

              {/* Right Column: Simulated Live stdout console */}
              <div style={{ display: 'flex', flexDirection: 'column', background: '#000', border: '3px solid #333', padding: '10px', borderRadius: '4px', height: '280px', boxSizing: 'border-box' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #333', paddingBottom: '4px', marginBottom: '8px', fontSize: '0.52rem', fontFamily: 'monospace', color: '#ff007f' }}>
                  <span>TERMINAL: {pcActiveProject === 'tech' ? 'cat stack.txt' : 'stdout'}</span>
                  <span>STATUS: RUNNING</span>
                </div>

                {/* CRT Glowing terminal text logs box */}
                <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px', fontFamily: 'monospace', fontSize: '0.92rem', color: '#39ff14', textShadow: '0 0 4px rgba(57,255,20,0.5)', paddingRight: '4px' }}>
                  {pcActiveProject === 'tech' && content.tech.map(t => (
                    <div key={t.id} className="tech-line"><b>{t.title}</b>{t.text}</div>
                  ))}
                  {pcActiveProject !== 'tech' && simulatedLogs.map((log, idx) => (
                    <div key={idx} style={{ wordBreak: 'break-all', whiteSpace: 'normal', lineHeight: '1.3' }}>
                      {log}
                    </div>
                  ))}
                  <div className="typing-cursor" style={{ height: '10px', width: '6px', background: '#39ff14', display: 'inline-block' }} />
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

      <style>{`

        @keyframes scale-up-goal {
          0% { transform: scale(1); }
          100% { transform: scale(1.15); }
        }
        @keyframes pulse-glow {
          0% { filter: brightness(1); }
          100% { filter: brightness(1.4); }
        }
        @keyframes shake {
          0% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          50% { transform: translateX(5px); }
          75% { transform: translateX(-5px); }
          100% { transform: translateX(0); }
        }
      `}</style>
    </div>
  );
}
