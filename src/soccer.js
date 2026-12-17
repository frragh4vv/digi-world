// How Raghav plays the 1v1 football duel. Positions are % of the pitch; he defends
// the right goal and attacks the left one. One call = 1/60 s.
//   speed:   % per frame on each axis (the player has 0.65)
//   think:   frames between decisions, spread: how wide his shots go
//   miskick: share of scuffed kicks, power: how hard he shoots
//   smart:   runs to where the ball will be and shoots away from the player
//   unbeatable: your shots get cleared off his line and he always wins at full time
export const SOCCER_LEVELS = ['casual', 'competitive', 'real'];
export const SOCCER_DIFFICULTY = {
  casual:      { label: 'CASUAL',      speed: 0.22, think: 44, spread: 65, miskick: 0.35, power: 0.56 },
  competitive: { label: 'COMPETITIVE', speed: 0.42, think: 14, spread: 40, miskick: 0.12, power: 1.3 },
  real:        { label: 'REAL LIFE RAGHAV', speed: 0.58, think: 1,  spread: 6,  miskick: 0,    power: 2.1, smart: true, unbeatable: true },
};
const FRICTION = 0.915; // what the ball keeps of its speed each frame

export function chase(level, me, ball) {
  const { speed, smart } = SOCCER_DIFFICULTY[level];
  let { col, row } = ball;
  if (smart) {
    // Where can he meet the rolling ball first?
    let vc = ball.vc, vr = ball.vr;
    for (let f = 1; f < 90; f++) {
      vc *= FRICTION; vr *= FRICTION;
      col = Math.max(7, Math.min(93, col + vc)); row = Math.max(12, Math.min(88, row + vr));
      if (Math.max(Math.abs(col - me.col), Math.abs(row - me.row)) - 4 <= f * speed) break;
    }
  }
  const slack = smart ? 0.8 : 2.5;
  const dc = Math.abs(col - me.col) > slack ? Math.sign(col - me.col) * speed : 0;
  const dr = Math.abs(row - me.row) > slack ? Math.sign(row - me.row) * speed : 0;
  return { dc, dr, dir: dr ? (dr > 0 ? 'down' : 'up') : dc > 0 ? 'right' : 'left', moving: Boolean(dc || dr) };
}

// The ball's new speed when he touches it
export function kick(level, ball, player, rand = Math.random) {
  const { spread, miskick, power, smart } = SOCCER_DIFFICULTY[level];
  const corner = smart ? (player.row > 50 ? 39 : 61) : 50;
  const dc = 5 - ball.col, dr = corner + (rand() - 0.5) * spread - ball.row;
  const len = Math.hypot(dc, dr) || 1;
  const scuffed = rand() < miskick;
  const v = scuffed ? power * 0.65 : power;
  return { vc: (dc / len) * v, vr: (dr / len) * v, scuffed };
}
