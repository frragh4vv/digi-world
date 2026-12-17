import { useEffect, useState } from 'react';
import { STOPS } from '../guide';

const LINE_MS = 9000;

// Where to go next, with Raghav's commentary. `lead` comes from leadTo() in
// ../guide.js, or is null once the tour is over.
export default function GuideCard({ lead, done, touch, onSkip, onOff }) {
  const [line, setLine] = useState(0);
  const lines = lead ? lead.gyaan : ['That is everything I know. You are now qualified to explain it to someone else.'];
  useEffect(() => {
    setLine(0);
    const t = setInterval(() => setLine(i => i + 1), LINE_MS);
    return () => clearInterval(t);
  }, [lead?.goal]);
  // blur: otherwise E would press the button again instead of the game's A button
  const press = (run) => (e) => { e.currentTarget.blur(); run(); };
  return (
    <aside className="guide-card" aria-label="Raghav's tour">
      <p className="guide-goal pixel-header" aria-live="polite">
        <span>{lead ? `👉 ${lead.goal}` : '🎓 Tour over'}</span><small>{done}/{STOPS.length}</small>
      </p>
      <p className="guide-says" key={line}><b className="pixel-header">🗣️ YAP</b> {lines[line % lines.length]}</p>
      <div className="guide-btns">
        {lead && <button type="button" className="pixel-header" onClick={press(onSkip)}>SKIP{touch ? '' : ' [N]'}</button>}
        <button type="button" className="pixel-header off" onClick={press(onOff)}>{lead ? 'FALTU GYAAN MAT DE' : 'THEEK HAI'}{touch ? '' : ' [H]'}</button>
      </div>
    </aside>
  );
}
