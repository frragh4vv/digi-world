import * as THREE from 'three';

// Building blocks shared by the 3D maps (buildRoom.js, buildTown.js).
// 1 unit = 1 cell of the 20x15 grid in mapConfig.js: x = col, z = row, y = up.

const ART_W = 1024, ART_H = 572;
const INK = 0x2a1710;

// Small repeating texture drawn in code
export function drawn(w, h, draw, repeatX = 1, repeatY = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(canvas);
  t.magFilter = THREE.NearestFilter;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Tools that add shapes to `room`. `art` is the map's painting as a texture.
export function makeKit(room, art) {
  const lamps = [];

  const mats = new Map();
  const flat = (color) => {
    if (!mats.has(color)) mats.set(color, new THREE.MeshLambertMaterial({ color }));
    return mats.get(color);
  };
  // Piece of the painting, in pixels of the 1024x572 image
  const crop = (x, y, w, h, glow = false) => {
    const t = art.clone();
    t.repeat.set(w / ART_W, h / ART_H);
    t.offset.set(x / ART_W, 1 - (y + h) / ART_H);
    t.needsUpdate = true;
    return glow ? new THREE.MeshBasicMaterial({ map: t }) : new THREE.MeshLambertMaterial({ map: t });
  };
  const ink = new THREE.LineBasicMaterial({ color: INK });

  const add = (mesh, x, y, z, parent = room) => {
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  // Box standing on height y, centred on x/z. `front` covers the face towards the camera.
  const box = (w, h, d, color, x, y, z, { front, top, parent, outline = true } = {}) => {
    const side = flat(color);
    const geo = new THREE.BoxGeometry(w, h, d);
    const mesh = add(new THREE.Mesh(geo, [side, side, top || side, side, front || side, side]), x, y + h / 2, z, parent);
    if (outline) mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), ink));
    return mesh;
  };
  const cyl = (rTop, rBottom, h, color, x, y, z, parent, sides = 10) =>
    add(new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, h, sides), flat(color)), x, y + h / 2, z, parent);
  const ball = (r, color, x, y, z, parent, squash = 1) => {
    const m = add(new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), flat(color)), x, y, z, parent);
    m.scale.y = squash;
    return m;
  };
  const decal = (w, d, material, x, z, y = 0.02) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), material);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    room.add(m);
    return m;
  };
  const picture = (w, h, material, x, y, z, parent = room) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  const group = (x, z, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    room.add(g);
    return g;
  };
  // Light that is on at night only, or always (`day` = its daytime strength)
  const lamp = (color, x, y, z, night, range = 7, day = 0) => {
    const light = new THREE.PointLight(color, day, range);
    light.position.set(x, y, z);
    room.add(light);
    lamps.push({ light, night, day });
    return light;
  };
  const setLamps = (night) => { for (const l of lamps) l.light.intensity = night ? l.night : l.day; };

  return { flat, crop, add, box, cyl, ball, decal, picture, group, lamp, setLamps };
}
