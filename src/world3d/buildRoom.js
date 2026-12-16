import * as THREE from 'three';
import { drawn, makeKit } from './kit';

// Raghav's room as low-poly 3D, on the same grid as mapConfig.js. Furniture stands on the cells the
// grid marks solid, so collisions match the 2D room. Flat fronts (door, shelf,
// TV…) are cut out of the painted room.webp so both views share the same art.

const BACK = 3.9;      // z of the back wall
const LEFT = 0.7, RIGHT = 19.7, FRONT = 14.6;
const BEANBAGS = [[15.2, 4.6, 0.75], [15.45, 6.3, 0.7], [15.9, 13.8, 0.72], [19, 13.8, 0.7]]; // x, z, size
const WALL_H = 3.1;

const planks = (ctx, w, h) => {
  const tones = ['#bd713f', '#b56a3a', '#c27745', '#b16637'];
  const rows = 4, rh = h / rows;
  for (let r = 0; r < rows; r++) {
    ctx.fillStyle = tones[r]; ctx.fillRect(0, r * rh, w, rh);
    ctx.fillStyle = '#8a4d29'; ctx.fillRect(0, r * rh, w, 1);
    ctx.fillRect((r * 37 + 11) % w, r * rh, 1, rh);
    ctx.fillStyle = 'rgba(255,214,150,0.16)'; ctx.fillRect(0, r * rh + 1, w, 1);
    ctx.fillStyle = 'rgba(90,45,20,0.25)';
    ctx.fillRect((r * 23 + 20) % (w - 14), r * rh + 7, 12, 1);
    ctx.fillRect((r * 41 + 3) % (w - 9), r * rh + 11, 8, 1);
  }
};

const rugArt = (base, line, accent) => (ctx, w, h) => {
  ctx.fillStyle = line; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = base; ctx.fillRect(2, 2, w - 4, h - 4);
  ctx.strokeStyle = line; ctx.strokeRect(5.5, 5.5, w - 11, h - 11);
  for (const [s, c] of [[0.36, accent], [0.26, base], [0.17, line], [0.08, accent]]) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(w / 2, h / 2 - h * s); ctx.lineTo(w / 2 + w * s, h / 2);
    ctx.lineTo(w / 2, h / 2 + h * s); ctx.lineTo(w / 2 - w * s, h / 2);
    ctx.fill();
  }
};

export function buildRoom(art) {
  const room = new THREE.Group();

  const { flat, crop, add, box, cyl, ball, decal, picture, group, lamp, setLamps } = makeKit(room, art);
  const legs = (w, d, h, color, x, z, parent) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      box(0.1, h, 0.1, color, x + sx * (w / 2 - 0.08), 0, z + sz * (d / 2 - 0.08), { parent, outline: false });
    }
  };
  const tripod = (g, h) => {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      const leg = cyl(0.035, 0.035, h, 0x26262e, Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2, g, 5);
      leg.rotation.set(Math.sin(a) * -0.28, 0, Math.cos(a) * 0.28);
    }
  };
  const camera = (g, x, y, z) => {
    box(0.5, 0.32, 0.26, 0x2b2b33, x, y, z, { parent: g });
    box(0.2, 0.1, 0.2, 0x3c3c46, x, y + 0.32, z, { parent: g, outline: false });
    const lens = cyl(0.12, 0.12, 0.22, 0x15151a, x, y + 0.05, z + 0.2, g);
    lens.rotation.x = Math.PI / 2;
  };
  const beanbag = (color, x, z, r = 0.85) => {
    ball(r, color, x, r * 0.42, z, room, 0.62);
    ball(r * 0.62, color, x, r * 0.8, z - r * 0.22, room, 0.75);
  };

  // ── Shell ──
  const w = RIGHT - LEFT, d = FRONT - BACK, cx = (LEFT + RIGHT) / 2, cz = (BACK + FRONT) / 2;
  decal(w, d, new THREE.MeshLambertMaterial({ map: drawn(64, 64, planks, w / 4, d / 2.6) }), cx, cz, 0);
  box(w + 0.6, WALL_H, 0.3, 0xe9cf9c, cx, 0, BACK - 0.15);
  box(0.3, WALL_H, d, 0xdcbb84, LEFT - 0.15, 0, cz);
  box(0.3, WALL_H, d, 0xd3b27c, RIGHT + 0.15, 0, cz);
  box(w + 0.6, 0.18, 0.3, 0x4a2a1a, cx, 0, FRONT + 0.15);
  box(w, 0.22, 0.06, 0x8a4f2b, cx, 0, BACK + 0.03, { outline: false });
  box(0.06, 0.22, d, 0x8a4f2b, LEFT + 0.03, 0, cz, { outline: false });
  box(0.06, 0.22, d, 0x8a4f2b, RIGHT - 0.03, 0, cz, { outline: false });

  // Partition between the photo corner and the pool table
  box(0.35, 1.5, FRONT - 9.4, 0x6b3f26, 6.95, 0, (9.4 + FRONT) / 2);

  // ── Back wall ──
  box(1.8, 2.75, 0.12, 0x7a4523, 7.6, 0, BACK + 0.06, { front: crop(344, 26, 90, 118) });
  decal(1.6, 0.8, crop(347, 147, 83, 36), 7.6, 4.5);
  // Wall of failure and football poster, top right
  [[746, 14.95], [798, 15.9], [850, 16.85]].forEach(([px, x]) => {
    box(0.8, 0.82, 0.07, 0x5a3320, x, 2.05, BACK + 0.05, { front: crop(px, 28, 44, 45) });
    box(0.5, 0.13, 0.05, 0xd9a441, x, 1.82, BACK + 0.04, { outline: false });
  });
  box(1.25, 1.5, 0.06, 0x23232b, 18.35, 1.45, BACK + 0.04, { front: crop(909, 23, 62, 73) });
  // Fairy lights
  const bulb = new THREE.MeshBasicMaterial({ color: 0xffe9a0 });
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.09), bulb);
    m.position.set(2.5 + t * 4, 2.85 - Math.abs(Math.sin(t * Math.PI * 4)) * 0.28, BACK + 0.08);
    room.add(m);
  }

  // ── Left wall: window and framed landscapes ──
  const glass = new THREE.MeshBasicMaterial({ color: 0xfff0b8 });
  box(0.08, 1.7, 2.1, 0x9a5c30, LEFT + 0.04, 0.95, 6.2);
  for (const z of [5.72, 6.68]) for (const y of [1.4, 2.2]) {
    const pane = picture(0.82, 0.68, glass, LEFT + 0.09, y, z);
    pane.rotation.y = Math.PI / 2;
  }
  for (const [z, y] of [[8.5, 1.7], [9.6, 1.9], [10.7, 1.6]]) {
    box(0.07, 0.8, 0.7, 0x4a2a1a, LEFT + 0.04, y, z);
    box(0.02, 0.6, 0.5, 0x5f9a5a, LEFT + 0.09, y + 0.1, z, { outline: false });
    box(0.02, 0.2, 0.5, 0xbfe0ea, LEFT + 0.1, y + 0.5, z, { outline: false });
  }

  // ── Music corner ──
  box(2.75, 1.25, 0.07, 0x8a4f2b, 4.4, 1.6, BACK + 0.04, { front: crop(163, 29, 136, 62) }); // map
  box(2.6, 0.85, 0.85, 0x8f5730, 3.95, 0, 4.4, { front: crop(136, 151, 131, 35) });
  for (const x of [3.0, 4.9]) box(0.52, 0.8, 0.45, 0x2c2c34, x, 0.85, 4.3, { front: crop(x < 4 ? 138 : 236, 89, 30, 45) });
  box(1.1, 0.16, 0.65, 0xb9b2a6, 3.95, 0.85, 4.4);
  cyl(0.28, 0.28, 0.05, 0x1b1b20, 3.88, 1.01, 4.4, room, 16);
  cyl(0.08, 0.08, 0.02, 0xc0392b, 3.88, 1.06, 4.4, room, 8);
  box(1.05, 0.95, 0.8, 0x8a5029, 5.95, 0, 4.4, { front: crop(275, 137, 56, 49) });
  {
    const g = group(3.35, 6.2);
    const body = new THREE.Group();
    body.position.y = 0.2; body.rotation.x = -0.15;
    g.add(body);
    for (const [r, y] of [[0.4, 0.38], [0.3, 0.85]]) {
      const c = cyl(r, r, 0.17, 0xd48a3f, 0, y, 0, body, 14);
      c.rotation.x = Math.PI / 2; c.position.y = y;
    }
    const hole = cyl(0.11, 0.11, 0.18, 0x3a1d0e, 0, 0, 0.02, body, 10);
    hole.rotation.x = Math.PI / 2; hole.position.y = 0.72;
    box(0.1, 1.05, 0.08, 0x5a3019, 0, 1.0, 0.05, { parent: body, outline: false });
    box(0.17, 0.25, 0.08, 0x3a1d0e, 0, 2.0, 0.05, { parent: body, outline: false });
    box(0.75, 0.1, 0.5, 0x2a2a30, 0, 0, 0, { parent: g });
  }

  // ── Kitchen and bookshelf ──
  box(0.98, 1.1, 0.95, 0x9b9790, 9.5, 0, 4.4, { front: crop(462, 150, 49, 36) });
  for (const [x, z] of [[9.28, 4.2], [9.72, 4.2], [9.28, 4.6], [9.72, 4.6]]) cyl(0.15, 0.15, 0.03, 0x33302e, x, 1.1, z);
  box(1.36, 1.1, 0.95, 0xa0622f, 10.68, 0, 4.4, { front: crop(513, 148, 67, 37) });
  box(1.4, 0.08, 1, 0xd9d5cc, 10.68, 1.1, 4.4);
  box(0.85, 0.03, 0.5, 0x8b9299, 10.68, 1.18, 4.45, { outline: false });
  cyl(0.04, 0.04, 0.4, 0xc8ccd0, 10.68, 1.18, 4.1);
  box(0.98, 2.1, 0.95, 0xe6e4df, 11.86, 0, 4.4, { front: crop(583, 100, 48, 84) });
  box(1.8, 2.5, 0.7, 0x7a4523, 13.4, 0, 4.27, { front: crop(642, 77, 90, 101) });

  // ── Lounge ──
  decal(3.3, 2.5, new THREE.MeshLambertMaterial({ map: drawn(64, 48, rugArt('#c4643f', '#7c2f25', '#e5b571')) }), 16.5, 5.45);
  beanbag(0x7b5138, ...BEANBAGS[0]);
  beanbag(0xd9a233, ...BEANBAGS[1]);
  box(1.2, 0.55, 2.5, 0xc0694a, 18.95, 0, 5.2);
  box(0.4, 1.25, 2.5, 0xb05a3e, 19.4, 0, 5.2);
  for (const z of [4.05, 6.35]) box(1.25, 0.85, 0.3, 0xb05a3e, 18.95, 0, z);
  for (const z of [4.6, 5.8]) { const c = box(0.2, 0.5, 0.5, 0xb59a52, 19.05, 0.55, z); c.rotation.z = -0.25; }
  // Cards on the console table: the deck and three fanned out next to it
  {
    const card = (draw) => new THREE.MeshLambertMaterial({ map: drawn(30, 42, (ctx) => {
      ctx.fillStyle = '#fffdf5'; ctx.fillRect(0, 0, 30, 42);
      draw(ctx);
      ctx.strokeStyle = '#2a1710'; ctx.lineWidth = 2; ctx.strokeRect(1, 1, 28, 40);
    }) });
    const back = card((ctx) => {
      ctx.fillStyle = '#b3263c'; ctx.fillRect(4, 4, 22, 34);
      ctx.fillStyle = '#f5c9b0';
      for (let y = 6; y < 36; y += 4) for (let x = 6 + (y % 8 ? 2 : 0); x < 25; x += 4) ctx.fillRect(x, y, 2, 2);
    });
    const face = (rank, suit, color) => card((ctx) => {
      ctx.fillStyle = color; ctx.textAlign = 'center';
      ctx.font = 'bold 15px Arial'; ctx.fillText(rank, 9, 16);
      ctx.font = '24px Arial'; ctx.fillText(suit, 16, 36);
    });
    box(0.3, 0.13, 0.42, 0xf3ead2, 17.55, 0.7, 13.65, { top: back }).rotation.y = 0.12;
    [['A', '♠', '#17171c'], ['K', '♥', '#c8202f'], ['7', '♦', '#c8202f']].forEach(([rank, suit, color], i) => {
      const c = box(0.3, 0.015, 0.42, 0xfffdf5, 17.85 + i * 0.14, 0.77 + i * 0.02, 13.78 + Math.abs(i - 1) * 0.03, { top: face(rank, suit, color) });
      c.rotation.set(0.35, (1 - i) * 0.3, 0);
    });
  }

  // ── Command deck (kept low: the player has to stay visible at the kitchen behind it) ──
  decal(4.2, 3.4, new THREE.MeshLambertMaterial({ map: drawn(64, 48, rugArt('#b98a5c', '#8a5c38', '#c79c6c')) }), 10.5, 8.1);
  box(3.3, 0.12, 1.4, 0xa8622f, 10.5, 0.66, 7.5);
  box(0.75, 0.66, 1.2, 0x8d4e25, 9.3, 0, 7.5, { front: crop(452, 298, 22, 36) });
  box(0.9, 0.66, 1.2, 0x8d4e25, 11.65, 0, 7.5, { front: crop(573, 298, 44, 37) });
  const screen = crop(503, 217, 56, 29, true);
  [[9.4, 0.42, 0.06], [10.5, 0, 0], [11.6, -0.42, 0.06]].forEach(([x, rot, dz]) => {
    const m = box(1.04, 0.56, 0.08, 0x1c1c22, x, 0.9, 7.08 + dz);
    m.rotation.y = rot;
    picture(0.96, 0.48, screen, 0, 0, 0.045, m);
    box(0.12, 0.14, 0.12, 0x1c1c22, x, 0.78, 7.03 + dz, { outline: false });
  });
  // Sticky notes
  [[9.05, 0xffe066, 0.1], [9.2, 0xff9ebe, -0.15]].forEach(([x, c, tilt], i) => { box(0.2, 0.02, 0.2, c, x, 0.78, 7.6 + i * 0.26, { outline: false }).rotation.y = tilt; });
  box(1.05, 0.05, 0.34, 0x2a2a32, 10.5, 0.78, 7.75);
  box(0.16, 0.06, 0.22, 0x57c24f, 11.35, 0.78, 7.75, { outline: false });
  const deskChair = (g, color) => {
    cyl(0.4, 0.4, 0.06, 0x1d1d23, 0, 0.04, 0, g, 5);
    cyl(0.06, 0.06, 0.4, 0x1d1d23, 0, 0.08, 0, g, 6);
    box(0.8, 0.16, 0.75, color, 0, 0.48, 0, { parent: g });
    box(0.78, 0.9, 0.16, color, 0, 0.62, 0.36, { parent: g });
  };
  deskChair(group(10.45, 8.75), 0x34343e);

  // ── Pool table ──
  {
    const px = 10.15, pz = 12.3, pw = 3.8, pd = 2.5;
    legs(pw - 0.3, pd - 0.3, 0.5, 0x6b3b1e, px, pz);
    box(pw - 0.15, 0.3, pd - 0.15, 0x703c1e, px, 0.42, pz);
    box(pw, 0.14, pd, 0x96542a, px, 0.7, pz);
    decal(pw - 0.4, pd - 0.4, flat(0x186852), px, pz, 0.85);
    for (const s of [-1, 1]) {
      box(pw, 0.1, 0.2, 0x96542a, px, 0.84, pz + s * (pd / 2 - 0.1), { outline: false });
      box(0.2, 0.1, pd, 0x96542a, px + s * (pw / 2 - 0.1), 0.84, pz, { outline: false });
      for (const x of [-1, 0, 1]) cyl(0.13, 0.13, 0.02, 0x0c080a, px + x * (pw / 2 - 0.2), 0.94, pz + s * (pd / 2 - 0.2), room, 10);
    }
    const colors = [0xf0c030, 0x3a62c8, 0xc83232, 0x141418, 0x6e3ca0, 0xe67828];
    let n = 0;
    for (let i = 0; i < 3; i++) for (let j = 0; j <= i; j++) ball(0.085, colors[n++], px + 0.75 + i * 0.16, 0.93, pz + (j - i / 2) * 0.18);
    ball(0.085, 0xf5f5f0, px - 0.9, 0.93, pz);
    const cue = cyl(0.02, 0.035, 1.9, 0xdeb270, px - 0.5, 0, pz + 0.6, room, 6);
    cue.rotation.z = Math.PI / 2 - 0.02;
    cue.position.y = 0.97;
  }

  // ── Jar of hot takes on its stool ──
  box(0.62, 0.08, 0.5, 0xa8622f, 7.68, 0.5, 10.95);
  legs(0.6, 0.48, 0.5, 0x7a4523, 7.68, 10.95);
  {
    const jar = add(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.42, 12), new THREE.MeshLambertMaterial({ color: 0xcfeaf0, transparent: true, opacity: 0.45 })), 7.68, 0.79, 10.95);
    jar.castShadow = false;
    cyl(0.18, 0.18, 0.07, 0xd02c34, 7.68, 1.0, 10.95, room, 12);
    [[0xffd166, -0.05, 0.6, 0.04], [0xffffff, 0.06, 0.65, -0.03], [0xff9ebe, 0, 0.73, 0.05], [0x96dca0, -0.06, 0.81, -0.03], [0xff8c64, 0.06, 0.87, 0.04]].forEach(([c, x, y, z], i) => {
      box(0.13, 0.06, 0.09, c, 7.68 + x, y, 10.95 + z, { outline: false }).rotation.y = i;
    });
  }

  // ── Trophy ──
  box(0.62, 0.6, 0.5, 0xb4aca0, 14.45, 0, 14.05);
  cyl(0.12, 0.16, 0.08, 0xbe8420, 14.45, 0.6, 14.05);
  cyl(0.04, 0.04, 0.14, 0xf6be3c, 14.45, 0.68, 14.05);
  cyl(0.21, 0.09, 0.32, 0xf6be3c, 14.45, 0.82, 14.05, room, 12);
  for (const s of [-1, 1]) add(new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 6, 12), flat(0xf6be3c)), 14.45 + s * 0.22, 1.02, 14.05);

  // ── Guestbook stand ──
  box(0.6, 0.08, 0.4, 0x6b3b1e, 14.78, 0, 8.45);
  box(0.1, 0.7, 0.1, 0x8a4f2a, 14.78, 0.08, 8.45, { outline: false });
  {
    const top = box(0.85, 0.07, 0.55, 0x8a4f2a, 14.78, 0.78, 8.45);
    const pages = box(0.7, 0.05, 0.42, 0xfff6d8, 0, 0.035, 0, { parent: top });
    box(0.03, 0.01, 0.42, 0xa07850, 0, 0.026, 0, { parent: pages, outline: false });
    top.rotation.x = 0.45;
  }

  // ── Gaming nook. The partition fades out when the player is behind it. ──
  const nook = new THREE.Group();
  room.add(nook);
  box(RIGHT - 15.3, 2.2, 0.25, 0xe3c793, (15.3 + RIGHT) / 2, 0, 6.98, { parent: nook });
  const tv = box(2.1, 1.2, 0.1, 0x17171c, 17.5, 0.85, 7.16, { parent: nook });
  picture(2.0, 1.1, crop(835, 307, 107, 54, true), 0, 0, 0.055, tv);
  // The nook needs its own copies: fading must not touch shared materials
  const nookMats = [];
  nook.traverse(o => {
    if (!o.material) return;
    const copy = m => { const c = m.clone(); c.transparent = true; nookMats.push(c); return c; };
    o.material = Array.isArray(o.material) ? o.material.map(copy) : copy(o.material);
  });
  decal(3.8, 4.4, flat(0x4b2c33), 17.5, 11.4);
  box(1.6, 0.75, 0.7, 0x8f5730, 17.6, 0, 7.75);
  box(0.75, 0.18, 0.45, 0x2b2b33, 17.8, 0.75, 7.75);
  deskChair(group(16.3, 10.3, Math.PI + 0.5), 0x2a2a33);
  beanbag(0xc9703a, ...BEANBAGS[2]);
  beanbag(0x52699a, ...BEANBAGS[3]);
  box(1.5, 0.1, 0.8, 0x8f5730, 17.5, 0.6, 13.75);
  legs(1.5, 0.8, 0.6, 0x6b3f26, 17.5, 13.75);
  box(0.5, 0.14, 0.45, 0xe9e9ee, 17.05, 0.7, 13.75);

  // ── Creator corner ──
  decal(3.4, 2.5, new THREE.MeshLambertMaterial({ map: drawn(64, 48, rugArt('#b9a892', '#8c7a68', '#c9baa5')) }), 3.5, 12.5);
  {
    const g = group(2.1, 10.5);
    tripod(g, 1.5);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.08, 6, 18), new THREE.MeshBasicMaterial({ color: 0xfffbea }));
    ring.position.y = 1.95;
    g.add(ring);
  }
  box(1.9, 0.1, 0.95, 0xd8ccb8, 3.75, 0.75, 8.9);
  legs(1.9, 0.95, 0.75, 0x6f6a63, 3.75, 8.9);
  camera(room, 3.3, 0.85, 8.9);
  camera(room, 4.2, 0.85, 8.85);
  { const g = group(5.45, 11); tripod(g, 1.2); camera(g, 0, 1.2, 0); }
  cyl(0.38, 0.38, 0.12, 0xa8622f, 3.4, 0.75, 12.4, room, 14);
  legs(0.65, 0.65, 0.75, 0x7a4523, 3.4, 12.4);
  box(0.28, 0.05, 0.85, 0xc0492f, 3.45, 0.87, 12.4, { outline: false });
  box(0.28, 0.45, 0.05, 0x3f9a8a, 3.45, 0.44, 12.8, { outline: false });
  cyl(0.58, 0.42, 0.55, 0xa8703a, 1.5, 0, 13.4, room, 12);
  [[0xc0392b, -0.25, 0.1], [0x3f7fc4, 0.22, 0.12], [0x4ca34f, 0, -0.22], [0x8a4fb0, -0.05, 0.28], [0xe0a030, 0.28, -0.18]]
    .forEach(([c, x, z]) => ball(0.23, c, 1.5 + x, 0.62, 13.4 + z));
  ball(0.2, 0xe8963a, 2.25, 0.2, 13.5);
  box(1.2, 0.1, 0.85, 0xcfd2d4, 5.05, 0.7, 13.3);
  legs(1.2, 0.85, 0.7, 0x5d6165, 5.05, 13.3);
  camera(room, 4.85, 0.8, 13.3);
  cyl(0.36, 0.26, 0.5, 0xb5532f, 6.25, 0, 13.2, room, 10);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const leaf = add(new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.85, 4), flat(i % 2 ? 0x3f8a3c : 0x5aa84a)),
      6.25 + Math.cos(a) * 0.24, 0.95, 13.2 + Math.sin(a) * 0.24);
    leaf.rotation.set(Math.sin(a) * 0.65, 0, -Math.cos(a) * 0.65);
  }

  lamp(0x8fb8ff, 10.5, 2, 8, 14);   // monitors
  lamp(0xfff2d0, 2.6, 2.2, 11, 16); // ring light
  lamp(0xa9c8ff, 17.5, 2, 9, 14);   // TV

  let opacity = 1;
  return {
    root: room,
    sky: [0x0b0808, 0x0b0808],
    camera: { x: [7.4, 13], z: [6.4, 10] },
    heightAt(x, z) {
      // Soft furniture can be stood on
      if (x > 10 && x < 10.8 && z > 8 && z < 9) return 0.3; // Raghav on his desk chair
      if (x > 18.3 && z > 3.9 && z < 6.5) return 0.5;
      for (const [bx, bz, r] of BEANBAGS) {
        const d = Math.hypot(x - bx, z - bz) / r;
        if (d < 1) return 0.55 * (1 - d * d);
      }
      return 0;
    },
    setNight(night) {
      setLamps(night);
      glass.color.set(night ? 0x2b3a6b : 0xfff0b8);
    },
    update(now, dt, player) {
      // The nook wall fades out while the player is behind it
      opacity += ((player.row < 7 && player.col > 14.5 ? 0.15 : 1) - opacity) * (1 - Math.exp(-8 * dt));
      for (const m of nookMats) { m.opacity = opacity; m.depthWrite = opacity > 0.95; }
    },
  };
}
