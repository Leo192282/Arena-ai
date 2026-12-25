// ADEGAN 5 - BONGKAR ISINYA: blok mesin terbuka, piston dan kruk as bergerak, transmisi, rem, dan suspensi. Leo menunjuk tiap bagian.
import { THREE, mat, flat, mesh, box, rbox, cyl, ball, capsule, Tube, tex, canvas2d, texPlank } from './engine.js';
import { Leo, POSE, alive } from './rig.js';
import { G, dunia } from './aksi.js';
import { lerp, smooth, ramp, keys } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), H2 = Math.PI / 2;

/** batang penghubung dari titik a ke b */
function batang(parent, a, b, r, m) { const len = a.distanceTo(b), g = mesh(rbox(r, len, r * 0.7, r * 0.3), m, parent); g.position.copy(a).add(b).multiplyScalar(0.5); g.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); return g; }

export function adegan5() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#2e2a38'); const room = new THREE.Group(); scene.add(room); const cut = () => {};
  const sun = new THREE.DirectionalLight('#fff3e0', 2.6); sun.position.set(-3.3, 4.3, 3.7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -2, near: 0.5, far: 14 }); sun.shadow.bias = -0.0008; scene.add(sun, sun.target); scene.add(new THREE.HemisphereLight('#e6edff', '#d8b08c', 1.4));
  mesh(box(9, 0.1, 7), mat('#ffffff', { map: tex(texPlank(9), 3, 3) }), room, 0, -0.05, 0, { cast: false });
  mesh(box(9, 3.2, 0.12), mat('#7fa7b8'), room, 0, 1.6, -2.4, { cast: false });

  const leo = new Leo(room);
  const meja = new THREE.Group(); room.add(meja); mesh(rbox(3.6, 0.1, 1.4, 0.02), mat('#a8693a'), meja, 0, 0.9, 0); for (const [x, z] of [[-1.7, -0.6], [1.7, -0.6], [-1.7, 0.6], [1.7, 0.6]]) mesh(box(0.1, 0.9, 0.1), mat('#8a5530'), meja, x, 0.45, z);
  // blok mesin (potongan terbuka)
  const eng = new THREE.Group(); eng.position.set(0, 0.95, 0); room.add(eng);
  const metal = mat('#8f98a2'), dark = mat('#3b3f48'), hot = mat('#d9643a'), gold = mat('#d9a441');
  mesh(rbox(1.5, 0.9, 1.0, 0.06), metal, eng, 0, 0.45, 0); mesh(rbox(1.56, 0.2, 1.04, 0.05), dark, eng, 0, 1.0, 0);
  const sleeve = mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.9, 40, 1, true), mat('#c9ced6', { side: THREE.DoubleSide }), eng, 0, 1.35, 0); mesh(new THREE.TorusGeometry(0.36, 0.03, 8, 40), mat('#e3b04b'), eng, 0, 1.8, 0, { rot: [H2, 0, 0] });
  const piston = mesh(cyl(0.32, 0.32, 0.22, 40), hot, eng, 0, 1.45, 0); mesh(cyl(0.34, 0.34, 0.04, 40), mat('#c85a2e'), piston, 0, 0.11, 0);
  const kruk = new THREE.Group(); kruk.position.set(0, 0.45, 0); eng.add(kruk); mesh(cyl(0.05, 0.05, 1.3, 16), gold, kruk, 0, 0, 0, { rot: [0, 0, H2] });
  const pin = mesh(cyl(0.07, 0.07, 0.2, 16), gold, kruk, 0, 0, 0.0, { rot: [0, 0, H2] });
  const rod = mat('#d6dbe2'); const piston2 = [0, 0];
  // roda gila + transmisi di kanan
  const fly = mesh(cyl(0.48, 0.48, 0.1, 40), mat('#2b2e36'), eng, 0.95, 0.45, 0, { rot: [0, 0, H2] });
  const gir = new THREE.Group(); gir.position.set(1.85, 0.95, 0); room.add(gir); mesh(rbox(0.9, 0.55, 0.9, 0.05), mat('#4a6a8a'), gir, 0, 0.27, 0);
  [[0.34, 0.08], [0.24, 0.1], [0.15, 0.12]].forEach(([r, y], i) => { mesh(cyl(r, r, 0.06, 28), mat(['#e3b04b', '#f1c765', '#c98a2e'][i]), gir, 0, 0.6 + i * 0.09, 0); });
  // rem cakram + kaliper
  const rem = new THREE.Group(); rem.position.set(-1.9, 0.9, 0); room.add(rem); mesh(cyl(0.42, 0.42, 0.06, 40), mat('#c9ced6'), rem, 0, 0, 0, { rot: [0, 0, H2] }); mesh(new THREE.TorusGeometry(0.36, 0.03, 8, 40), mat('#9ea6b0'), rem, 0.04, 0, 0, { rot: [0, H2, 0] }); mesh(rbox(0.22, 0.2, 0.2, 0.04), mat('#b33a2e'), rem, 0.1, 0, 0.35);
  // suspensi: pegas heliks
  const pegas = new THREE.Group(); pegas.position.set(2.5, 0.0, 0.0); room.add(pegas); const sp = new Tube(pegas, mat('#e5b33a'), 80, 8); sp.set((u) => V(0.2 * Math.cos(u * Math.PI * 10), 0.2 + u * 1.7, 0.2 * Math.sin(u * Math.PI * 10)), () => 0.03);
  mesh(rbox(0.9, 0.08, 0.9, 0.03), mat('#56606b'), pegas, 0, 0.1, 0); mesh(rbox(0.7, 0.08, 0.7, 0.03), mat('#56606b'), pegas, 0, 1.95, 0);
  const cam = (t) => { const a = lerp(0.08, 0.2, smooth(ramp(t, 81.2, 102.2))), r = 11.5; return { pos: [Math.sin(a) * r, 2.9, Math.cos(a) * r], look: [-0.25, 1.0, 0], fov: 40 }; };
  const update = (t, W, env, C, s) => {
    cut(C);
    const a = (t - 88.27) * Math.PI * 2 / 1.3;                       // satu putaran kruk ~1,3 detik
    piston.position.y = 1.36 + 0.14 * (1 + Math.cos(a));
    kruk.rotation.z = -a; pin.position.set(0, 0.0, 0);
    fly.rotation.z = -a * 0.9; gir.children.forEach((c, i) => { if (i > 0 && c.isMesh) c.rotation.y = a * (i % 2 ? -1 : 1) * 0.6; });
    rem.rotation.x = smooth(ramp(t, W('Rem') - 0.2, W('Rem') + 0.5)) * 0.0;
    pegas.scale.y = 1 - 0.08 * Math.sin(t * 3) * smooth(ramp(t, W('suspensi'), W('suspensi') + 0.5));
    const p = keys(t, { ...POSE, x: -1.9, z: 2.8, yaw: 0.2, L: { ...G.pinggang, x: 0.2 }, R: { ...G.pinggang }, face: { smile: 0.6 } }, [
      [W('Mesin') + 0.2, 0.5, { R: G.tunjuk, face: { smile: 0.8 } }],
      [W('Piston') + 0.2, 0.4, { R: { ...G.tunjuk, x: -0.3, y: 1.1, z: 0.1 }, face: { smile: 0.4 } }],
      [W('Transmisi') + 0.2, 0.4, { R: { ...G.tunjuk, x: -0.3, y: 1.0, z: 0.1 }, yaw: 0.7, face: { smile: 0.5 } }],
      [W('Rem') + 0.2, 0.4, { R: { ...G.tunjuk, x: -0.3, y: 0.95, z: 0.1 }, face: { smile: 0.7 } }],
      [W('suspensi') + 0.2, 0.4, { R: { ...G.tunjuk, x: -0.3, y: 1.2, z: 0.1 }, face: { smile: 0.9 } }],
    ]);
    leo.pose(alive(p, t, env, 2, 0));
  };
  return {
    scene, update, leo, cams: { path: cam, depan: cam, samping45: cam, atas: cam }, post: () => ({ gain: '#ffffff', vig: 0.3, sat: 1.05 }),
    caps: (W) => [
      { t0: W('Mesin'), t1: W('Piston') - 0.05, text: 'MESIN: JANTUNG' },
      { t0: W('Piston'), t1: W('kruk') - 0.05, text: 'PISTON' },
      { t0: W('kruk'), t1: W('Transmisi') - 0.05, text: 'KRUK AS' },
      { t0: W('Transmisi'), t1: W('Rem') - 0.05, text: 'TRANSMISI' },
      { t0: W('Rem'), t1: W('suspensi') - 0.05, text: 'REM' },
      { t0: W('suspensi'), t1: W('suspensi') + 1.8, text: 'SUSPENSI' },
    ],
  };
}
