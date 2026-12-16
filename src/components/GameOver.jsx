import useOwnKeys from './useOwnKeys';

// Three suttas in: the only way to lose this game
export default function GameOver({ onRespawn }) {
  useOwnKeys((k) => {
    if (!['e', 'enter', ' ', 'b', 'escape'].includes(k)) return false;
    onRespawn();
    return true;
  });
  return (
    <div className="game-over" role="alertdialog" aria-label="Game over">
      <h2 className="pixel-header">GAME OVER</h2>
      <p className="pixel-text">🚬 Third sutta. Lung cancer. You died.</p>
      <p className="pixel-text">In real life there is no respawn. Stick to the chai.</p>
      <button type="button" className="sheet-btn pixel-header" onClick={onRespawn}>WAKE UP AT HOME [A]</button>
    </div>
  );
}
