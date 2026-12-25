// ADEGAN 1 - HOOK: Leo di tepi landasan, pesawat besar lepas landas di belakang, Buku Waktu dibuka.
import { THREE, mat, mesh, box, rbox, cyl, ball, capsule, tex, canvas2d } from './engine.js';
import { Leo, POSE, alive } from './rig.js';
import { G } from './aksi.js';
import { BukuWaktu } from './props.js';
import { lerp, smooth, ramp, keys } from './util.js';

const H2 = Math.PI / 2;

/** landasan aspal dengan garis putih putus-putus, lalu rumput di kiri-kanan */
function landasan(scene) {
  const [c, x] = canvas2d(512, 512); x.fillStyle = '#4b4f57'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 700; i++) { x.fillStyle = `rgba(${70 + (i * 37) % 40},${72 + (i * 53) % 40},${80},0.25)`; x.fillRect((i * 97) % 512, (i * 61) % 512, 3, 3); }
  mesh(new THREE.PlaneGeometry(14, 60), mat('#ffffff', { map: tex(c, 2, 8) }), scene, 0, 0, -8, { cast: false, rot: [-H2, 0, 0] });
  const [g, y] = canvas2d(512, 512); y.fillStyle = '#6fa052'; y.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) { y.fillStyle = `rgba(${60 + (i * 31) % 50},${120 + (i * 47) % 50},60,0.4)`; y.fillRect((i * 83) % 512, (i * 59) % 512, 3, 3); }
  mesh(new THREE.PlaneGeometry(60, 60), mat('#ffffff', { map: tex(g, 12, 12) }), scene, 0, -0.01, 0, { cast: false, rot: [-H2, 0, 0] });
  // garis tepi landasan dan lampu kecil
  const putih = mat('#f4f1e6');
  mesh(box(0.2, 0.01, 60), putih, scene, -7, 0.002, -8); mesh(box(0.2, 0.01, 60), putih, scene, 7, 0.002, -8);
}

/** pesawat penumpang sederhana: badan, sayap, ekor, mesin */
function pesawat(parent) {
  const g = new THREE.Group(); parent.add(g);
  const putih = mat('#f5f7fa'), biru = mat('#2f6fae'), abu = mat('#9aa3ad'), gelap = mat('#2a2e36');
  mesh(cyl(0.5, 0.5, 6.4, 24), putih, g, 0, 0, 0, { rot: [H2, 0, 0] });
  mesh(rbox(0.5, 0.5, 1.0, 0.2), putih, g, 0, 0.1, 3.2);                               // hidung
  mesh(box(3.6, 0.1, 1.1), abu, g, 0, -0.15, 0.2, { rot: [0, 0, 0.04] });               // sayap bawah
  mesh(box(0.09, 0.9, 1.0), biru, g, 0, 0.4, -2.9);                                      // sirip ekor
  mesh(box(1.4, 0.07, 0.5), abu, g, 0, 0.15, -2.8);                                      // stabilisator
  for (const sx of [-1.0, 1.0]) mesh(cyl(0.22, 0.22, 0.7, 16), gelap, g, sx, -0.45, 0.6, { rot: [H2, 0, 0] });  // mesin
  mesh(box(0.2, 0.22, 2.4), biru, g, 0, 0.36, 0.4);                                     // garis badan
  return g;
}

export function adegan1() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#bfe0f2');
  const sun = new THREE.DirectionalLight('#fff3dc', 2.6); sun.position.set(-4, 7, 5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -4, near: 0.5, far: 30 }); sun.shadow.bias = -0.0008; scene.add(sun, sun.target);
  scene.add(new THREE.HemisphereLight('#e6f2ff', '#c9a577', 1.5));
  landasan(scene);
  const jet = pesawat(scene); jet.scale.setScalar(1.9); jet.position.set(2.6, 1.2, -9); jet.rotation.y = -0.22;
  const leo = new Leo(scene);
  const buku = new BukuWaktu(scene);

  const POS = { x: -1.6, z: 1.2, yaw: 0.25 };
  const update = (t, W, env, C, s) => {
    const naik = smooth(ramp(t, 0, 14));
    jet.position.set(2.6 + naik * 0.4, 1.2 + naik * 3.2, -9 - naik * 2);        // pesawat naik perlahan di belakang
    jet.rotation.z = -0.08 * naik;
    const p = keys(t, { ...POSE, ...POS, L: { ...G.pinggang, x: 0.2 }, R: { ...G.pinggang }, face: { smile: 0.6 } }, [
      [W('Hi,') , 0.8, { face: { smile: 0.9 } }],
      [W('Yuk,'), 0.8, { R: G.tunjuk, face: { smile: 0.8 } }],
    ]);
    leo.pose(alive(p, t, env, 1, 0));
    buku.g.position.set(POS.x + 0.35, 1.0, POS.z + 0.35); buku.g.rotation.y = 0.5;
  };

  const depan = (t) => { const d = smooth(ramp(t, 0, 14)); return { pos: [-0.8, 1.6, lerp(7.5, 5.6, d)], look: [-1.1, 1.3, -2.0], fov: 42 }; };
  const serong = (t) => { const d = smooth(ramp(t, 0, 14)); return { pos: [lerp(-5.5, -4.2, d), 2.1, 4.6], look: [0.0, 1.3, -1.6], fov: 42 }; };
  const atas = (t) => { const d = smooth(ramp(t, 0, 14)); return { pos: [-2.6, lerp(4.4, 3.6, d), 3.6], look: [-1.0, 1.1, 0.0], fov: 50 }; };

  return {
    scene, update, leo,
    cams: { path: depan, depan, samping45: serong, atas },
    post: () => ({ gain: '#ffffff', vig: 0.25, sat: 1.04 }),
    caps: (W) => [
      { t0: W('kok'), t1: W('terbang?') - 0.05, text: 'KOK BISA TERBANG?' },
      { t0: W('1799.'), t1: W('1799.') + 1.6, text: '1799' },
    ],
  };
}
