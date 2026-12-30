// "Kenapa Perut Bunyi Keruk Saat Lapar" - 3D explainer Short (Indonesian, ~1.5-2 min, comedic narrator).
// Look lives in engine.js (do not restyle). Words, camera moves and SFX live in story.json.
import { createFilm } from './engine.js';
import { clamp, lerp, seg, smooth, backOut } from './lib.js';
import { makeTable, makeChair, makeGlass, makePlate, makeGut, marbleTex, contactShadow, add } from './props.js';
import { loadMan, manPose, handAt, HAND, rel, headCentre } from './cast.js';
import { makeStomachCutaway, makeMuscle, makeArrow, wet } from './anatomy.js';

const film = await createFilm(), { scene, THREE } = film;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const L = (i) => film.line(i);

// ---------- 1) set and cast (man sits at z = -0.66 facing +z)
const TB = [-0.62, 0.62, -0.42, 0.42];
scene.add(makeTable({ plank: true, x0: TB[0], x1: TB[1], z0: TB[2], z1: TB[3], maps: film.TEX.wood, tint: new THREE.Color(0.80, 0.762, 0.762), apron: 0x9c5936 }));
const chair = makeChair(); chair.position.set(0, 0, -0.72); scene.add(chair);
const glass = makeGlass({ level: 0.2 }); glass.position.set(-0.26, 0.75, -0.18); scene.add(glass);
contactShadow(scene, -0.26, 0.75, -0.18, 0.05);
const plate = makePlate(); plate.position.set(0.20, 0.75, -0.16); scene.add(plate);   // empty plate: he skipped lunch
contactShadow(scene, 0.20, 0.75, -0.16, 0.075);

// fresh character look for this video
const man = await loadMan(film, 'A', { shirt: '#c83e37', hair: '#1e1a18' });
const bellyCut = makeStomachCutaway(); man.torso.add(bellyCut); bellyCut.position.set(0, 0.40, 0.182);

// ---------- cross-section station: empty stomach, squeezing muscle bands, gas bubble + air/water
const ST = film.station(0), stG = new THREE.Group(); stG.position.copy(ST); scene.add(stG);
const gut = makeGut(marbleTex(5)); gut.scale.setScalar(2.2); stG.add(gut);
gut.userData.fillA.visible = false; gut.userData.fillB.visible = false;              // completely empty
const muscleA = makeMuscle({ len: 0.42, r: 0.036 }); muscleA.position.set(0, 0.015, 0.09); stG.add(muscleA);
const muscleB = makeMuscle({ len: 0.36, r: 0.032 }); muscleB.position.set(0, -0.115, 0.09); muscleB.rotation.z = 0.14; stG.add(muscleB);
const bubble = add(new THREE.SphereGeometry(0.026, 24, 18), wet('#d6f0fa', { transparent: true, opacity: 0.78, roughness: 0.08 }), stG, 0.025, -0.025, 0.095);
const drops = [];
for (let i = 0; i < 9; i++) drops.push(add(new THREE.SphereGeometry(0.0085, 12, 10), wet('#8fd0ee', { roughness: 0.12 }), stG, 0, 0, 0));
const arrL = makeArrow(0.13); arrL.position.set(-0.25, -0.02, 0.13); stG.add(arrL);
const arrR = makeArrow(0.13); arrR.position.set(0.25, -0.02, 0.13); arrR.rotation.z = Math.PI; stG.add(arrR);
const rings = [];
for (let i = 0; i < 3; i++) rings.push(add(new THREE.TorusGeometry(0.14, 0.006, 8, 48), new THREE.MeshBasicMaterial({ color: 0x6b8bf0, transparent: true, opacity: 0.5, fog: false }), stG, 0, -0.02, 0.12));

// ---------- hand poses (free hands, no object contacts)
const HIP = { pos: [0, 0.56, -0.66], yaw: 0 };
const POSES = {
  wave:  { p: rel(HIP, -0.22, 0.40, 0.18), r: [-1.15, 0, -0.35], ...HAND.open },
  rest:  { p: rel(HIP, -0.18, 0.02, 0.15), r: [0.35, -0.1, 0.2], ...HAND.relaxed },
  belly: { p: rel(HIP, -0.07, 0.16, 0.20), r: [-0.25, -0.2, 0.9], ...HAND.flat },
  shrug: { p: rel(HIP, -0.28, 0.18, 0.17), r: [-0.9, 0.2, -0.6], ...HAND.open },
  point: { p: rel(HIP, -0.12, 0.34, 0.24), r: [-1.0, 0, -0.2], ...HAND.point }
};
const HAND_KEYS = [
  [0, 'wave'], [ film.at(0, 0.5), 'wave' ], [ film.at(0, 0.85), 'rest' ],
  [ film.at(1, 0.2), 'belly' ], [ film.at(1, 0.95), 'belly' ],
  [ film.at(7, 0.3), 'belly' ], [ film.at(8, 0.25), 'shrug' ],
  [ film.at(9, 0.35), 'point' ], [ film.total, 'point' ]
];

// ---------- 2) subjects
film.subject('host', () => ({ c: headCentre(man).add(V(0, -0.10, 0)), r: 0.24 }));
film.subject('belly', () => ({ c: bellyCut.localToWorld(V(0, -0.02, 0)), r: 0.20 }));
film.subject('stomachBig', { c: [ST.x, ST.y, ST.z], r: 0.36 });
film.subject('muscle', { c: [ST.x, ST.y + 0.03, ST.z], r: 0.28 });
film.subject('bubble', () => ({ c: bubble.getWorldPosition(V(0, 0, 0)), r: 0.16 }));

// ---------- 3) the film: pure function of t
film.act = (t) => {
  // --- man: talking mouth, expressive brows and lean
  const P = { at: [0, -0.66], sit: 1, lean: 0.12, headPitch: 0.06, headYaw: 0, gaze: [0, 0.04],
              mouth: 0.03 + 0.14 * Math.pow(Math.abs(Math.sin(t * 11.5)), 1.5),
              brow: 0, hands: (m) => [handAt(HAND_KEYS, POSES, t, 0), undefined] };
  const welcome = 1 - seg(t, L(0).t0, film.at(0, 0.5));
  P.lean = lerp(0.12, 0.02, welcome * 0.7) + 0.14 * (t >= L(1).t0 && t < film.at(1, 0.5) ? 1 : 0);
  P.brow = 0.55 * (t >= L(1).t0 && t < L(1).t0 + 1.3 ? 1 - seg(t, L(1).t0 + 0.6, L(1).t0 + 1.3) : 0)
         - 0.22 * smooth(seg(t, L(7).t0, L(7).t0 + 0.6));
  P.headYaw = -0.12 * smooth(seg(t, L(1).t0, L(1).t0 + 0.6)) * (1 - seg(t, film.at(1, 0.5), film.at(1, 0.8)))
            + 0.14 * smooth(seg(t, film.at(9, 0.1), film.at(9, 0.5)));
  manPose(man, t, P);

  // window on the belly: pops in on the topic/hook and again for the joke and summary
  const showA = smooth(seg(t, film.at(0, 0.5), film.at(0, 0.75))) * (1 - seg(t, film.at(1, 0.5) - 0.15, film.at(1, 0.5)));
  const showB = smooth(seg(t, film.at(7, 0.5), film.at(7, 0.75)));
  const show = Math.max(showA, showB);
  bellyCut.visible = show > 0.01;
  if (bellyCut.visible) { bellyCut.scale.setScalar(Math.max(0.001, backOut(show, 1.2)) * 1.05); bellyCut.userData.setFill(0.04, t); }

  // --- station: rhythmic peristaltic squeeze, gas bubble pushed through, audible "keruk" rings
  const tIn = film.at(1, 0.45), tOut = film.at(7, 0.2);
  const inStation = t >= tIn && t <= tOut;
  stG.visible = inStation;
  if (inStation) {
    const u = (t - tIn) / Math.max(0.1, tOut - tIn);
    const sq = Math.pow(Math.max(0, Math.sin(u * Math.PI * 9)), 2);
    muscleA.userData.setFlex(sq); muscleB.userData.setFlex(sq * 0.8);
    gut.scale.setScalar(2.2 * (1 - 0.035 * sq));
    gut.scale.y = 2.2 * (1 + 0.02 * sq);
    const grow = smooth(seg(t, film.at(4, 0.5), film.at(6, 0.4)));
    const tKeruk = film.word('keruk', 1), tNyaring = film.word('nyaring');
    const burst = Math.exp(-Math.pow((t - tKeruk) / 0.32, 2));
    bubble.visible = t >= L(3).t0;
    bubble.scale.setScalar(Math.max(0.001, (0.45 + 1.4 * grow + 0.2 * sq) * (1 - 0.3 * burst)));
    bubble.position.set(0.025 + 0.035 * Math.sin(u * 18) - 0.02 * sq, -0.025 + 0.025 * sq, 0.095);
    arrL.visible = arrR.visible = t >= L(2).t0;
    const ap = 0.85 + 0.35 * sq;
    arrL.scale.setScalar(ap); arrR.scale.setScalar(ap);
    for (let i = 0; i < drops.length; i++) {
      const d = drops[i], ph = ((t * 0.55 + i / drops.length) % 1 + 1) % 1;
      d.visible = t >= L(5).t0;
      d.position.set(lerp(-0.08, 0.09, ph), -0.01 + 0.035 * Math.sin(ph * 6 + i), 0.088 + 0.01 * Math.cos(ph * 9));
    }
    for (let i = 0; i < rings.length; i++) {
      const r = rings[i], delay = i * 0.09;
      const e = Math.exp(-Math.pow((t - tKeruk - delay) / 0.28, 2));
      const k = Math.max(e, 0.5 * Math.exp(-Math.pow((t - tNyaring - delay) / 0.3, 2)));
      r.visible = k > 0.04;
      r.scale.setScalar(0.8 + 1.6 * (1 - k));
      r.material.opacity = 0.55 * k;
    }
  }
};
export const ready = film.start();
