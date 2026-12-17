import { useState } from 'react';
import { QUESTS } from '../quests';
import Sprite from './Sprite';
import useOwnKeys from './useOwnKeys';

const Keys = ({ rows }) => (
  <dl className="intro-keys">
    {rows.map(([keys, what]) => (
      <div key={what}><dt>{keys.map(k => <kbd key={k} className="pixel-header">{k}</kbd>)}</dt><dd>{what}</dd></div>
    ))}
  </dl>
);

// First visit: Raghav explains the place, then asks whether he should keep explaining.
// `onChoose(true)` is the guided tour, `onChoose(false)` is roaming alone.
export default function Intro({ name, touch, raghav, frame, onChoose }) {
  const [page, setPage] = useState(0);
  const [pick, setPick] = useState(0);
  const pages = [
    { title: `Hey ${name}! I'm Raghav.`, body: (<>
      <p>This is my room. Outside is a town, and past the town is a beach. Everything in them is something I like.</p>
      <p>I will now explain all of it. You did not ask, but I have already started.</p>
    </>) },
    { title: 'Let me explain walking.', body: (
      <Keys rows={touch ? [
        [['STICK'], 'Walk. Or tap the floor.'], [['A'], 'Use whatever is glowing near you'], [['B'], 'Go back, close things'], [['START'], 'Pause: your stats, badges and a guide book'], [['🧭'], 'Jump to the room, town or beach'],
      ] : [
        [['WASD'], 'Walk. Arrows or a click work too.'], [['E'], 'Use whatever is glowing near you'], [['B'], 'Go back, close things'], [['P'], 'START menu: your stats, badges and a guide book'], [['T'], 'Jump to the room, town or beach'],
      ]} />
    ) },
    { title: `There are ${QUESTS.length} side quests.`, body: (<>
      <ul className="quest-list intro-quests">
        {['cat', 'chai-run', 'goals'].map(id => QUESTS.find(q => q.id === id)).map(q => (
          <li key={q.id}><span aria-hidden="true">{q.icon}</span><div><b>{q.title}</b><p>{q.text}</p></div></li>
        ))}
      </ul>
      <p>The 📜 counter{touch ? '' : ' (or Q)'} lists all of them. Finish one and I will make a big deal out of it.</p>
    </>) },
    { title: 'One favour before you go.', body: (<>
      <p>📖 Sign my guestbook. It is on its stand to the right of the desk, right here in the room.</p>
      <p>Everyone who visits sees your note and your character. Signing also saves you: you get a code that brings you back on any device.</p>
    </>) },
    { title: 'So, should I show you around?', body: <p>I walk ahead, you follow, and I share my knowledge at every stop. Completely free.</p> },
  ];
  const last = page === pages.length - 1;
  const choices = [
    { label: 'HAAN, SHOW ME AROUND', hint: 'Raghav guides you from thing to thing', run: () => onChoose(true) },
    { label: 'FALTU GYAAN MAT DE', hint: "No lectures, I'll roam on my own", run: () => onChoose(false) },
  ];
  useOwnKeys((k, e) => {
    if (e.repeat) return true;
    if (['b', 'escape'].includes(k)) setPage(p => Math.max(0, p - 1));
    else if (last && ['arrowdown', 'arrowup', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) setPick(p => 1 - p);
    else if (['e', 'enter', ' '].includes(k)) { if (last) choices[pick].run(); else setPage(page + 1); }
    return true;
  });
  return (
    <div className="intro" role="dialog" aria-modal="true" aria-label="Raghav explains the place">
      <div className="intro-who" aria-hidden="true">
        <div className="intro-sprite"><Sprite direction="down" frame={frame} customColors={raghav} isRaghav /></div>
        <span className="pixel-header">RAGHAV</span>
      </div>
      <div className="intro-card" key={page}>
        <h2 className="pixel-header">{pages[page].title}</h2>
        <div className="intro-body">{pages[page].body}</div>
        {last ? (
          <div className="intro-choices">
            {choices.map((c, i) => (
              <button key={c.label} type="button" className={i === pick ? 'on' : ''} onMouseEnter={() => setPick(i)} onClick={c.run}>
                <b className="pixel-header">{c.label}</b><span>{c.hint}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="intro-foot">
            {page ? <button type="button" className="sheet-btn pixel-header" onClick={() => setPage(page - 1)}>BACK [B]</button> : <span />}
            <span className="intro-dots" aria-label={`Page ${page + 1} of ${pages.length}`}>{pages.map((_, i) => <i key={i} className={i === page ? 'on' : ''} />)}</span>
            <button type="button" className="sheet-btn on pixel-header" onClick={() => setPage(page + 1)}>NEXT [A]</button>
          </div>
        )}
      </div>
    </div>
  );
}
