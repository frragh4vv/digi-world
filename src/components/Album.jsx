import { useState } from 'react';
import { ALBUM_TYPES } from '../content';
import useOwnKeys from './useOwnKeys';

// Photo album: one of ALBUMS in content.js, with a tab per kind if it holds several. `shuffle`: a new order each time.
// Each entry has a title, a text and any number of photos; one photo per page.
export default function Album({ title, entries: given, shuffle, empty, onClose }) {
  const [order] = useState(() => new Map(given.map(e => [e.id, Math.random()])));
  const entries = shuffle ? [...given].sort((a, b) => order.get(a.id) - order.get(b.id)) : given;
  const kinds = ALBUM_TYPES.filter(t => entries.some(e => e.type === t.id));
  const tabs = kinds.length ? [{ id: 'all', label: 'ALL', icon: '📔' }, ...kinds] : [];
  const [type, setType] = useState('all');
  const [page, setPage] = useState(0);
  const pages = entries
    .filter(e => type === 'all' || e.type === type)
    .flatMap(e => (e.photos?.length ? e.photos : [null]).map((photo, i, all) => ({ e, photo, part: all.length > 1 ? `${i + 1}/${all.length}` : '' })));
  const at = pages.length ? page % pages.length : 0;
  const turn = (d) => setPage(pages.length ? (at + d + pages.length) % pages.length : 0);
  const pick = (id) => { setType(id); setPage(0); };
  const nextTab = (d) => { if (tabs.length) pick(tabs[(tabs.findIndex(t => t.id === type) + d + tabs.length) % tabs.length].id); };

  useOwnKeys((k) => {
    if (k === 'b' || k === 'escape') onClose();
    else if (['arrowright', 'd', 'e', 'enter', ' '].includes(k)) turn(1);
    else if (['arrowleft', 'a'].includes(k)) turn(-1);
    else if (['arrowdown', 's'].includes(k)) nextTab(1);
    else if (['arrowup', 'w'].includes(k)) nextTab(-1);
    else return false;
    return true;
  });

  const now = pages[at];
  const icon = now && ALBUM_TYPES.find(t => t.id === now.e.type)?.icon;
  return (
    <div className={`sheet album${shuffle ? ' shuffled' : ''}`} role="dialog" aria-label={title}>
      <header className="sheet-top pixel-header">
        <span>{title}</span>
        <button type="button" className="sheet-btn pixel-header" onClick={onClose}>CLOSE [B]</button>
      </header>
      {tabs.length > 2 && (
        <nav className="sheet-tabs" aria-label="Kind of entry">
          {tabs.map(t => (
            <button key={t.id} type="button" className={`sheet-btn pixel-header${t.id === type ? ' on' : ''}`} aria-pressed={t.id === type} onClick={() => pick(t.id)}>
              {t.icon} {t.label}
            </button>
          ))}
        </nav>
      )}
      {now ? (
        <div className={`album-page${now.photo ? '' : ' no-photo'}`}>
          {now.photo && <div className="album-photo"><img src={now.photo} alt={now.e.title} /></div>}
          <div className="album-text">
            <h3>{icon} {now.e.title}</h3>
            <p>{now.e.text}</p>
            {now.part && <small>PHOTO {now.part}</small>}
          </div>
        </div>
      ) : <div className="album-page no-photo"><div className="album-text"><p>{empty}</p></div></div>}
      {pages.length > 1 && (
        <footer className="sheet-foot pixel-header">
          <button type="button" className="sheet-btn pixel-header" onClick={() => turn(-1)}>◀ PREV</button>
          <span>{shuffle ? '🔀' : `${at + 1} / ${pages.length}`}</span>
          <button type="button" className="sheet-btn pixel-header" onClick={() => turn(1)}>NEXT ▶</button>
        </footer>
      )}
    </div>
  );
}
