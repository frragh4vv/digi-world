import { useEffect, useRef } from 'react';

const DEAD_ZONE = 0.2; // share of the stick's radius that counts as "centred"
const STICKY_DEG = 7;  // how far past a boundary the thumb must go to switch direction

// Eight directions, clockwise from right, as the arrow keys they hold down
const DIRECTIONS = [
  ['ArrowRight'], ['ArrowRight', 'ArrowDown'], ['ArrowDown'], ['ArrowDown', 'ArrowLeft'],
  ['ArrowLeft'], ['ArrowLeft', 'ArrowUp'], ['ArrowUp'], ['ArrowUp', 'ArrowRight']
];

const walking = () => !document.body.classList.contains('game-popup-open') && !!document.querySelector('.map-grid');
// Diagonals only where you move around. In menus and the climbing game one push
// must be exactly one arrow key.
const allowsDiagonals = () =>
  walking() || (!!document.querySelector('.arena-bar') && !document.querySelector('.garage'));

// Thumb stick for touch screens: slide to change direction without lifting. It
// presses the same arrow keys as the D-pad, so everything in the game works with it.
export default function Joystick({ onKey }) {
  const baseRef = useRef(null);
  const knobRef = useRef(null);
  const pointer = useRef(null);
  const sector = useRef(null);
  const held = useRef([]);
  const onKeyRef = useRef(onKey);
  useEffect(() => { onKeyRef.current = onKey; });

  const hold = (keys) => {
    const before = held.current;
    held.current = keys;
    before.filter(k => !keys.includes(k)).forEach(k => onKeyRef.current(k, 'keyup'));
    keys.filter(k => !before.includes(k)).forEach(k => onKeyRef.current(k, 'keydown'));
  };

  const release = () => {
    pointer.current = null;
    sector.current = null;
    if (knobRef.current) knobRef.current.style.transform = '';
    baseRef.current?.classList.remove('held');
    hold([]);
  };

  const steer = (e) => {
    const box = baseRef.current.getBoundingClientRect();
    const radius = box.width / 2;
    const x = e.clientX - (box.left + radius);
    const y = e.clientY - (box.top + radius);
    const dist = Math.hypot(x, y);

    const pull = Math.min(1, (radius * 0.6) / (dist || 1));
    knobRef.current.style.transform = `translate(${x * pull}px, ${y * pull}px)`;

    if (dist < radius * DEAD_ZONE) {
      sector.current = null;
      hold([]);
      return;
    }
    const step = allowsDiagonals() ? 45 : 90;
    const angle = (Math.atan2(y, x) * 180) / Math.PI;
    const current = sector.current;
    // Stay on the current direction until the thumb is clearly past its edge
    if (current !== null && current % step === 0) {
      const off = Math.abs(((angle - current + 540) % 360) - 180);
      if (off <= step / 2 + STICKY_DEG) return;
    }
    sector.current = ((Math.round(angle / step) * step) + 360) % 360;
    hold(DIRECTIONS[sector.current / 45]);
  };

  // Popups and doors drop every held key. Press again while the stick is still
  // pushed, so the thumb needn't lift. (After a door the game itself ignores the
  // direction you came through with until you let go of it.)
  useEffect(() => {
    const repeat = setInterval(() => {
      if (held.current.length && walking()) held.current.forEach(k => onKeyRef.current(k, 'keydown'));
    }, 150);
    // Leaving the page or turning the phone can swallow the pointerup
    window.addEventListener('blur', release);
    window.addEventListener('orientationchange', release);
    return () => {
      clearInterval(repeat);
      window.removeEventListener('blur', release);
      window.removeEventListener('orientationchange', release);
      release();
    };
  }, []);

  const ours = (handler) => (e) => { if (e.pointerId === pointer.current) handler(e); };

  return (
    <div
      ref={baseRef}
      className="joystick"
      role="group"
      aria-label="Joystick: slide to move"
      onPointerDown={(e) => {
        e.preventDefault();
        if (pointer.current !== null) return; // one thumb at a time
        pointer.current = e.pointerId;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        e.currentTarget.classList.add('held');
        steer(e);
      }}
      onPointerMove={ours(steer)}
      onPointerUp={ours(release)}
      onPointerCancel={ours(release)}
      onLostPointerCapture={ours(release)}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div ref={knobRef} className="joystick-knob" />
    </div>
  );
}
