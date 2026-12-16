import { useEffect, useRef, useState } from 'react';
import Sprite from './Sprite';
import { QuestBar } from './QuestLog';
import { QUESTS, questsDone } from '../quests';
import { MAPS } from '../mapConfig';
import { loadFromServer, tidyCode } from '../save';

// First screen after the boot: continue, start new, or bring a character back with
// its save code. Keys listen in the bubble phase, so the boot screen gets them first.
export default function TitleScreen({ save, raghav, frame, onContinue, onNew, onEdit, onLoaded }) {
  const [at, setAt] = useState(0);
  const [view, setView] = useState('menu'); // 'menu' | 'code' | 'replace'
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const input = useRef(null);
  const go = (next) => { setView(next); setAt(0); setError(''); };

  const load = async (e) => {
    e?.preventDefault?.();
    if (busy) return;
    if (code.length < 14) { setError('A save code has 12 letters and numbers.'); input.current?.focus(); return; }
    setBusy(true); setError('');
    try { onLoaded(await loadFromServer(code)); setCode(''); go('menu'); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  // Another character is on this device already: say what happens to it first
  const replaces = save && (save.code
    ? <>{save.name} is saved on the server. Write this code down first, it is the only way back: <b>{save.code}</b></>
    : `${save.name} has no save code. Starting over erases that character and its quests for good.`);

  const items = {
    menu: [
      save && { label: `▶ CONTINUE AS ${save.name.toUpperCase()}`, run: onContinue, main: true },
      { label: save ? 'NEW CHARACTER' : '▶ NEW GAME', run: () => (save ? go('replace') : onNew()), main: !save },
      { label: 'I HAVE A SAVE CODE', run: () => go('code') },
      save && { label: 'CHANGE MY LOOK', run: onEdit },
    ].filter(Boolean),
    replace: [
      { label: `KEEP ${save?.name.toUpperCase()}`, run: () => go('menu'), main: true },
      { label: 'START OVER', run: onNew },
    ],
    code: [
      { label: busy ? 'LOOKING…' : 'LOAD MY CHARACTER', run: load, main: true },
      { label: 'BACK', run: () => go('menu') },
    ],
  }[view];

  const keys = useRef(null);
  useEffect(() => {
    keys.current = (e) => {
      const k = (e.key || '').toLowerCase();
      const typing = e.target?.tagName === 'INPUT';
      if (typing && !['arrowup', 'arrowdown', 'escape'].includes(k)) return; // Enter submits the form
      if (e.target?.tagName === 'BUTTON' && (k === 'enter' || k === ' ')) return;
      if (['arrowdown', 's'].includes(k)) setAt(i => (i + 1) % items.length);
      else if (['arrowup', 'w'].includes(k)) setAt(i => (i + items.length - 1) % items.length);
      else if (['e', 'enter', ' '].includes(k)) items[Math.min(at, items.length - 1)].run();
      else if (['b', 'escape'].includes(k) && view !== 'menu') go('menu');
      else return;
      e.preventDefault();
    };
  });
  useEffect(() => {
    const handle = (e) => keys.current(e);
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, []);
  useEffect(() => { if (view === 'code') input.current?.focus(); }, [view]);

  return (
    <div className="title-screen">
      {/* the three places take turns behind the menu */}
      <div className="title-views" aria-hidden="true">
        {['beach', 'room', 'town'].map(id => <i key={id} style={{ backgroundImage: `url(${MAPS[id].background})` }} />)}
      </div>
      <div className="title-body">
      <h1 className="pixel-header">RAGHAV'S<br />DIGITAL WORLD</h1>
      <div className="title-cols">
        <div className="title-menu">
          {view === 'code' && (
            <form onSubmit={load}>
              <label className="pixel-text" htmlFor="save-code">Type your save code:</label>
              <input id="save-code" ref={input} className="pixel-header" value={code} placeholder="XXXX-XXXX-XXXX"
                autoComplete="off" autoCapitalize="characters" spellCheck="false" aria-invalid={Boolean(error)}
                onChange={(e) => { setCode(tidyCode(e.target.value)); setError(''); }} />
              <button type="submit" hidden />
            </form>
          )}
          {view === 'code' && save && code !== save.code && (
            <p className="pixel-text">{save.code ? replaces : `This replaces ${save.name}, who has no save code and can't come back.`}</p>
          )}
          {view === 'replace' && <p className="pixel-text">{replaces}</p>}
          {error && <p role="alert" className="pixel-text bad">{error}</p>}
          {items.map((item, i) => (
            <button key={i} type="button" className={`pixel-header${i === at ? ' on' : ''}${item.main ? ' main' : ''}`}
              onMouseEnter={() => setAt(i)} onClick={item.run}>{item.label}</button>
          ))}
        </div>
        <div className="title-card">
          <div className="sprite-stage"><div><Sprite direction="down" frame={frame} customColors={save ? save.look : raghav} isRaghav={!save} /></div></div>
          <b className="pixel-header">{save ? save.name : 'RAGHAV'}</b>
          {save ? (<>
            <span className="pixel-text">{questsDone(save.progress)} of {QUESTS.length} side quests</span>
            <QuestBar progress={save.progress} />
          </>) : <span className="pixel-text">He is home. Come in.</span>}
        </div>
      </div>
      <p className="title-foot pixel-text">3 places · {QUESTS.length} side quests · 1 cat who owns everything</p>
      </div>
    </div>
  );
}
