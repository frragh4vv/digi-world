import { useState, useEffect } from 'react';

// In-app browsers (Instagram and co.) keep the page upright, so the game never sees
// landscape. Here the whole game runs inside an iframe turned a quarter turn: inside
// it the viewport really is landscape, so media queries, vw/vh and touch coordinates
// all work as they do in a normal sideways browser. The player turns the phone to match.

const FLAG = 'sideways';
export const INNER_PARAM = 'inner';

export const wantsSideways = () => {
  try { return sessionStorage.getItem(FLAG) === '1'; } catch { return false; }
};
export const isInnerFrame = () => new URLSearchParams(window.location.search).has(INNER_PARAM);

// Reload into the shell: a fresh page means no music or game left running behind it.
export const playSideways = () => {
  try { sessionStorage.setItem(FLAG, '1'); } catch { /* private mode: nothing to do */ }
  window.location.reload();
};

const innerSrc = () => {
  const url = new URL(window.location.href);
  url.searchParams.set(INNER_PARAM, '1');
  return url.toString();
};

export default function SidewaysShell() {
  const [size, setSize] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));
  const [flipped, setFlipped] = useState(false);
  useEffect(() => {
    const update = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  // The iframe is laid out landscape (screen height wide, screen width tall), then turned
  // a quarter turn about its top-left corner and moved back onto the screen.
  // If the browser does turn sideways after all, the frame just fills the screen unturned.
  const turned = size.h > size.w;
  const transform = !turned ? 'none'
    : flipped ? `translateY(${size.h}px) rotate(-90deg)`
    : `translateX(${size.w}px) rotate(90deg)`;

  return (
    <div className="sideways-shell">
      <iframe
        title="Raghav's Digital World"
        src={innerSrc()}
        allow="autoplay; fullscreen"
        style={{ width: turned ? size.h : size.w, height: turned ? size.w : size.h, transform }}
      />
      {turned && <button
        type="button"
        className="sideways-flip"
        aria-label="Upside down? Flip the game"
        onClick={() => setFlipped((f) => !f)}
      >⟲</button>}
    </div>
  );
}
