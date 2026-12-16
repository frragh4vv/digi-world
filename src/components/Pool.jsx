import { useEffect, useRef, useState } from 'react';
import { W, H, R, POCKETS, newGame, shoot, step, settle, moving, left, groupOf, trace, aim as raghavAim, plan, POOL_LEVELS, POOL_DIFFICULTY } from '../pool';

// 8-ball against Raghav on the table in the room. Rules and physics are in ../pool.js.
// Mouse / touch: pull back anywhere and let go. Keys: left/right aim, up/down power, A shoots.

const EDGE = 40, SCALE = 1.5;
const VIEW_W = W + EDGE * 2, VIEW_H = H + EDGE * 2;
const PULL = 190; // how far to drag for full power, in table units
const COLORS = ['#f7f5ec', '#f2c230', '#2f5fd0', '#d33a34', '#6d3aa5', '#ef7d22', '#1f8f55', '#8c2433', '#17171c'];
const NAMES = { solids: '● SOLIDS', stripes: '◐ STRIPES' };
const FOULS = { scratch: 'Cue ball potted', miss: 'No ball hit', wrong: 'Wrong ball first' };

function drawBall(ctx, b) {
  const color = COLORS[b.n > 8 ? b.n - 8 : b.n];
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.arc(2, 3, R, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(0, 0, R, 0, 7);
  ctx.fillStyle = b.n > 8 ? COLORS[0] : color; ctx.fill();
  ctx.save(); ctx.clip();
  if (b.n > 8) { ctx.fillStyle = color; ctx.fillRect(-R, -6, R * 2, 12); }
  ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillRect(-6, -8, 4, 3);
  ctx.restore();
  ctx.lineWidth = 1.5; ctx.strokeStyle = '#1a0f0c'; ctx.stroke();
  if (b.n) {
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#111'; ctx.font = 'bold 8px Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(b.n, 0, 0.5);
  }
  ctx.restore();
}

function draw(ctx, game, cue) {
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  ctx.fillStyle = '#1a0f0c'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#96542a'; ctx.fillRect(4, 4, VIEW_W - 8, VIEW_H - 8);
  ctx.fillStyle = '#c0763e'; ctx.fillRect(4, 4, VIEW_W - 8, 5);
  ctx.fillStyle = '#6b3b1e'; ctx.fillRect(4, VIEW_H - 10, VIEW_W - 8, 6);
  ctx.fillStyle = '#ffe6aa';
  for (const x of [1, 2, 3, 5, 6, 7]) for (const y of [16, VIEW_H - 20]) ctx.fillRect(EDGE + (W * x) / 8 - 2, y, 4, 4);
  for (const y of [1, 2, 3]) for (const x of [16, VIEW_W - 20]) ctx.fillRect(x, EDGE + (H * y) / 4 - 2, 4, 4);
  ctx.translate(EDGE, EDGE);
  ctx.fillStyle = '#0f4a3b'; ctx.fillRect(-12, -12, W + 24, H + 24);
  ctx.fillStyle = '#1b7459'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(200, 0, 1.5, H);
  for (const p of POCKETS) {
    ctx.fillStyle = '#1a0f0c'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    ctx.fillStyle = '#050304'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r - 4, 0, 7); ctx.fill();
  }

  const white = game.balls[0];
  if (cue && cue.guide) {
    const t = trace(game, cue.angle);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.moveTo(white.x, white.y); ctx.lineTo(t.x, t.y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(t.x, t.y, R, 0, 7); ctx.stroke();
    if (t.ball) {
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(t.ball.x, t.ball.y); ctx.lineTo(t.ball.x + t.nx * 55, t.ball.y + t.ny * 55); ctx.stroke();
    }
  }
  for (const b of game.balls) if (!b.in) drawBall(ctx, b);
  if (cue) {
    ctx.save();
    ctx.translate(white.x, white.y); ctx.rotate(cue.angle + Math.PI);
    const gap = R + 5 + cue.power * 60;
    ctx.fillStyle = '#1a0f0c'; ctx.fillRect(gap - 1, -4, 262, 8);
    ctx.fillStyle = '#e6c68c'; ctx.fillRect(gap, -2.5, 170, 5);
    ctx.fillStyle = '#5aa0d8'; ctx.fillRect(gap, -2.5, 5, 5);
    ctx.fillStyle = '#5a2418'; ctx.fillRect(gap + 170, -3, 90, 6);
    ctx.restore();
  }
}

export default function Pool({ playerName, playNote, onWin, onClose }) {
  const canvasRef = useRef(null);
  const game = useRef(null);
  game.current ||= newGame();
  const cue = useRef({ angle: 0, power: 0.6, guide: true });
  const phase = useRef('menu'); // 'menu' | 'aim' | 'think' | 'roll' | 'over'
  const held = useRef({});
  const drag = useRef(null);
  const thinkUntil = useRef(0);
  const planning = useRef(null); // Raghav trying shots in his head (real life)
  const [level, setLevel] = useState('competitive');
  const [status, setStatus] = useState('Your break! Pull back and let go.');
  const [splash, setSplash] = useState(null); // big words over the table: { big, small, tone }
  const splashTimer = useRef(0);
  const [, redraw] = useState(0);
  const powerRef = useRef(null);
  const name = playerName || 'You';

  const flash = (next, ms) => {
    clearTimeout(splashTimer.current);
    setSplash(next);
    if (ms) splashTimer.current = setTimeout(() => setSplash(null), ms);
  };
  useEffect(() => () => clearTimeout(splashTimer.current), []);

  const act = useRef({});
  act.current = {
    onWin, onClose, playNote,
    fire(angle, power) {
      shoot(game.current, angle, power);
      phase.current = 'roll';
      playNote(180, 0.08);
    },
    again() { // a new frame starts with how serious he should be
      game.current = newGame();
      phase.current = 'menu';
      flash(null);
      Object.assign(cue.current, { angle: 0, power: 0.6, guide: true });
      redraw(n => n + 1);
    },
    start(id) {
      setLevel(id);
      phase.current = 'aim';
      setStatus('Your break! Pull back and let go.');
      redraw(n => n + 1);
    },
    pickLevel(d) {
      setLevel(l => POOL_LEVELS[Math.max(0, Math.min(POOL_LEVELS.length - 1, POOL_LEVELS.indexOf(l) + d))]);
    },
    shootNow() {
      if (phase.current === 'menu') act.current.start(level);
      else if (phase.current === 'over') act.current.again();
      else if (phase.current === 'aim') act.current.fire(cue.current.angle, cue.current.power);
    },
    // Everything stopped: apply the rules, say what happened, next turn
    stopped() {
      const g = game.current, who = g.turn;
      const r = settle(g);
      if (r.won !== null) {
        phase.current = 'over';
        const early = r.won !== who;
        setStatus(r.won === 0
          ? (early ? '🏆 Raghav sank the 8 too early. You win!' : '🏆 You sank the 8. You win!')
          : (early ? '🎱 The 8 went in too early. Raghav wins.' : '🎱 Raghav sinks the 8. Good game!'));
        flash(r.won === 0
          ? { big: 'YOU WIN!', small: early ? 'Raghav sank the 8 too early.' : `${POOL_DIFFICULTY[level].label} has been beaten.`, tone: 'win' }
          : { big: 'GAME OVER', small: early ? 'The 8 went in too early. Raghav wins.' : POOL_DIFFICULTY[level].wins, tone: 'lose' });
        if (r.won === 0) act.current.onWin(level);
        return;
      }
      const mine = g.turn === 0;
      const turn = mine ? 'Your shot.' : "Raghav's shot.";
      if (r.claimed) {
        const yours = g.groups[0];
        flash({ big: yours.toUpperCase(), small: `Yours are the ${yours}, ${yours === 'solids' ? '1 to 7' : '9 to 15'}. Raghav takes the ${g.groups[1]}.`, tone: yours }, 2400);
      } else if (r.foul) flash({ big: 'FOUL!', small: `${FOULS[r.foul]}. ${turn}`, tone: 'foul' }, 1500);
      if (r.foul) setStatus(`${FOULS[r.foul]}: foul! ${turn}`);
      else if (r.claimed) setStatus(`${who === 0 ? 'You are' : 'Raghav is'} ${r.claimed}. ${turn}`);
      else if (r.again) setStatus(who === 0 ? 'Nice! Go again.' : 'Raghav pots one and goes again.');
      else setStatus(turn);
      if (mine) {
        // start pointing at the nearest ball you may hit
        const white = g.balls[0], group = g.groups[0];
        const want = b => !b.in && b.n && (group ? (left(g, 0) ? groupOf(b.n) === group : b.n === 8) : b.n !== 8);
        const near = g.balls.filter(want).sort((a, b) => Math.hypot(a.x - white.x, a.y - white.y) - Math.hypot(b.x - white.x, b.y - white.y))[0];
        Object.assign(cue.current, { angle: near ? Math.atan2(near.y - white.y, near.x - white.x) : 0, power: 0.5, guide: true });
        phase.current = 'aim';
      } else {
        const how = POOL_DIFFICULTY[level];
        cue.current = { ...raghavAim(g, 1, how.shake ?? 0), guide: false };
        planning.current = how.plan ? plan(g) : null;
        thinkUntil.current = performance.now() + 1100;
        phase.current = 'think';
      }
    },
  };

  // The table owns the keyboard while it's open (capture phase)
  useEffect(() => {
    const onDown = (e) => {
      const k = (e.key || '').toLowerCase();
      if (k === 'tab') return;
      e.stopImmediatePropagation();
      if (k === 'b' || k === 'escape') act.current.onClose();
      else if (['e', 'enter', ' '].includes(k)) {
        // Enter or Space on a focused button presses that button
        if (k !== 'e' && e.target?.tagName === 'BUTTON') return;
        if (!e.repeat) act.current.shootNow();
      } else {
        const dir = { arrowleft: 'l', a: 'l', arrowright: 'r', d: 'r', arrowup: 'u', w: 'u', arrowdown: 'd', s: 'd' }[k];
        if (!dir) return;
        if (phase.current === 'menu') {
          if (!e.repeat && (dir === 'l' || dir === 'r')) act.current.pickLevel(dir === 'r' ? 1 : -1);
        } else held.current[dir] ||= performance.now();
      }
      e.preventDefault();
    };
    const onUp = (e) => {
      const dir = { arrowleft: 'l', a: 'l', arrowright: 'r', d: 'r', arrowup: 'u', w: 'u', arrowdown: 'd', s: 'd' }[(e.key || '').toLowerCase()];
      if (dir) held.current[dir] = 0;
    };
    const letGo = () => { held.current = {}; };
    window.addEventListener('keydown', onDown, true);
    window.addEventListener('keyup', onUp, true);
    window.addEventListener('blur', letGo);
    return () => {
      window.removeEventListener('keydown', onDown, true);
      window.removeEventListener('keyup', onUp, true);
      window.removeEventListener('blur', letGo);
    };
  }, []);

  useEffect(() => {
    const ctx = canvasRef.current.getContext('2d');
    let raf, last = performance.now(), owed = 0, lastClack = 0;
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(100, now - last);
      last = now;
      const c = cue.current;
      if (phase.current === 'aim') {
        // Slow at first for fine aiming, faster the longer a key is held
        const push = (since, max) => (since ? Math.min(1, 0.08 + (now - since) / 1500) * max * dt : 0);
        const h = held.current;
        c.angle += push(h.r, 0.0022) - push(h.l, 0.0022);
        c.power = Math.max(0.08, Math.min(1, c.power + push(h.u, 0.0012) - push(h.d, 0.0012)));
      } else if (phase.current === 'think') {
        // a few shots tried per frame, so the picture never stalls
        for (const stop = performance.now() + 8; planning.current && performance.now() < stop;) {
          const { done, value } = planning.current.next();
          if (!done) continue;
          Object.assign(c, value);
          planning.current = null;
          thinkUntil.current = Math.max(thinkUntil.current, now + 450);
        }
        if (!planning.current && now >= thinkUntil.current) act.current.fire(c.angle, c.power);
      } else if (phase.current === 'roll') {
        owed += dt;
        while (owed >= 1000 / 60) {
          owed -= 1000 / 60;
          for (const e of step(game.current)) {
            if (e.type === 'pot') act.current.playNote(130, 0.25);
            else if (e.force > 0.04 && now - lastClack > 45) {
              lastClack = now;
              act.current.playNote(e.type === 'hit' ? 900 + e.force * 500 : 240, 0.04);
            }
          }
          if (!moving(game.current)) { owed = 0; act.current.stopped(); redraw(n => n + 1); break; }
        }
      }
      if (powerRef.current) powerRef.current.style.width = `${c.power * 100}%`;
      draw(ctx, game.current, phase.current === 'aim' || phase.current === 'think' ? c : null);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const toTable = (e) => {
    const b = canvasRef.current.getBoundingClientRect();
    return { x: ((e.clientX - b.left) / b.width) * VIEW_W - EDGE, y: ((e.clientY - b.top) / b.height) * VIEW_H - EDGE };
  };
  const pointAt = (p) => {
    const white = game.current.balls[0];
    cue.current.angle = Math.atan2(p.y - white.y, p.x - white.x);
  };
  const pulled = (p) => Math.hypot(p.x - drag.current.x, p.y - drag.current.y);
  const onPointerDown = (e) => {
    if (phase.current === 'over') return act.current.again();
    if (phase.current !== 'aim' || drag.current) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drag.current = { ...toTable(e), id: e.pointerId, far: false };
  };
  const onPointerMove = (e) => {
    if (phase.current !== 'aim') return;
    const p = toTable(e);
    if (!drag.current) { if (e.pointerType === 'mouse') pointAt(p); return; }
    if (e.pointerId !== drag.current.id) return;
    const d = pulled(p);
    if (d > 14) drag.current.far = true;
    if (!drag.current.far) return;
    if (d > 6) cue.current.angle = Math.atan2(drag.current.y - p.y, drag.current.x - p.x);
    cue.current.power = Math.max(0.02, Math.min(1, d / PULL));
  };
  const onPointerUp = (e) => {
    if (e.pointerId !== drag.current?.id) return;
    const p = toTable(e), d = pulled(p), { far } = drag.current;
    drag.current = null;
    if (phase.current !== 'aim') return;
    if (!far) pointAt(p); // a tap only aims
    else if (d > 14 && e.type === 'pointerup') act.current.fire(cue.current.angle, cue.current.power);
    else cue.current.power = 0.5; // dragged back to the start: no shot
  };

  const g = game.current;
  const side = (who, label) => (
    <div className={`pool-side pixel-header${g.turn === who && g.winner === null ? ' on' : ''}`}>
      <span>{label}</span>
      <b>{g.groups[who] ? (left(g, who) ? `${NAMES[g.groups[who]]} ${left(g, who)}` : 'ON THE 8') : 'OPEN'}</b>
    </div>
  );
  return (
    <div className="pool" role="dialog" aria-label="8-ball pool">
      <header className="pool-top">
        {side(0, name.slice(0, 12).toUpperCase())}
        <span className="pixel-header">🎱 {phase.current === 'menu' ? '8-BALL' : POOL_DIFFICULTY[level].label}</span>
        {side(1, 'RAGHAV')}
      </header>
      <div className="pool-table">
        <canvas
          ref={canvasRef}
          width={VIEW_W * SCALE}
          height={VIEW_H * SCALE}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        />
        {splash && (
          <div className={`pool-splash ${splash.tone}`} key={splash.big} aria-hidden="true">
            <b className="pixel-header">{splash.big}</b>
            <span className="pixel-text">{splash.small}</span>
          </div>
        )}
        {phase.current === 'menu' && (
          <div className="pool-menu">
            <h3 className="pixel-header">HOW SERIOUS SHOULD RAGHAV PLAY?</h3>
            <div>
              {POOL_LEVELS.map(id => (
                <button key={id} type="button" className={`pixel-header pool-btn${id === level ? ' on' : ''}`} onClick={() => act.current.start(id)}>
                  {POOL_DIFFICULTY[id].label}
                </button>
              ))}
            </div>
            <p className="pixel-text">{POOL_DIFFICULTY[level].blurb}</p>
          </div>
        )}
      </div>
      <footer className="pool-foot">
        <div className="pool-power" role="img" aria-label="Shot power"><i ref={powerRef} /></div>
        <div className="pool-status pixel-text" aria-live="polite">{status}</div>
        {g.winner !== null && <button type="button" className="pixel-header pool-btn" onClick={() => { act.current.again(); redraw(n => n + 1); }}>REMATCH [A]</button>}
        <button type="button" className="pixel-header pool-btn" onClick={onClose}>CLOSE [B]</button>
      </footer>
    </div>
  );
}
