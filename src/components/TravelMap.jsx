import { useEffect, useState } from 'react';
import { useContent, pinOf } from '../content';
import { MAP_VIEWS } from '../worldMap';
import PlaceMap, { onView } from './PlaceMap';
import useOwnKeys from './useOwnKeys';

// The map on the wall: a pin per trip, each with its photos and story, and
// hollow pins for the places Raghav still wants to see.
export default function TravelMap({ onClose, onWorld }) {
  const places = useContent().scrapbook
    .filter(e => e.type === 'trip' || e.type === 'wish')
    .sort((a, b) => (a.type === 'wish') - (b.type === 'wish'));
  const pins = places.map(pinOf).filter(Boolean);
  const inIndia = (p) => onView('india', p);
  const [at, setAt] = useState(0);
  const [photo, setPhoto] = useState(0);
  const [view, setView] = useState(() => {
    const first = places[0] && pinOf(places[0]);
    return first && inIndia(first) ? 'india' : 'world';
  });
  const place = places[at];

  const select = (i) => {
    setAt(i);
    setPhoto(0);
    const pin = pinOf(places[i]);
    if (pin) setView(inIndia(pin) ? 'india' : 'world');
  };
  const turn = (d) => places.length && select((at + d + places.length) % places.length);
  const photos = place?.photos || [];
  const nextPhoto = () => setPhoto(n => (photos.length ? (n + 1) % photos.length : 0));
  const swap = () => setView(v => (v === 'india' ? 'world' : 'india'));

  useEffect(() => { if (view === 'world') onWorld?.(); }, [view]);

  useOwnKeys((k) => {
    if (k === 'b' || k === 'escape') onClose();
    else if (['arrowright', 'd'].includes(k)) turn(1);
    else if (['arrowleft', 'a'].includes(k)) turn(-1);
    else if (['arrowup', 'arrowdown', 'w', 's'].includes(k)) swap();
    else if (['e', 'enter', ' '].includes(k)) nextPhoto();
    else return false;
    return true;
  });

  return (
    <div className="sheet travel" role="dialog" aria-label="Travel map">
      <header className="sheet-top pixel-header">
        <span>🗺️ PLACES</span>
        <nav className="sheet-tabs" aria-label="Map">
          {Object.entries(MAP_VIEWS).map(([id, v]) => (
            <button key={id} type="button" className={`sheet-btn pixel-header${id === view ? ' on' : ''}`} aria-pressed={id === view} onClick={() => setView(id)}>{v.label}</button>
          ))}
        </nav>
        <button type="button" className="sheet-btn pixel-header" onClick={onClose}>CLOSE [B]</button>
      </header>
      <div className="travel-cols">
        <div className="travel-map">
          <PlaceMap view={view} pins={pins} selected={place?.id} onPin={id => select(places.findIndex(p => p.id === id))} />
          {view === 'world' && pins.every(inIndia) && (
            <div className="travel-locked">
              <b className="pixel-header">🔒 REGION LOCKED</b>
              <p>The rest of the world is unavailable due to financial reasons.</p>
              <div className="travel-savings" role="img" aria-label="Savings: 2 percent"><i /></div>
              <small>Savings: 2% · Countries visited: 1 (this one)</small>
            </div>
          )}
        </div>
        <div className="travel-story">
          {place ? (<>
            {photos.length > 0 && (
              <button type="button" className="travel-photo" onClick={nextPhoto} aria-label="Next photo">
                <img src={photos[photo]} alt={place.title} />
                {photos.length > 1 && <small>{photo + 1}/{photos.length} [A]</small>}
              </button>
            )}
            <h3>{place.type === 'wish' ? '☆' : '📍'} {place.title}</h3>
            {place.type === 'wish' && <p className="travel-wish">Not yet. One day.</p>}
            <p>{place.text}</p>
          </>) : <p>No pins yet.</p>}
        </div>
      </div>
      {places.length > 1 && (
        <footer className="sheet-foot pixel-header">
          <button type="button" className="sheet-btn pixel-header" onClick={() => turn(-1)}>◀ PREV</button>
          <span>{at + 1} / {places.length}</span>
          <button type="button" className="sheet-btn pixel-header" onClick={() => turn(1)}>NEXT ▶</button>
        </footer>
      )}
    </div>
  );
}
