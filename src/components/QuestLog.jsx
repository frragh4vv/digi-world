import { useRef } from 'react';
import { QUESTS, isQuestDone, questCount, questGoal, questsDone } from '../quests';
import { useGameState } from './GameStateContext';
import SaveCode from './SaveCode';
import useOwnKeys from './useOwnKeys';

const PLACES = [['room', '🏠 ROOM'], ['town', '🌳 B-TOWN'], ['beach', '🌅 BEACH'], ['all', '🧭 EVERYWHERE']];

export function QuestBar({ progress }) {
  const done = questsDone(progress);
  return (
    <div className="quest-bar" role="img" aria-label={`${done} of ${QUESTS.length} side quests done`}>
      <i style={{ width: `${(done / QUESTS.length) * 100}%` }} />
    </div>
  );
}

// Every side quest by place. Secret ones stay hidden until they're done.
export function QuestList({ progress }) {
  return PLACES.map(([place, label]) => {
    const all = QUESTS.filter(q => q.place === place);
    const shown = all.filter(q => !q.secret || isQuestDone(q, progress));
    return (
      <section key={place}>
        <h3 className="pixel-header">{label}</h3>
        <ul className="quest-list">
          {shown.map(q => {
            const done = isQuestDone(q, progress);
            return (
              <li key={q.id} className={done ? 'done' : ''}>
                <span aria-hidden="true">{q.icon}</span>
                <div><b>{q.title}</b><p>{q.text}</p></div>
                <em className="pixel-header">{done ? '✓' : `${questCount(q, progress)}/${questGoal(q)}`}</em>
              </li>
            );
          })}
          {shown.length < all.length && (
            <li className="secret">
              <span aria-hidden="true">❔</span>
              <div><b>Secret quest</b><p>Nobody will tell you what it is.</p></div>
              <em className="pixel-header">?</em>
            </li>
          )}
        </ul>
      </section>
    );
  });
}

export default function QuestLog({ onClose, touring, onTour, onRestartTour, onReplayIntro }) {
  const { progress } = useGameState();
  const ref = useRef(null);
  useOwnKeys((k) => {
    if (['b', 'escape', 'q'].includes(k)) onClose();
    else if (['arrowdown', 's'].includes(k)) ref.current?.scrollBy(0, 70);
    else if (['arrowup', 'w'].includes(k)) ref.current?.scrollBy(0, -70);
    else return false;
    return true;
  });
  const done = questsDone(progress);
  return (
    <div className="sheet quest-log" role="dialog" aria-label="Side quests">
      <header className="sheet-top pixel-header">
        <span>📜 SIDE QUESTS {done}/{QUESTS.length}</span>
        <button type="button" className="sheet-btn pixel-header" onClick={onClose}>CLOSE [B]</button>
      </header>
      <QuestBar progress={progress} />
      <div className="shelf-list quest-scroll" ref={ref}>
        {done === QUESTS.length && <p className="quest-all">That is everything. You have seen more of my life than some of my friends.</p>}
        <QuestList progress={progress} />
      </div>
      <button type="button" className={`sheet-btn pixel-header${touring ? '' : ' on'}`} onClick={() => { onTour(!touring); onClose(); }}>
        {touring ? '🤐 FALTU GYAAN MAT DE (STOP THE TOUR)' : '🎓 RAGHAV, SHOW ME AROUND'}
      </button>
      <div className="quest-replay">
        <button type="button" className="sheet-btn pixel-header" onClick={() => { onClose(); onRestartTour(); }}>🔁 SHOW THE TOUR AGAIN</button>
        <button type="button" className="sheet-btn pixel-header" onClick={() => { onClose(); onReplayIntro(); }}>👋 REPLAY THE INTRO</button>
      </div>
      <SaveCode />
    </div>
  );
}
