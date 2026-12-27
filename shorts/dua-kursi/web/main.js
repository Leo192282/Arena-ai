// Renderer + sets for "Dua Kursi di Rapat Kampung".
// Three.js r160 / WebGL2 (SwiftShader in the sandbox). Real 3D geometry for every
// set: plank floors, board walls, hanging lamps with shadows, a foggy night road
// and a bus. Characters are vector-drawn cards standing in that space (same
// technique as the installed kit) with depth occlusion, cast shadows and the
// two-pass ink outline.
import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import { SHOTS, TOTAL, shotAt, camAt, dofAt, LIGHTS, lightFor, actorsAt, worldAt, fxAt, captionAt } from './story.js';

const Q = new URLSearchParams(location.search);
const W = +Q.get('w') || 1080, H = +Q.get('h') || 1920;   // ?w=540&h=960 for fast previews
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.05, 900);
const rx = (a) => a * Math.PI / 180;

const grad = (() => { const d = new Uint8Array([90, 90, 90, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (opts) => new THREE.MeshToonMaterial({ gradientMap: grad, ...opts });
const texM = (c, rx_ = 1, ry_ = 1, color = '#ffffff') => toon({ map: P.tex(c, rx_, ry_), color });
const M = {
  plank: texM(P.planks(1), 1, 6), plankF: texM(P.planks(5), 2, 2), beam: texM(P.beam(2), 1, 2), beamDark: texM(P.beam(3, [40, 28, 18]), 1, 2),
  dirt: texM(P.dirt(7), 6, 30), stone: texM(P.stone(4), 1, 1), plaster: texM(P.plaster(8), 1, 1), roof: texM(P.roof(9), 2, 2),
  wood: toon({ color: '#8a6134' }), woodDark: toon({ color: '#5b3d22' }), iron: toon({ color: '#4a4a4e' }), paper: toon({ color: '#efe6cf' }),
  white: toon({ color: '#f4f1e8' }), black: toon({ color: '#1a1a1f' }), brass: toon({ color: '#c9a15a' }), glass: toon({ color: '#1d2b3d' }),
  leaf: toon({ color: '#31502e' }), trunk: toon({ color: '#3a2b1e' }), cup: toon({ color: '#e8e2d4' }),
};
const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene, opts = {}) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = opts.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
};
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cy = (r1, r2, h, s = 10) => new THREE.CylinderGeometry(r1, r2, h, s);

// ---------- ink / nd contract ----------
const ndMat = new THREE.ShaderMaterial({
  vertexShader: `varying vec3 vN; varying float vD; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `varying vec3 vN; varying float vD; void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*.5+.5, vD); }`,
  side: THREE.DoubleSide,
});
const cardNd = (map) => new THREE.ShaderMaterial({
  uniforms: { map: { value: map } },
  vertexShader: `varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vD; void main(){ if(texture2D(map,vUv).a<.5) discard; gl_FragColor=vec4(0.,0.,0.,vD); }`,
  side: THREE.DoubleSide,
});

// ---------- sky ----------
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 24, 12), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 top, hor; varying vec3 vP; void main(){ float h = clamp(vP.y,0.,1.); vec3 c = mix(hor, top, pow(h,.55)); if(vP.y<0.) c = hor; gl_FragColor = vec4(c,1.); }`,
}));
sky.userData.sky = true; scene.add(sky);

// ---------- lights ----------
const hemi = new THREE.HemisphereLight('#ffffff', '#6b6b6b', 1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffffff', 2); sun.castShadow = true;
sun.shadow.mapSize.set(640, 640); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2;
scene.add(sun); scene.add(sun.target);
scene.fog = new THREE.Fog('#0b0d14', 6, 40);

// =====================  SETS  =====================
const world = new THREE.Group(); scene.add(world);
const SETS = {};
const toggles = (g, on) => { if (g) g.visible = on; };

// ---- props ---------------------------------------------------------------
function woodenChair(x, z, ry = 0, y = 0, tint = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; world.add(g);
  const matSeat = tint === 1 ? M.wood : toon({ color: '#6d4a28' });
  add(box(0.46, 0.06, 0.46), matSeat, 0, 0.44, 0, g);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(box(0.055, 0.44, 0.055), matSeat, sx * 0.19, 0.22, sz * 0.19, g);
  for (let i = 0; i < 2; i++) add(box(0.46, 0.07, 0.05), matSeat, 0, 0.62 + i * 0.16, -0.2, g);
  for (const sx of [-1, 1]) add(box(0.055, 0.42, 0.055), matSeat, sx * 0.19, 0.6, -0.2, g);
  return g;
}
function bench(x, z, w = 3.4, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; world.add(g);
  add(box(w, 0.08, 0.34), M.beam, 0, 0.44, 0, g);
  add(box(w, 0.07, 0.06), M.beam, 0, 0.74, -0.22, g);
  for (let i = -1; i <= 1; i++) add(box(0.07, 0.44, 0.3), M.beamDark, i * w * 0.4, 0.22, 0, g);
  return g;
}
function cup(x, y, z) {
  const g = new THREE.Group(); g.position.set(x, y, z); world.add(g);
  add(cy(0.035, 0.028, 0.08, 12), M.cup, 0, 0.04, 0, g);
  return g;
}

// ---- 1. LEO'S BEDROOM ----------------------------------------------------
const room = new THREE.Group(); world.add(room); SETS.room = room;
{
  const Wd = 4.6, D = 4.6, Ht = 2.7;
  add(new THREE.PlaneGeometry(Wd, D), M.plankF, 0, 0, 0, room, { cast: false }).rotation.x = -Math.PI / 2;
  add(box(Wd, Ht, 0.1), M.plank, 0, Ht / 2, -D / 2, room);                                     // back wall
  add(box(0.1, Ht, D), M.plank, -Wd / 2, Ht / 2, 0, room);
  add(box(0.1, Ht, D), M.plank, Wd / 2, Ht / 2, 0, room);
  add(box(Wd, 0.1, D), M.plank, 0, Ht, 0, room, { cast: false });                              // ceiling
  // window on the back wall with night sky + stars
  add(box(1.5, 1.0, 0.05), toon({ color: '#101a2e' }), -0.85, 1.62, -D / 2 + 0.07, room, { cast: false });
  add(box(1.6, 1.1, 0.04), M.woodDark, -0.85, 1.62, -D / 2 + 0.05, room);
  add(box(0.05, 1.1, 0.06), M.white, -0.85, 1.62, -D / 2 + 0.09, room, { cast: false });
  add(box(1.6, 0.05, 0.06), M.white, -0.85, 1.62, -D / 2 + 0.09, room, { cast: false });
  // desk + lamp + the Buku Waktu
  add(box(1.7, 0.08, 0.78), M.wood, 0.35, 0.76, -1.45, room);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(box(0.07, 0.76, 0.07), M.woodDark, 0.35 + sx * 0.72, 0.38, -1.45 + sz * 0.3, room);
  add(cy(0.16, 0.2, 0.1, 14), M.brass, 1.0, 0.85, -1.7, room);
  add(cy(0.03, 0.03, 0.34, 8), M.iron, 1.0, 1.05, -1.7, room);
  const shade = add(cy(0.26, 0.13, 0.22, 16), toon({ color: '#e9d3a6', emissive: '#3a2a10', emissiveIntensity: 0.6 }), 0.95, 1.3, -1.62, room);
  shade.material.side = THREE.DoubleSide;
  var deskLight = new THREE.PointLight('#ffcf8a', 9, 7.5, 1.8);
  deskLight.position.set(0.93, 1.2, -1.55); deskLight.castShadow = false;
  deskLight.shadow.mapSize.set(512, 512); deskLight.shadow.bias = -0.002;
  room.add(deskLight);
  const book = new THREE.Group(); book.position.set(-0.1, 0.81, -1.35); book.rotation.y = 0.22; room.add(book);
  add(box(0.34, 0.055, 0.24), toon({ color: '#6b3f1d' }), 0, 0.028, 0, book);   // brown cover: BUKU WAKTU
  add(box(0.31, 0.03, 0.21), M.paper, 0, 0.03, 0, book, { cast: false });
  add(box(0.06, 0.058, 0.055), M.brass, -0.15, 0.028, 0, book, { cast: false });
  SETS.book = book;
  // chair Leo sits on, bed, shelf, posters
  add(box(0.5, 0.06, 0.5), M.wood, 0.35, 0.45, -0.72, room);
  add(box(0.5, 0.5, 0.06), M.wood, 0.35, 0.7, -0.96, room);
  add(box(1.1, 0.35, 2.0), M.white, 1.55, 0.35, 0.4, room);
  add(box(1.1, 0.12, 2.0), toon({ color: '#7a4f63' }), 1.55, 0.58, 0.4, room);
  add(box(0.7, 1.5, 0.35), M.woodDark, -1.95, 0.75, 0.6, room);
  for (let i = 0; i < 3; i++) add(box(0.12, 0.2, 0.05), toon({ color: ['#b5482c', '#2f5d8a', '#c9a15a'][i] }), -1.9, 0.6 + i * 0.3, 0.79, room, { cast: false });
  add(box(0.55, 0.7, 0.03), toon({ color: '#2f5d8a' }), 1.0, 1.8, -D / 2 + 0.09, room, { cast: false });
}

// ---- 2. BALAI DESA -------------------------------------------------------
const balai = new THREE.Group(); world.add(balai); SETS.balai = balai;
{
  const Wd = 9.5, D = 8, Ht = 3.5;
  add(box(Wd, 0.3, D), M.plankF, 0, 0.15, 0, balai, { cast: false });                     // raised floor
  add(box(Wd, Ht, 0.14), M.plank, 0, Ht / 2, -D / 2, balai);                              // back board wall
  add(box(0.14, Ht, D), M.plank, -Wd / 2, Ht / 2, 0, balai);
  add(box(0.14, Ht, D), M.plank, Wd / 2, Ht / 2, 0, balai);
  add(box(Wd, 0.14, D), M.beamDark, 0, Ht, 0, balai, { cast: false });                    // ceiling
  for (let i = -1; i <= 1; i++) add(box(0.26, Ht, 0.26), M.beamDark, i * 3.4, Ht / 2, -D / 2 + 0.4, balai);
  for (let i = -1; i <= 1; i++) add(box(Wd, 0.2, 0.2), M.beamDark, 0, Ht - 0.25, i * 2.4, balai, { cast: false });
  // front wall with a doorway you can actually see through
  for (const sx of [-1, 1]) add(box(Wd / 2 - 1.05, Ht, 0.14), M.plank, sx * (Wd / 4 + 0.53), Ht / 2, D / 2, balai);
  add(box(2.1, Ht - 2.45, 0.14), M.plank, 0, 2.45 + (Ht - 2.45) / 2, D / 2, balai);
  for (const sx of [-1, 1]) add(box(0.12, 2.45, 0.18), M.woodDark, sx * 1.02, 1.22, D / 2, balai, { cast: false });
  // hanging lamps (three), warm + shadow
  const lamps = [];
  for (const [lx, lz] of [[-3.2, -1.6], [3.2, -1.6], [0, -3.2]]) {
    add(cy(0.02, 0.02, 1.0, 6), M.iron, lx, Ht - 0.5, lz, balai, { cast: false });
    const sh = add(cy(0.36, 0.16, 0.28, 16), toon({ color: '#c9b184', emissive: '#2a1f0d', emissiveIntensity: 0.5 }), lx, Ht - 1.0, lz, balai);
    sh.material.side = THREE.DoubleSide;
    const pl = new THREE.PointLight('#ffbf7a', 7, 11, 1.7); pl.position.set(lx, Ht - 1.05, lz);
    pl.castShadow = false;
    balai.add(pl); lamps.push(pl);
  }
  SETS.lamps = lamps;
  // leader's table + the TWO EMPTY CHAIRS in front of it
  add(box(2.4, 0.1, 0.8), M.woodDark, 0, 1.02, -2.9, balai);
  for (const sx of [-1, 1]) add(box(0.1, 1.0, 0.1), M.woodDark, sx * 1.05, 0.62, -2.9, balai);
  SETS.chairs = [woodenChair(-0.95, -1.45, 0.06, 0.3), woodenChair(0.95, -1.45, -0.05, 0.3)];
  SETS.cups = [cup(-0.95, 0.74, -1.15), cup(0.95, 0.74, -1.15)];
  // crowd benches
  SETS.benches = [];
  for (let r = 0; r < 2; r++) for (const sx of [-1, 1]) SETS.benches.push(bench(sx * 3.15, -1.1 + r * 1.2, 2.6));
  // wall decoration: banner text board
  add(box(2.2, 0.9, 0.05), M.paper, -3.4, 2.5, -D / 2 + 0.12, balai, { cast: false });
  add(box(2.2, 0.9, 0.05), M.paper, 3.4, 2.5, -D / 2 + 0.12, balai, { cast: false });
}

// ---- 3. NIGHT ROAD + GAPURA (1990) --------------------------------------
const road = new THREE.Group(); world.add(road); SETS.road = road;
{
  const ground = add(new THREE.PlaneGeometry(120, 120), M.dirt, 0, 0, 0, road, { cast: false });
  ground.rotation.x = -Math.PI / 2;
  add(new THREE.PlaneGeometry(5.2, 90), toon({ color: '#3a3128' }), 0, 0.012, -12, road, { cast: false }).rotation.x = -Math.PI / 2;
  // gapura: two stone pillars + timber beam
  for (const sz of [-3.0, 3.0]) {
    add(box(0.9, 3.4, 0.9), M.stone, -7.5, 1.7, sz, road);
    add(box(1.2, 0.24, 1.2), M.stone, -7.5, 3.5, sz, road);
    add(box(0.9, 3.4, 0.9), M.stone, 7.5, 1.7, sz, road);
    add(box(1.2, 0.24, 1.2), M.stone, 7.5, 3.5, sz, road);
  }
  add(box(17, 0.5, 0.7), M.beamDark, 0, 3.8, -3.0, road);
  add(box(17, 0.5, 0.7), M.beamDark, 0, 3.8, 3.0, road);
  add(box(1.5, 0.5, 0.9), M.roof, 0, 4.2, 0, road);
  // village houses behind (silhouettes with one lit window each)
  const hs = [[-14, -9, 5, 3.6], [-9.5, -13, 4.4, 3.2], [-19, -4, 4.6, 3.4], [11, -11, 5, 3.4], [16, -5, 4.2, 3.0], [8, -16, 4.6, 3.2]];
  for (const [hx, hz, hw, hh] of hs) {
    add(box(hw, hh, hw * 0.9), M.plaster, hx, hh / 2, hz, road);
    const rf = add(new THREE.ConeGeometry(hw * 0.78, 1.9, 4), M.roof, hx, hh + 0.9, hz, road); rf.rotation.y = Math.PI / 4;
    add(box(0.6, 0.6, 0.06), toon({ color: '#ffcf8a', emissive: '#ffb457', emissiveIntensity: 1.2 }), hx + hw * 0.2, hh * 0.6, hz + hw * 0.46, road, { cast: false });
  }
  // lamp post at the gate
  add(cy(0.08, 0.09, 3.2, 8), M.iron, -5.6, 1.6, 3.6, road);
  const lp = new THREE.PointLight('#ffb765', 6, 14, 1.6); lp.position.set(-5.6, 3.3, 3.6); road.add(lp);
  add(new THREE.SphereGeometry(0.16, 10, 8), toon({ color: '#ffe3b0', emissive: '#ffc36b', emissiveIntensity: 1.6 }), -5.6, 3.3, 3.6, road, { cast: false });
  // the night bus
  const bus = new THREE.Group(); bus.position.set(0.3, 0, 8.5); bus.rotation.y = Math.PI; road.add(bus);
  add(box(2.3, 2.1, 7.0), toon({ color: '#8f6a3a' }), 0, 1.28, 0, bus);
  add(box(2.34, 0.5, 7.02), toon({ color: '#936f3d' }), 0, 2.15, 0, bus);
  for (let i = 0; i < 4; i++) add(box(2.36, 0.62, 1.3), M.glass, 0, 1.75, -2.4 + i * 1.6, bus, { cast: false });
  add(box(1.9, 0.7, 0.08), M.black, 0.6, 2.2, 3.52, bus, { cast: false });   // destination board
  add(box(0.1, 1.8, 1.0), toon({ color: '#6d4f2c' }), 1.16, 1.2, -1.7, bus, { cast: false }); // door
  for (const sz of [-2.3, 2.3]) for (const sx of [-1.16, 1.16]) {
    const wh = add(cy(0.5, 0.5, 0.24, 14), M.black, sx, 0.5, sz, bus); wh.rotation.z = Math.PI / 2;
  }
  for (const sx of [-0.75, 0.75]) {
    add(new THREE.SphereGeometry(0.17, 12, 8), toon({ color: '#fff1c9', emissive: '#ffe9b0', emissiveIntensity: 2.2 }), sx, 0.95, 3.55, bus, { cast: false });
  }
  var busLight = new THREE.SpotLight('#ffe3ad', 40, 34, 0.62, 0.55, 1.4);
  busLight.position.set(0, 1.0, 3.6); busLight.target.position.set(0, 0.4, 16);
  bus.add(busLight); bus.add(busLight.target);
  var busHalo = new THREE.SpotLight('#ffd79a', 12, 26, 1.0, 0.9, 1.2);
  busHalo.position.set(0, 1.4, 3.4); busHalo.target.position.set(0, 0.6, 14);
  bus.add(busHalo); bus.add(busHalo.target);
  const cabin = new THREE.PointLight('#ffd9a0', 7, 8, 1.6); cabin.position.set(0, 1.9, 0); bus.add(cabin);
  for (const sx of [-0.8, 0.8]) add(new THREE.SphereGeometry(0.12, 10, 8), toon({ color: '#ff6a5a', emissive: '#ff3b2b', emissiveIntensity: 2 }), sx, 0.9, -3.53, bus, { cast: false });
  SETS.bus = bus; SETS.busLight = busLight; SETS.cabin = cabin;
}

// ---- 4. FOREST ROAD ------------------------------------------------------
const forest = new THREE.Group(); world.add(forest); SETS.forest = forest;
{
  add(new THREE.PlaneGeometry(140, 140), toon({ color: '#2c2a24' }), 0, 0, 0, forest, { cast: false }).rotation.x = -Math.PI / 2;
  const roadM = add(new THREE.PlaneGeometry(4.6, 120), toon({ color: '#4a4238' }), 0, 0.015, -30, forest, { cast: false }); roadM.rotation.x = -Math.PI / 2;
  // wet wheel ruts that stop dead
  for (const sx of [-0.7, 0.7]) {
    add(new THREE.PlaneGeometry(0.42, 16), toon({ color: '#2a2118' }), sx, 0.02, -2, forest, { cast: false }).rotation.x = -Math.PI / 2;
  }
  // trees
  const rnd = P.rng(21);
  for (let i = 0; i < 46; i++) {
    const side = i % 2 ? 1 : -1, z = 6 - i * 1.5 + rnd() * 4, x = side * (3.6 + rnd() * 9);
    const h = 5 + rnd() * 5;
    add(cy(0.13, 0.22, h, 6), M.trunk, x, h / 2, z, forest);
    const c = add(new THREE.ConeGeometry(1.6 + rnd(), h * 0.8, 7), M.leaf, x, h * 0.9, z, forest);
  }
  // torches held by the search party
  SETS.torches = [];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group(); g.position.set(-3.4 + i * 3.2, 0, 1.6 - i * 0.8); forest.add(g);
    add(cy(0.035, 0.045, 1.3, 6), M.woodDark, 0, 0.65, 0, g);
    const fl = add(new THREE.SphereGeometry(0.13, 10, 8), toon({ color: '#ffb457', emissive: '#ff9a2e', emissiveIntensity: 2 }), 0, 1.42, 0, g, { cast: false });
    const pl = new THREE.PointLight('#ffa64d', 5, 9, 1.8); pl.position.set(0, 1.45, 0); g.add(pl);
    SETS.torches.push({ g, fl, pl });
  }
}

// set visibility + per-set atmosphere, driven by story.js worldAt()
const setVis = { room: false, balai: false, road: false, forest: false };
function worldState(S, f) {
  toggles(room, S.set === 'room'); toggles(balai, S.set === 'balai');
  toggles(road, S.set === 'road'); toggles(forest, S.set === 'forest');
  sky.visible = S.set !== 'balai' && S.set !== 'room';
  // props driven by the story
  if (SETS.bus) { SETS.bus.position.z = 8.5 - (S.busRoll || 0) * 24; SETS.busLight.intensity = (S.busLight ?? 1) * 40; }
  if (SETS.cups) for (let i = 0; i < 2; i++) SETS.cups[i].visible = !!S.cups;
  if (SETS.book) SETS.book.rotation.y = 0.22 + (S.bookOpen || 0) * 0.5;
  if (SETS.torches) for (let i = 0; i < SETS.torches.length; i++) {
    const t = SETS.torches[i]; t.pl.intensity = 4 + Math.sin(f * 0.7 + i) * 1.2;
    t.fl.scale.setScalar(1 + Math.sin(f * 0.9 + i * 2) * 0.12);
  }
}

// ---------- cards ----------
const CW = 1040, CH = 1400, CM = 2.25;
const cardGeo = new THREE.PlaneGeometry(CM * (CW / CH), CM); cardGeo.translate(0, CM / 2 - CM * 0.012, 0);
const blobTex = P.tex(P.radial('20,14,30', 0.6));
class Card {
  constructor() {
    const c = document.createElement('canvas'); c.width = CW; c.height = CH; this.c = c; this.g = c.getContext('2d');
    this.t = new THREE.CanvasTexture(c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 4;
    this.mat = new THREE.MeshBasicMaterial({ map: this.t, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, fog: true });
    this.mesh = new THREE.Mesh(cardGeo, this.mat); this.mesh.userData.nd = cardNd(this.t); this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.t, alphaTest: 0.5 });
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, fog: true }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.userData.ndSkip = true; this.blob.renderOrder = 1;
    scene.add(this.mesh); scene.add(this.blob); allMeshes.push(this.mesh, this.blob); this.key = ''; this.mesh.visible = this.blob.visible = false;
  }
  draw(key, fn) {
    if (key === this.key) return; this.key = key;
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CW, CH);
    g.setTransform(CW / 520, 0, 0, CH / 700, 0, 0);   // rig space 520 x 700
    fn(new T.Pen(g)); this.t.needsUpdate = true;
  }
}
const allMeshes = [];
const cards = []; const getCard = (i) => cards[i] || (cards[i] = new Card());

// ---------- post ----------
const rtColor = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const rtNd = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const rtInk = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsGeo = new THREE.PlaneGeometry(2, 2);
const fs = (mat) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(fsGeo, mat)); return s; };
const inkU = { col: { value: rtColor.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, px: { value: 1.6 }, sat: { value: 1.08 },
  lift: { value: new THREE.Color(0, 0, 0) }, gain: { value: new THREE.Color(1, 1, 1) }, vig: { value: 0.24 }, flash: { value: 0 } };
const inkScene = fs(new THREE.ShaderMaterial({ uniforms: inkU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D col, nd; uniform vec2 res; uniform float px, sat, vig, flash; uniform vec3 lift, gain; varying vec2 vUv;
  float edgeAt(vec2 uv, float r){
    vec4 c = texture2D(nd, uv); if (dot(c.rgb,c.rgb) < .01) return 0.; float d = c.a; vec3 n = c.rgb*2.-1.;
    float e = 0.; float rr = r * clamp(7./d, .62, 1.25);
    for (int i=0;i<8;i++){ float a = float(i)*.785398 + (i>3 ? .39 : 0.); float k = i>3 ? .55 : 1.;
      vec2 o = vec2(cos(a), sin(a))*rr*k/res; vec4 s = texture2D(nd, uv+o);
      float ds = s.a; bool card = dot(s.rgb,s.rgb) < .01;
      if (card && ds > 0.) continue;
      if (card) ds = 1e4;
      vec3 ns = s.rgb*2.-1.;
      e = max(e, smoothstep(.006, .02, (ds - d)/d));
      if (!card && abs(ds-d)/d < .06) e = max(e, smoothstep(.88, .72, dot(n, ns)) * .9);
    }
    return e * (1. - smoothstep(140., 520., d)*.8);
  }
  void main(){
    vec3 c = texture2D(col, vUv).rgb;
    float e = edgeAt(vUv, px);
    c = mix(c, vec3(.012,.01,.014), e);
    if (flash < -0.5) c = vec3(e);
    float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat);
    c = c*gain + lift;
    vec2 q = vUv-.5; c *= 1. - vig*dot(q*vec2(1.,.75), q*vec2(1.,.75))*2.2;
    c = mix(c, vec3(1.), flash);
    gl_FragColor = vec4(c,1.); }` }));
const dofU = { src: { value: rtInk.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, focus: { value: 5 }, cinf: { value: 0 }, near: { value: 1 } };
const dofScene = fs(new THREE.ShaderMaterial({ uniforms: dofU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D src, nd; uniform vec2 res; uniform float focus, cinf, near; varying vec2 vUv;
  float coc(vec2 uv){ float d = texture2D(nd, uv).a; if (d <= 0.) d = 2000.; float k = 1. - focus/d; return k > 0. ? cinf*k : min(-k*cinf*near, cinf*1.4); }
  void main(){
    float c0 = coc(vUv);
    if (cinf < .5 || c0 < .6) { gl_FragColor = linearToOutputTexel(vec4(texture2D(src, vUv).rgb, 1.)); return; }
    vec3 acc = vec3(0.); float wsum = 0.;
    for (int i=0;i<16;i++){ float fi = float(i); float r = sqrt((fi+.5)/16.); float a = fi*2.39996;
      vec2 o = vec2(cos(a), sin(a))*r*c0/res; float cs = coc(vUv+o);
      float w = smoothstep(r*c0-1.5, r*c0+.5, cs + .5);
      acc += texture2D(src, vUv+o).rgb*w; wsum += w; }
    gl_FragColor = linearToOutputTexel(vec4(acc/max(wsum,1e-3), 1.)); }` }));

// ---------- captions / title cards (drawn into the same WebGL canvas) ----------
const capCv = document.createElement('canvas'); capCv.width = W; capCv.height = H;
const capCtx = capCv.getContext('2d');
const capTex = new THREE.CanvasTexture(capCv); capTex.colorSpace = THREE.SRGBColorSpace;
const capScene = new THREE.Scene();
capScene.add(new THREE.Mesh(fsGeo, new THREE.MeshBasicMaterial({ map: capTex, transparent: true, depthTest: false, depthWrite: false })));
const capCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
function drawCaptions(f) {
  const list = captionAt(f) || [];
  capCtx.clearRect(0, 0, W, H);
  if (!list.length) { capTex.needsUpdate = true; return; }
  for (const c of list) {
    const size = c.size || 76;
    capCtx.font = `900 ${size}px sans-serif`;
    capCtx.textAlign = c.align || 'center';
    capCtx.lineJoin = 'round';
    const x = c.x ?? W / 2, y = c.y ?? 1450;
    capCtx.save();
    if (c.box) {
      const w = capCtx.measureText(c.t).width + size * 0.8, h = size * 1.55;
      capCtx.globalAlpha = c.alpha ?? 0.9;
      capCtx.fillStyle = c.box; const bx = c.align === 'left' ? x - size * 0.4 : x - w / 2;
      capCtx.fillRect(bx, y - h * 0.72, w, h);
      capCtx.globalAlpha = 1;
    }
    capCtx.lineWidth = size * 0.16; capCtx.strokeStyle = c.stroke || '#101014';
    capCtx.strokeText(c.t, x, y);
    capCtx.fillStyle = c.fill || '#fff8ea';
    capCtx.fillText(c.t, x, y);
    capCtx.restore();
  }
  capTex.needsUpdate = true;
}

// ---------- per frame ----------
const tmpV = new THREE.Vector3();
function applyLight(L, f) {
  hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemi;
  sun.color.set(L.sun); sun.intensity = L.sunI;
  scene.fog.color.set(L.fog); scene.fog.near = L.fogNear; scene.fog.far = L.fogFar;
  skyU.top.value.set(L.skyTop); skyU.hor.value.set(L.skyHor);
  inkU.sat.value = L.sat ?? 1.08; inkU.gain.value.set(L.gain || '#ffffff'); inkU.lift.value.set(L.lift || '#000000');
}
function placeSun(L, focus) {
  const az = rx(L.az), el = rx(L.el);
  tmpV.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  sun.position.copy(focus).addScaledVector(tmpV, 60); sun.target.position.copy(focus);
  const ext = L.shadowExt || 12, sc = sun.shadow.camera;
  sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 160; sc.updateProjectionMatrix();
}
function drawActors(list, cam) {
  cards.forEach((c) => { c.mesh.visible = c.blob.visible = false; });
  list.forEach((a, i) => {
    const c = getCard(i);
    c.draw(a.key, a.draw);
    c.mesh.visible = true; c.mesh.position.set(a.x, a.y, a.z);
    const s = a.s || 1; c.mesh.scale.set(s * (a.flip ? -1 : 1), s, s);
    const face = a.billboard === false ? (a.yaw || 0) : Math.atan2(cam.position.x - a.x, cam.position.z - a.z) + (a.yaw || 0);
    c.mesh.rotation.set(0, face, a.roll || 0);
    c.mat.color.set(a.tint || '#ffffff'); c.mat.opacity = a.alpha ?? 1;
    c.mesh.castShadow = a.shadow !== false && (a.alpha ?? 1) > 0.9;
    c.mesh.renderOrder = a.order || 2;
    if (a.blob !== false && (a.alpha ?? 1) > 0.5) {
      c.blob.visible = true; c.blob.position.set(a.x, a.y + 0.015, a.z);
      c.blob.scale.set(1.05 * s, 0.62 * s, 1);
    }
  });
}
// collect once: ~500 meshes, so the per-frame normal/depth pass is a plain loop
scene.traverse((o) => { if (o.isMesh) allMeshes.push(o); });
const swapForNd = (on) => {
  for (let i = 0; i < allMeshes.length; i++) {
    const o = allMeshes[i];
    if (on) {
      o.userData.mat0 = o.material;
      if (o.userData.ndSkip) { o.userData.vis0 = o.visible; o.visible = false; continue; }
      if (o.userData.sky) { o.userData.vis0 = o.visible; o.visible = false; continue; }
      o.material = o.userData.nd || ndMat;
    } else {
      o.material = o.userData.mat0;
      if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; }
    }
  }
};

window.renderFrame = (f) => {
  const S = shotAt(f), L = lightFor(S, f), C = camAt(f);
  applyLight(L, f);
  camera.position.set(...C.pos); camera.up.set(0, 1, 0); camera.lookAt(...C.look); camera.rotateZ(rx(C.roll || 0));
  camera.fov = C.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  worldState(worldAt(f), f);
  placeSun(L, new THREE.Vector3(...(C.shadowAt || C.look)));
  drawActors([...actorsAt(f, T), ...fxAt(f, T)], camera);
  sky.position.copy(camera.position);
  // pass A: colour
  renderer.setRenderTarget(rtColor); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  // pass B: normal + depth
  const fog = scene.fog; scene.fog = null; const sm = renderer.shadowMap.enabled;
  renderer.shadowMap.enabled = false; renderer.shadowMap.autoUpdate = false;
  swapForNd(true); renderer.setRenderTarget(rtNd); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); swapForNd(false);
  scene.fog = fog; renderer.shadowMap.enabled = sm; renderer.shadowMap.autoUpdate = true;
  // ink + grade
  const D = dofAt(f);
  inkU.px.value = 2.4; inkU.flash.value = C.flash || 0; inkU.vig.value = L.vig ?? 0.24;
  renderer.setRenderTarget(rtInk); renderer.render(inkScene, fsCam);
  // lens + captions
  dofU.focus.value = D.focus; dofU.cinf.value = D.cinf; dofU.near.value = D.near ?? 1;
  renderer.setRenderTarget(null); renderer.autoClear = true; renderer.render(dofScene, fsCam);
  drawCaptions(f);
  renderer.autoClear = false; renderer.render(capScene, capCam); renderer.autoClear = true;
  return true;
};
window.TOTAL = TOTAL;
window.ready = true;
