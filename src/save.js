// The player's saved character: always kept in this browser, and on the server
// (worker/index.js) once they have a save code.
// { name, look, progress, code, id }: code and id are null until it's on the server.

const KEY = 'raghav_rpg_save';

export function readSave() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    return s?.name && s.look ? { code: null, id: null, ...s, progress: s.progress || {} } : null;
  } catch { return null; }
}

export function writeSave(save) {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* storage blocked: lasts this session */ }
}

// Throws an Error with a message that can be shown to the visitor
async function post(url, body, options) {
  let res, data;
  try {
    res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), ...options });
    data = await res.json();
  } catch {
    throw new Error("Couldn't reach the server. Try again.");
  }
  if (!res.ok) throw Object.assign(new Error(data.error || 'Something went wrong. Try again.'), { status: res.status });
  return data;
}

export const createOnServer = ({ name, look, progress }) => post('/api/player', { name, look, progress });
export const loadFromServer = async (code) => ({ ...(await post('/api/player/load', { code })).player, code: tidyCode(code) });
export const saveToServer = ({ code, name, look, progress }, options) => post('/api/player/save', { code, name, look, progress }, options);

// However it was typed or pasted, back to XXXX-XXXX-XXXX
export const tidyCode = (text) => (text.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12).match(/.{1,4}/g) || []).join('-');

// The higher count of each, so nothing done on either side is lost
export const mergeProgress = (a, b) => {
  const all = { ...a };
  for (const [k, n] of Object.entries(b)) all[k] = Math.max(n, all[k] || 0);
  return all;
};
