import { timeAgo } from './useLiveStatus';
import useOwnKeys from './useOwnKeys';

// The sticky note on the desk. `note` is { lines: [{ title, text }], since }.
export default function NowNote({ note, song, onClose }) {
  useOwnKeys((k) => {
    if (!['b', 'escape', 'e', 'enter', ' '].includes(k)) return false;
    onClose();
    return true;
  });
  return (
    <div className="note-back" role="dialog" aria-label="What Raghav is up to now" onClick={onClose}>
      <div className="now-note" onClick={e => e.stopPropagation()}>
        <h3>right now</h3>
        {note?.lines.length || song ? (
          <dl>
            {note?.lines.map(l => <div key={l.title}><dt>{l.title}</dt><dd>{l.text}</dd></div>)}
            {song && <div><dt>On repeat</dt><dd>{song.title}</dd></div>}
          </dl>
        ) : <p>(He has not written anything here yet.)</p>}
        {note?.since > 0 && <small>written {timeAgo(note.since)}</small>}
        <button type="button" className="sheet-btn pixel-header" onClick={onClose}>CLOSE [B]</button>
      </div>
    </div>
  );
}
