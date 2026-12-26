import * as THREE from './lib/three.module.min.js';
import { buildStickman, LEO_OPTS, ORVILLE_OPTS, WILBUR_OPTS } from './characters.js';

// ---------- constants / helpers ----------
const W = 1080, H = 1920;
const WS = new THREE.Vector3(600, 0, 0); // workshop offset (far from beach)
const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sstep = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };

// wait for fonts (used by canvas textures)
await document.fonts.load('900 88px "Archivo Black"');
await document.fonts.load('400 40px "Inter"');

// ---------- renderer / scene ----------
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();

function skyTexture() {
  const cv = document.createElement('canvas'); cv.width = 32; cv.height = 512;
  const ctx = cv.getContext('2d');
  const gr = ctx.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0.0, '#4FA8E8');
  gr.addColorStop(0.5, '#9FCDEF');
  gr.addColorStop(0.82, '#DCE9EE');
  gr.addColorStop(1.0, '#F0E3C0');
  ctx.fillStyle = gr; ctx.fillRect(0, 0, 32, 512);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
scene.background = skyTexture();

const camera = new THREE.PerspectiveCamera(55, W / H, 0.1, 900);
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();

// ---------- lights ----------
scene.add(new THREE.HemisphereLight(0xbfe3ff, 0xe8d8a8, 0.85));
scene.add(new THREE.AmbientLight(0xffffff, 0.28));
const sun = new THREE.DirectionalLight(0xfff1d6, 2.0);
sun.position.set(45, 60, -30);
sun.target.position.set(-8, 0, 2);
scene.add(sun.target); scene.add(sun);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
const sc = sun.shadow.camera;
sc.left = -80; sc.right = 120; sc.top = 80; sc.bottom = -80; sc.near = 5; sc.far = 220;

// ---------- sun sprite ----------
function radialTexture(inner, outer) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const ctx = cv.getContext('2d');
  const gr = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  gr.addColorStop(0, inner); gr.addColorStop(1, outer);
  ctx.fillStyle = gr; ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({
  map: radialTexture('rgba(255,246,214,1)', 'rgba(255,246,214,0)'),
  depthWrite: false, transparent: true,
}));
sunSprite.scale.set(42, 42, 1); sunSprite.position.set(120, 90, -160);
scene.add(sunSprite);

// ---------- beach world ----------
const sand = new THREE.Mesh(
  new THREE.PlaneGeometry(420, 220, 1, 1),
  new THREE.MeshStandardMaterial({ color: 0xe7d096, roughness: 1 }));
sand.geometry.rotateX(-Math.PI / 2);
sand.position.set(0, -0.02, 89);
sand.receiveShadow = true;
scene.add(sand);

// shoreline foam
const foam = new THREE.Mesh(
  new THREE.PlaneGeometry(420, 2.6, 1, 1),
  new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 }));
foam.geometry.rotateX(-Math.PI / 2);
foam.position.set(0, 0.03, -20.8);
scene.add(foam);

// sea (vertex-animated waves)
const seaGeo = new THREE.PlaneGeometry(420, 220, 72, 36);
seaGeo.rotateX(-Math.PI / 2);
const seaBase = Float32Array.from(seaGeo.attributes.position.array);
const sea = new THREE.Mesh(seaGeo,
  new THREE.MeshStandardMaterial({ color: 0x3fa7d6, roughness: 0.55, metalness: 0.12 }));
sea.position.set(0, 0.02, -131);
scene.add(sea);
function updateSea(t) {
  const p = seaGeo.attributes.position.array;
  for (let i = 0; i < p.length; i += 3) {
    const x = seaBase[i], z = seaBase[i + 2];
    p[i + 1] = Math.sin(x * 0.18 + t * 2.2) * 0.28
      + Math.sin(z * 0.14 - t * 1.7) * 0.34
      + Math.sin((x + z) * 0.09 + t * 1.1) * 0.18;
  }
  seaGeo.attributes.position.needsUpdate = true;
  seaGeo.computeVertexNormals();
}

// dunes (Kill Devil Hills)
function dune(x, z, r, sy, color) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16),
    new THREE.MeshStandardMaterial({ color, roughness: 1 }));
  m.scale.set(1.5, sy, 1);
  m.position.set(x, -0.4, z);
  m.receiveShadow = true;
  scene.add(m);
  return m;
}
dune(28, 34, 14, 0.30, 0xcdb877);
dune(-44, 52, 17, 0.26, 0xb7a45f);
dune(62, 68, 20, 0.28, 0xc2ab63);

// birds
const birds = [];
function makeBird(x, y, z, phase) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x2b2b2b, roughness: 1 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.14), mat); g.add(body);
  const wingGeo = new THREE.BoxGeometry(0.85, 0.05, 0.2);
  const wl = new THREE.Mesh(wingGeo, mat); wl.position.set(-0.45, 0, 0); g.add(wl);
  const wr = new THREE.Mesh(wingGeo, mat); wr.position.set(0.45, 0, 0); g.add(wr);
  g.position.set(x, y, z);
  scene.add(g);
  birds.push({ g, wl, wr, phase, y0: y });
  return g;
}
makeBird(10, 15, -20, 0);
makeBird(24, 17, -28, 1.3);
makeBird(38, 14.5, -16, 2.6);

// ---------- Wright Flyer ----------
function buildFlyer() {
  const g = new THREE.Group();
  const fabric = new THREE.MeshStandardMaterial({ color: 0xf1e9d2, roughness: 0.9 });
  const wood = new THREE.MeshStandardMaterial({ color: 0xa8763e, roughness: 0.85 });
  const woodD = new THREE.MeshStandardMaterial({ color: 0x8c5a2b, roughness: 0.85 });

  const wingGeo = new THREE.BoxGeometry(1.6, 0.12, 5.2);
  const wLow = new THREE.Mesh(wingGeo, fabric); wLow.position.set(0, 2.2, 0); g.add(wLow);
  const wUp = new THREE.Mesh(wingGeo, fabric); wUp.position.set(0, 3.5, 0); g.add(wUp);

  // struts between wings
  for (const z of [-2.2, -1.1, 0, 1.1, 2.2]) {
    for (const x of [-0.5, 0.5]) {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.3, 8), woodD);
      s.position.set(x, 2.85, z); g.add(s);
    }
  }
  // front elevator
  const elev = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 4.2), fabric);
  elev.position.set(2.7, 2.9, 0); g.add(elev);
  for (const z of [-1.4, 1.4]) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.85, 8), woodD);
    s.position.set(2.0, 2.55, z); s.rotation.x = 0.35; g.add(s);
  }
  // rear stabilizer + twin rudders
  const stab = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.08, 3.0), fabric);
  stab.position.set(-2.5, 3.4, 0); g.add(stab);
  for (const z of [-0.42, 0.42]) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.15, 0.09), fabric);
    r.position.set(-2.55, 4.05, z); g.add(r);
  }
  // skids
  for (const z of [-0.9, 0.9]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.14), wood);
    rail.position.set(-0.2, 1.28, z); g.add(rail);
    for (const x of [-0.7, 0.35]) {
      const v = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.95, 8), woodD);
      v.position.set(x, 1.72, z); g.add(v);
    }
  }
  // pusher propellers
  const props = [];
  for (const z of [-1.45, 1.45]) {
    const pg = new THREE.Group(); pg.position.set(-1.55, 2.85, z);
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.8, 0.17), woodD); pg.add(b1);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.17, 1.8), woodD); pg.add(b2);
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), wood); pg.add(hub);
    g.add(pg); props.push(pg);
  }
  return { g, props };
}
const flyer = buildFlyer();
flyer.g.position.set(-25, 0, 2);
flyer.g.traverse(m => { if (m.isMesh) m.castShadow = true; });
scene.add(flyer.g);

// ---------- pilot Orville (prone, attached to flyer) ----------
const pilot = buildStickman(ORVILLE_OPTS);
const pilotOuter = new THREE.Group();          // yaw: head toward +x (flight direction)
pilotOuter.rotation.y = Math.PI / 2;
const pilotInner = new THREE.Group();          // pitch: face down (prone)
pilotInner.rotation.x = Math.PI / 2;
pilotOuter.add(pilotInner); pilotInner.add(pilot.root);
pilotOuter.position.set(0.5, 2.42, 0);
pilot.armL.rotation.x = -1.35; pilot.armR.rotation.x = -1.35;
pilot.legL.rotation.x = 0.22; pilot.legR.rotation.x = 0.12;
flyer.g.add(pilotOuter);

// ---------- Wilbur (beach runner) ----------
const crate = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.1, 0.85),
  new THREE.MeshStandardMaterial({ color: 0xa8763e, roughness: 0.9 }));
crate.position.set(-24.7, 0.55, 3.5);
crate.castShadow = true; crate.receiveShadow = true;
scene.add(crate);
const wilbur = buildStickman(WILBUR_OPTS);
wilbur.root.position.set(-24.5, 0, 5.5);
wilbur.root.rotation.y = Math.PI / 2; // face +x
wilbur.root.traverse(m => { if (m.isMesh) m.castShadow = true; });
scene.add(wilbur.root);

// ---------- workshop (offset world) ----------
const wsGroup = new THREE.Group(); wsGroup.position.copy(WS); scene.add(wsGroup);
{
  const woodF = new THREE.MeshStandardMaterial({ color: 0x9a6b3f, roughness: 0.95 });
  const woodW = new THREE.MeshStandardMaterial({ color: 0xb98a5c, roughness: 0.95 });
  const floor = new THREE.Mesh(new THREE.BoxGeometry(14, 0.2, 9), woodF);
  floor.position.set(0, -0.1, 0); wsGroup.add(floor);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(14, 5, 0.3), woodW);
  wall.position.set(0, 2.5, -4.5); wsGroup.add(wall);
  for (const x of [-7, 7]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5, 9), woodW);
    side.position.set(x, 2.5, 0); wsGroup.add(side);
  }
  // workbench
  const benchTop = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.14, 1.15), woodW);
  benchTop.position.set(0, 1.0, 0.2); wsGroup.add(benchTop);
  for (const [lx, lz] of [[-1.6, 0.6], [1.6, 0.6], [-1.6, -0.2], [1.6, -0.2]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.95, 0.12), woodF);
    leg.position.set(lx, 0.48, lz + 0.2); wsGroup.add(leg);
  }
  // small tools on bench
  const tool = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.3), woodF);
  tool.position.set(0.9, 1.16, 0.2); wsGroup.add(tool);
  const tool2 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.6 }));
  tool2.position.set(-0.7, 1.13, 0.25); wsGroup.add(tool2);
  // blueprint poster on wall
  const bpCv = document.createElement('canvas'); bpCv.width = 256; bpCv.height = 160;
  const bctx = bpCv.getContext('2d');
  bctx.fillStyle = '#f4f1e6'; bctx.fillRect(0, 0, 256, 160);
  bctx.strokeStyle = '#3b6ea5'; bctx.lineWidth = 4;
  bctx.strokeRect(10, 10, 236, 140);
  bctx.beginPath(); bctx.ellipse(128, 70, 80, 22, 0, 0, Math.PI * 2); bctx.stroke();
  bctx.beginPath(); bctx.moveTo(40, 110); bctx.lineTo(216, 110); bctx.stroke();
  bctx.font = '16px sans-serif'; bctx.fillStyle = '#3b6ea5';
  bctx.fillText('FLYER - 1903', 88, 140);
  const bpTex = new THREE.CanvasTexture(bpCv); bpTex.colorSpace = THREE.SRGBColorSpace;
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.45),
    new THREE.MeshBasicMaterial({ map: bpTex }));
  poster.position.set(-2.8, 2.7, -4.32); wsGroup.add(poster);
}

function blobShadow(x, z, r = 0.42) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 16),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.18, depthWrite: false }));
  m.geometry.rotateX(-Math.PI / 2);
  m.position.set(x, 0.015, z);
  wsGroup.add(m);
}

// Leo (narrator cameo, workshop)
const leo = buildStickman(LEO_OPTS);
leo.root.position.set(-2.2, 0, 2.6);
wsGroup.add(leo.root); blobShadow(-2.2, 2.6, 0.4);

// Orville & Wilbur at workbench
const orvilleWS = buildStickman(ORVILLE_OPTS);
orvilleWS.root.position.set(-0.6, 0, -0.55);
wsGroup.add(orvilleWS.root); blobShadow(-0.6, -0.55, 0.4);
const wilburWS = buildStickman(WILBUR_OPTS);
wilburWS.root.position.set(0.6, 0, -0.5);
wsGroup.add(wilburWS.root); blobShadow(0.6, -0.5, 0.4);

// bikes
function buildBike(color) {
  const g = new THREE.Group();
  const wm = new THREE.MeshStandardMaterial({ color: 0x222226, roughness: 0.7 });
  const fm = new THREE.MeshStandardMaterial({ color, roughness: 0.75 });
  const wheelGeo = new THREE.TorusGeometry(0.33, 0.035, 10, 22);
  const w1 = new THREE.Mesh(wheelGeo, wm); w1.position.set(0.55, 0.33, 0); w1.rotation.y = Math.PI / 2; g.add(w1);
  const w2 = new THREE.Mesh(wheelGeo, wm); w2.position.set(-0.55, 0.33, 0); w2.rotation.y = Math.PI / 2; g.add(w2);
  const bar = (from, to, r = 0.028) => {
    const d = new THREE.Vector3().subVectors(to, from);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), fm);
    m.position.copy(from).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
    g.add(m);
  };
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  bar(v3(-0.55, 0.33, 0), v3(0, 0.72, 0)); bar(v3(0.55, 0.33, 0), v3(0, 0.72, 0));
  bar(v3(-0.55, 0.33, 0), v3(0.12, 0.95, 0)); bar(v3(0.12, 0.95, 0), v3(0.52, 0.98, 0));
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.1), wm);
  seat.position.set(-0.12, 1.0, 0); g.add(seat);
  const hb = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.36), wm);
  hb.position.set(0.56, 1.0, 0); g.add(hb);
  return g;
}
const bike1 = buildBike(0xc0392b); bike1.position.set(3.6, 0, 1.3); bike1.rotation.y = -0.55; wsGroup.add(bike1);
const bike2 = buildBike(0x2e86c1); bike2.position.set(4.7, 0, -0.5); bike2.rotation.y = 0.4; wsGroup.add(bike2);

// ---------- DOM refs ----------
const capEl = document.getElementById('cap');
const timerEl = document.getElementById('timer');
const fadeEl = document.getElementById('fade');
const labOrv = document.getElementById('lab-orville');
const labWil = document.getElementById('lab-wilbur');

let capText = '';
function setCap(text, t, a, b, fade = 0.25) {
  const on = t >= a && t <= b;
  const o = on ? Math.min(sstep(a, a + fade, t), 1 - sstep(b - fade, b, t)) : 0;
  capEl.style.opacity = o.toFixed(3);
  if (o > 0 && capText !== text) { capEl.textContent = text; capText = text; }
}

const V = new THREE.Vector3();
function placeLabel(el, obj, dy, t, a, b, dx = 0) {
  const on = t >= a && t <= b;
  if (!on) { el.style.display = 'none'; return; }
  obj.getWorldPosition(V); V.y += dy; V.project(camera);
  if (V.z > 1) { el.style.display = 'none'; return; }
  el.style.display = 'block';
  el.style.left = (((V.x * 0.5 + 0.5) * W) + dx).toFixed(1) + 'px';
  el.style.top = ((-V.y * 0.5 + 0.5) * H).toFixed(1) + 'px';
}

// ---------- animation ----------
function animWorkshop(t) {
  // Leo waves at camera early, then presents toward bench
  const wave = t > 0.4 && t < 2.6;
  leo.armR.rotation.z = wave ? 2.5 - Math.sin((t - 0.4) * 9) * 0.28 : -0.12 + Math.sin(t * 1.7) * 0.05;
  leo.armR.rotation.x = 0;
  if (t >= 6) {
    leo.armL.rotation.x = -1.25; leo.armL.rotation.z = -0.35;
  } else {
    leo.armL.rotation.x = Math.sin(t * 1.7 + 1) * 0.05; leo.armL.rotation.z = 0.12;
  }
  leo.pelvis.position.y = 0.95 + Math.sin(t * 2) * 0.012;
  leo.head.rotation.y = Math.sin(t * 0.9) * 0.08;
  // the two brothers tinker at bench
  const tink = (ch, ph, lean) => {
    ch.armR.rotation.x = -0.75 + Math.sin(t * 3.1 + ph) * 0.28;
    ch.armL.rotation.x = -0.65 + Math.sin(t * 2.7 + ph + 1) * 0.24;
    ch.pelvis.position.y = 0.95 + Math.sin(t * 2.2 + ph) * 0.012;
    ch.head.rotation.x = lean;
  };
  tink(orvilleWS, 0, 0.28 + Math.sin(t * 1.1) * 0.06);
  tink(wilburWS, 1.7, 0.24 + Math.sin(t * 1.3 + 1) * 0.06);
}

function flyerState(t) {
  // ground roll 15.8 -> 18.6, liftoff after
  const dt = t - 15.8;
  let x = -25, y = 0, pitch = 0, flying = false;
  if (dt > 0) {
    if (dt <= 2.8) {
      x = -25 + 1.07 * dt * dt;
    } else {
      const d2 = dt - 2.8;
      x = -16.6 + 5 * d2 + 0.12 * d2 * d2;
      y = 4.6 * (1 - Math.exp(-0.75 * d2));
      pitch = 0.10 * (1 - Math.exp(-0.5 * d2));
      flying = true;
    }
  }
  return { x, y, pitch, flying };
}

function animBeach(t) {
  const { x, y, pitch, flying } = flyerState(t);
  flyer.g.position.set(x, y, 2);
  flyer.g.rotation.z = pitch;
  flyer.g.rotation.x = flying ? Math.sin(t * 1.3) * 0.05 : 0;
  const spin = flying ? 40 : (t > 14 ? 3 : 0.4);
  flyer.props[0].rotation.x = t * spin;
  flyer.props[1].rotation.x = t * spin;

  // Wilbur: waits, climbs crate & grips wing during roll, jumps off, waves
  if (t < 15.2) {
    wilbur.root.position.set(-24.5, 0, 5.5);
    wilbur.armL.rotation.z = 0.12; wilbur.armL.rotation.x = 0;
    wilbur.armR.rotation.x = 0.15; wilbur.armR.rotation.z = 0.15;
    wilbur.pelvis.rotation.x = 0;
    wilbur.legL.rotation.x = 0; wilbur.legR.rotation.x = 0;
    wilbur.kneeL.rotation.x = 0.1; wilbur.kneeR.rotation.x = 0.1;
  } else if (t < 18.8) {
    // on the crate, both hands gripping the wing tip above
    wilbur.root.position.set(-24.7, 1.1 + Math.abs(Math.sin(t * 8)) * 0.02, 3.5);
    wilbur.armR.rotation.z = 2.9 + Math.sin(t * 7) * 0.06;
    wilbur.armL.rotation.z = -2.9 - Math.sin(t * 7 + 0.5) * 0.06;
    wilbur.armR.rotation.x = 0; wilbur.armL.rotation.x = 0;
    wilbur.pelvis.rotation.x = 0.12;
    wilbur.legL.rotation.x = 0; wilbur.legR.rotation.x = 0;
    wilbur.kneeL.rotation.x = 0.1; wilbur.kneeR.rotation.x = 0.1;
  } else {
    // jumped off: chases a few steps, then both-arms wave
    wilbur.root.position.set(x + 0.8, Math.abs(Math.sin(t * 6)) * 0.09, 5.5);
    wilbur.pelvis.rotation.x = 0;
    wilbur.armL.rotation.z = -2.6 + Math.sin(t * 10) * 0.22;
    wilbur.armR.rotation.z = 2.6 - Math.sin(t * 10) * 0.22;
    wilbur.armL.rotation.x = 0; wilbur.armR.rotation.x = 0;
    wilbur.legL.rotation.x = 0; wilbur.legR.rotation.x = 0;
    wilbur.kneeL.rotation.x = 0.1; wilbur.kneeR.rotation.x = 0.1;
  }

  // birds flap & bob
  for (const b of birds) {
    const f = Math.sin(t * 6 + b.phase) * 0.55 + 0.12;
    b.wl.rotation.z = f; b.wr.rotation.z = -f;
    b.g.position.y = b.y0 + Math.sin(t * 1.4 + b.phase) * 0.6;
  }
}

function updateCamera(t) {
  if (t < 12) {
    // WORKSHOP
    if (t < 6) {
      const k = t / 6;
      camPos.set(WS.x - 4.4 + k * 0.6, 2.05 - k * 0.15, WS.z + 6.2 - k * 1.1);
      camLook.set(WS.x - 1.7, 1.30, WS.z + 1.4);
    } else {
      const k = sstep(6, 12, t);
      camPos.set(WS.x + 1.8 - k * 0.6, 1.7 - k * 0.1, WS.z + 4.6 - k * 1.0);
      camLook.set(WS.x - 0.3, 1.05, WS.z + 0.2);
    }
  } else {
    const { x, y } = flyerState(t);
    if (t < 15) {
      // aerial over sea toward beach
      const k = sstep(12, 15, t);
      camPos.set(lerp(46, 10, k), lerp(30, 11, k), lerp(-95, -26, k));
      camLook.set(lerp(-8, -21, k), lerp(4, 2.5, k), lerp(-10, 2, k));
    } else if (t < 17.2) {
      // ground: Wilbur grips wing on crate
      const k = (t - 15) / 2.2;
      camPos.set(-33.5 + k * 1.6, 2.4 - k * 0.2, 12.5 - k * 1.2);
      camLook.set(-23.8, 2.6, 3.4);
    } else if (t < 20.2) {
      // takeoff tracking
      camPos.set(x - 7.5, 2.0 + y * 0.65, 10.5);
      camLook.set(x + 1.2, 1.4 + y, 2);
    } else if (t < 23.2) {
      // side flight track
      camPos.set(x - 8.5, y * 0.5 + 2.4, 12.5 + Math.sin(t * 1.1) * 0.6);
      camLook.set(x + 0.5, y + 0.6, 2);
    } else if (t < 27) {
      // hero orbit
      const th = 2.2 + (t - 23.2) * 0.45;
      const R = 12;
      camPos.set(x + Math.cos(th) * R, y + 4.2 - (t - 23.2) * 0.28, 2 + Math.sin(th) * R * 0.9 + 2);
      camLook.set(x, y + 1.0, 2);
    } else {
      // pull back
      const k = t - 27;
      camPos.set(x + 9 + k * 1.5, y + 5.5, 2 + 15 + k * 2.5);
      camLook.set(x, y + 0.8, 2);
    }
  }
  camera.position.copy(camPos);
  camera.lookAt(camLook);
}

function updateDom(t) {
  setCap('DUA TUKANG SEPEDA', t, 1.2, 6.2);
  setCap('KITTY HAWK', t, 12.9, 15.6);
  setCap('17 DES 1903', t, 15.8, 19.2);
  setCap('12 DETIK!', t, 23.4, 28.1);

  // flight timer: count-up from liftoff, x3.5 speed, freeze at 12
  if (t >= 18.6 && t <= 28.2) {
    timerEl.style.display = 'block';
    const n = Math.floor(clamp((t - 18.6) * 3.5, 0, 12));
    timerEl.textContent = '00:' + String(n).padStart(2, '0');
    const s = t >= 23.2 ? 1 + Math.sin((t - 23.2) * 9) * 0.08 : 1;
    timerEl.style.transform = `translateX(-50%) scale(${s.toFixed(3)})`;
  } else {
    timerEl.style.display = 'none';
  }

  placeLabel(labOrv, pilot.head, 0.85, t, 15.4, 18.9, -180);
  placeLabel(labWil, wilbur.head, 0.5, t, 15.4, 18.9, 60);

  fadeEl.style.opacity = Math.max(1 - sstep(0, 0.35, t), sstep(28.05, 28.5, t)).toFixed(3);
}

// ---------- entry point ----------
window.renderAt = function (t) {
  animWorkshop(t);
  if (t >= 12) updateSea(t);
  animBeach(t);
  updateCamera(t);
  camera.updateMatrixWorld();
  camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  updateDom(t);
  renderer.render(scene, camera);
};
window.__ready = true;
