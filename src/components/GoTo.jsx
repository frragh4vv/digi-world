import { useState } from 'react';
import { MAPS } from '../mapConfig';
import useOwnKeys from './useOwnKeys';

const PLACES = Object.keys(MAPS);

// The way into a place: straight from here if there's a door, else any door that leads there
const wayTo = (id, from) => [...MAPS[from].warps, ...Object.values(MAPS).flatMap(m => m.warps)].find(w => w.to === id);

// Travel menu: go straight to the room, the town or the beach (2D and 3D)
export default function GoTo({ here, onGo, onClose }) {
  const [at, setAt] = useState(() => PLACES.findIndex(id => id !== here));
  const go = (id) => (id === here ? onClose() : onGo(wayTo(id, here)));
  useOwnKeys((k) => {
    if (['b', 'escape', 't'].includes(k)) onClose();
    else if (['arrowright', 'arrowdown', 'd', 's'].includes(k)) setAt(i => (i + 1) % PLACES.length);
    else if (['arrowleft', 'arrowup', 'a', 'w'].includes(k)) setAt(i => (i + PLACES.length - 1) % PLACES.length);
    else if (['e', 'enter', ' '].includes(k)) go(PLACES[at]);
    else return false;
    return true;
  });
  return (
    <div className="sheet go-to" role="dialog" aria-label="Go to a place">
      <header className="sheet-top pixel-header">
        <span>🧭 GO TO</span>
        <button type="button" className="sheet-btn pixel-header" onClick={onClose}>CLOSE [B]</button>
      </header>
      <div className="go-to-places">
        {PLACES.map((id, i) => (
          <button key={id} type="button" className={`pixel-header${i === at ? ' on' : ''}`} onClick={() => go(id)}>
            <img src={MAPS[id].background} alt="" />
            <span>{MAPS[id].icon} {MAPS[id].name}</span>
            <small>{id === here ? 'YOU ARE HERE' : 'GO [A]'}</small>
          </button>
        ))}
      </div>
    </div>
  );
}
