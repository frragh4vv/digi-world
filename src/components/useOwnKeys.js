import { useEffect, useRef } from 'react';

// A full-screen popup that owns the keyboard while it's open. Runs in the capture
// phase, so the room behind never sees the keys. `onKey(key, event)` returns true
// for keys it used. Typing in a text field is left alone, except for Escape.
export default function useOwnKeys(onKey) {
  const latest = useRef(onKey);
  useEffect(() => { latest.current = onKey; });
  useEffect(() => {
    const handle = (e) => {
      const key = (e.key || '').toLowerCase();
      if (key === 'tab') return;
      e.stopImmediatePropagation();
      const field = ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target?.tagName);
      if (field && key !== 'escape') return;
      if (e.target?.tagName === 'BUTTON' && (key === 'enter' || key === ' ')) return;
      if (latest.current(key, e)) e.preventDefault();
    };
    window.addEventListener('keydown', handle, true);
    return () => window.removeEventListener('keydown', handle, true);
  }, []);
}
