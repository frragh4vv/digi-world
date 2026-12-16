import { useEffect, useRef, useState } from 'react';
import { useContent } from '../content';
import useOwnKeys from './useOwnKeys';

// Raghav's own achievements, then everyone who beat him on Real Life (shared by all
// visitors, worker/index.js)
export const TROPHIES_URL = '/api/trophies';
const GAMES = { pool: '🎱 8-ball', football: '⚽ Football' };

export default function Trophies({ onClose }) {
  const [list, setList] = useState(null); // null while loading, false if it failed
  const ref = useRef(null);
  const { wins } = useContent();
  useEffect(() => {
    const stop = new AbortController();
    fetch(TROPHIES_URL, { signal: stop.signal })
      .then(res => { if (!res.ok) throw new Error(res.status); return res.json(); })
      .then(body => setList(body.trophies))
      .catch(() => { if (!stop.signal.aborted) setList(false); });
    return () => stop.abort();
  }, []);
  useOwnKeys((k) => {
    if (['b', 'escape', 'e', 'enter', ' '].includes(k)) onClose();
    else if (['arrowdown', 's'].includes(k)) ref.current?.scrollBy(0, 60);
    else if (['arrowup', 'w'].includes(k)) ref.current?.scrollBy(0, -60);
    else return false;
    return true;
  });
  return (
    <div className="sheet trophies" role="dialog" aria-label="Trophies">
      <header className="sheet-top pixel-header">
        <span>🏆 TROPHY SHELF</span>
        <button type="button" className="sheet-btn pixel-header" onClick={onClose}>CLOSE [B]</button>
      </header>
      <div className="shelf-list" ref={ref}>
        {wins.length > 0 && (<>
          <h3 className="pixel-header">🥇 RAGHAV'S OWN</h3>
          <ul>{wins.map(w => <li key={w.id}><b>{w.title}</b><span>{w.text}</span></li>)}</ul>
        </>)}
        <h3 className="pixel-header">⚔️ THEY BEAT REAL LIFE RAGHAV</h3>
        {list === null && <p>Dusting off the cups…</p>}
        {list === false && <p>The cabinet is stuck. Try again later.</p>}
        {list?.length === 0 && <p>Nobody yet. Pick Real Life Raghav at the pool table or on the pitch and be the first.</p>}
        {list?.length > 0 && (
          <ol>{list.map(t => (
            <li key={t.id}><b>🏆 {t.name}</b><span>{GAMES[t.game]} · {new Date(t.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span></li>
          ))}</ol>
        )}
      </div>
    </div>
  );
}
