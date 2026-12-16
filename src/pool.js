// 8-ball pool: physics, rules and Raghav's aim. No drawing here (see components/Pool.jsx).
// The cloth is W x H units; one step() is 1/60 s. Player 0 is the visitor, 1 is Raghav.

export const W = 800, H = 400, R = 11, MAX_SPEED = 24;
export const HEAD = { x: 200, y: H / 2 };
export const POCKETS = [[0, 0, 25], [W / 2, -7, 24], [W, 0, 25], [0, H, 25], [W / 2, H + 7, 24], [W, H, 25]]
  .map(([x, y, r]) => ({ x, y, r }));
const SUBSTEPS = 4;

export const groupOf = (n) => (n === 0 ? 'cue' : n === 8 ? 'eight' : n < 8 ? 'solids' : 'stripes');
const other = (group) => (group === 'solids' ? 'stripes' : 'solids');

export function newGame(rand = Math.random) {
  // The 8 in the middle, one of each group in the back corners, the rest shuffled
  const rest = [1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15];
  for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  const take = (test) => rest.splice(rest.findIndex(test), 1)[0];
  const corner = take(n => n < 8), corner2 = take(n => n > 8);
  const balls = [{ n: 0, ...HEAD, vx: 0, vy: 0, in: false }];
  let i = 0;
  for (let row = 0; row < 5; row++) for (let k = 0; k <= row; k++, i++) {
    const n = i === 4 ? 8 : i === 10 ? corner : i === 14 ? corner2 : rest.pop();
    balls.push({ n, x: 560 + row * (R * 1.75), y: H / 2 + (k - row / 2) * (R * 2.04), vx: 0, vy: 0, in: false });
  }
  return { balls, turn: 0, groups: [null, null], shot: null, winner: null, breaking: true };
}

export const left = (game, player) => {
  const g = game.groups[player];
  return g ? game.balls.filter(b => !b.in && groupOf(b.n) === g).length : 7;
};
// What this player must hit first ('any' = anything but the 8)
export const targetOf = (game, player) =>
  !game.groups[player] ? 'any' : left(game, player) ? game.groups[player] : 'eight';
const legal = (target, n) => (target === 'any' ? n !== 8 : groupOf(n) === target);

export function shoot(game, angle, power) {
  const cue = game.balls[0];
  const v = Math.max(0.06, Math.min(1, power)) * MAX_SPEED;
  cue.vx = Math.cos(angle) * v;
  cue.vy = Math.sin(angle) * v;
  game.shot = { first: null, potted: [], target: targetOf(game, game.turn) };
}

export const moving = (game) => game.balls.some(b => !b.in && (b.vx || b.vy));

// Advances 1/60 s. Returns what happened, for sounds: [{ type: 'hit' | 'rail' | 'pot', force }]
export function step(game) {
  const events = [];
  const live = game.balls.filter(b => !b.in);
  for (let s = 0; s < SUBSTEPS; s++) {
    for (const b of live) {
      if (b.in || (!b.vx && !b.vy)) continue;
      b.x += b.vx / SUBSTEPS; b.y += b.vy / SUBSTEPS;
      const pocket = POCKETS.find(p => Math.hypot(b.x - p.x, b.y - p.y) < p.r);
      if (pocket) {
        Object.assign(b, { in: true, x: pocket.x, y: pocket.y, vx: 0, vy: 0 });
        game.shot?.potted.push(b.n);
        events.push({ type: 'pot', force: 1 });
        continue;
      }
      const rail = (axis, v, max) => {
        if (b[axis] < R && b[v] < 0) { b[axis] = R; b[v] *= -0.8; }
        else if (b[axis] > max - R && b[v] > 0) { b[axis] = max - R; b[v] *= -0.8; }
        else return;
        events.push({ type: 'rail', force: Math.hypot(b.vx, b.vy) / MAX_SPEED });
      };
      rail('x', 'vx', W); rail('y', 'vy', H);
    }
    for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
      const a = live[i], b = live[j];
      if (a.in || b.in) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d >= R * 2 || d === 0) continue;
      const nx = dx / d, ny = dy / d, push = (R * 2 - d) / 2;
      a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
      const hit = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (hit <= 0) continue;
      const k = hit * 0.975;
      a.vx -= k * nx; a.vy -= k * ny; b.vx += k * nx; b.vy += k * ny;
      if (a.n === 0 && game.shot && game.shot.first === null) game.shot.first = b.n;
      events.push({ type: 'hit', force: hit / MAX_SPEED });
    }
  }
  for (const b of live) {
    const v = Math.hypot(b.vx, b.vy);
    if (!v) continue;
    const next = v * 0.991 - 0.018;
    if (next < 0.03) { b.vx = b.vy = 0; } else { b.vx *= next / v; b.vy *= next / v; }
  }
  return events;
}

// A free place for a ball as near as possible to (x, y)
function freePlace(game, x, y) {
  const free = (px, py) => game.balls.every(b => b.in || b.n === 0 || Math.hypot(b.x - px, b.y - py) > R * 2 + 1);
  for (let d = 0; d < 400; d += 6) for (const [sx, sy] of [[0, 1], [0, -1], [-1, 0], [1, 0]]) {
    const px = x + sx * d, py = y + sy * d;
    if (px > R && px < W - R && py > R && py < H - R && free(px, py)) return { x: px, y: py };
  }
  return { x, y };
}

// Call once everything has stopped. Applies the rules and says what happened:
// { foul, again, won, potted, claimed }
export function settle(game) {
  const { first, potted, target } = game.shot;
  const me = game.turn, them = 1 - me;
  const scratch = potted.includes(0);
  const foul = scratch ? 'scratch' : first === null ? 'miss' : !legal(target, first) ? 'wrong' : null;
  const result = { foul, again: false, won: null, potted, claimed: null };
  game.shot = null;

  if (potted.includes(8)) {
    if (game.breaking) { // on the break the 8 just comes back
      const eight = game.balls.find(b => b.n === 8);
      Object.assign(eight, { in: false }, { x: -99, y: -99 });
      Object.assign(eight, freePlace(game, 600, H / 2));
    } else {
      result.won = game.winner = target === 'eight' && !foul ? me : them;
      return result;
    }
  }
  if (scratch) {
    const cue = game.balls[0];
    Object.assign(cue, { in: false, vx: 0, vy: 0 }, freePlace(game, HEAD.x, HEAD.y));
  }
  const colours = potted.filter(n => n !== 0 && n !== 8);
  // The first ball potted after the break decides who has which group
  if (!foul && !game.breaking && !game.groups[me] && colours.length) {
    game.groups[me] = groupOf(colours[0]);
    game.groups[them] = other(game.groups[me]);
    result.claimed = game.groups[me];
  }
  const mine = game.groups[me];
  result.again = !foul && colours.some(n => !mine || groupOf(n) === mine);
  game.breaking = false;
  if (!result.again) game.turn = them;
  return result;
}

// Where the cue ball goes: the first ball it touches, or the rail
export function trace(game, angle) {
  const cue = game.balls[0], dx = Math.cos(angle), dy = Math.sin(angle);
  let best = Infinity, ball = null;
  for (const b of game.balls) {
    if (b.in || b.n === 0) continue;
    const along = (b.x - cue.x) * dx + (b.y - cue.y) * dy;
    const off = Math.abs((b.x - cue.x) * dy - (b.y - cue.y) * dx);
    if (along <= 0 || off >= R * 2) continue;
    const d = along - Math.sqrt(4 * R * R - off * off);
    if (d < best) { best = d; ball = b; }
  }
  const wall = Math.min(
    dx > 0 ? (W - R - cue.x) / dx : dx < 0 ? (R - cue.x) / dx : Infinity,
    dy > 0 ? (H - R - cue.y) / dy : dy < 0 ? (R - cue.y) / dy : Infinity);
  if (wall < best) { best = wall; ball = null; }
  const x = cue.x + dx * best, y = cue.y + dy * best;
  if (!ball) return { x, y, ball };
  const d = Math.hypot(ball.x - x, ball.y - y);
  return { x, y, ball, nx: (ball.x - x) / d, ny: (ball.y - y) / d };
}

// Raghav's shot: the easiest straight pot, with a slightly shaky hand.
export function aim(game, player, shake = 0.02, rand = Math.random) {
  const cue = game.balls[0], target = targetOf(game, player);
  const wobble = () => (rand() + rand() - 1) * shake;
  if (game.breaking) return { angle: Math.atan2(H / 2 - cue.y, 560 - cue.x) + wobble() * 0.5, power: 1 };
  const balls = game.balls.filter(b => !b.in && b.n !== 0);
  const clear = (x0, y0, x1, y1, skip) => {
    const len = Math.hypot(x1 - x0, y1 - y0), dx = (x1 - x0) / len, dy = (y1 - y0) / len;
    return balls.every(b => {
      if (b === skip) return true;
      const along = (b.x - x0) * dx + (b.y - y0) * dy;
      return along < 0 || along > len + R || Math.abs((b.x - x0) * dy - (b.y - y0) * dx) > R * 2;
    });
  };
  let best = null;
  for (const b of balls) {
    if (!legal(target, b.n)) continue;
    for (const p of POCKETS) {
      const toPocket = Math.hypot(p.x - b.x, p.y - b.y);
      const ux = (p.x - b.x) / toPocket, uy = (p.y - b.y) / toPocket;
      if (p.x === W / 2 && Math.abs(uy) < 0.5) continue; // too flat for a middle pocket
      const gx = b.x - ux * R * 2, gy = b.y - uy * R * 2; // where the cue ball must arrive
      if (gx < R || gx > W - R || gy < R || gy > H - R) continue;
      const toGhost = Math.hypot(gx - cue.x, gy - cue.y) || 1;
      const cut = ((gx - cue.x) * ux + (gy - cue.y) * uy) / toGhost;
      if (cut < 0.25 || !clear(cue.x, cue.y, gx, gy, b) || !clear(b.x, b.y, p.x, p.y, b)) continue;
      const score = cut * 2 - (toPocket + toGhost) / 700;
      if (!best || score > best.score) {
        best = { score, angle: Math.atan2(gy - cue.y, gx - cue.x), power: Math.min(0.9, 0.2 + (toGhost + toPocket / cut) / 1900) };
      }
    }
  }
  if (best) return { angle: best.angle + wobble(), power: best.power };
  // Nothing on: just touch a legal ball, one he can see if there is one
  const options = balls.filter(b => legal(target, b.n))
    .map(b => ({ b, seen: clear(cue.x, cue.y, b.x, b.y, b), d: Math.hypot(b.x - cue.x, b.y - cue.y) }))
    .sort((a, b) => b.seen - a.seen || a.d - b.d);
  const b = options[0].b;
  return { angle: Math.atan2(b.y - cue.y, b.x - cue.x) + wobble(), power: 0.45 };
}

// ── How serious Raghav is ──────────────────────────────────────────────────────
export const POOL_LEVELS = ['casual', 'competitive', 'real'];
export const POOL_DIFFICULTY = {
  casual: { label: 'CASUAL', blurb: 'He is chatting more than aiming.', wins: 'Raghav wins, and he was not even looking.', shake: 0.075 },
  competitive: { label: 'COMPETITIVE', blurb: 'He wants to win this one.', wins: 'Raghav wins. Best of three?', shake: 0.022 },
  real: { label: 'REAL LIFE RAGHAV', blurb: 'Balanced to match the real life Raghav. He wrote this part himself.', wins: 'Raghav wins. Just like in real life.', plan: true },
};

const copy = (game) => ({ ...game, balls: game.balls.map(b => ({ ...b })), groups: [...game.groups], shot: null });

// How good the table looks for `player`: the easiest pot left on it
function outlook(game, player) {
  const cue = game.balls[0], target = targetOf(game, player);
  let best = 0;
  for (const b of game.balls) {
    if (b.in || b.n === 0 || !legal(target, b.n)) continue;
    for (const p of POCKETS) {
      const d = Math.hypot(p.x - b.x, p.y - b.y), c = Math.hypot(b.x - cue.x, b.y - cue.y) || 1;
      const cut = ((b.x - cue.x) * (p.x - b.x) + (b.y - cue.y) * (p.y - b.y)) / (d * c);
      if (cut > 0.3) best = Math.max(best, cut - (d + c) / 1600);
    }
  }
  return best;
}

// Plays a shot out on a copy of the table and scores the result
function tryShot(game, angle, power) {
  const g = copy(game), me = g.turn, before = left(g, me);
  shoot(g, angle, power);
  for (let i = 0; i < 900 && moving(g); i++) step(g);
  const r = settle(g);
  if (r.won !== null) return r.won === me ? 1000 : -1000;
  let score = r.again ? 20 + (before - left(g, me)) * 4 + outlook(g, me) * 10 : -outlook(g, 1 - me) * 12;
  if (r.foul) score -= 30;
  return score;
}

// Real life: he plays shots out in his head and takes the best. A generator, so
// the thinking can be spread over frames; each step is one shot tried.
export function* plan(game, rand = Math.random) {
  if (game.breaking) return { angle: aim(game, game.turn, 0.004, rand).angle, power: 1 };
  const cue = game.balls[0], target = targetOf(game, game.turn), tries = [];
  for (const b of game.balls) {
    if (b.in || b.n === 0 || !legal(target, b.n)) continue;
    for (const p of POCKETS) {
      const d = Math.hypot(p.x - b.x, p.y - b.y);
      const gx = b.x - ((p.x - b.x) / d) * R * 2, gy = b.y - ((p.y - b.y) / d) * R * 2;
      const c = Math.hypot(gx - cue.x, gy - cue.y) || 1;
      const cut = ((gx - cue.x) * (p.x - b.x) + (gy - cue.y) * (p.y - b.y)) / (c * d);
      if (cut > 0.12) for (const power of [0.35, 0.55, 0.8]) tries.push({ angle: Math.atan2(gy - cue.y, gx - cue.x), power, rank: cut - (c + d) / 1500 });
    }
  }
  tries.sort((a, b) => b.rank - a.rank);
  tries.length = Math.min(tries.length, 45);
  let best = { ...aim(game, game.turn, 0, rand), score: -Infinity };
  best.score = tryShot(game, best.angle, best.power);
  for (const t of tries) {
    yield;
    const score = tryShot(game, t.angle, t.power);
    if (score > best.score) best = { ...t, score };
  }
  // No pot found: look for a bank or a safe shot all around the table
  if (best.score < 15) for (let i = 0; i < 72; i++) {
    yield;
    const t = { angle: (i / 72) * Math.PI * 2 + rand() * 0.08, power: 0.35 + rand() * 0.6 };
    const score = tryShot(game, t.angle, t.power);
    if (score > best.score) best = { ...t, score };
  }
  return { angle: best.angle, power: best.power };
}
