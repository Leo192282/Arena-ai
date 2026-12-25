// ADEGAN 3 - PERJALANAN NEKAT BERTHA (1886-1888): Karl Benz memeriksa kendaraan roda tiga, Bertha bawa mobil bareng dua anaknya, berhenti di apotek, lalu bersihin saluran bensin pakai peniti topi.
import { THREE, mat, flat, mesh, box, rbox, cyl, ball, capsule, Tube, tex, canvas2d, texPlank, contact } from './engine.js';
import { Leo, POSE, alive } from './rig.js';
import { Orang, MOTO2, WARGA1, WARGA2 } from './tokoh.js';
import { plakat } from './barang.js';
import { G } from './aksi.js';
import { lerp, smooth, ramp, keys, clamp } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), H2 = Math.PI / 2;

/** tanah, jalan kerikil, deretan rumah dan pohon di belakang */
function desa(scene) {
  const [c, x] = canvas2d(512, 512); x.fillStyle = '#7fa35a'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${40 + (i * 37) % 60},${110 + (i * 53) % 60},${50},0.35)`; x.fillRect((i * 97) % 512, (i * 61) % 512, 3, 3); }
  mesh(new THREE.PlaneGeometry(60, 60), mat('#ffffff', { map: tex(c, 14, 14) }), scene, 0, -0.01, 0, { cast: false, rot: [-H2, 0, 0] });
  const [r, y] = canvas2d(512, 256); y.fillStyle = '#b89a72'; y.fillRect(0, 0, 512, 256); for (let i = 0; i < 1200; i++) { y.fillStyle = i % 2 ? '#a88860' : '#cdb08a'; y.fillRect((i * 131) % 512, (i * 71) % 256, 2, 2); }
  mesh(new THREE.PlaneGeometry(60, 3.2), mat('#ffffff', { map: tex(r, 20, 1) }), scene, 0, 0.0, 0, { cast: false, rot: [-H2, 0, 0] });
  const hm = mat('#e9dcc0'), roof = mat('#9a4b33'), wood = mat('#6e4a30');
  [[-9, -4.2, 2.4, 2.8], [-5.2, -4.6, 2.2, 2.6], [-1.2, -4.4, 2.6, 3.0], [6.4, -4.8, 2.4, 2.6], [10.2, -4.2, 2.2, 2.8]].forEach(([x0, z0, w, h]) => {
    mesh(rbox(w, h, 1.6, 0.03), hm, scene, x0, h / 2, z0); const rf = mesh(box(w + 0.3, 0.1, 1.9), roof, scene, x0, h + 0.3, z0, { rot: [0, 0, 0] }); rf.rotation.z = 0; mesh(box(w + 0.3, 0.7, 0.14), roof, scene, x0, h + 0.1, z0 + 0.9, { rot: [-0.5, 0, 0] });
    mesh(rbox(0.5, 0.8, 0.05, 0.02), wood, scene, x0, 0.4, z0 + 0.82);
  });
  for (const [x0, z0] of [[-7.5, -6.8], [-2.8, -7.4], [3.6, -7.0], [8.5, -7.6]]) { mesh(cyl(0.12, 0.16, 1.2, 12), wood, scene, x0, 0.6, z0); mesh(ball(1, 16, 12), mat('#4f8a46'), scene, x0, 1.7, z0, { scale: [0.8, 0.9, 0.8] }); }
}
/** apotek: fasad putih, tanda salib hijau, jendela etalase berisi botol */
function apotek(scene) {
  const g = new THREE.Group(); g.position.set(2.6, 0, -2.2); scene.add(g); const w = mat('#f6f1e3');
  mesh(rbox(2.4, 2.4, 1.4, 0.03), w, g, 0, 1.2, 0); mesh(box(2.5, 0.12, 1.5), mat('#8a5530'), g, 0, 2.45, 0);
  mesh(box(0.7, 0.16, 0.05), mat('#2f9a5a'), g, 0, 2.12, 0.74); mesh(box(0.16, 0.5, 0.05), mat('#2f9a5a'), g, 0, 2.12, 0.745);
  mesh(box(1.5, 0.9, 0.04), mat('#9fd1c6'), g, -0.25, 0.9, 0.73); for (let i = 0; i < 5; i++) mesh(cyl(0.05, 0.05, 0.22, 10), mat(i % 2 ? '#c35a3a' : '#5f8fc2'), g, -0.8 + i * 0.27, 1.0, 0.7);
  mesh(rbox(0.5, 1.0, 0.06, 0.02), mat('#7a4a28'), g, 0.75, 0.5, 0.73);
  const pl = plakat(g, 'APOTEK', { h: 0.2, warna: '#2f9a5a', teks: '#ffffff' }); pl.position.set(0, 2.52, 0.8);
  return g;
}
/** kendaraan roda tiga: rangka kayu, mesin di belakang, tangki, setir (tiller), roda jari-jari */
function benz(parent) {
  const g = new THREE.Group(); parent.add(g); const body = mat('#2f5f4f'), wood = mat('#8a5a30'), met = mat('#b8bcc2'), blk = mat('#1f1e23');
  mesh(rbox(1.7, 0.1, 0.8, 0.02), wood, g, -0.1, 0.58, 0);
  mesh(rbox(0.9, 0.5, 0.7, 0.05), body, g, -0.75, 0.8, 0);
  mesh(rbox(0.5, 0.18, 0.5, 0.05), met, g, -0.85, 0.52, 0);
  mesh(cyl(0.1, 0.1, 0.9, 16), met, g, -0.25, 1.0, 0, { rot: [0, 0, H2] });
  mesh(rbox(0.5, 0.1, 0.5, 0.04), mat('#c24a32'), g, 0.2, 0.9, 0);
  mesh(rbox(0.45, 0.42, 0.06, 0.06), mat('#7a4a28'), g, 0.2, 1.1, -0.28, { rot: [0, 0, 0] });
  mesh(cyl(0.035, 0.035, 0.7, 10), blk, g, 0.72, 0.66, 0, { rot: [0.9, 0, 0] });
  const tangki = mesh(cyl(0.14, 0.14, 0.4, 20), met, g, -0.25, 1.22, 0.25);
  mesh(capsule(0.012, 0.42), mat('#4a4a52'), g, -0.25, 1.0, 0.07, { rot: [0.1, 0, 0] });
  const garis = mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.5, 8), met, g, -0.45, 0.85, 0.36, { rot: [0.2, 0, 1.1] });
  const roda = [];
  for (const [x, z, r] of [[-0.85, -0.66, 0.42], [-0.85, 0.66, 0.42], [0.72, 0, 0.42]]) {
    const w = new THREE.Group(); w.position.set(x, r, z); g.add(w); w.rotation.x = 0;
    mesh(new THREE.TorusGeometry(r, 0.035, 8, 28), blk, w, 0, 0, 0, { rot: [0, 0, 0] }); mesh(cyl(0.07, 0.07, 0.08, 14), blk, w, 0, 0, 0, { rot: [H2, 0, 0] });
    for (let i = 0; i < 8; i++) mesh(rbox(0.02, 0.8 * r, 0.03, 0.005), mat('#c9a06a'), w, 0, 0, 0, { rot: [0, 0, i * Math.PI / 4] });
    roda.push(w);
  }
  g.userData = { roda, tangki, garis };
  return g;
}
/** garis selang bensin dari tangki ke mesin, dipakai untuk close-up peniti */
function selang(parent) { const g = new THREE.Group(); parent.add(g); const m = mat('#2a2a30'); new Tube(g, m, 20, 8).set((u) => V(lerp(-0.25, -0.62, u), lerp(1.04, 0.86, u), lerp(0.25, 0.12, u)), () => 0.012); return g; }

export function adegan3() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#bfe0f2');
  const sun = new THREE.DirectionalLight('#fff3dc', 2.6); sun.position.set(-4, 6, 5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 6, bottom: -4, near: 0.5, far: 24 }); sun.shadow.bias = -0.0008; scene.add(sun, sun.target);
  scene.add(new THREE.HemisphereLight('#e6f2ff', '#c9a577', 1.5));
  desa(scene); const ap = apotek(scene);
  const car = new THREE.Group(); scene.add(car); const B = benz(car);
  const leo = new Leo(scene);
  const karl = new Orang(scene, { baju: '#5a4a3c', lengan: '#5a4a3c', celana: '#3b3f4d', kemeja: '#f4f1e6', kumis: 1, rambut: { warna: '#9b9aa2', f: 50, s: 0, b: -28, jf: 3, nf: 28, vol: 0.02 } });
  const bertha = new Orang(scene, { ...MOTO2 });
  const anak1 = new Orang(scene, { ...WARGA1, skala: 0.6, jas: 0, kumis: 0, baju: '#e0a040', lengan: '#e0a040', celana: '#3a5a8a', kerah: undefined, kemeja: undefined, kartu: undefined });
  const anak2 = new Orang(scene, { ...WARGA2, skala: 0.56, gaun: 0, baju: '#6aa8d8', lengan: '#6aa8d8', celana: '#3a4a5a', sepatu: '#3a2a20' });
    const rute = 0.6, mulai = 36, selesai = 52.5;
  const cx = (t) => lerp(-1.6, rute, smooth(ramp(t, mulai, selesai)));
  const cam = (t) => {
    if (t > 55.2) { const u = smooth(ramp(t, 55.2, 56.6)); return { pos: [lerp(0.2, 0.7, u), lerp(1.5, 1.2, u), lerp(3.2, 2.2, u)], look: [0.3, 0.95, 0.1], fov: 30 }; }
    const k = smooth(ramp(t, 33, 52.5));
    return { pos: [lerp(-2.4, 0.4, k), 2.7, 10.5], look: [lerp(-1.4, 0.6, k) * 0.6, 1.1, 0], fov: 40 };
  };
  const pose = (t, W) => {
    const L = { ...G.tunjuk, x: -0.3, y: 1.0, z: 0.14 };
    const K = {
      karl: keys(t, { ...POSE, x: -2.6, z: 1.9, yaw: 0.25, R: { ...G.pinggang }, L: { ...G.pinggang, x: 0.2 }, face: { smile: 0.5, browY: 0.3 } }, [[35.5, 1.0, { lean: 0.1, head: { yaw: 0.2, pitch: 0.2, roll: 0 } }], [37.0, 0.8, { lean: 0.0, head: { yaw: -0.1 }, R: G.tunjuk, face: { smile: 0.8 } }], [44.0, 2, { x: -2.6, face: { smile: 0.2 } }]]),
      bertha: keys(t, { ...POSE, x: cx(t) + 1.0, z: 1.7, yaw: -0.1, R: { ...G.pinggang }, L: { ...G.pinggang, x: 0.22 }, face: { smile: 0.6 } }, [[52.0, 1, { x: 0.9, z: 1.7, yaw: 0.0 }], [53.2, 1, { x: 1.9, z: 0.4, yaw: 0.7 }], [54.8, 0.9, { x: 1.5, z: 0.6, yaw: 0.4, R: G.tunjuk }]]),
    };
    return K;
  };
  const update = (t, W, env, C, s) => {
    const K = pose(t, W);
    leo.pose(alive({ ...POSE, x: -3.2, z: 1.2, yaw: 0.35, L: { ...G.pinggang, x: 0.2 }, R: G.pinggang, face: { smile: 0.6 } }, t, env, 1, 0));
    karl.pose(alive(K.karl, t, env, 3, 0)); bertha.pose(alive(K.bertha, t, env, 4, 0));
    anak1.pose(alive({ ...POSE, x: cx(t) - 0.5, z: 1.4, yaw: 0.0, L: G.pinggang, R: G.pinggang, face: { smile: 0.8 } }, t, env, 5, 0));
    anak2.pose(alive({ ...POSE, x: cx(t) - 0.9, z: 1.5, yaw: 0.0, L: G.pinggang, R: G.pinggang, face: { smile: 0.7 } }, t, env, 6, 0));
    car.position.set(cx(t), 0, 0); car.scale.setScalar(1.3);
    for (const w of B.userData.roda) w.rotation.z = -cx(t) / 0.42;   // roda menggelinding sesuai jarak
  };
  return {
    scene, update, leo, cams: { path: cam, depan: cam, samping45: cam, atas: cam }, post: () => ({ gain: '#ffffff', vig: 0.28, sat: 1.04 }),
    caps: (W) => [
      { t0: W('1886.'), t1: W('1888,') - 0.12, text: '1886: BENZ' },
      { t0: W('1888,'), t1: W('apotek.') - 0.1, text: 'BERTHA NEKAT' },
      { t0: W('apotek.'), t1: W('peniti') + 0.9, text: 'BENSIN APOTEK' },
    ],
  };
}
