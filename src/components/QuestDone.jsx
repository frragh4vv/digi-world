import { useRef } from 'react';
import { QUESTS } from '../quests';
import { VERDICTS } from '../guide';
import useOwnKeys from './useOwnKeys';

const COLORS = ['#ffd166', '#ff5d8f', '#4cc9f0', '#8fe08f', '#fff6dc'];
const BITS = Array.from({ length: 28 }, (_, i) => {
  const angle = (i / 28) * Math.PI * 2, far = 34 + ((i * 37) % 22);
  return {
    '--x': `${Math.cos(angle) * far}cqw`, '--y': `${Math.sin(angle) * far * 0.6 - 6}cqw`,
    background: COLORS[i % COLORS.length], animationDelay: `${0.12 + (i % 5) * 0.03}s`,
  };
});

// The "quest complete" screen. `done` is a quest with `total`, how many are done now.
export default function QuestDone({ done, onClose, onLog }) {
  const openedAt = useRef(Date.now());
  // someone still tapping A from the activity shouldn't miss it
  const close = (next) => { if (Date.now() - openedAt.current > 700) next(); };
  useOwnKeys((k, e) => {
    if (e.repeat) return true;
    if (['e', 'enter', ' ', 'b', 'escape'].includes(k)) close(onClose);
    else if (k === 'q') close(onLog);
    return true;
  });
  const main = done.id === 'main';
  const left = QUESTS.length - done.total;
  return (
    <div className="quest-done" role="dialog" aria-modal="true" aria-label={`Quest complete: ${done.title}`} onClick={() => close(onClose)}>
      <div className="quest-done-bits" aria-hidden="true">{BITS.map((style, i) => <i key={i} style={style} />)}</div>
      <div className="quest-done-card" onClick={e => e.stopPropagation()}>
        <div className="quest-done-medal" aria-hidden="true"><span>{done.icon}</span></div>
        <p className="quest-done-head pixel-header">{main ? 'MAIN QUEST COMPLETE' : done.secret ? 'SECRET QUEST COMPLETE' : 'QUEST COMPLETE'}</p>
        <h2 className="pixel-header">{done.title}</h2>
        <p className="quest-done-says"><b>Raghav:</b> {VERDICTS[done.id]}</p>
        <div className="quest-done-bar" aria-hidden="true">
          {QUESTS.map((q, i) => <i key={q.id} className={i < done.total - (main ? 0 : 1) ? 'on' : i < done.total ? 'on new' : ''} />)}
        </div>
        <p className="quest-done-count">{left ? `${done.total} of ${QUESTS.length} side quests done. ${left} to go.` : `All ${QUESTS.length} side quests done. There is nothing left to explain.`}</p>
        <div className="quest-done-btns">
          <button type="button" className="sheet-btn on pixel-header" onClick={() => close(onClose)}>NICE [A]</button>
          <button type="button" className="sheet-btn pixel-header" onClick={() => close(onLog)}>ALL QUESTS</button>
        </div>
      </div>
    </div>
  );
}
