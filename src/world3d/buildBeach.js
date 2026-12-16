import * as THREE from 'three';
import { drawn, makeKit } from './kit';

// The sunset beach as low-poly 3D, on the same grid as mapConfig.js (beach).
// The sky is a painted wall behind the sea, close enough for the tilted camera to see it.

const HORIZON = 2.2; // z of the sky wall

const SKY = ['#8a4379', '#a34b77', '#bd5673', '#d46769', '#e6745e', '#f08a56', '#f69a52', '#fcb15a', '#fcc163', '#ffd47a'];
const sky = (ctx, w, h) => {
  const band = h / SKY.length;
  SKY.forEach((c, i) => {
    ctx.fillStyle = c; ctx.fillRect(0, i * band, w, band + 1);
    if (!i) return; // two dotted rows soften each step
    for (let x = 0; x < w; x += 2) { ctx.fillRect(x, i * band - 1, 1, 1); ctx.fillRect(x + 1, i * band - 3, 1, 1); }
  });
  const base = w * 0.5, px = (x, y, a, b, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), a, b); };
  // Marine Drive on the left, with its string of lights
  for (let x = 0, i = 0; x < base - 30; i++) {
    const bw = 4 + ((i * 7) % 5), bh = 5 + ((i * 11) % 13);
    px(x, h - bh, bw, bh, ['#54305f', '#62386a', '#4a2a5a'][i % 3]);
    for (let y = h - bh + 2; y < h - 2; y += 3) if ((i + y) % 3) px(x + 1 + (y % 2) * 2, y, 1, 1, '#ffce78');
    if (i % 2) px(x, h - 1, 2, 1, '#fff0b4');
    x += bw;
  }
  // Gorai on the right: trees and the golden pagoda
  for (let x = Math.round(base + 48); x < w; x++) { const up = 3 + Math.sin(x / 8) * 1.5 + Math.sin(x / 3); px(x, h - up, 1, up + 1, '#483254'); }
  for (let i = 0; i < 17; i++) { const half = 10 * Math.cos((i / 17) * 1.45) + 0.5; px(base + 66 - half, h - 2 - i, half * 2, 1, '#de963e'); px(base + 66 - half, h - 2 - i, half * 0.6, 1, '#ffd678'); }
  px(base + 66, h - 29, 1, 11, '#ffd678');
  ctx.fillStyle = '#f2977c';
  for (const [x, y, l] of [[0.36, 0.45, 34], [0.6, 0.34, 46], [0.66, 0.6, 20], [0.4, 0.66, 22], [0.2, 0.4, 40], [0.82, 0.5, 40]]) {
    ctx.fillRect(x * w, y * h, l, 2); ctx.fillRect(x * w + 5, y * h - 2, l * 0.6, 2);
  }
};
const water = (ctx, w, h) => {
  ['#d98068', '#a3667f', '#6b6a94', '#4a7c9c', '#4f9aa6', '#6bb8ae'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(0, i * h / 6, w, h / 6 + 1); });
};
const waves = (ctx, w, h) => {
  ctx.fillStyle = 'rgba(255, 236, 190, 0.75)';
  for (let i = 0; i < 26; i++) ctx.fillRect((i * 53) % w, (i * 29) % h, 4 + (i % 4) * 3, 1);
};
const glints = (ctx, w, h) => {
  ctx.fillStyle = '#ffe996';
  for (let y = 0; y < h; y += 3) {
    const half = (w / 2) * (0.55 + 0.4 * Math.sin(y * 1.7));
    ctx.fillRect(w / 2 - half, y, half * 2, 1);
  }
};
const sand = (ctx, w, h) => {
  ctx.fillStyle = '#ecbd7b'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) { ctx.fillStyle = i % 2 ? '#dfa865' : '#f6d192'; ctx.fillRect((i * 37) % w, (i * 61) % h, i % 5 ? 1 : 3, 1); }
};

export function buildBeach(art) {
  const beach = new THREE.Group();
  const { flat, crop, add, box, cyl, ball, decal, picture, group, setLamps } = makeKit(beach, art);
  const glow = (map, more) => new THREE.MeshBasicMaterial({ map, ...more });
  const line = { outline: false };

  // ── Sky, sun and sea ──
  picture(46, 5, glow(drawn(368, 60, sky)), 10, 2.5, HORIZON);
  const disc = (r, color, z) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28, 0, Math.PI), new THREE.MeshBasicMaterial({ color }));
    m.position.set(10, 0, HORIZON + z);
    beach.add(m);
  };
  disc(1.62, 0xffcd60, 0.02); disc(1.4, 0xffeea8, 0.04);
  decal(46, 5.6, glow(drawn(4, 60, water)), 10, HORIZON + 2.8, 0);
  const wavesMap = drawn(160, 64, waves, 4, 1);
  decal(46, 5.4, glow(wavesMap, { transparent: true, depthWrite: false }), 10, HORIZON + 2.8, 0.015);
  const glintsMap = drawn(40, 48, glints);
  decal(2.5, 4.6, glow(glintsMap, { transparent: true, depthWrite: false }), 10, HORIZON + 2.35, 0.03);

  // ── Sand, wet at the edge, and the foam ──
  decal(46, 16, new THREE.MeshLambertMaterial({ map: drawn(64, 64, sand, 14, 5) }), 10, 15.4, 0.02);
  decal(46, 0.55, flat(0xc08a5c), 10, 7.65, 0.03);
  const foam = [0, 1].map(i => {
    const shape = new THREE.Shape();
    const width = i ? 0.05 : 0.13;
    const wave = x => Math.sin(x * 0.9 + i) * 0.12 + Math.sin(x * 2.3) * 0.05;
    shape.moveTo(-13, wave(-13));
    for (let x = -13; x <= 33; x += 0.4) shape.lineTo(x, wave(x));
    for (let x = 33; x >= -13; x -= 0.4) shape.lineTo(x, wave(x) - width);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color: 0xfff7e2 }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(0, 0.04, 7.4 - i * 0.6);
    beach.add(m);
    return m;
  });

  // ── Palms ──
  const palm = (x, z, lean) => {
    let px = x;
    for (let i = 0; i < 9; i++) {
      px = x + lean * (i / 8) ** 1.6;
      cyl(0.13 - i * 0.006, 0.17 - i * 0.006, 0.36, i % 2 ? 0x8e5836 : 0xa66c42, px, i * 0.34, z, beach, 7);
    }
    const top = new THREE.Group();
    top.position.set(px, 3.1, z);
    beach.add(top);
    for (let i = 0; i < 9; i++) {
      const leaf = new THREE.Shape();
      leaf.moveTo(0, 0); leaf.quadraticCurveTo(0.9, 0.36, 1.75, 0); leaf.quadraticCurveTo(0.9, -0.36, 0, 0);
      const geo = new THREE.ShapeGeometry(leaf, 8);
      const p = geo.attributes.position;
      for (let v = 0; v < p.count; v++) { // droop towards the tip, folded along the middle
        const vx = p.getX(v), vy = p.getY(v);
        p.setXYZ(v, vx, 0.32 * vx - 0.4 * vx * vx - Math.abs(vy) * 0.5, vy);
      }
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: [0x4a8042, 0x689846, 0x34623e][i % 3], side: THREE.DoubleSide }));
      m.rotation.y = (i / 9) * Math.PI * 2 + 0.2;
      m.castShadow = true;
      top.add(m);
    }
    for (const [cx, cz] of [[-0.14, 0.1], [0.13, 0.13], [0, -0.12]]) ball(0.12, 0x78482a, cx, -0.08, cz, top);
    return top;
  };
  const palms = [palm(2.9, 8.5, -0.9), palm(18.5, 8.6, 0.4)];

  // ── The ship to abroad, its gangway, and the sign that says no ──
  const ship = new THREE.Group();
  ship.position.set(5.9, 0, 5.3);
  beach.add(ship);
  {
    const hullOf = (y0, y1, spread0, spread1, color, depth) => {
      const s = new THREE.Shape([[-2.35 - spread0, y0], [2.3 + spread0, y0], [2.35 + spread1, y1], [-2.4 - spread1, y1]].map(([x, y]) => new THREE.Vector2(x, y)));
      const m = add(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }), flat(color)), 0, 0, -depth / 2, ship);
      m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: 0x1c1420 })));
    };
    hullOf(0, 0.26, 0, 0.1, 0xb03030, 1);
    hullOf(0.26, 0.95, 0.1, 0.42, 0x242e4e, 1);
    const name = add(new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.3), crop(344, 206, 84, 24, true)), 1.35, 0.62, 0.52, ship);
    name.castShadow = false;
    const rows = drawn(60, 6, (ctx, w, h) => { ctx.fillStyle = '#faeeda'; ctx.fillRect(0, 0, w, h); for (let x = 2; x < w; x += 5) { ctx.fillStyle = x % 4 ? '#ffc460' : '#465478'; ctx.fillRect(x, 2, 3, 2); } });
    for (const [w, x, y] of [[4.1, -0.1, 0.95], [3.4, -0.1, 1.24], [2.6, -0.2, 1.53]]) box(w, 0.28, 0.8, 0xfaeeda, x, y, 0, { parent: ship, front: new THREE.MeshLambertMaterial({ map: rows }) });
    box(0.55, 0.24, 0.6, 0xfaeeda, 0.85, 1.82, 0, { parent: ship });
    for (const x of [-0.8, -0.1]) {
      cyl(0.17, 0.2, 0.5, 0xce3a32, x, 1.82, 0, ship, 10);
      cyl(0.175, 0.175, 0.12, 0x242e4e, x, 2.2, 0, ship, 10);
    }
    cyl(0.02, 0.02, 0.75, 0x2a1710, 1, 2.05, 0, ship, 5);
    for (let i = 0; i < 14; i++) { // flags of everywhere
      const t = ((i % 7) + 0.6) / 7, side = i < 7 ? 1 : -1;
      box(0.11, 0.11, 0.02, [0xd6303a, 0xfacc48, 0x588e42, 0x3476a8][i % 4], 1 + side * t * (side > 0 ? 1.6 : 3.2), 2.75 - t * 1.6, 0.3, { parent: ship, ...line });
    }
  }
  {
    const plank = box(0.42, 0.06, 2.7, 0xb67848, 5.55, 0.42, 7.15); plank.rotation.x = 0.28;
    for (const x of [5.3, 5.8]) cyl(0.04, 0.04, 0.5, 0xf0e2c8, x, 0, 8.5, beach, 6);
    box(0.5, 0.05, 0.03, 0xd6303a, 5.55, 0.34, 8.5, line);
  }
  cyl(0.05, 0.05, 0.8, 0x7a4a2c, 7.4, 0, 9.05, beach, 6);
  box(1.25, 0.6, 0.07, 0xd6a86a, 7.5, 0.62, 9.1, { front: crop(336, 284, 100, 44) });

  // ── The rocks he sits on ──
  for (const [x, y, z, r, c] of [[10.05, 0.05, 8.75, 0.62, 0x7e6674], [9.55, 0.02, 8.85, 0.5, 0x6c5462], [10.6, 0.02, 8.8, 0.52, 0x705868], [9, 0, 8.7, 0.46, 0x7e6674], [11.1, 0, 8.65, 0.42, 0x6c5462], [8.95, 0, 9.3, 0.36, 0x705868], [10.3, 0, 9.15, 0.34, 0x8a7080]]) {
    const m = add(new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), flat(c)), x, y + r * 0.3, z, beach);
    m.scale.set(1.25, 0.85, 0.9); m.rotation.y = x * 3;
  }

  // ── Beach or hills? Both. ──
  {
    const g = group(1.2, 12.6, 0.08);
    cyl(0.055, 0.055, 1.35, 0x7a4a2c, 0, 0, 0, g, 6);
    box(1.15, 0.3, 0.06, 0x58a8ac, 0.02, 0.95, 0.06, { parent: g, front: crop(22, 402, 76, 22) });
    box(1.15, 0.3, 0.06, 0x7a9654, -0.04, 0.55, 0.06, { parent: g, front: crop(26, 434, 78, 22) });
    ball(0.1, 0xfacc48, 0, 1.4, 0, g);
  }

  // ── Deck chairs ──
  const chair = (x, color) => {
    const g = group(x, 9.75);
    for (const s of [-0.5, 0.5]) {
      const leg = box(0.07, 1.15, 0.07, 0x98603a, s, 0, 0.1, { parent: g, ...line }); leg.rotation.x = 0.45;
      const other = box(0.07, 0.8, 0.07, 0x98603a, s, 0, -0.1, { parent: g, ...line }); other.rotation.x = -0.6;
    }
    const cloth = add(new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.05, 0.05), new THREE.MeshLambertMaterial({
      map: drawn(20, 4, (ctx, w, h) => { ctx.fillStyle = '#faecce'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = color; for (let i = 0; i < w; i += 8) ctx.fillRect(i, 0, 4, h); }),
    })), 0, 0.62, 0.12, g);
    cloth.rotation.x = 0.45;
    box(1.12, 0.07, 0.09, 0xb6784a, 0, 1.05, 0.38, { parent: g });
  };
  chair(12.1, '#d6403c'); chair(13.4, '#2c8a8c');
  cyl(0.12, 0.12, 0.05, 0xb6784a, 12.75, 0.42, 9.9); cyl(0.04, 0.04, 0.42, 0x7a4a2c, 12.75, 0, 9.9, beach, 6);
  ball(0.12, 0x608e46, 12.75, 0.58, 9.9);

  // ── Bhutta stall ──
  box(3.3, 0.85, 0.8, 0xa6683c, 15.75, 0, 9.35, { front: crop(724, 318, 168, 54) });
  for (const x of [14.2, 17.3]) for (const z of [9, 9.65]) cyl(0.04, 0.04, 1.9, 0x7a4a2c, x, 0, z, beach, 6);
  for (let i = 0; i < 11; i++) {
    const strip = box(0.33, 0.05, 1.3, i % 2 ? 0x588e42 : 0xfacc48, 14.1 + i * 0.33, 1.9, 9.4, line);
    strip.rotation.x = 0.28;
  }
  box(0.95, 0.12, 0.55, 0x3a3034, 14.75, 0.85, 9.35);
  const coals = new THREE.MeshBasicMaterial({ color: 0xff7828 });
  decal(0.85, 0.45, coals, 14.75, 9.35, 0.98);
  const corn = (x, y, z, turn) => {
    const g = new THREE.Group();
    g.position.set(x, y, z); g.rotation.set(0, turn, Math.PI / 2);
    beach.add(g);
    cyl(0.05, 0.075, 0.34, 0xfccc40, 0, 0, 0, g, 8);
    cyl(0.07, 0.03, 0.14, 0x689c46, 0, -0.12, 0, g, 6);
  };
  corn(14.75, 1.06, 9.25, 0.2); corn(14.95, 1.06, 9.45, -0.2);
  for (const [x, y, z] of [[15.6, 0.93, 9.2], [16, 0.93, 9.25], [15.8, 0.93, 9.45], [15.8, 1.07, 9.35]]) corn(x, y, z, 0.1);
  for (const [x, y, z] of [[16.4, 0.94, 9.2], [16.68, 0.94, 9.24], [16.96, 0.94, 9.2], [16.52, 0.94, 9.46], [16.82, 0.94, 9.46], [16.54, 1.12, 9.32], [16.82, 1.12, 9.32], [16.68, 1.28, 9.32]]) ball(0.13, 0x70a03e, x, y, z, beach, 0.85);
  const smoke = [0, 1, 2].map(i => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 1), new THREE.MeshBasicMaterial({ color: 0xd6bebe, transparent: true, depthWrite: false }));
    m.userData.phase = i / 3;
    beach.add(m);
    return m;
  });

  // ── Town Hall made of sand ──
  {
    const S = 0xe2ae6a;
    for (let i = 0; i < 8; i++) for (const z of [12.95]) box(0.28, 0.3, 0.26, S, 2.9 + i * 0.36, 0, z);
    for (let i = 0; i < 4; i++) for (const x of [2.9, 5.42]) box(0.26, 0.3, 0.28, S, x, 0, 12.6 - i * 0.36);
    box(1.7, 0.95, 1, S, 4.15, 0, 12.1, { front: crop(168, 440, 88, 48) });
    for (const x of [3.42, 3.9, 4.4, 4.88]) box(0.26, 0.18, 0.26, 0xf0c080, x, 0.95, 12.5);
    const roof = add(new THREE.Mesh(new THREE.ConeGeometry(0.85, 0.8, 4), flat(0xce6e3c)), 4.15, 1.35, 12.05);
    roof.rotation.y = Math.PI / 4;
    cyl(0.02, 0.02, 0.6, 0x5a3a26, 4.15, 1.65, 12.05, beach, 5);
    box(0.36, 0.2, 0.02, 0xd6303a, 4.35, 2.02, 12.05, line);
    cyl(0.14, 0.1, 0.26, 0x3476a8, 5.85, 0, 12.75, beach, 9);
  }

  // ── Umbrella, towel, football and a goal made of sticks ──
  cyl(0.04, 0.04, 1.55, 0xece2ce, 16.6, 0, 12.5, beach, 6);
  for (let i = 0; i < 10; i++) {
    const slice = add(new THREE.Mesh(new THREE.ConeGeometry(1.2, 0.6, 2, 1, true, (i / 10) * Math.PI * 2, Math.PI / 5),
      new THREE.MeshLambertMaterial({ color: i % 2 ? 0xfcf0d4 : 0xde423e, side: THREE.DoubleSide })), 16.6, 1.6, 12.5);
    slice.receiveShadow = false;
  }
  const towel = decal(1.8, 0.75, flat(0x4896a0), 16.3, 13.15, 0.04);
  towel.rotation.z = 0.12;
  ball(0.17, 0xfaf6ec, 14.3, 0.17, 13.2);
  for (const x of [7.7, 8.9]) cyl(0.045, 0.045, 0.95, 0x98603a, x, 0, 12.95, beach, 6);

  // ── Small things ──
  ball(0.16, 0xce4630, 13.05, 0.1, 12, beach, 0.6);
  for (const x of [12.85, 13.25]) ball(0.07, 0xce4630, x, 0.12, 12.1);
  {
    const star = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2, r = i % 2 ? 0.09 : 0.24;
      star[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r);
    }
    const m = new THREE.Mesh(new THREE.ShapeGeometry(star), flat(0xe86e54));
    m.rotation.x = -Math.PI / 2; m.position.set(11.2, 0.04, 12.6);
    beach.add(m);
  }
  for (const [x, z] of [[6.6, 11.2], [9.8, 11.6], [13.6, 10.9], [12, 13.6], [2.4, 10.9], [18.1, 11.3]]) ball(0.07, 0xfff0e2, x, 0.04, z, beach, 0.6);
  for (const [x, z, r] of [[19.6, 8.9, 0.75], [19.9, 9.9, 0.6], [19.3, 9.6, 0.42], [19.8, 13.6, 0.65], [-0.2, 8.2, 0.5], [-0.8, 12.5, 0.8]]) ball(r, 0x70586a, x, r * 0.35, z, beach, 0.75);
  for (let i = 0; i < 210; i++) {
    const x = -2 + i * 0.117, h = 0.4 + ((i * 7) % 5) * 0.09;
    const blade = add(new THREE.Mesh(new THREE.ConeGeometry(0.1, h, 4), flat([0x4a743e, 0x608842, 0x8c9c4e][i % 3])), x, h / 2, 14.2 + ((i * 3) % 7) * 0.12);
    blade.rotation.z = ((i % 5) - 2) * 0.12;
    blade.castShadow = false;
  }

  return {
    root: beach,
    sky: [0x8a4379, 0x8a4379],
    camera: { x: [6.6, 13.4], z: [8.4, 10.6], pitch: 29 },
    light: { from: [9, 12, -9], ambient: [0xffd9c8, 2.3], sun: [0xffa860, 1.6] }, // low sun from the sea
    heightAt: () => 0,
    seat: { y: -0.42, z: 8.6 }, // Raghav, legs behind the front of the rock
    setNight: () => setLamps(false), // always golden hour
    update(now, dt, player, still) {
      if (still) return;
      wavesMap.offset.x = now / 90000;
      wavesMap.offset.y = Math.sin(now / 1500) * 0.012;
      glintsMap.offset.y = Math.floor(now / 260) * 0.0625;
      ship.position.y = Math.sin(now / 1700) * 0.025;
      foam.forEach((f, i) => { f.position.z = 7.4 - i * 0.6 + Math.sin(now / 1400 + i * 2) * 0.1; });
      palms.forEach((p, i) => { p.rotation.z = Math.sin(now / 1300 + i * 2) * 0.03; });
      coals.color.setHSL(0.06, 1, 0.5 + Math.sin(now / 160) * 0.08);
      for (const m of smoke) {
        const t = (now / 3000 + m.userData.phase) % 1;
        m.position.set(14.75 + Math.sin(t * 6) * 0.12, 1.15 + t * 0.7, 9.9);
        m.scale.setScalar(0.5 + t);
        m.material.opacity = 0.5 * (1 - t);
      }
    },
  };
}
