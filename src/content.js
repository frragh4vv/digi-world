import { useSyncExternalStore } from 'react';

// Raghav's own stuff: trips, memories, failures, hot takes, anime, stories and so on. It lives in
// public/content.json, written by the MY STUFF editor (npm run dev).

export const ALBUM_TYPES = [
  { id: 'trip', label: 'TRIPS', place: 'map on the wall', icon: '🧳' },
  { id: 'wish', label: 'WANT TO GO', place: 'map on the wall', icon: '☆' },
  { id: 'trek', label: 'TREKS', place: 'campfire', icon: '🏔️' },
  { id: 'football', label: 'FOOTBALL', place: 'pitchside bench', icon: '⚽' },
  { id: 'climbing', label: 'CLIMBING', place: 'campfire', icon: '🧗' },
];
// The photo albums: a list from content.json, or the scrapbook entries of some kinds.
// Open one with `album: '<key>'` on a map spot. Trips are on the wall map instead.
export const ALBUMS = {
  treks: { title: '🏔️ TREK LOG', types: ['trek', 'climbing'], empty: 'No treks here yet.' },
  football: { title: '⚽ FOOTBALL ALBUM', types: ['football'], empty: 'No match photos yet.' },
  crochet: { title: '🧶 CROCHET BASKET', list: 'crochet', empty: 'One very wobbly scarf so far. Photos coming soon.' },
  memories: { title: '📷 RANDOM MEMORIES', list: 'memories', shuffle: true, empty: 'The box is empty. Photos coming soon.' },
  fails: { title: '🖼️ WALL OF FAILURE', list: 'fails', empty: 'He even failed at filling this wall. Coming soon.' },
};
export const albumEntries = ({ list, types }, from = content) =>
  (list ? from[list] : from.scrapbook.filter(e => types.includes(e.type)));

// Where an entry's pin goes on the wall map, or null without one
export const pinOf = (e) => (e.lat && e.lon ? { id: e.id, lat: Number(e.lat), lon: Number(e.lon), kind: e.type } : null);

export const ANIME_STATUS = [
  { id: 'peak', label: 'ALL-TIME PEAK', icon: '⭐' },
  { id: 'reading', label: 'READING NOW', icon: '📖' },
  { id: 'watched', label: 'WATCHED OR READ', icon: '✅' },
  { id: 'watching', label: 'WATCHING', icon: '📺' },
  { id: 'planned', label: 'PLANNED', icon: '⏳' },
];

let content = { scrapbook: [], memories: [], fails: [], wins: [], takes: [], now: [], tech: [], crochet: [], anime: [], stories: [] };
const listeners = new Set();

export const setContent = (next) => {
  content = { ...content, ...next };
  listeners.forEach(tell => tell());
};
export const getContent = () => content;
export const useContent = () => useSyncExternalStore((tell) => { listeners.add(tell); return () => listeners.delete(tell); }, getContent);

// His stories for one activity (a spot id from mapConfig.js)
export const storiesAt = (spot) => content.stories.filter(s => s.spot === spot && s.text).map(s => s.text);

fetch('/content.json')
  .then(res => { if (!res.ok) throw new Error(res.status); return res.json(); })
  .then(setContent)
  .catch(err => console.error('content.json did not load', err));
