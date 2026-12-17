// Background music, played live with Web Audio: no audio files to download.
// Also owns the one AudioContext that the sound effects use.

let ctx = null;
export const getAudioCtx = () => {
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) ctx = new AudioCtx();
  }
  if (ctx && ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {});
  return ctx;
};

// Eight bars each, as MIDI notes, all written for this site: they only borrow the
// feel of handheld RPG towns, platformer overworlds and a village home screen.
// `chords`: one per bar, lowest note first. `notes`: eight eighth notes per bar,
// '.' is a rest and '72,74' two sixteenths. The bass, drums and arpeggio follow
// the track's `bass`, `drums` and `arp` style (see playStep).
const TRACKS = {
  // the room: a cosy handheld RPG town, thin pulse waves and a bouncing bass
  room: {
    bpm: 120, swing: 0, lead: 'pulse25', leadGain: 0.07, vibrato: true, bass: 'bounce', drums: 'tick', arp: 'pulse12',
    chords: [[50, 54, 57], [43, 47, 50], [45, 49, 52], [50, 54, 57], [47, 50, 54], [43, 47, 50], [40, 43, 47], [45, 49, 52]],
    notes: ['74 . 78 . 81 . 78 76', '74 . 71 . 74,76 78 . .', '76 . 73 . 69 . 73 76', '78 . . . 74 . . .',
      '74 . 78 . 83 . 81 78', '79 . 78 76 74 . 71 .', '76 . 79 . 78 . 76 73', '74 . . . 69 . 73 .'],
  },
  // the town: a bouncy platformer overworld, oom-pah bass and chords off the beat
  town: {
    bpm: 150, swing: 0.12, lead: 'square', leadGain: 0.05, bass: 'oompah', drums: 'bounce', stabs: true,
    chords: [[48, 52, 55], [48, 52, 55], [53, 57, 60], [48, 52, 55], [55, 59, 62], [53, 57, 60], [48, 52, 55], [55, 59, 62]],
    notes: ['72 . 76 79 . 76 . 72', '74 76 . 72 . . 67 .', '77 . 81 . 79 77 . 76', '76 . 72 . 74 . 76 .',
      '79 . 83 . 81 79 . 77', '77 76 . 74 . 77 . 81', '79 . 76 . 72 . 76,77 79', '74 . . 71 . 74 . .'],
  },
  // the beach: a village home screen, brass over a march with snare rolls
  beach: {
    bpm: 112, swing: 0, lead: 'brass', leadGain: 0.085, bass: 'march', drums: 'march', pad: true,
    chords: [[40, 43, 47], [36, 40, 43], [43, 47, 50], [38, 42, 45], [40, 43, 47], [36, 40, 43], [38, 42, 45], [38, 42, 45]],
    notes: ['76 . 76,78 79 . 76 71 .', '72 . 76 . 79 . 76 .', '74 . 74,76 78 . 79 81 .', '78 . . . 74 . . .',
      '79 . 79,81 83 . 79 76 .', '84 . 83 . 79 . 76 .', '78 . 79 . 81 . 78 74', '78 . . . . . 74,76 78'],
  },
  // football and the bike race: a trainer battle, fast and driving
  match: {
    bpm: 168, swing: 0, lead: 'pulse25', leadGain: 0.06, bass: 'drive', drums: 'battle', arp: 'pulse12',
    chords: [[45, 48, 52], [45, 48, 52], [41, 45, 48], [43, 47, 50], [45, 48, 52], [45, 48, 52], [41, 45, 48], [40, 44, 47]],
    notes: ['81 . 76 . 81,83 84 . 81', '79 . 76 . 72 . 76 .', '77 . 81 . 84 . 81 77', '79 . . 74 . 79 83 .',
      '81 . 84 . 88 . 86 84', '83 . 81 . 79 . 76 .', '77 . 76 . 74 . 72 .', '71 . 68 . 71 . 76 .'],
  },
};
for (const t of Object.values(TRACKS)) {
  t.notes = t.notes.map(bar => bar.split(' ').map(n => (n === '.' ? [] : n.split(',').map(Number))));
}

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

// Handheld-style pulse waves: a square with only part of each cycle up
const pulses = new WeakMap();
function pulse(ac, duty) {
  if (!pulses.has(ac)) pulses.set(ac, {});
  const cache = pulses.get(ac);
  if (!cache[duty]) {
    const n = 32, real = new Float32Array(n), imag = new Float32Array(n);
    for (let k = 1; k < n; k++) imag[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
    cache[duty] = ac.createPeriodicWave(real, imag);
  }
  return cache[duty];
}

function tone(ac, out, wave, midi, at, length, peak, { attack = 0.005, vibrato = false } = {}) {
  const osc = ac.createOscillator(), gain = ac.createGain();
  if (wave === 'pulse25') osc.setPeriodicWave(pulse(ac, 0.25));
  else if (wave === 'pulse12') osc.setPeriodicWave(pulse(ac, 0.125));
  else osc.type = wave === 'brass' ? 'sawtooth' : wave;
  osc.frequency.value = hz(midi);
  let last = osc;
  if (wave === 'brass') { // a sawtooth that opens up as it's blown
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(500, at);
    filter.frequency.linearRampToValueAtTime(2400, at + 0.08);
    filter.frequency.linearRampToValueAtTime(1300, at + length);
    last = osc.connect(filter);
  }
  if (vibrato && length > 0.3) {
    const lfo = ac.createOscillator(), depth = ac.createGain();
    lfo.frequency.value = 6;
    depth.gain.setValueAtTime(0, at);
    depth.gain.linearRampToValueAtTime(hz(midi) * 0.012, at + length);
    lfo.connect(depth).connect(osc.frequency);
    lfo.start(at);
    lfo.stop(at + length + 0.02);
  }
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.linearRampToValueAtTime(peak, at + attack);
  gain.gain.setValueAtTime(peak, at + Math.max(attack, length * 0.6));
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  last.connect(gain).connect(out);
  osc.start(at);
  osc.stop(at + length + 0.02);
}

const noises = new WeakMap(); // one noise buffer per context
function hiss(ac, out, at, length, peak, freq, type = 'highpass') {
  if (!noises.has(ac)) {
    const buffer = ac.createBuffer(1, ac.sampleRate * 0.3, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noises.set(ac, buffer);
  }
  const src = ac.createBufferSource(), filter = ac.createBiquadFilter(), gain = ac.createGain();
  src.buffer = noises.get(ac);
  filter.type = type;
  filter.frequency.value = freq;
  gain.gain.setValueAtTime(peak, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  src.connect(filter).connect(gain).connect(out);
  src.start(at);
  src.stop(at + length);
}

function kick(ac, out, at, peak, low = 42) {
  const osc = ac.createOscillator(), gain = ac.createGain();
  osc.frequency.setValueAtTime(low * 2.6, at);
  osc.frequency.exponentialRampToValueAtTime(low, at + 0.1);
  gain.gain.setValueAtTime(peak, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
  osc.connect(gain).connect(out);
  osc.start(at);
  osc.stop(at + 0.22);
}
const snare = (ac, out, at, peak) => {
  hiss(ac, out, at, 0.14, peak, 1500, 'bandpass');
  hiss(ac, out, at, 0.06, peak * 0.6, 5000);
};

// Everything that starts on eighth note `step` of a track. Returns the step's length.
export function playStep(ac, out, name, step, at) {
  const t = TRACKS[name];
  const eighth = 30 / t.bpm, sixteenth = eighth / 2;
  const bar = Math.floor(step / 8) % 8, i = step % 8;
  const round = Math.floor(step / 64) % 2; // the second time round, the tune gets an octave below it
  const chord = t.chords[bar];
  const [root, third, fifth] = chord;

  // bass (triangle, like the handhelds)
  const bassNote = {
    bounce: i % 2 ? null : [root, fifth, root + 12, fifth][i / 2],
    oompah: i === 0 || i === 4 ? (i ? fifth - 12 : root) : null,
    march: i % 2 ? null : [root, fifth, root, fifth - 12][i / 2],
    drive: i % 2 ? root + 12 : root,
  }[t.bass];
  if (bassNote != null) tone(ac, out, 'triangle', bassNote - (t.bass === 'march' ? 0 : 12), at, eighth * (t.bass === 'drive' ? 0.9 : 1.7), 0.2);

  // chords: off-beat stabs, or a brass pad held through the bar
  if (t.stabs && (i === 2 || i === 6)) for (const n of chord) tone(ac, out, 'square', n + 12, at, eighth * 0.7, 0.016);
  if (t.pad && i === 0) for (const n of chord) tone(ac, out, 'brass', n + 12, at, eighth * 8, 0.022, { attack: 0.3 });

  // a quick arpeggio between the notes of the tune
  if (t.arp) {
    const up = [root + 12, third + 12, fifth + 12, root + 24];
    tone(ac, out, t.arp, up[(i * 2) % 4], at, sixteenth * 0.9, 0.022);
    tone(ac, out, t.arp, up[(i * 2 + 1) % 4], at + sixteenth, sixteenth * 0.9, 0.022);
  }

  // the tune
  const notes = t.notes[bar][i];
  const next = t.notes[bar][i + 1];
  notes.forEach((n, k) => {
    const when = at + k * sixteenth;
    const held = notes.length > 1 ? sixteenth : eighth * (next && !next.length ? 2 : 1); // into a rest: hold it
    tone(ac, out, t.lead, n, when, held * 0.95, t.leadGain, { vibrato: t.vibrato, attack: t.lead === 'brass' ? 0.03 : 0.005 });
    if (round) tone(ac, out, 'triangle', n - 12, when, held * 0.9, 0.06);
  });

  // drums
  if (t.drums === 'tick') {
    if (i === 0) kick(ac, out, at, 0.12);
    hiss(ac, out, at, 0.03, i % 2 ? 0.01 : 0.02, 8000);
  } else if (t.drums === 'bounce') {
    if (i === 0 || i === 4) kick(ac, out, at, 0.16);
    if (i === 2 || i === 6) hiss(ac, out, at, 0.08, 0.03, 3000);
    if (i % 2) hiss(ac, out, at, 0.03, 0.015, 8000);
  } else if (t.drums === 'march') {
    if (i === 0 || i === 4) kick(ac, out, at, 0.22, 55); // timpani
    if (i === 2 || i === 6) snare(ac, out, at, 0.07);
    if (bar % 4 === 3 && i >= 6) for (let k = 0; k < 4; k++) snare(ac, out, at + k * sixteenth / 2, 0.025 + k * 0.01); // roll into the next phrase
    else if (i % 2) snare(ac, out, at + sixteenth, 0.018);
  } else if (t.drums === 'battle') {
    if (i % 4 === 0 || i === 7) kick(ac, out, at, 0.18);
    if (i === 2 || i === 6) snare(ac, out, at, 0.06);
    hiss(ac, out, at, 0.03, 0.014, 8000);
    hiss(ac, out, at + sixteenth, 0.02, 0.008, 9000);
  }
  return eighth * (1 + (i % 2 ? -t.swing : t.swing));
}

const LEVEL = 0.8;
let on = false, wanted = 'room';
let playing = null; // { name, bus, step, nextAt }

const fadeOut = () => {
  if (!playing) return;
  const { bus } = playing;
  playing = null;
  bus.gain.cancelScheduledValues(ctx.currentTime);
  bus.gain.setTargetAtTime(0, ctx.currentTime, 0.18);
  setTimeout(() => bus.disconnect(), 1500);
};

// Runs a few times a second and queues the notes of the next moment
function tick() {
  if (!on || !ctx || ctx.state !== 'running') return;
  if (playing && playing.name !== wanted) fadeOut();
  if (!playing) {
    const bus = ctx.createGain(), soft = ctx.createBiquadFilter();
    soft.type = 'lowpass';
    soft.frequency.value = 5500; // takes the edge off the square waves
    bus.gain.setValueAtTime(0, ctx.currentTime);
    bus.gain.linearRampToValueAtTime(LEVEL, ctx.currentTime + 1.2);
    bus.connect(soft).connect(ctx.destination);
    playing = { name: wanted, bus, step: 0, nextAt: ctx.currentTime + 0.1 };
  }
  if (playing.nextAt < ctx.currentTime) playing.nextAt = ctx.currentTime + 0.05; // the tab was busy
  while (playing.nextAt < ctx.currentTime + 0.4) {
    playing.nextAt += playStep(ctx, playing.bus, playing.name, playing.step++, playing.nextAt);
  }
}

export const setMusicTrack = (name) => { wanted = name; };
export const setMusicOn = (next) => { on = next; if (!next) fadeOut(); };

// Sound is on until the visitor turns it off, and then stays off in this browser
const KEY = 'raghav_rpg_sound';
export const readSound = () => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } };
export const writeSound = (next) => { try { localStorage.setItem(KEY, next ? 'on' : 'off'); } catch { /* storage blocked */ } };

// Browsers only allow sound after a click, tap or key press. These listeners are
// added when the file loads, so they run before the boot screen swallows the key.
// `isTrusted`: the on-screen buttons send made-up key events, which don't count.
if (typeof window !== 'undefined') {
  const wake = (e) => { if (e.isTrusted && on && ctx?.state !== 'running') getAudioCtx(); };
  for (const type of ['pointerdown', 'pointerup', 'keydown']) window.addEventListener(type, wake, true);
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend().catch(() => {});
    else if (on) ctx.resume().catch(() => {});
  });
  const timer = setInterval(tick, 120);
  import.meta.hot?.dispose(() => { clearInterval(timer); ctx?.close(); });
}
