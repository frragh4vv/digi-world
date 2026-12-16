import * as THREE from 'three';
import { drawn, makeKit } from './kit';

// B-Town as low-poly 3D, on the same grid as mapConfig.js (town).
// The rooftop terrace is really raised: heightAt() lifts whoever walks up there.

const DECK = 1.6;                         // terrace floor height
const STAIRS = { x: [11, 12], z: [4, 6] };

function heightAt(col, row) {
  if (col > 6.4 && col < 7.7 && row > 10.4 && row < 10.85) return 0.42; // up on the park bench
  if (col < 8 || col > 12 || row >= STAIRS.z[1]) return 0;
  if (row < STAIRS.z[0]) return DECK;
  return col >= STAIRS.x[0] ? DECK * (STAIRS.z[1] - row) / (STAIRS.z[1] - STAIRS.z[0]) : 0;
}

// Deterministic scatter, so the grass looks the same on every visit
const noise = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };

const grass = (ctx, w, h) => {
  ctx.fillStyle = '#6f9a34'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = i % 3 ? '#7dab3c' : '#5f872c';
    ctx.fillRect(Math.floor(noise(i) * w), Math.floor(noise(i + 200) * h), 2, 1);
  }
  ctx.fillStyle = '#f4f0d0';
  for (let i = 0; i < 3; i++) ctx.fillRect(Math.floor(noise(i + 50) * w), Math.floor(noise(i + 70) * h), 2, 2);
};
const paving = (ctx, w, h) => {
  ctx.fillStyle = '#d9a763'; ctx.fillRect(0, 0, w, h);
  for (let r = 0; r < 4; r++) {
    ctx.fillStyle = '#c08e4f'; ctx.fillRect(0, r * 12, w, 1);
    for (let c = 0; c < 3; c++) ctx.fillRect((c * 18 + r * 9) % w, r * 12, 1, 12);
  }
};
const bricks = (ctx, w, h) => {
  ctx.fillStyle = '#b4583a'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#7f3625';
  for (let r = 0; r < 4; r++) {
    ctx.fillRect(0, r * 6, w, 1);
    for (let c = 0; c < 4; c++) ctx.fillRect((c * 12 + (r % 2) * 6) % w, r * 6, 1, 6);
  }
};
const pitch = (ctx, w, h) => {
  for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#6fa52f' : '#65992a'; ctx.fillRect(i * w / 8, 0, w / 8, h); }
  ctx.strokeStyle = '#f2f5dc'; ctx.lineWidth = 2;
  ctx.strokeRect(5, 5, w - 10, h - 10);
  ctx.beginPath(); ctx.moveTo(w / 2, 5); ctx.lineTo(w / 2, h - 5); ctx.stroke();
  ctx.beginPath(); ctx.arc(w / 2, h / 2, 14, 0, Math.PI * 2); ctx.stroke();
  for (const x of [5, w - 31]) ctx.strokeRect(x, h / 2 - 20, 26, 40);
};

export function buildTown(art) {
  const town = new THREE.Group();
  const { flat, crop, add, box, cyl, ball, decal, picture, group, lamp, setLamps } = makeKit(town, art);
  const texture = (map) => new THREE.MeshLambertMaterial({ map });

  // ── Ground ──
  decal(34, 30, texture(drawn(48, 48, grass, 12, 10)), 10, 8, 0);
  decal(12, 1.75, texture(drawn(54, 48, paving, 6, 0.9)), 6.2, 7.3, 0.02);
  decal(8, 1.6, texture(drawn(54, 48, paving, 4, 0.8)), 16, 8.2, 0.02);
  decal(1.5, 10, texture(drawn(54, 48, paving, 0.75, 5)), 12, 11, 0.025);
  decal(1.1, 0.7, texture(drawn(54, 48, paving, 0.5, 0.35)), 3.75, 6.15, 0.025);
  decal(0.95, 0.6, texture(drawn(54, 48, paving, 0.5, 0.3)), 11.5, 6.2, 0.025);

  // ── Trees, bushes and the brick wall around it all ──
  const tree = (x, z, s = 1, seed = x * 7 + z) => {
    cyl(0.16 * s, 0.24 * s, 1.1 * s, 0x6b4226, x, 0, z, town, 6);
    const greens = [0x3f7a35, 0x4c8c3c, 0x376b30];
    for (let i = 0; i < 4; i++) {
      ball((0.62 + noise(seed + i) * 0.28) * s, greens[i % 3],
        x + (noise(seed + i * 3) - 0.5) * 0.9 * s, (1.35 + i * 0.28) * s, z + (noise(seed + i * 5) - 0.5) * 0.7 * s);
    }
  };
  const bush = (x, z, s = 0.45) => {
    ball(s, 0x4c8c3c, x, s * 0.55, z);
    ball(s * 0.75, 0x5c9f45, x + s * 0.6, s * 0.45, z + 0.12);
    ball(s * 0.7, 0x3f7a35, x - s * 0.6, s * 0.4, z + 0.05);
  };
  const wall = (w, d, x, z, h = 0.7) => {
    const t = texture(drawn(48, 24, bricks, Math.max(1, w / 2), h));
    box(w, h, d, 0xa04a32, x, 0, z, { front: t });
    box(w + 0.08, 0.1, d + 0.08, 0xd98452, x, h, z, { outline: false });
  };
  wall(18.8, 0.3, 10, 1.1, 0.9);
  wall(0.3, 12.6, 0.65, 7.4); wall(0.3, 12.6, 19.35, 7.4);
  wall(10.3, 0.3, 5.9, 13.85); wall(6.3, 0.3, 16.1, 13.85);
  for (const x of [11.05, 12.95]) wall(0.45, 0.45, x, 13.85, 1);
  for (const [x, z, s] of [[-0.5, 1.6, 1.2], [-0.7, 4.2, 1.1], [-0.4, 8.6, 1.2], [-0.8, 11.6, 1.1], [6.6, 1.75, 1.15], [8.2, 0, 1], [13, 0, 1.2], [15.2, 0.1, 1.1],
    [17.4, 0, 1.2], [20.4, 1.4, 1.2], [20.6, 5, 1.1], [20.5, 8.4, 1.2], [20.7, 12, 1.2], [2, 0, 1.1], [4.4, 0, 1.1], [10.6, 0, 1]]) tree(x, z, s);
  for (let x = 0; x < 21; x += 1.15) if (x < 10.8 || x > 13) bush(x, 14.7, 0.6);
  for (const [x, z, s] of [[1.4, 8.45, 0.45], [9.6, 12.6, 0.55], [10.4, 12.85, 0.5], [13.2, 13.1, 0.42], [18.4, 13, 0.45], [19, 8.9, 0.35], [1.2, 3, 0.4], [1.2, 4.4, 0.4], [1.2, 5.5, 0.35]]) bush(x, z, s);

  // ── Raghav's house ──
  const houseW = 4.3, houseH = 3, houseX = 3.75, houseZ = 4.2, houseD = 3.1;
  box(houseW, houseH, houseD, 0xd6ab7c, houseX, 0, houseZ, { front: crop(96, 72, 200, 145) });
  {
    const gable = new THREE.Shape([new THREE.Vector2(-houseW / 2, 0), new THREE.Vector2(houseW / 2, 0), new THREE.Vector2(0, 1.5)]);
    add(new THREE.Mesh(new THREE.ExtrudeGeometry(gable, { depth: houseD, bevelEnabled: false }), flat(0xd6ab7c)), houseX, houseH, houseZ - houseD / 2);
    const slope = Math.hypot(houseW / 2, 1.5), tilt = Math.atan2(1.5, houseW / 2);
    for (const side of [-1, 1]) {
      const roof = box(slope + 0.35, 0.16, houseD + 0.5, 0x8c3f28, houseX + side * (houseW / 4 + 0.08), houseH + 0.7, houseZ + 0.1);
      roof.rotation.z = -side * tilt;
    }
    picture(0.52, 0.52, crop(181, 30, 27, 25), houseX, houseH + 0.6, houseZ + houseD / 2 + 0.02);
  }
  box(1, 0.12, 0.35, 0xb9a58c, houseX, 0, 5.9);
  const pot = (x, y, z) => {
    cyl(0.17, 0.12, 0.25, 0xb5532f, x, y, z, town, 8);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const leaf = add(new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.5, 4), flat(i % 2 ? 0x3f8a3c : 0x5aa84a)), x + Math.cos(a) * 0.11, y + 0.45, z + Math.sin(a) * 0.11);
      leaf.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
    }
  };
  pot(4.75, 0, 5.95);

  // ── Motorcycle ──
  {
    const g = group(6.55, 4.9, -0.35);
    for (const z of [-0.5, 0.55]) {
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.085, 6, 14), flat(0x1d1d22));
      wheel.rotation.y = Math.PI / 2;
      add(wheel, 0, 0.34, z, g);
    }
    box(0.24, 0.3, 0.65, 0xc62828, 0, 0.5, 0.05, { parent: g });
    box(0.26, 0.12, 0.6, 0x232329, 0, 0.72, -0.35, { parent: g });
    box(0.2, 0.2, 0.5, 0x6a6d75, 0, 0.28, 0, { parent: g, outline: false });
    box(0.75, 0.06, 0.06, 0x2c2c33, 0, 0.98, 0.4, { parent: g, outline: false });
    box(0.24, 0.24, 0.14, 0xc62828, 0, 0.72, 0.56, { parent: g });
    ball(0.1, 0xfff3c4, 0, 0.84, 0.66, g);
  }

  // ── Street lamps ──
  const bulb = new THREE.MeshBasicMaterial({ color: 0xfff0b0 });
  for (const [x, z] of [[7.85, 6.05], [12.95, 9.15]]) {
    cyl(0.06, 0.09, 1.9, 0x2c2a30, x, 0, z, town, 6);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.32, 0.26), bulb);
    glass.position.set(x, 2.05, z);
    town.add(glass);
    add(new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.2, 4), flat(0x2c2a30)), x, 2.32, z);
    lamp(0xffd58a, x, 1.9, z + 0.3, 18, 7);
  }

  // ── Rooftop terrace ──
  box(2.95, DECK, 2.1, 0xcaa27a, 9.55, 0, 4.9, { front: crop(422, 168, 152, 61) });
  box(4, DECK, 2.6, 0xcaa27a, 10.1, 0, 2.6);
  decal(3.9, 2.5, flat(0xc9a98c), 10.1, 2.6, DECK + 0.01);
  for (let i = 0; i < 8; i++) {
    const z = STAIRS.z[1] - (i + 0.5) * 0.25;
    box(1, heightAt(11.5, z) - 0.02, 0.25, i % 2 ? 0xb08a68 : 0xbd9874, 11.55, 0, z, { outline: false });
  }
  box(0.12, DECK + 0.35, 2.1, 0xb58f6c, 12.12, 0, 4.95);
  const rail = (w, d, x, z) => {
    box(w, 0.07, d, 0xe0bd92, x, DECK + 0.42, z, { outline: false });
    const n = Math.max(1, Math.round(Math.max(w, d) / 0.28));
    for (let i = 0; i <= n; i++) {
      box(0.06, 0.42, 0.06, 0xd0a87c, x + (w > d ? (i / n - 0.5) * (w - 0.08) : 0), DECK, z + (d > w ? (i / n - 0.5) * (d - 0.08) : 0), { outline: false });
    }
  };
  decal(2.9, 2, flat(0xb58f6c), 9.55, 4.9, DECK + 0.01);
  rail(2.9, 0.08, 9.55, 4.02);
  rail(0.08, 2.6, 8.15, 2.6); rail(0.08, 2.6, 12.05, 2.6);
  const bench = (x, y, z) => {
    box(1.25, 0.08, 0.42, 0xa8602f, x, y + 0.36, z);
    box(1.25, 0.34, 0.08, 0xa8602f, x, y + 0.5, z - 0.2);
    for (const s of [-0.5, 0.5]) box(0.08, 0.36, 0.36, 0x4a2a1a, x + s, y, z, { outline: false });
  };
  bench(9.95, DECK, 1.75);
  pot(8.6, DECK, 1.8); pot(11.7, DECK, 1.8); pot(8.55, DECK, 3.6);
  const string = (x0, x1, y, z, sag, count) => {
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.13, 0.1), bulb);
      b.position.set(x0 + (x1 - x0) * t, y - Math.sin(t * Math.PI) * sag, z);
      town.add(b);
    }
  };
  for (const x of [8.4, 11.8]) cyl(0.045, 0.045, 1.9, 0x6b3f26, x, DECK, 1.5, town, 5);
  string(8.4, 11.8, DECK + 1.85, 1.5, 0.4, 9);
  lamp(0xffd58a, 10, DECK + 1.4, 2.2, 14, 5);

  // ── Football pitch, with a gate at col 17 ──
  decal(6.1, 4.3, texture(drawn(192, 136, pitch)), 15.85, 4.2, 0.03);
  const net = new THREE.MeshLambertMaterial({
    map: drawn(8, 8, (ctx) => { ctx.fillStyle = '#c9d0cf'; ctx.fillRect(0, 0, 8, 1); ctx.fillRect(0, 0, 1, 8); }, 14, 3),
    transparent: true, alphaTest: 0.5, side: THREE.DoubleSide,
  });
  net.map.minFilter = THREE.NearestFilter;
  const fence = (x0, x1, z, h) => {
    const w = x1 - x0;
    picture(w, h, net, (x0 + x1) / 2, h / 2, z);
    box(w, 0.07, 0.07, 0x5b5f66, (x0 + x1) / 2, h, z, { outline: false });
    const n = Math.max(1, Math.round(w / 1.5));
    for (let i = 0; i <= n; i++) cyl(0.05, 0.05, h + 0.1, 0x70747c, x0 + (w * i) / n, 0, z, town, 5);
  };
  fence(12.75, 18.95, 1.85, 1.1);
  fence(12.75, 16.95, 6.5, 0.6);
  fence(18.05, 18.95, 6.5, 0.6);
  for (const [x, turn] of [[13.0, 1], [18.7, -1]]) {
    for (const z of [3.45, 4.95]) cyl(0.05, 0.05, 1, 0xffffff, x, 0, z, town, 5);
    box(0.09, 0.09, 1.6, 0xffffff, x, 1, 4.2, { outline: false });
    const back = picture(1.5, 1.1, net, x - turn * 0.3, 0.5, 4.2);
    back.rotation.y = Math.PI / 2;
  }
  ball(0.15, 0xffffff, 15.9, 0.16, 4.2);

  // ── The signpost where the road leaves for the beach ──
  cyl(0.05, 0.05, 1.3, 0x7a4a2c, 18.45, 0, 6.85, town, 6);
  box(1.5, 0.5, 0.07, 0xd6a86a, 18.4, 0.85, 6.92, { front: crop(884, 236, 74, 24) });
  const flags = [new THREE.MeshBasicMaterial({ color: 0xb3263c, side: THREE.DoubleSide }), new THREE.MeshBasicMaterial({ color: 0x2f3d7a, side: THREE.DoubleSide })];
  const flagShape = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-0.14, 0), new THREE.Vector2(0.14, 0), new THREE.Vector2(0, -0.3)]));
  for (const z of [1.8]) {
    for (const x of [12.75, 15.85, 18.95]) cyl(0.06, 0.06, 2.3, 0x6b3f26, x, 0, z, town, 5);
    for (let i = 0; i < 18; i++) {
      const t = (i % 9 + 0.5) / 9;
      const f = new THREE.Mesh(flagShape, flags[i % 2]);
      f.position.set((i < 9 ? 12.75 : 15.85) + t * 3.1, 2.2 - Math.sin(t * Math.PI) * 0.4, z + 0.05);
      town.add(f);
    }
  }
  bench(14.4, 0, 6.85);

  // ── Quest board and post box ──
  box(1.4, 0.95, 0.1, 0x8f5730, 6.2, 0.45, 8.55, { front: crop(285, 288, 70, 45) });
  box(1.6, 0.14, 0.35, 0x7a4523, 6.2, 1.4, 8.55);
  for (const x of [5.6, 6.8]) box(0.1, 0.5, 0.1, 0x5a3320, x, 0, 8.55, { outline: false });
  cyl(0.27, 0.3, 0.15, 0x25222a, 7.6, 0, 8.6, town, 12);
  cyl(0.25, 0.25, 0.8, 0xc62828, 7.6, 0.15, 8.6, town, 12);
  ball(0.29, 0xd63a33, 7.6, 0.96, 8.6, town, 0.6);
  box(0.26, 0.05, 0.04, 0x1a1a1f, 7.6, 0.75, 8.85, { outline: false });

  // ── The tapri (chai stall) ──
  box(1.9, 0.75, 0.75, 0x9a5c30, 10, 0, 8.9, { front: crop(467, 346, 93, 18) });
  for (const x of [9.1, 10.9]) for (const z of [8.45, 9.2]) box(0.07, 1.45, 0.07, 0x5a3320, x, 0, z, { outline: false });
  for (let i = 0; i < 8; i++) {
    const stripe = box(0.25, 0.07, 1.15, i % 2 ? 0x8a6a52 : 0xeadcc0, 9.12 + i * 0.25, 1.5, 8.85, { outline: false });
    stripe.rotation.x = 0.3;
  }
  for (const [x, c] of [[9.5, 0xd9a233], [9.95, 0xc98f2a]]) { ball(0.16, c, x, 0.9, 8.95, town, 0.85); cyl(0.04, 0.04, 0.1, 0x6b4a1c, x, 1.0, 8.95, town, 6); }
  for (const x of [10.4, 10.55, 10.7]) cyl(0.05, 0.04, 0.14, 0xcfe4e8, x, 0.75, 9, town, 6);
  for (const [x, z, c] of [[9.25, 9.95, 0xd14a5a], [9.75, 10.3, 0x4fa65a], [10.3, 10.4, 0x8a4fb0], [10.8, 9.95, 0x3f7fc4]]) {
    box(0.34, 0.07, 0.34, c, x, 0.36, z);
    for (const sx of [-0.12, 0.12]) for (const sz of [-0.12, 0.12]) box(0.05, 0.36, 0.05, c, x + sx, 0, z + sz, { outline: false });
  }
  lamp(0xffc46b, 10, 1.3, 9.7, 12, 5);

  // ── Grave of the old Instagram account: stone with a camera, note, flowers ──
  box(0.8, 0.1, 0.75, 0x7a4e2d, 10.5, 0, 11.85);
  box(0.74, 0.8, 0.16, 0x9a9ba8, 10.5, 0, 11.45, { front: texture(drawn(37, 40, (ctx) => {
    const fill = (c, ...r) => { ctx.fillStyle = c; ctx.fillRect(...r); };
    fill('#9a9ba8', 0, 0, 37, 40);
    fill('#d62f7f', 10, 3, 17, 16); fill('#f5a03c', 10, 14, 6, 5);
    fill('#fff', 14, 7, 9, 8); fill('#d62f7f', 15, 8, 7, 6); fill('#fff', 17, 10, 3, 2); fill('#fff', 24, 4, 2, 2);
    fill('#fff6d8', 6, 22, 25, 14); fill('#e63946', 17, 20, 3, 3);
    fill('#6b5a3a', 9, 26, 19, 2); fill('#6b5a3a', 9, 30, 13, 2);
  })) });
  box(0.54, 0.1, 0.16, 0x9a9ba8, 10.5, 0.8, 11.45);
  for (const [x, c] of [[10.2, 0xffd166], [10.8, 0xff8fb3]]) {
    cyl(0.02, 0.02, 0.22, 0x3f7a35, x, 0.1, 12.05, town, 5);
    ball(0.07, c, x, 0.35, 12.05, town);
  }

  // ── Calisthenics park: boulder, bars, bench ──
  decal(7.1, 3.7, flat(0x3d3a42), 4.9, 11.5, 0.03);
  box(1.7, 2.1, 1.6, 0xa89378, 2.55, 0, 10.7, { front: crop(88, 342, 85, 104) });
  box(1.55, 0.16, 0.9, 0x3f5f9a, 2.55, 0.03, 12.35);
  for (const x of [4.15, 5.3]) cyl(0.05, 0.05, 1.7, 0x8f5730, x, 0, 9.5, town, 6);
  box(1.2, 0.07, 0.07, 0xb9bdc4, 4.72, 1.62, 9.5, { outline: false });
  box(1.15, 0.1, 0.35, 0xa8602f, 7.05, 0.35, 10.6);
  for (const x of [6.6, 7.5]) box(0.08, 0.35, 0.28, 0x4a2a1a, x, 0, 10.6, { outline: false });
  for (const z of [11.5, 12.1]) {
    box(1.4, 0.07, 0.07, 0xc5c8ce, 7.05, 0.85, z, { outline: false });
    for (const x of [6.4, 7.7]) cyl(0.04, 0.04, 0.85, 0x8f5730, x, 0, z, town, 5);
  }

  // ── Camp: log, fire, tent ──
  {
    const log = cyl(0.25, 0.25, 1.7, 0x8f5730, 14.5, 0, 10.8, town, 9);
    log.rotation.set(Math.PI / 2, 0, -1.1);
    log.position.y = 0.27;
  }
  decal(1.9, 1.5, new THREE.MeshLambertMaterial({ color: 0xc89552 }), 15.5, 11.7, 0.03);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    ball(0.14, 0x8f8f96, 15.5 + Math.cos(a) * 0.48, 0.1, 11.65 + Math.sin(a) * 0.4);
  }
  const flames = [[0.28, 0.75, 0xff7a1f], [0.19, 0.55, 0xffb52e], [0.1, 0.35, 0xfff0a0]].map(([r, h, c], i) => {
    const f = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), new THREE.MeshBasicMaterial({ color: c }));
    f.geometry.translate(0, h / 2, 0);
    f.position.set(15.5, 0.05, 11.65 + i * 0.07);
    town.add(f);
    return f;
  });
  const fire = lamp(0xff9a3c, 15.5, 1, 11.9, 22, 7, 5);
  {
    const shape = new THREE.Shape([new THREE.Vector2(-1.1, 0), new THREE.Vector2(1.1, 0), new THREE.Vector2(0, 1.6)]);
    const tent = add(new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 1.7, bevelEnabled: false }), flat(0xb59a68)), 17.2, 0, 9.1);
    tent.rotation.y = 0.12;
    tent.add(new THREE.LineSegments(new THREE.EdgesGeometry(tent.geometry), new THREE.LineBasicMaterial({ color: 0x2a1710 })));
    const door = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-0.38, 0), new THREE.Vector2(0.38, 0), new THREE.Vector2(0, 1.2)])), new THREE.MeshBasicMaterial({ color: 0x2b2118 }));
    door.position.z = 1.72;
    tent.add(door);
  }

  let fireNow = 5;
  return {
    root: town,
    sky: [0x4d7a34, 0x141c33],
    camera: { x: [7.2, 13.6], z: [4.6, 10] },
    heightAt,
    levels: [DECK, DECK * 0.75, DECK * 0.5, DECK * 0.25],
    setNight(night) { setLamps(night); fireNow = night ? 22 : 5; },
    update(now, dt, player, still) {
      if (still) return;
      flames.forEach((f, i) => {
        f.scale.set(1, 1 + Math.sin(now / 90 + i * 2) * 0.18, 1);
        f.rotation.y = now / 300 + i;
      });
      fire.intensity = fireNow * (1 + Math.sin(now / 110) * 0.12);
    },
  };
}
