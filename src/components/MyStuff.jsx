import { useState } from 'react';
import { ALBUM_TYPES, ANIME_STATUS, getContent, setContent, pinOf } from '../content';
import { MAPS } from '../mapConfig';
import PlaceMap from './PlaceMap';
import useOwnKeys from './useOwnKeys';

// Editor for public/content.json. Only exists in `npm run dev`; saving goes through
// tools/my-stuff.js. Photos are redrawn smaller here first, which also drops the
// hidden camera data (such as the GPS location) phones put in them.

const LISTS = [
  { id: 'scrapbook', label: 'TRIPS & TREKS' },
  { id: 'memories', label: 'MEMORIES', title: 'Caption', text: 'More about it (optional)' },
  { id: 'fails', label: 'FAILURES', title: 'What went wrong', text: 'The story' },
  { id: 'wins', label: 'ACHIEVEMENTS', title: 'Achievement', text: 'One line about it' },
  { id: 'takes', label: 'HOT TAKES', text: 'Hot takes (one per line)' },
  { id: 'now', label: 'NOW', title: 'Label, like Watching or Annoyed by', text: 'What' },
  { id: 'anime', label: 'ANIME', text: 'My thoughts (optional)' },
  { id: 'crochet', label: 'CROCHET' },
  { id: 'stories', label: 'STORIES', text: 'Story (one or two sentences read best)' },
  { id: 'tech', label: 'TECH STACK', title: 'Tool or language', text: 'What I use it for' },
];
const SPOTS = Object.values(MAPS).flatMap(m => m.spots.map(s => ({ id: s.id, label: `${m.name}: ${s.title}` })));
const BLANK = {
  scrapbook: { type: 'trip', title: '', text: '', lat: '', lon: '', photos: [] },
  memories: { title: '', text: '', photos: [] },
  fails: { title: '', text: '', photos: [] },
  wins: { title: '', text: '' },
  takes: { text: '' },
  now: { title: '', text: '' },
  anime: { title: '', status: 'watched', text: '' },
  crochet: { title: '', text: '', photos: [] },
  stories: { spot: SPOTS[0].id, text: '' },
  tech: { title: '', text: '' },
};
const onMap = (type) => type === 'trip' || type === 'wish';
const MAX_SIDE = 1400;
const newId = () => crypto.randomUUID();

async function shrink(file) {
  const bitmap = await createImageBitmap(file);
  const k = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * k);
  canvas.height = Math.round(bitmap.height * k);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const url = canvas.toDataURL('image/webp', 0.82);
  return url.startsWith('data:image/webp') ? url : canvas.toDataURL('image/jpeg', 0.85);
}

export default function MyStuff({ onClose }) {
  const [list, setList] = useState('scrapbook');
  const [draft, setDraft] = useState(BLANK.scrapbook);
  const [many, setMany] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState('india'); // which map the pin goes on
  const info = LISTS.find(l => l.id === list);
  const main = 'title' in BLANK[list] ? 'title' : 'text'; // the field an entry can't do without
  const [content, setLocal] = useState(getContent);

  const dirty = many.trim() || draft.title || draft.text || draft.photos?.length;
  const close = () => { if (!dirty || window.confirm('Close without saving what you typed?')) onClose(); };
  useOwnKeys((k) => { if (k === 'escape') close(); return k === 'escape'; });

  const open = (id) => { setList(id); setDraft(BLANK[id]); setMany(''); setNote(''); };
  const set = (field) => (e) => setDraft(d => ({ ...d, [field]: e.target.value }));

  const save = async (items) => {
    setBusy(true);
    setNote('Saving…');
    try {
      const res = await fetch('/__my-stuff', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-my-stuff': '1' },
        body: JSON.stringify({ ...content, [list]: items }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      setLocal(body);
      setContent(body);
      setNote('Saved on this computer. Deploy to show it on the live site.');
      return true;
    } catch (err) {
      setNote(`Not saved: ${err.message}`);
      return false;
    } finally { setBusy(false); }
  };

  const add = async (e) => {
    e.preventDefault();
    const item = { id: newId(), ...draft, ...(list === 'now' && { at: Date.now() }) };
    if (!item[main].trim()) return setNote(main === 'text' ? 'Write it first.' : `Fill in "${info.title || 'Title'}" first.`);
    const old = content[list];
    const items = draft.id ? old.map(x => (x.id === draft.id ? item : x))
      : list === 'takes' ? [...old, ...item.text.split('\n').filter(t => t.trim()).map(text => ({ id: newId(), text }))]
        : [...old, item];
    if (await save(items)) setDraft({ ...BLANK[list], ...(draft.type && { type: draft.type }), ...(draft.status && { status: draft.status }), ...(draft.spot && { spot: draft.spot }) });
  };
  // "Title - what I thought", one per line
  const addMany = async () => {
    const rows = many.split('\n').map(l => l.trim()).filter(Boolean).map(line => {
      const [title, ...rest] = line.split(/\s+[-–—]\s+/);
      return { id: newId(), title, status: draft.status, text: rest.join(' - ') };
    });
    const known = new Set(content.anime.map(a => a.title.toLowerCase()));
    const fresh = rows.filter(r => !known.has(r.title.toLowerCase()) && known.add(r.title.toLowerCase()));
    if (!fresh.length) return setNote('Nothing new in that list.');
    if (await save([...content.anime, ...fresh])) { setMany(''); setNote(`Added ${fresh.length}. Deploy to show them on the live site.`); }
  };
  const remove = (item) => {
    if (window.confirm(`Delete "${item.title || item.text.slice(0, 40)}"? This can't be undone.`)) save(content[list].filter(x => x.id !== item.id));
  };
  const addPhotos = async (e) => {
    const files = [...e.target.files];
    e.target.value = '';
    setBusy(true);
    for (const file of files) {
      try {
        const url = await shrink(file);
        setDraft(d => ({ ...d, photos: [...d.photos, url] }));
      } catch { setNote(`Can't read ${file.name}. Use a JPG or PNG (iPhone HEIC photos need converting).`); }
    }
    setBusy(false);
  };

  return (
    <div className="my-stuff" role="dialog" aria-label="My stuff">
      <header>
        <b>✏️ My stuff</b>
        <nav>{LISTS.map(l => <button key={l.id} type="button" aria-pressed={l.id === list} onClick={() => open(l.id)}>{l.label} ({content[l.id].length})</button>)}</nav>
        <button type="button" onClick={close}>Close [Esc]</button>
      </header>
      <div className="my-stuff-cols">
        <form onSubmit={add}>
          {list === 'scrapbook' && (
            <label>Kind<select value={draft.type} onChange={set('type')}>{ALBUM_TYPES.map(t => <option key={t.id} value={t.id}>{t.icon} {t.label} (shows at the {t.place})</option>)}</select></label>
          )}
          {list === 'anime' && (
            <label>List<select value={draft.status} onChange={set('status')}>{ANIME_STATUS.map(t => <option key={t.id} value={t.id}>{t.icon} {t.label}</option>)}</select></label>
          )}
          {list === 'stories' && (
            <label>Where<select value={draft.spot} onChange={set('spot')}>{SPOTS.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
          )}
          {main === 'title' && <label>{info.title || 'Title'}<input value={draft.title} onChange={set('title')} maxLength={120} /></label>}
          <label>{info.text || 'Story'}
            <textarea rows={['scrapbook', 'fails', 'takes', 'stories', 'crochet'].includes(list) ? 4 : 2} value={draft.text} onChange={set('text')} maxLength={3000} />
          </label>
          {list === 'scrapbook' && onMap(draft.type) && (
            <div className="my-stuff-pin">
              <b>Pin: {draft.lat ? `${draft.lat}, ${draft.lon}` : 'click the map'}</b>
              <button type="button" onClick={() => setView(v => (v === 'india' ? 'world' : 'india'))}>Show {view === 'india' ? 'the world' : 'India'}</button>
              {draft.lat && <button type="button" onClick={() => setDraft(d => ({ ...d, lat: '', lon: '' }))}>Remove pin</button>}
              <PlaceMap
                view={view} selected="draft"
                pins={[...content.scrapbook.filter(x => onMap(x.type) && x.id !== draft.id).map(pinOf), pinOf({ ...draft, id: 'draft' })].filter(Boolean)}
                onPlace={(lat, lon) => setDraft(d => ({ ...d, lat: lat.toFixed(2), lon: lon.toFixed(2) }))}
              />
            </div>
          )}
          {draft.photos && (<>
            <label>Photos<input type="file" accept="image/*" multiple onChange={addPhotos} disabled={busy} /></label>
            <div className="my-stuff-photos">
              {draft.photos.map((p, i) => (
                <button key={i} type="button" title="Remove this photo" onClick={() => setDraft(d => ({ ...d, photos: d.photos.filter((_, j) => j !== i) }))}><img src={p} alt="" />✕</button>
              ))}
            </div>
          </>)}
          <div className="my-stuff-row">
            <button type="submit" className="main" disabled={busy}>{draft.id ? 'Save changes' : 'Add'}</button>
            {draft.id && <button type="button" onClick={() => setDraft(BLANK[list])}>Cancel</button>}
          </div>
          {list === 'anime' && !draft.id && (<>
            <label>Or paste a whole list, one per line: Title - my thoughts
              <textarea rows={6} value={many} onChange={e => setMany(e.target.value)} placeholder={'Steins;Gate - slow start, then it wrecked me\nHaikyuu'} />
            </label>
            <button type="button" className="main" disabled={busy || !many.trim()} onClick={addMany}>Add the list as {ANIME_STATUS.find(s => s.id === draft.status).label}</button>
          </>)}
          <p role="status">{note}</p>
        </form>
        <ul>
          {content[list].map(item => (
            <li key={item.id}>
              {item.photos?.[0] && <img src={item.photos[0]} alt="" />}
              <span>{(item.title || item.spot) && <b>{item.title || SPOTS.find(s => s.id === item.spot)?.label}</b>}{item.text}</span>
              <button type="button" onClick={() => { setDraft({ ...BLANK[list], ...item }); setNote(''); }}>Edit</button>
              <button type="button" onClick={() => remove(item)} disabled={busy}>Delete</button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
