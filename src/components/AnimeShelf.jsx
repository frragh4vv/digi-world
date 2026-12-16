import { useRef, useState } from 'react';
import { ANIME_STATUS, useContent } from '../content';
import useOwnKeys from './useOwnKeys';

// The bookshelf: everything Raghav has watched or read, with what he thought of it
export default function AnimeShelf({ onTrivia, onClose }) {
  const { anime } = useContent();
  const tabs = [{ id: 'all', label: 'ALL', icon: '📚' }, ...ANIME_STATUS.filter(s => anime.some(a => a.status === s.id))];
  const [tab, setTab] = useState('all');
  const listRef = useRef(null);
  const go = (d) => setTab(tabs[(tabs.findIndex(t => t.id === tab) + d + tabs.length) % tabs.length].id);

  useOwnKeys((k) => {
    if (k === 'b' || k === 'escape') onClose();
    else if (['arrowdown', 's'].includes(k)) listRef.current?.scrollBy(0, 70);
    else if (['arrowup', 'w'].includes(k)) listRef.current?.scrollBy(0, -70);
    else if (['arrowright', 'd'].includes(k)) go(1);
    else if (['arrowleft', 'a'].includes(k)) go(-1);
    else if (['e', 'enter', ' '].includes(k)) onTrivia();
    else return false;
    return true;
  });

  return (
    <div className="sheet shelf" role="dialog" aria-label="Anime and manga">
      <header className="sheet-top pixel-header">
        <span>📚 ANIME & MANGA</span>
        <button type="button" className="sheet-btn pixel-header" onClick={onClose}>CLOSE [B]</button>
      </header>
      <nav className="sheet-tabs" aria-label="Filter">
        {tabs.map(t => (
          <button key={t.id} type="button" className={`sheet-btn pixel-header${t.id === tab ? ' on' : ''}`} aria-pressed={t.id === tab} onClick={() => setTab(t.id)}>
            {t.icon} {t.label} {t.id === 'all' ? anime.length : anime.filter(a => a.status === t.id).length}
          </button>
        ))}
      </nav>
      <div className="shelf-list" ref={listRef} key={tab}>
        {ANIME_STATUS.filter(s => tab === 'all' || s.id === tab).map(s => {
          const list = anime.filter(a => a.status === s.id);
          return list.length > 0 && (
            <section key={s.id}>
              <h3 className="pixel-header">{s.icon} {s.label}</h3>
              <ul>{list.map(a => <li key={a.id}><b>{a.title}</b>{a.text && <span>{a.text}</span>}</li>)}</ul>
            </section>
          );
        })}
      </div>
      <footer className="sheet-foot pixel-header">
        <span>▲▼ SCROLL · ◀▶ FILTER</span>
        <button type="button" className="sheet-btn pixel-header" onClick={onTrivia}>🕹️ TRIVIA [A]</button>
      </footer>
    </div>
  );
}
