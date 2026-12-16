import { memo } from 'react';
import { MAP_COLS, MAP_ROWS, FEET, isBlocked } from '../mapConfig';

// Helper for tuning the maps: names every square (A1 top left, T15 bottom right)
// and paints red wherever the player's feet can't go. Always on in `npm run dev`;
// on the live site add ?grid to the address. G turns it on and off.
export const GRID_ALLOWED = import.meta.env.DEV || new URLSearchParams(window.location.search).has('grid');

const W = 1024 / MAP_COLS, H = 572 / MAP_ROWS; // one square, in art pixels
const PARTS = 4; // red is worked out per quarter square

export default memo(function GridOverlay({ mapId }) {
  let red = '';
  for (let r = 0; r < MAP_ROWS * PARTS; r++) {
    for (let c = 0; c < MAP_COLS * PARTS; c++) {
      if (isBlocked(mapId, (c + 0.5) / PARTS, (r + 0.5) / PARTS - FEET)) {
        red += `M${(c * W) / PARTS} ${(r * H) / PARTS}h${W / PARTS}v${H / PARTS}h${-W / PARTS}z`;
      }
    }
  }
  let lines = '';
  for (let c = 0; c <= MAP_COLS; c++) lines += `M${c * W} 0V572`;
  for (let r = 0; r <= MAP_ROWS; r++) lines += `M0 ${r * H}H1024`;

  return (
    <svg className="grid-overlay" viewBox="0 0 1024 572" preserveAspectRatio="none" aria-hidden="true">
      <path d={red} fill="rgba(255, 30, 60, 0.38)" />
      <path d={lines} stroke="rgba(255, 255, 255, 0.55)" strokeWidth="1" fill="none" />
      {Array.from({ length: MAP_COLS * MAP_ROWS }, (_, i) => {
        const c = i % MAP_COLS, r = Math.floor(i / MAP_COLS);
        return <text key={i} x={c * W + W / 2} y={r * H + H / 2 + 5}>{String.fromCharCode(65 + c)}{r + 1}</text>;
      })}
    </svg>
  );
});
