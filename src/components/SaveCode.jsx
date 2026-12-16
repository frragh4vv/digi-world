import { useState } from 'react';
import { useGameState } from './GameStateContext';

// Shows the player's save code, or a button that makes one
export default function SaveCode() {
  const { save, makeSaveCode, saveState } = useGameState();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const make = async () => {
    setBusy(true); setError('');
    try { await makeSaveCode(); } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(save.code); setCopied(true); setTimeout(() => setCopied(false), 1800); }
    catch { setError('Copying is blocked here. Write it down instead.'); }
  };

  return (
    <div className="save-code pixel-text">
      {save?.code ? (<>
        <span>SAVE CODE</span>
        <code className="pixel-header">{save.code}</code>
        <button type="button" className="sheet-btn pixel-header" onClick={copy}>{copied ? 'COPIED' : 'COPY'}</button>
        <small>{saveState === 'error' ? "Couldn't save just now. It will try again."
          : 'Type it on the start screen of any device to get this character back. Keep it private: it works like a password.'}</small>
      </>) : (<>
        <span>Saved on this device only.</span>
        <button type="button" className="sheet-btn pixel-header" disabled={busy} onClick={make}>{busy ? 'SAVING…' : 'GET A SAVE CODE'}</button>
        <small>A code brings your character and quests back on any device. No email needed.</small>
      </>)}
      {error && <small role="alert" className="bad">{error}</small>}
    </div>
  );
}
