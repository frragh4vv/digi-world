import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { pandaCanvas } from '../panda';
import Sprite from './Sprite';
import PixelProp from './PixelProp';
import { FEET } from '../mapConfig';
import { buildRoom } from '../world3d/buildRoom';
import { buildTown } from '../world3d/buildTown';
import { buildBeach } from '../world3d/buildBeach';

// The room, the town and the beach in 3D, seen from a tilted camera that follows the player (the look of
// the DS/3DS Pokémon games). It only draws: movement, collisions, NPC brain and
// activities all stay in InteractiveAvatar, which passes positions in as props.
// Loaded on demand, so three.js isn't in the main bundle. One map per mount: the
// parent remounts it (key) when the player goes through the door.

const PITCH = 47; // degrees down, unless a map sets its own
const DISTANCE = 16;
const RENDER_HEIGHT = 400;      // drawn small and scaled up for chunky pixels
const BUILDERS = { room: buildRoom, town: buildTown, beach: buildBeach };

const noMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = THREE.MathUtils.clamp;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

// Turns what <Sprite>/<PixelProp> rendered (an <svg> or an <img>) into a texture.
// Same markup = same texture, so each walk frame is only drawn once.
async function textureFrom(el, cache) {
  const svg = el.querySelector('svg');
  const imgEl = el.querySelector('img');
  if (!svg && !imgEl) return null;
  const flip = imgEl?.style.transform.includes('-1');
  const key = svg ? svg.outerHTML : `${imgEl.getAttribute('src')}|${flip}`;
  if (cache.has(key)) return cache.get(key);

  const pending = (async () => {
    let src = imgEl?.getAttribute('src');
    if (svg) {
      const copy = svg.cloneNode(true);
      copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      copy.setAttribute('width', 128);
      copy.setAttribute('height', 128);
      src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(copy.outerHTML)}`;
    }
    const img = await loadImage(src);
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (flip) { ctx.translate(canvas.width, 0); ctx.scale(-1, 1); }
    ctx.drawImage(img, 0, 0);
    const t = new THREE.CanvasTexture(canvas);
    t.magFilter = THREE.NearestFilter;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  cache.set(key, pending);
  pending.catch(() => cache.delete(key));
  return pending;
}

// Flat character that stands on the floor, leaning a little towards the camera
function makeActor(height) {
  const geo = new THREE.PlaneGeometry(1, 1);
  geo.translate(0, 0.5, 0);
  const body = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ alphaTest: 0.5, side: THREE.DoubleSide }));
  body.rotation.x = -0.45;
  body.visible = false;
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(height * 0.22, 14),
    new THREE.MeshBasicMaterial({ color: 0x1a0d06, transparent: true, opacity: 0.35, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  const group = new THREE.Group();
  group.add(body, shadow);
  return {
    group,
    setNight(night) { body.material.color.set(night ? 0xb4bae0 : 0xffffff); },
    setTexture(t) {
      if (!t) return;
      const { width, height: h } = t.image;
      body.scale.set(height * (width / h), height, 1);
      if (!body.material.map) body.material.needsUpdate = true;
      body.material.map = t;
      body.visible = true;
    },
  };
}

export default function World3D({
  map, playerRef, direction, frame, colors, isRiding, isSmoking, npc, npcBrain, npcFrame, npcColors, cat, panda, goal,
  nearId, promptBelow, prompt, isNight, onTap, onFail, onLost,
}) {
  const boxRef = useRef(null);
  const playerArt = useRef(null), npcArt = useRef(null), catArt = useRef(null), bikeArt = useRef(null);
  const promptRef = useRef(null), thoughtRef = useRef(null);
  const world = useRef(null);
  const live = useRef({});
  live.current = { playerRef, npcBrain, npc, cat, panda, goal, nearId, promptBelow, isNight, isRiding, isSmoking, onTap, onFail, onLost };

  useEffect(() => {
    // A fresh canvas per mount: its graphics context is freed on unmount, because
    // browsers only allow a few and kill the oldest one when there are too many
    const canvas = document.createElement('canvas');
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
    } catch {
      live.current.onFail('webgl');
      return;
    }
    boxRef.current.prepend(canvas);
    const { spots, warps } = map;
    const feet = map.solids ? FEET : 0.2;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.BasicShadowMap;
    renderer.shadowMap.autoUpdate = false; // only scenery casts shadows, and it never moves

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0808);
    const camera = new THREE.PerspectiveCamera(30, 1, 1, 60);
    let pitch = THREE.MathUtils.degToRad(PITCH);
    camera.rotation.x = -pitch;

    const ambient = new THREE.AmbientLight(0xffffff, 2);
    const sun = new THREE.DirectionalLight(0xffffff, 1.5);
    sun.position.set(2, 16, 18);
    sun.target.position.set(10, 0, 9);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.002;
    Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 12, bottom: -12, near: 1, far: 45 });
    scene.add(ambient, sun, sun.target);

    const textures = new Map();
    const actors = { player: makeActor(1.75), npc: makeActor(1.9), cat: makeActor(0.95), bike: makeActor(1.5) };
    for (const a of Object.values(actors)) scene.add(a.group);

    const pandaMap = new THREE.CanvasTexture(pandaCanvas());
    pandaMap.magFilter = THREE.NearestFilter;
    pandaMap.colorSpace = THREE.SRGBColorSpace;
    const lostPanda = new THREE.Sprite(new THREE.SpriteMaterial({ map: pandaMap, alphaTest: 0.5 }));
    lostPanda.scale.setScalar(0.62);
    scene.add(lostPanda);

    // Puffs of sutta smoke, drifting up from the player
    const puffs = Array.from({ length: 7 }, (_, i) => {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 1), new THREE.MeshBasicMaterial({ color: 0xd8d8de, transparent: true, depthWrite: false }));
      m.userData.phase = i / 7;
      scene.add(m);
      return m;
    });

    // Activity spots: a floor ring, plus a beam of light that rises as the player
    // comes closer, so the spot stays visible behind furniture and underfoot
    const glow = new THREE.Color(0x35e0e0), gold = new THREE.Color(0xffd166);
    const beamMap = (() => {
      const c = document.createElement('canvas');
      c.width = 1; c.height = 16;
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 0, 16);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,1)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 1, 16);
      return new THREE.CanvasTexture(c);
    })();
    const rings = spots.map(s => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.3, 0.42, 20),
        new THREE.MeshBasicMaterial({ color: glow, transparent: true, opacity: 0.6, depthWrite: false })
      );
      ring.rotation.x = -Math.PI / 2;
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.4, 0.4, 1, 16, 1, true),
        new THREE.MeshBasicMaterial({ color: glow, map: beamMap, transparent: true, opacity: 0, depthWrite: false, depthTest: false, side: THREE.DoubleSide })
      );
      beam.geometry.translate(0, 0.5, 0);
      const g = new THREE.Group();
      g.userData = { id: s.id, col: s.col + 0.5, row: s.row + 0.5, ring, beam };
      g.add(ring, beam);
      scene.add(g);
      return g;
    });
    const arrows = warps.filter(w => !w.quiet).map(w => {
      const m = new THREE.Mesh(new THREE.CircleGeometry(0.28, 3), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
      m.rotation.set(-Math.PI / 2, 0, { up: 0.5, left: 1, down: 1.5, right: 0 }[w.dir] * Math.PI);
      m.position.set(w.col + 0.5, 0.06, w.row + 0.5);
      scene.add(m);
      return m;
    });

    // Points at the next stop of Raghav's tour, drawn over the furniture
    const pointer = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.5, 4), new THREE.MeshBasicMaterial({ color: gold, transparent: true, depthTest: false }));
    pointer.rotation.x = Math.PI;
    pointer.renderOrder = 5;
    scene.add(pointer);

    let place = null;
    let alive = true;
    new THREE.TextureLoader().loadAsync(map.background).then(art => {
      if (!alive) { art.dispose(); return; }
      art.magFilter = THREE.NearestFilter;
      art.colorSpace = THREE.SRGBColorSpace;
      place = BUILDERS[map.id](art);
      scene.add(place.root);
      pitch = THREE.MathUtils.degToRad(place.camera.pitch ?? PITCH);
      camera.rotation.x = -pitch;
      if (place.light) sun.position.set(...place.light.from);
      for (const g of rings) g.position.set(g.userData.col, place.heightAt(g.userData.col, g.userData.row) + 0.07, g.userData.row);
      renderer.shadowMap.needsUpdate = true;
    }).catch((err) => { console.error('3D map failed to load', err); if (alive) live.current.onFail('load'); });

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = canvas;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(Math.round(RENDER_HEIGHT * (w / h)), RENDER_HEIGHT, false);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    // Keeps an HTML label glued to a point in the room
    const point = new THREE.Vector3();
    const pin = (el, x, y, z) => {
      if (!el) return;
      point.set(x, y, z).project(camera);
      const w = canvas.clientWidth, half = el.offsetWidth / 2 + 4;
      const px = clamp((point.x + 1) / 2 * w, half, Math.max(half, w - half));
      el.style.transform = `translate(${px}px, ${(1 - point.y) / 2 * canvas.clientHeight}px) translate(-50%, -100%)`;
    };

    const focus = new THREE.Vector3();
    const catAt = new THREE.Vector3();
    let first = true, last = performance.now();
    const still = noMotion();

    renderer.setAnimationLoop((now) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!place) return;
      const { playerRef: { current: p }, cat: c, nearId: near, isNight: night, isRiding: riding } = live.current;
      // Raghav's position lives in his brain in the room, in the prop in town
      const n = live.current.npc && { ...live.current.npc, ...live.current.npcBrain?.current.pos };
      const ground = place.heightAt(p.col, map.solids ? p.row + FEET : p.row);

      actors.player.group.position.set(p.col, ground + (riding ? 0.3 : 0), p.row + feet);
      for (const m of puffs) {
        m.visible = Boolean(live.current.isSmoking);
        const t = (now / 2600 + m.userData.phase) % 1;
        m.position.set(p.col + 0.18 + Math.sin(t * 5 + m.userData.phase * 9) * 0.22 + t * 0.35, ground + 1.15 + t * 1.5, p.row + feet + 0.1);
        m.scale.setScalar(0.5 + t * 1.9);
        m.material.opacity = 0.65 * (1 - t);
      }
      actors.bike.group.visible = Boolean(riding);
      actors.bike.group.position.set(p.col, ground, p.row + feet + 0.05);
      actors.npc.group.visible = Boolean(n);
      if (n) actors.npc.group.position.set(n.col + 0.5, place.seat?.y ?? place.heightAt(n.col + 0.5, n.row + 0.7), place.seat?.z ?? n.row + 0.7);
      const lost = live.current.panda;
      lostPanda.visible = Boolean(lost);
      if (lost) lostPanda.position.set(lost.col + 0.5, place.heightAt(lost.col + 0.5, lost.row + 0.5) + 0.36, lost.row + 0.35);
      actors.cat.group.visible = Boolean(c);
      if (c) {
        catAt.set(c.col + 0.5, 0, c.row + 0.7);
        actors.cat.group.position.lerp(catAt, first ? 1 : 1 - Math.exp(-3 * dt));
      }

      const tx = clamp(p.col, ...place.camera.x), tz = clamp(p.row, ...place.camera.z);
      const ease = first || still ? 1 : 1 - Math.exp(-6 * dt);
      focus.x += (tx - focus.x) * ease;
      focus.y += (ground * 0.5 - focus.y) * ease;
      focus.z += (tz - focus.z) * ease;
      camera.position.set(focus.x, focus.y + Math.sin(pitch) * DISTANCE, focus.z + Math.cos(pitch) * DISTANCE);
      camera.updateMatrixWorld();
      first = false;

      place.update(now, dt, p, still);
      place.setNight(night);
      scene.background.set(place.sky[night ? 1 : 0]);
      for (const a of Object.values(actors)) a.setNight(night);

      const pulse = still ? 0 : Math.sin(now / 260);
      for (const g of rings) {
        const { id, col, row, ring, beam } = g.userData;
        const on = id === near;
        const close = clamp(1 - (Math.hypot(col - p.col, row - p.row) - 1.2) / 0.8, 0, 1); // 0 hidden … 1 close
        ring.material.color.copy(glow).lerp(gold, on ? 1 : 0);
        g.visible = close > 0;
        ring.material.opacity = close * (0.8 + pulse * 0.2);
        ring.scale.setScalar(0.8 + close * 0.6 + (on ? pulse * 0.08 : 0));
        beam.material.color.copy(ring.material.color);
        // gone underfoot, so it never covers the character's face
        beam.material.opacity = close * 0.4 * clamp(Math.hypot(col - p.col, row - p.row) - 0.3, 0, 1);
        beam.scale.set(ring.scale.x, 0.2 + close * 1.1, ring.scale.x);
      }
      const to = live.current.goal;
      pointer.visible = Boolean(to);
      if (to) {
        pointer.position.set(to.col + 0.5, place.heightAt(to.col + 0.5, to.row + 0.5) + 1.5 + pulse * 0.12, to.row + 0.5);
        pointer.rotation.y = still ? 0 : now / 700;
      }
      for (const a of arrows) a.position.y = 0.1 + pulse * 0.04;

      ambient.color.set(night ? 0x7f8cd0 : 0xfff3e2);
      ambient.intensity = night ? 1.25 : 2;
      sun.color.set(night ? 0x8fa0e8 : 0xffe9c8);
      sun.intensity = night ? 0.5 : 1.5;
      if (place.light) { // a map with its own time of day
        ambient.color.set(place.light.ambient[0]); ambient.intensity = place.light.ambient[1];
        sun.color.set(place.light.sun[0]); sun.intensity = place.light.sun[1];
      }

      renderer.render(scene, camera);

      pin(promptRef.current, p.col, ground + (live.current.promptBelow ? -0.6 : 1.95), p.row + feet);
      if (n) pin(thoughtRef.current, n.col + 0.5, actors.npc.group.position.y + 2.05, actors.npc.group.position.z);
    });

    // Tap to walk: which floor cell is under the pointer?
    const ray = new THREE.Raycaster();
    const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hitAt = (height) => { floor.constant = -height; return ray.ray.intersectPlane(floor, new THREE.Vector3()); };
    const onClick = (e) => {
      if (!place) return;
      const b = canvas.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), camera);
      // Raised floor (the terrace) first: it covers the ground behind it
      let hit = null;
      for (const h of place.levels || []) {
        const p = hitAt(h);
        if (p && Math.abs(place.heightAt(p.x, p.z) - h) < 0.25) { hit = p; break; }
      }
      hit ||= hitAt(0);
      if (hit) live.current.onTap(clamp(hit.x, 0, 20), clamp(hit.z - feet, 0, 15));
    };
    const onLost = (e) => { e.preventDefault(); live.current.onLost(); };
    canvas.addEventListener('click', onClick);
    canvas.addEventListener('webglcontextlost', onLost);

    world.current = { actors, textures };
    return () => {
      alive = false;
      world.current = null;
      renderer.setAnimationLoop(null);
      observer.disconnect();
      canvas.removeEventListener('click', onClick);
      canvas.removeEventListener('webglcontextlost', onLost);
      scene.traverse(o => {
        o.geometry?.dispose();
        for (const m of [o.material].flat()) { m?.map?.dispose(); m?.dispose(); }
      });
      for (const t of textures.values()) t.then(x => x.dispose(), () => {});
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    };
    // the map never changes during a mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Repaint an actor when its pose changes. A slow, outdated pose never wins.
  const poseSeq = useRef({});
  const paint = (who, ref) => {
    const w = world.current;
    if (!w || !ref.current) return;
    const seq = poseSeq.current[who] = (poseSeq.current[who] || 0) + 1;
    textureFrom(ref.current, w.textures)
      .then(t => { if (world.current === w && poseSeq.current[who] === seq) w.actors[who].setTexture(t); })
      .catch(() => {});
  };
  useEffect(() => paint('player', playerArt), [direction, frame, JSON.stringify(colors)]);
  useEffect(() => paint('npc', npcArt), [npc?.dir, npcFrame, Boolean(npc)]);
  useEffect(() => paint('cat', catArt), []);
  useEffect(() => paint('bike', bikeArt), []);

  return (
    <div className="room3d" ref={boxRef}>
      <div hidden>
        <div ref={playerArt}><Sprite direction={direction} frame={frame} customColors={colors} /></div>
        <div ref={npcArt}>{npc && <Sprite direction={npc.dir} frame={npcFrame} customColors={npcColors} isRaghav />}</div>
        <div ref={catArt}><PixelProp type="cat" /></div>
        <div ref={bikeArt}><PixelProp type="bike" /></div>
      </div>
      {npc?.thought && <div ref={thoughtRef} className={`room3d-label room3d-thought pixel-header${npc.quote ? ' quote' : ''}`}>{npc.thought}</div>}
      {prompt && <div ref={promptRef} className="room3d-label room3d-prompt pixel-header">{prompt}</div>}
    </div>
  );
}
