// "Kenapa Jantung Berdetak Kencang Pas Lari" - 3D explainer Short (Indonesian, ~1.5 min).
// Episode 3 fixes the stiff look of episodes 1-2: the host REALLY jogs SIDEWAYS across the
// park (profile stride visible: walk-cycle legs, hip bob, swinging bent arms), a friend jogs
// beside him, the park is full of figures/props (trees, bench sitter with phone, dog, lamps,
// houses), and the heart station pulses with a lub-dub beat driving blood along vessels.
import { createFilm } from './engine.js';
import { clamp, lerp, seg, smooth } from './lib.js';
import { add, std } from './props.js';
import { loadMan, manPose, HAND, rel, headCentre, chestPoint, HIP_STAND } from './cast.js';
import { makeVessel, makeFlow, makeArrow, wet } from './anatomy.js';

const film = await createFilm(), { scene, THREE } = film;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const L = (i) => film.line(i);
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// ---------- 1) park set: grass, path along x, trees, fence, lamps, bench, houses, hills, clouds
const grass = add(new THREE.PlaneGeometry(80, 80), std('#4e8f3a', 1), scene, 0, 0, 6);
grass.rotation.x = -Math.PI / 2; grass.castShadow = false;
const pathMat = std('#c9a86f', 0.95);
const pth = add(new THREE.BoxGeometry(30, 0.024, 1.8), pathMat, scene, 4, 0.012, -0.66);
pth.castShadow = false;
for (const sz of [-1, 1]) { const e = add(new THREE.BoxGeometry(30, 0.032, 0.07), std('#a9855a', 0.95), scene, 4, 0.014, -0.66 + sz * 0.85); e.castShadow = false; }
const dashMat = std('#efe6cf', 0.9);
for (let x = -8; x < 17; x += 1.3) { const d = add(new THREE.BoxGeometry(0.4, 0.028, 0.09), dashMat, scene, x, 0.016, -0.66); d.castShadow = false; }

const foliageGroups = [];
function tree(x, z, s, i) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  add(new THREE.CylinderGeometry(0.045 * s, 0.075 * s, 0.95 * s, 8), std('#7a5230', 0.95), g, 0, 0.47 * s, 0);
  const fol = new THREE.Group(); fol.position.y = 0.9 * s; g.add(fol);
  const greens = ['#4e8f3a', '#5fa344', '#3f7d34'];
  const m = std(greens[i % 3], 1);
  add(new THREE.SphereGeometry(0.44 * s, 14, 10), m, fol, 0, 0.42 * s, 0);
  add(new THREE.SphereGeometry(0.30 * s, 12, 9), m, fol, 0.30 * s, 0.22 * s, 0.08 * s);
  add(new THREE.SphereGeometry(0.27 * s, 12, 9), m, fol, -0.28 * s, 0.26 * s, -0.06 * s);
  add(new THREE.SphereGeometry(0.25 * s, 12, 9), m, fol, 0.02 * s, 0.78 * s, 0);
  foliageGroups.push({ g: fol, ph: i * 1.7 });
}
let ti = 0;
for (let i = 0, x = -9; x < 17; x += 2.2, i++) {
  tree(x + hash(ti * 3 + 1) * 0.9, -2.0 - hash(ti * 5 + 2) * 0.4, 1.0 + hash(ti * 7 + 3) * 0.55, ti++);
  if (i % 2) tree(x + 1.1, -3.3 - hash(ti * 5 + 2) * 0.6, 1.15 + hash(ti * 7 + 3) * 0.5, ti++);
}
tree(-8.6, -0.15, 1.3, 90); tree(14.6, -0.12, 1.25, 91);   // foreground framing trees beyond both ends of the run
// bushes, flowers, grass tufts along the back of the path
const bushMat = std('#3e7031', 1);
for (let i = 0; i < 16; i++) {
  const b = add(new THREE.SphereGeometry(0.20 + hash(i * 11) * 0.1, 10, 8), bushMat, scene, -8 + i * 1.5 + hash(i * 13) * 0.5, 0.13, -1.30 + hash(i * 17) * 0.3);
  b.scale.set(1.2, 0.65, 0.9);
}
const flowerMats = [std('#e85d75', 0.7), std('#f5c542', 0.7), std('#ffffff', 0.7), std('#e88ac0', 0.7)];
for (let i = 0; i < 36; i++) {
  add(new THREE.SphereGeometry(0.032, 8, 6), flowerMats[i % 4], scene, -8 + hash(i * 23) * 24, 0.06, -1.14 + hash(i * 19) * 0.3);
}
const tuftMats = [std('#6db34e', 1), std('#4e8f3a', 1)];
for (let i = 0; i < 40; i++) {
  add(new THREE.ConeGeometry(0.045, 0.15, 6), tuftMats[i % 2], scene, -8 + hash(i * 31) * 24, 0.07, -1.2 + hash(i * 29) * 0.55);
}
// foreground flowers/tufts between camera and path (they stream past while jogging)
for (let i = 0; i < 26; i++) {
  add(new THREE.SphereGeometry(0.034, 8, 6), flowerMats[i % 4], scene, -8 + hash(i * 37) * 25, 0.06, 0.35 + hash(i * 41) * 0.55);
  add(new THREE.ConeGeometry(0.05, 0.16, 6), tuftMats[i % 2], scene, -8 + hash(i * 43) * 25, 0.08, 0.3 + hash(i * 47) * 0.6);
}
// back fence
const fenceMat = std('#8a6844', 0.9);
for (let x = -9; x < 17; x += 1.9) add(new THREE.CylinderGeometry(0.03, 0.03, 0.85, 8), fenceMat, scene, x, 0.42, -1.42);
add(new THREE.BoxGeometry(27, 0.05, 0.05), fenceMat, scene, 4, 0.64, -1.42);
add(new THREE.BoxGeometry(27, 0.05, 0.05), fenceMat, scene, 4, 0.38, -1.42);
// lamps behind the path
const lampMat = std('#37474f', 0.5, 0.6), globeMat = std('#fff3c4', 0.4, 0, { emissive: '#ffdf8a', emissiveIntensity: 0.3 });
for (let x = -7; x < 16; x += 5.5) {
  add(new THREE.CylinderGeometry(0.025, 0.04, 2.1, 8), lampMat, scene, x, 1.05, -1.18);
  add(new THREE.SphereGeometry(0.09, 12, 9), globeMat, scene, x, 2.18, -1.18);
}
// bench by the start of the run (the host jogs past it)
const benchMat = std('#9c6b43', 0.85), benchIron = std('#33404a', 0.6, 0.4);
const BX = -4.6, BZ = -1.30;
for (const dz of [-0.09, 0, 0.09]) add(new THREE.BoxGeometry(1.05, 0.035, 0.085), benchMat, scene, BX, 0.45, BZ + dz);
for (const dy of [0.66, 0.82]) { const b = add(new THREE.BoxGeometry(1.05, 0.08, 0.03), benchMat, scene, BX, dy, BZ - 0.14); b.rotation.x = -0.15; }
for (const dx of [-0.45, 0.45]) {
  add(new THREE.BoxGeometry(0.06, 0.45, 0.30), benchIron, scene, BX + dx, 0.225, BZ);
  const p = add(new THREE.BoxGeometry(0.05, 0.55, 0.05), benchIron, scene, BX + dx, 0.68, BZ - 0.16); p.rotation.x = -0.15;
}
// phone in the sitter's lap
const phone = new THREE.Group(); phone.position.set(BX, 0.63, BZ + 0.32); phone.rotation.x = -0.55; scene.add(phone);
add(new THREE.BoxGeometry(0.075, 0.125, 0.012), std('#22303c', 0.4), phone, 0, 0, 0);
const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.062, 0.11), new THREE.MeshBasicMaterial({ color: 0xbfe9ff }));
screen.position.z = 0.0075; phone.add(screen);
// houses + hills + sun + clouds
function house(x, z, yaw, wallC, roofC) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; scene.add(g);
  add(new THREE.BoxGeometry(1.25, 0.95, 1.05), std(wallC, 0.9), g, 0, 0.475, 0);
  const roof = add(new THREE.ConeGeometry(1.08, 0.6, 4), std(roofC, 0.85), g, 0, 1.25, 0); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.82);
  add(new THREE.BoxGeometry(0.16, 0.4, 0.16), std('#9a9a9a', 0.9), g, 0.35, 1.32, -0.15);
  add(new THREE.BoxGeometry(0.24, 0.5, 0.03), std('#6b4630', 0.9), g, 0.15, 0.25, 0.54);
  const winM = std('#cfe8ff', 0.3, 0, { emissive: '#9fc8e8', emissiveIntensity: 0.25 });
  add(new THREE.BoxGeometry(0.26, 0.26, 0.03), winM, g, -0.35, 0.55, 0.54);
  add(new THREE.BoxGeometry(0.26, 0.26, 0.03), winM, g, 0.38, 0.55, 0.54);
}
house(-7.8, -3.6, 0.25, '#f2d8a7', '#c25e46');
house(11.5, -3.4, -0.15, '#bfe0f2', '#7a5a8e');
const hillMat = std('#6fae56', 1);
for (const [hx, hz, hr] of [[-5, -6.5, 2.6], [0.5, -7.5, 3.1], [6, -6, 2.2]]) {
  const h = add(new THREE.SphereGeometry(hr, 18, 12), hillMat, scene, hx, 0, hz); h.scale.set(1.4, 0.42, 0.8); h.castShadow = false;
}
const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffd94d, fog: false }));
sunDisc.position.set(2.2, 2.9, -6); scene.add(sunDisc);
const clouds = [];
function cloud(x, y, z, s, i) {
  const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
  const m = std('#ffffff', 1);
  for (const [cx, cy, r] of [[0, 0, 0.32], [0.3, -0.04, 0.24], [-0.3, -0.05, 0.22], [0.08, 0.13, 0.22]]) {
    const b = add(new THREE.SphereGeometry(r * s, 12, 9), m, g, cx * s, cy * s, 0); b.scale.y = 0.55; b.castShadow = false;
  }
  clouds.push({ g, x0: x, sp: 0.6 + hash(i * 7) * 0.7, ph: i * 2.1 });
}
cloud(-5.5, 2.6, -5.5, 1.1, 0); cloud(-1, 3.0, -6.5, 1.4, 1); cloud(3.5, 2.4, -5, 0.9, 2);

// ---------- dog by the bench (tail wags, head tilts: alive, not a statue)
const dog = new THREE.Group(); dog.position.set(-5.38, 0, -1.02); dog.rotation.y = 0.7; scene.add(dog);
const dogMat = std('#b07a4a', 0.9), dogDark = std('#2b211c', 0.8);
const dogBody = add(new THREE.SphereGeometry(0.11, 14, 10), dogMat, dog, 0, 0.17, 0); dogBody.scale.set(1.5, 0.85, 0.8);
for (const lx of [-0.09, 0.09]) for (const lz of [-0.05, 0.05]) add(new THREE.CylinderGeometry(0.018, 0.016, 0.15, 8), dogMat, dog, lx, 0.075, lz);
const dogHead = new THREE.Group(); dogHead.position.set(0.16, 0.26, 0); dog.add(dogHead);
add(new THREE.SphereGeometry(0.085, 14, 11), dogMat, dogHead, 0, 0, 0);
add(new THREE.BoxGeometry(0.09, 0.055, 0.07), dogMat, dogHead, 0.09, -0.02, 0);
add(new THREE.SphereGeometry(0.018, 8, 6), dogDark, dogHead, 0.145, 0.005, 0);
for (const sz of [-1, 1]) {
  add(new THREE.SphereGeometry(0.013, 8, 6), dogDark, dogHead, 0.07, 0.03, sz * 0.055);
  const ear = add(new THREE.ConeGeometry(0.03, 0.1, 8), dogMat, dogHead, -0.03, 0.04, sz * 0.06); ear.rotation.x = sz * 2.6;
}
const collar = add(new THREE.TorusGeometry(0.058, 0.013, 8, 20), std('#d64545', 0.7), dog, 0.115, 0.24, 0); collar.rotation.y = Math.PI / 2;
const tailPivot = new THREE.Group(); tailPivot.position.set(-0.17, 0.22, 0); dog.add(tailPivot);
add(new THREE.CylinderGeometry(0.013, 0.016, 0.16, 8), dogMat, tailPivot, 0, 0.08, 0);

// ---------- 2) people: host (orange tee), jogging friend (blue), sitter on bench (green)
const man = await loadMan(film, 'A', { shirt: '#e2572b', hair: '#241a14' });
const friend = await loadMan(film, 'B', { shirt: '#2470a8', hair: '#120d0b' });
const sitter = await loadMan(film, 'A', { shirt: '#4a7c59', hair: '#3a3a3a' });

// ---------- heart builder (lathe body + aorta arch), reused big at station and tiny on host's chest
function makeHeart(withAorta = true) {
  const g = new THREE.Group();
  const pts = [[0.001, -0.22], [0.07, -0.18], [0.13, -0.08], [0.17, 0.04], [0.18, 0.12], [0.14, 0.20], [0.06, 0.23], [0.001, 0.24]].map(([x, y]) => new THREE.Vector2(x, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), wet('#c62f3b', { roughness: 0.35 }));
  body.scale.z = 0.82; body.castShadow = true; g.add(body);
  if (withAorta) {
    const lobeM = wet('#c62f3b', { roughness: 0.35 });
    for (const sx of [-1, 1]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.095, 18, 12), lobeM); l.position.set(sx * 0.085, 0.16, 0); l.scale.set(1, 0.8, 0.82); l.castShadow = true; g.add(l); }
    const aorta = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.034, 12, 24, Math.PI * 1.25), wet('#d94f43', { roughness: 0.35 }));
    aorta.position.set(0.03, 0.25, 0); aorta.rotation.z = -0.35; aorta.castShadow = true; g.add(aorta);
  }
  return g;
}
const badge = makeHeart(false); badge.scale.setScalar(0.16); badge.position.set(-0.07, 0.33, 0.18); man.torso.add(badge);

// ---------- cross-section station: BIG heart with vessel loop, flowing blood, rings, O2 bubbles
const ST = film.station(1);
const disc = new THREE.Mesh(new THREE.CircleGeometry(0.58, 40), new THREE.MeshBasicMaterial({ color: 0xe8f6ff, transparent: true, opacity: 0.45, fog: false }));
disc.position.set(ST.x, ST.y + 0.03, ST.z - 0.14); scene.add(disc);
const heartGroup = makeHeart(); heartGroup.position.copy(ST); scene.add(heartGroup);
const vesPts = [[0.05, 0.30, 0.02], [0.18, 0.46, 0.02], [0.38, 0.43, 0], [0.43, 0.05, 0], [0.28, -0.18, 0], [0.15, -0.05, 0.02]];
const ves = makeVessel(vesPts, 0.023, '#e0584a'); const flowA = makeFlow(ves, { count: 18, r: 0.0125, color: '#ffe3dc' }); ves.add(flowA); heartGroup.add(ves);
const ves2 = makeVessel(vesPts.map(([x, y, z]) => [x + 0.04, y + 0.015, z - 0.05]), 0.015, '#5a7fe0');
const flowB = makeFlow(ves2, { count: 12, r: 0.009, color: '#cfe6ff' }); ves2.add(flowB); heartGroup.add(ves2);
const arrTop = makeArrow(0.15); arrTop.position.set(ST.x + 0.36, ST.y + 0.50, ST.z + 0.06); scene.add(arrTop);
const arrBot = makeArrow(0.15); arrBot.position.set(ST.x + 0.38, ST.y - 0.24, ST.z + 0.06); arrBot.rotation.z = Math.PI; scene.add(arrBot);
const rings = [];
for (let i = 0; i < 3; i++) rings.push(add(new THREE.TorusGeometry(0.30, 0.009, 8, 48), new THREE.MeshBasicMaterial({ color: 0xff8a7a, transparent: true, opacity: 0.5, fog: false }), scene, ST.x, ST.y + 0.02, ST.z + 0.10));
const bubbles = [];
const bubMat = new THREE.MeshPhysicalMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.55, roughness: 0.1, clearcoat: 1, depthWrite: false });
for (let i = 0; i < 7; i++) {
  const a = i * 2.4, rr = 0.34 + hash(i * 3) * 0.18;
  const bx = ST.x + Math.cos(a) * rr, by = ST.y + Math.sin(a) * rr * 0.85;
  const m = add(new THREE.SphereGeometry(0.02 + hash(i * 5) * 0.022, 12, 9), bubMat, scene, bx, by, ST.z + 0.06);
  m.castShadow = false; bubbles.push({ m, x: bx, y: by, i });
}

// ---------- movement maths: jogging windows, distance travelled, heart phase
const SPD = 0.85;
const W1 = [film.at(1, 0.12), film.at(1, 0.97)];
const W2 = [film.at(3, 0.05), film.at(4, 0.55)];
const REC = W2[1];
const overlap = (a, b, c, d) => Math.max(0, Math.min(b, d) - Math.max(a, c));
const distAt = (t) => SPD * (overlap(W1[0], W1[1], 0, t) + overlap(W2[0], W2[1], 0, t));
const smoothWin = (t, a, b, f = 0.5) => smooth(seg(t, a - f, a + f)) * (1 - smooth(seg(t, b - f, b + f)));
const jogAmp = (t) => Math.max(smoothWin(t, W1[0], W1[1]), smoothWin(t, W2[0], W2[1]));
function heartPhase(t) { let p = t * 1.02 + distAt(t) * 1.55; if (t > REC) p += 3.5 * (1 - Math.exp(-(t - REC) / 2.4)); return p; }
const beatAmp = (t) => 0.05 + 0.11 * jogAmp(t) + (t > REC ? 0.09 * Math.exp(-(t - REC) / 3.5) : 0);
function beatPulse(ph) { const f = ph - Math.floor(ph); return clamp(Math.exp(-Math.pow((f - 0.10) / 0.065, 2)) + 0.55 * Math.exp(-Math.pow((f - 0.31) / 0.065, 2)), 0, 1); }
// body yaw: faces camera to talk (0.3), turns to profile (PI/2) while jogging sideways, turns back after stopping
function yawAt(t) {
  return 0.3 + (Math.PI / 2 - 0.3) * smooth(seg(t, film.at(1, 0.02), film.at(1, 0.3))) * (1 - smooth(seg(t, film.at(4, 0.55), film.at(5, 0.12))));
}
const HX0 = -6.4, LANZ = -0.66;   // host starts at the left end of the path, near bench + dog

function mixPose(a, b, k) {
  return {
    p: a.p.map((v, i) => lerp(v, b.p[i], k)), r: a.r.map((v, i) => lerp(v, b.r[i], k)),
    curl: k >= 0.5 ? b.curl : a.curl, thumb: lerp(a.thumb ?? 0.2, b.thumb ?? 0.2, k), spread: lerp(a.spread ?? 0, b.spread ?? 0, k),
    pole: b.pole ?? a.pole
  };
}

// the engine fog (2.2-7.5 m) washes the whole park pale blue; kill it for this film's materials
scene.traverse((o) => { const m = o.material; if (!m) return; (Array.isArray(m) ? m : [m]).forEach((mm) => { mm.fog = false; }); });

// ---------- 3) subjects
film.subject('host', () => ({ c: headCentre(man).add(V(0, -0.16, 0)), r: 0.32 }));
film.subject('hostFull', () => ({ c: headCentre(man).add(V(0, -0.70, 0)), r: 0.60 }));
film.subject('chest', () => ({ c: chestPoint(man), r: 0.20 }));
film.subject('friend', () => ({ c: headCentre(friend).add(V(0, -0.16, 0)), r: 0.30 }));
film.subject('friendFull', () => ({ c: headCentre(friend).add(V(0, -0.70, 0)), r: 0.60 }));
film.subject('park', { c: [-5.5, 0.9, -1.15], r: 1.55 });
film.subject('heartBig', { c: [ST.x, ST.y + 0.03, ST.z], r: 0.44 });
film.subject('flow', { c: [ST.x + 0.24, ST.y + 0.14, ST.z], r: 0.52 });

// ---------- 4) the film: pure function of t
film.act = (t) => {
  const dist = distAt(t), amp = jogAmp(t);
  const phase = dist / 0.6 * Math.PI;
  const YAW = yawAt(t);
  const pantW = smooth(seg(t, film.at(5, 0.0), film.at(5, 0.25))) * (1 - smooth(seg(t, film.at(5, 0.7), film.at(6, 0.1))));
  const waveW = 1 - smooth(seg(t, film.at(0, 0.5), film.at(0, 0.85)));
  const pointW = smooth(seg(t, film.at(6, 0.35), film.at(6, 0.6)));

  // host: jogs along +x in profile with bobbing hips, swinging bent arms; faces camera to talk/pant
  const hx = HX0 + dist, hz = LANZ;
  const hy = HIP_STAND + amp * 0.05 * Math.abs(Math.sin(phase));
  const P0 = { pos: [hx, hy, hz], yaw: YAW };
  const swingR = 0.09 * Math.sin(phase), swingL = -swingR;
  const restR = { p: rel(P0, -0.21, -0.10, 0.06), r: [0.65, YAW, -0.12], ...HAND.relaxed };
  const restL = { p: rel(P0, 0.21, -0.10, 0.06), r: [0.65, YAW, 0.12], ...HAND.relaxed };
  const jogR = { p: rel(P0, -0.20, 0.00 + swingR * 1.5, 0.26), r: [0.55, YAW, -0.25], ...HAND.fist };
  const jogL = { p: rel(P0, 0.20, 0.00 + swingL * 1.5, 0.26), r: [0.55, YAW, 0.25], ...HAND.fist };
  const pantR = { p: rel(P0, -0.16, -0.44, 0.25), r: [0.55, YAW, -0.15], ...HAND.claw };
  const pantL = { p: rel(P0, 0.16, -0.44, 0.25), r: [0.55, YAW, 0.15], ...HAND.claw };
  const waveR = { p: rel(P0, -0.25, 0.44, 0.17), r: [-1.15, YAW, -0.35], ...HAND.open };
  const pointR = { p: rel(P0, -0.16, 0.34, 0.22), r: [-0.7, YAW + 0.2, -0.25], ...HAND.point };
  let hR = mixPose(mixPose(mixPose(restR, jogR, amp), pantR, pantW), waveR, waveW);
  hR = mixPose(hR, pointR, pointW);
  const hL = mixPose(mixPose(restL, jogL, amp), pantL, pantW);
  const talkMouth = 0.03 + 0.13 * Math.pow(Math.abs(Math.sin(t * 11.5)), 1.5);
  manPose(man, t, {
    at: [hx, hz], y: hy, sit: 0, yaw: YAW, walk: [phase, amp * 1.25],
    lean: 0.03 + 0.14 * amp + 0.40 * pantW + 0.05 * pantW * Math.sin(t * 7.5),
    headPitch: 0.05 + 0.10 * amp + 0.48 * pantW - 0.08 * pointW,
    headYaw: amp * 0.30 * Math.sin(t * 0.8) - 0.25 * smooth(seg(t, film.at(8, 0.15), film.at(8, 0.55))),
    gaze: [0, 0.05], brow: 0.3 * amp + 0.2 * pantW,
    mouth: lerp(talkMouth, 0.22 + 0.10 * Math.sin(t * 7.5), pantW),
    hands: () => [hR, hL]
  });

  // friend: jogs just behind-left of the host (closer to camera), glances at him, also bends over panting
  const fphase = phase + 0.6;
  const fx = hx - 0.6, fz = -0.10;
  const fAmp = amp, fy = HIP_STAND + fAmp * 0.05 * Math.abs(Math.sin(fphase));
  const PF = { pos: [fx, fy, fz], yaw: YAW };
  const fSwingR = 0.09 * Math.sin(fphase), fSwingL = -fSwingR;
  const fRestR = { p: rel(PF, -0.21, -0.10, 0.06), r: [0.65, YAW, -0.12], ...HAND.relaxed };
  const fRestL = { p: rel(PF, 0.21, -0.10, 0.06), r: [0.65, YAW, 0.12], ...HAND.relaxed };
  const fJogR = { p: rel(PF, -0.20, 0.00 + fSwingR * 1.5, 0.26), r: [0.55, YAW, -0.25], ...HAND.fist };
  const fJogL = { p: rel(PF, 0.20, 0.00 + fSwingL * 1.5, 0.26), r: [0.55, YAW, 0.25], ...HAND.fist };
  const fPantR = { p: rel(PF, -0.16, -0.42, 0.24), r: [0.55, YAW, -0.15], ...HAND.claw };
  const fPantL = { p: rel(PF, 0.16, -0.42, 0.24), r: [0.55, YAW, 0.15], ...HAND.claw };
  const fhR = mixPose(mixPose(fRestR, fJogR, fAmp), fPantR, pantW * 0.85);
  const fhL = mixPose(mixPose(fRestL, fJogL, fAmp), fPantL, pantW * 0.85);
  manPose(friend, t, {
    at: [fx, fz], y: fy, sit: 0, yaw: YAW, walk: [fphase, fAmp * 1.25],
    lean: 0.03 + 0.14 * fAmp + 0.32 * pantW,
    headPitch: 0.05 + 0.10 * fAmp + 0.38 * pantW,
    headYaw: -0.30 * fAmp + 0.12 * Math.sin(t * 0.6),
    gaze: [0, 0.05], brow: 0.25 * fAmp, mouth: 0.03 + 0.12 * pantW * (0.5 + 0.5 * Math.sin(t * 7.5 + 1)),
    hands: () => [fhR, fhL]
  });

  // sitter on the bench: looking down at phone, breathing subtly
  manPose(sitter, t, {
    at: [BX, BZ - 0.02], sit: 1, yaw: 0.06 * Math.sin(t * 0.3),
    lean: 0.22, headPitch: 0.42 + 0.05 * Math.sin(t * 0.9), headYaw: 0.18 * Math.sin(t * 0.45),
    gaze: [0, 0.25], mouth: 0.02
  });

  // dog: tail wag + head tilts
  tailPivot.rotation.z = 0.65 + 0.40 * Math.sin(t * 7);
  dogHead.rotation.z = 0.12 * Math.sin(t * 1.4);
  dogHead.rotation.y = 0.20 * Math.sin(t * 0.7);

  // trees sway, clouds drift
  for (const f of foliageGroups) { f.g.rotation.z = 0.025 * Math.sin(t * 1.2 + f.ph); f.g.rotation.x = 0.015 * Math.sin(t * 0.9 + f.ph * 2); }
  for (const c of clouds) c.g.position.x = c.x0 + 0.6 * Math.sin(t * 0.07 * c.sp + c.ph);

  // heart: lub-dub pulse, blood flow speed follows the beat phase, rings expand each beat
  const hp = heartPhase(t), bp = beatPulse(hp), ba = beatAmp(t);
  heartGroup.scale.set(1 + ba * bp * 0.85, 1 + ba * bp * 1.1, 1 + ba * bp * 0.9);
  badge.scale.setScalar(0.16 * (1 + 0.55 * ba * bp));
  flowA.userData.setFlow(hp, 0.14, clamp(0.3 + ba * 4.2, 0, 1));
  flowB.userData.setFlow(hp, -0.14, clamp(0.25 + ba * 3.5, 0, 1));
  arrTop.scale.setScalar(0.9 + 0.25 * bp); arrBot.scale.setScalar(0.9 + 0.25 * bp);
  rings.forEach((r, i) => {
    const u = ((hp / 3 - i / 3) % 1 + 1) % 1;
    r.scale.setScalar(0.55 + u * 1.9);
    r.material.opacity = 0.5 * (1 - u);
  });
  for (const b of bubbles) b.m.position.set(b.x, b.y + 0.025 * Math.sin(t * 2 + b.i * 1.7), ST.z + 0.06);
};
export const ready = film.start();
