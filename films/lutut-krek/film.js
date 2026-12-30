// "Kenapa Sendi Lutut Bunyi Krek Saat Naik Tangga" - 3D explainer Short (Indonesian, ~2 min).
// Look lives in engine.js (do not restyle). Words, camera moves and SFX live in story.json.
import { createFilm } from './engine.js';
import { clamp, lerp, seg, smooth, backOut } from './lib.js';
import { add, std } from './props.js';
import { loadMan, manPose, handAt, HAND, rel, headCentre, walkCycle } from './cast.js';
import { makeJoint, makeArrow as arrowFromAnatomy } from './anatomy.js';

const film = await createFilm(), { scene, THREE } = film;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const L = (i) => film.line(i);

// ---------- 1) set: five wooden steps + standing man in a fresh look
const wood = new THREE.MeshStandardMaterial({ map: film.TEX.wood.col, normalMap: film.TEX.wood.nrm, roughnessMap: film.TEX.wood.rgh, roughness: 0.7, color: 0xb08b6a });
for (let i = 0; i < 5; i++) {
  const step = add(new THREE.BoxGeometry(0.62, 0.16, 0.32), wood, scene, 0.46, 0.08 + i * 0.16, -0.18 - i * 0.30);
  step.receiveShadow = step.castShadow = true;
}
const HIP_STAND = { pos: [-0.20, 0.927, -0.66], yaw: 0 };
const man = await loadMan(film, 'A', { shirt: '#2e6f8e', hair: '#2b211c' });

// ---------- cross-section station: big knee joint with synovial fluid & gas bubble
const ST = film.station(0), joint = makeJoint({ r: 0.19, len: 0.58 }); joint.position.copy(ST); scene.add(joint);
const arrL = arrowFromAnatomy(0.16); arrL.position.set(ST.x - 0.42, ST.y, ST.z + 0.16); scene.add(arrL);
const arrR = arrowFromAnatomy(0.16); arrR.position.set(ST.x + 0.42, ST.y, ST.z + 0.16); arrR.rotation.z = Math.PI; scene.add(arrR);
const rings = [];
for (let i = 0; i < 3; i++) rings.push(add(new THREE.TorusGeometry(0.14, 0.006, 8, 48), new THREE.MeshBasicMaterial({ color: 0x6b8bf0, transparent: true, opacity: 0.5, fog: false }), scene, ST.x, ST.y, ST.z + 0.18));

// ---------- hand poses
const POSES = {
  wave:  { p: rel(HIP_STAND, -0.22, 0.40, 0.18), r: [-1.15, 0, -0.35], ...HAND.open },
  rest:  { p: rel(HIP_STAND, -0.18, -0.02, 0.14), r: [0.35, -0.1, 0.2], ...HAND.relaxed },
  knee:  { p: rel(HIP_STAND, -0.10, -0.32, 0.17), r: [0.75, -0.1, 0.45], ...HAND.flat },
  point: { p: rel(HIP_STAND, -0.12, 0.34, 0.24), r: [-1.0, 0, -0.2], ...HAND.point },
  shrug: { p: rel(HIP_STAND, -0.28, 0.16, 0.17), r: [-0.9, 0.2, -0.6], ...HAND.open }
};
const HAND_KEYS = [
  [0, 'wave'], [ film.at(0, 0.35), 'wave' ], [ film.at(0, 0.6), 'rest' ],
  [ film.at(0, 0.75), 'knee' ], [ film.at(1, 0.4), 'knee' ],
  [ film.at(5, 0.05), 'knee' ], [ film.at(5, 0.85), 'rest' ],
  [ film.at(8, 0.5), 'point' ], [ film.at(9, 0.3), 'point' ], [ film.total, 'point' ]
];

// ---------- 2) subjects
film.subject('host', () => ({ c: headCentre(man).add(V(0, -0.16, 0)), r: 0.32 }));
film.subject('knee', () => ({ c: man.bones['lowerleg01.R'].getWorldPosition(V(0, 0, 0)), r: 0.12 }));
film.subject('stairs', { c: [0.46, 0.50, -0.78], r: 0.40 });
film.subject('jointBig', { c: [ST.x, ST.y, ST.z], r: 0.36 });
film.subject('bubble', () => ({ c: joint.userData.bubble.getWorldPosition(V(0, 0, 0)), r: 0.14 }));

// ---------- 3) the film: pure function of t
const tIn1 = film.at(1, 0.45), tOut1 = film.at(5, 0.05);
const tIn2 = film.at(6, 0.4), tOut2 = film.at(8, 0.2);
const krefs = [film.word('krek', 1), film.word('krek', 2), film.word('krek', 3)];

film.act = (t) => {
  // --- man: stepping knee-bend motion on "naik tangga" lines, talk mouth, glances
  const climb = (t >= L(1).t0 && t < film.at(1, 0.45)) || (t >= L(5).t0 && t < L(5).t1) || (t >= film.at(8, 0.45) && t < film.at(8, 1));
  const step = climb ? 0.5 - 0.5 * Math.cos((t - L(1).t0) * 9.5) : 0;
  const P = { at: [HIP_STAND.pos[0], HIP_STAND.pos[2]], sit: 0.16 * step,
              lean: 0.06, headPitch: 0.05, headYaw: 0, gaze: [0, 0.04],
              mouth: 0.03 + 0.14 * Math.pow(Math.abs(Math.sin(t * 11.5)), 1.5),
              brow: 0, hands: (m) => [handAt(HAND_KEYS, POSES, t, 0), undefined] };
  const welcome = 1 - seg(t, L(0).t0, film.at(0, 0.4));
  P.lean = lerp(0.06, 0.0, welcome * 0.5) + 0.10 * step;
  P.headYaw = 0.45 * Math.exp(-Math.pow((t - film.word('krek', 1) - 0.5) / 0.7, 2))     // startled look back
            - 0.25 * smooth(seg(t, film.at(9, 0.15), film.at(9, 0.55)));                // asking the audience
  P.brow = 0.5 * Math.exp(-Math.pow((t - film.word('krek', 1) - 0.3) / 0.8, 2))
         - 0.2 * smooth(seg(t, L(8).t0, L(8).t0 + 0.6));
  manPose(man, t, P);

  // --- station: joint gap + synovial bubble grows, then bursts with a "krek"
  const inStation = (t >= tIn1 && t <= tOut1) || (t >= tIn2 && t <= tOut2);
  joint.visible = arrL.visible = arrR.visible = inStation;
  rings.forEach((r) => { r.visible = false; });
  if (inStation) {
    const k1 = Math.max(0, burstAt(t, krefs[0])), k2 = Math.max(0, burstAt(t, krefs[1])), k3 = Math.max(0, burstAt(t, krefs[2]));
    const pop = Math.max(k1, k2, k3);
    const cycle = 0.5 - 0.5 * Math.cos(t * 6.2);
    joint.userData.set({
      gap: clamp(0.22 + 0.35 * cycle - 0.25 * pop),
      bend: 0.10 + 0.18 * cycle + 0.14 * pop,
      bubble: clamp(0.15 + 0.85 * smooth(seg(t, film.at(3, 0.1), film.at(4, 0.45))) + 0.55 * smooth(seg(t, film.at(6, 0.1), film.at(6, 0.65)))),
      burst: clamp(pop * 1.15)
    });
    arrL.scale.setScalar(0.85 + 0.3 * cycle); arrR.scale.setScalar(0.85 + 0.3 * cycle);
    for (let i = 0; i < rings.length; i++) {
      const r = rings[i];
      const e = Math.max(k1, k2, k3) * Math.exp(-i * 0.35);
      r.visible = e > 0.04;
      r.scale.setScalar(0.8 + 1.8 * (1 - e));
      r.material.opacity = 0.55 * e;
    }
  }
};
function burstAt(t, ref) { return Math.exp(-Math.pow((t - ref) / 0.30, 2)); }
export const ready = film.start();
