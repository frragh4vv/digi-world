import { useMemo } from 'react';
import { MAP_VIEWS } from '../worldMap';

// One view of the wall map ('india' or 'world') with pins on it.
// pins: [{ id, lat, lon, kind: 'trip' | 'wish' }]. onPlace(lat, lon): a click on the map.
export default function PlaceMap({ view, pins, selected, onPin, onPlace }) {
  const v = MAP_VIEWS[view];
  const width = v.rows[0].length * v.stretch, height = v.rows.length;
  const land = useMemo(() => v.rows.map((row, r) => (
    [...row.matchAll(/#+/g)].map(m => `M${m.index * v.stretch} ${r}h${m[0].length * v.stretch}v1h${-m[0].length * v.stretch}z`).join('')
  )).join(''), [v]);
  const size = height / (pins.length > 10 ? 38 : 26);
  return (
    <svg
      className="place-map" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Map of ${v.label}`}
      onClick={onPlace && ((e) => {
        const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(e.currentTarget.getScreenCTM().inverse());
        onPlace(v.top - p.y * v.step, v.left + (p.x / v.stretch) * v.step);
      })}
    >
      <path d={land} />
      {/* the chosen pin last, so the others don't cover it */}
      {pins.filter(p => onView(view, p)).sort((a, b) => (a.id === selected) - (b.id === selected)).map(p => {
        const x = ((p.lon - v.left) / v.step) * v.stretch, y = (v.top - p.lat) / v.step;
        return (
          <g
            key={p.id} className={`place-pin ${p.kind}${p.id === selected ? ' on' : ''}`}
            transform={`translate(${x} ${y}) scale(${p.id === selected ? size * 1.9 : size})`} onClick={onPin && (() => onPin(p.id))}
          >
            <circle r="1.6" fill="transparent" cy="-1" />
            <path d="M0 0L-.7 -1.2A.85 .85 0 1 1 .7 -1.2Z" />
            <circle className="dot" r=".3" cy="-1.65" />
          </g>
        );
      })}
    </svg>
  );
}

export const onView = (view, { lat, lon }) => {
  const v = MAP_VIEWS[view];
  return lat < v.top && lat > v.top - v.rows.length * v.step && lon > v.left && lon < v.left + v.rows[0].length * v.step;
};
