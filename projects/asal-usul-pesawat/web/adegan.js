// ASAL-USUL PESAWAT: tujuh adegan 3D (Three.js). Leo dan tokoh sejarah dibangun dengan rig yang sama.
import { THREE, mat, mesh, box, rbox, cyl, ball, tex, canvas2d, contact } from './engine.js';
import { Leo, POSE, alive } from './rig.js';
import { Orang, MOTO2, WARGA1, WARGA2, MOTO1, IBM1, NOKIA1 } from './tokoh.js';
import { G } from './aksi.js';
import { BukuWaktu, table } from './props.js';
import { plakat } from './barang.js';
import { kamar } from './kamar.js';
import { lerp, smooth, ramp, keys } from './util.js';

const H2 = Math.PI / 2, V = (x, y, z) => new THREE.Vector3(x, y, z);

/** tanah rumput / pasir / aspal dengan tekstur, plus cahaya dan bayangan */
function tanah(scene, warna, bintik) {
  const [c, x] = canvas2d(512, 512); x.fillStyle = warna; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${40 + (i * 37) % 60},${90 + (i * 53) % 60},${40},0.22)`; x.fillRect((i * 97) % 512, (i * 61) % 512, 3, 3); }
  mesh(new THREE.PlaneGeometry(90, 90), mat('#ffffff', { map: tex(c, 16, 16) }), scene, 0, -0.01, 0, { cast: false, rot: [-H2, 0, 0] });
}
function cahaya(scene, warna = '#fff3dc', k = 2.6) {
  const sun = new THREE.DirectionalLight(warna, k); sun.position.set(-4, 7, 5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 10, bottom: -6, near: 0.5, far: 40 }); sun.shadow.bias = -0.0008; scene.add(sun, sun.target);
  scene.add(new THREE.HemisphereLight('#e6f2ff', '#c9a577', 1.5)); return sun;
}
/** pesawat penumpang: badan silinder, sayap, mesin, sirip ekor */
function jet(parent, s = 1, warna = '#f5f7fa') {
  const g = new THREE.Group(); g.scale.setScalar(s); parent.add(g); const p = mat(warna), biru = mat('#2f6fae'), abu = mat('#9aa3ad'), gel = mat('#2a2e36');
  mesh(cyl(0.5, 0.5, 6.4, 24), p, g, 0, 0, 0, { rot: [H2, 0, 0] }); mesh(ball(0.5, 24, 16), p, g, 0, 0, 3.2, { scale: [1, 1, 0.7] });
  mesh(box(3.9, 0.1, 1.1), abu, g, 0, -0.15, 0.2); mesh(box(0.09, 0.95, 1.0), biru, g, 0, 0.45, -2.9); mesh(box(1.5, 0.07, 0.5), abu, g, 0, 0.15, -2.8);
  for (const sx of [-1.1, 1.1]) mesh(cyl(0.22, 0.22, 0.7, 16), gel, g, sx, -0.45, 0.6, { rot: [H2, 0, 0] });
  mesh(box(0.2, 0.22, 2.4), biru, g, 0, 0.36, 0.4); return g;
}
/** glider Lilienthal: sayap kelelawar dengan rangka */
function glider(parent) {
  const g = new THREE.Group(); parent.add(g); const kayu = mat('#8a5530'), kain = mat('#e9dcc0');
  for (const s of [-1, 1]) { mesh(box(2.6, 0.04, 1.1), kain, g, s * 1.3, 0.1, 0, { rot: [0, 0, s * -0.12] }); mesh(box(2.6, 0.03, 0.04), kayu, g, s * 1.3, 0.12, 0.55); }
  mesh(box(0.1, 0.1, 1.6), kayu, g, 0, 0.05, 0); return g;
}
/** pesawat biplan Wright Flyer: dua sayap, rangka, mesin, baling-baling */
function flyer(parent) {
  const g = new THREE.Group(); parent.add(g); const kayu = mat('#c9a06a'), kain = mat('#efe6cf'), gel = mat('#2a2e36');
  mesh(box(2.6, 0.04, 0.9), kain, g, 0, 0.85, 0); mesh(box(2.6, 0.04, 0.9), kain, g, 0, 0.45, 0);
  for (const x of [-0.9, 0.9]) mesh(box(0.04, 0.4, 0.04), kayu, g, x, 0.65, 0.3);
  mesh(box(1.8, 0.06, 0.08), kayu, g, 0, 0.25, 0.0); mesh(box(0.8, 0.22, 0.3), gel, g, 0, 0.6, 0.0);
  const baling = new THREE.Group(); baling.position.set(0, 0.62, -0.5); g.add(baling); mesh(box(0.05, 0.9, 0.1), kayu, baling); mesh(box(0.05, 0.9, 0.1), kayu, baling, 0, 0, 0, { rot: [0, 0, 0] });
  g.userData.baling = baling; mesh(box(2.2, 0.03, 0.03), kayu, g, 0, 0.03, 0); return g;
}

/** pohon sederhana: batang silinder dan tajuk bola */
function pohon(parent, x, z, sk = 1, warna = '#4f8a46') {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(sk); parent.add(g);
  mesh(cyl(0.12, 0.16, 1.2, 12), mat('#6e4a30'), g, 0, 0.6, 0); mesh(ball(0.9, 18, 14), mat(warna), g, 0, 1.9, 0, { scale: [1, 1.1, 1] }); return g;
}
/** awan dari beberapa bola putih, bergerak pelan */
function awan(parent, x, y, z, sk = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(sk); parent.add(g); const m = mat('#ffffff');
  mesh(ball(0.8, 16, 12), m, g, 0, 0, 0); mesh(ball(0.6, 16, 12), m, g, 0.7, 0.15, 0.1); mesh(ball(0.55, 16, 12), m, g, -0.6, 0.1, -0.1); return g;
}
/** bangku kayu dan pagar sederhana */
function bangku(parent, x, z, rot = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; parent.add(g); const k = mat('#8a5530');
  mesh(rbox(1.6, 0.08, 0.5, 0.02), k, g, 0, 0.45, 0); mesh(box(0.08, 0.45, 0.45), k, g, -0.7, 0.22, 0); mesh(box(0.08, 0.45, 0.45), k, g, 0.7, 0.22, 0); return g;
}
function pagar(parent, x0, z0, panjang, rot = 0) {
  const g = new THREE.Group(); g.position.set(x0, 0, z0); g.rotation.y = rot; parent.add(g); const k = mat('#c9a06a');
  for (let i = 0; i <= panjang; i++) mesh(box(0.08, 0.7, 0.08), k, g, i * 0.5, 0.35, 0);
  mesh(box(panjang * 0.5, 0.06, 0.06), k, g, panjang * 0.25, 0.5, 0); mesh(box(panjang * 0.5, 0.06, 0.06), k, g, panjang * 0.25, 0.25, 0); return g;
}
/** gerak tangan dan langkah sederhana untuk tokoh */
const langkah = (t, cepat = 4, amp = 0.25) => ({ kiri: Math.sin(t * cepat) * amp, kanan: -Math.sin(t * cepat) * amp });


/** dekor per adegan: pohon, awan, bangku, pagar, bangunan. Mengembalikan daftar awan yang bergerak. */
function dekor(scene, n) {
  const awanL = [];
  const tambah = (x, y, z, sk) => { const a = awan(scene, x, y, z, sk); a.userData.x0 = x; awanL.push(a); };
  if (n === 1) { tambah(-7, 9, -20, 1.4); tambah(6, 10, -24, 1.1); }
  if (n === 2) {
    for (const [x, z, sk] of [[-8, -9, 1.3], [-4, -11, 1.1], [3, -10, 1.4], [9, -12, 1.2], [-11, -4, 1]]) pohon(scene, x, z, sk);
    bangku(scene, 1.2, 2.6, 0.2); pagar(scene, -6, 1.5, 12, 0.02);
    tambah(-6, 10, -18, 1.3); tambah(4, 11, -22, 1.5); tambah(12, 9, -20, 1.1);
  }
  if (n === 3) {
    for (const [x, z, sk] of [[-9, -10, 1.4], [8, -11, 1.2], [-3, -14, 1.5]]) pohon(scene, x, z, sk, '#3f7a3a');
    pagar(scene, -6.5, -2.6, 13, 0); bangku(scene, -5, 2.8, -0.3);
    tambah(-4, 10, -16, 1.2); tambah(5, 11, -18, 1.4);
  }
  if (n === 4) {
    for (const [x, z, sk] of [[-9, -6, 1.3], [8, -5, 1.2], [9, -12, 1.4]]) pohon(scene, x, z, sk, '#3f7a3a');
    bangku(scene, 6, 2.5, 0.4); pagar(scene, -6, 0.6, 10, 0.02);
    tambah(-5, 10, -15, 1.3); tambah(7, 11, -18, 1.2);
  }
  if (n === 5) {
    for (const [x, z] of [[-6, -6], [6, -6]]) { mesh(box(1.2, 0.7, 0.9), mat('#9a6a40'), scene, x, 0.35, z); mesh(box(1.1, 0.5, 0.8), mat('#c9a06a'), scene, x, 0.95, z); }
    for (const x of [-4.5, 4.5]) mesh(cyl(0.12, 0.12, 0.3, 12), mat('#2a2e36'), scene, x, 0.15, 3.5);
  }
  if (n === 6) {
    for (const [x, z, sk] of [[-9, -8, 1.3], [9, -9, 1.2]]) pohon(scene, x, z, sk);
    mesh(box(7, 3, 2.4), mat('#e8e1cf'), scene, 6, 1.5, -18); mesh(box(7.2, 0.2, 2.6), mat('#7a8290'), scene, 6, 3.1, -18);
    for (const x of [1.5, 3, 4.5, 6, 7.5, 9]) mesh(box(0.6, 1.2, 0.05), mat('#3f7fbf'), scene, x, 1.2, -16.7);
    tambah(-5, 11, -18, 1.4); tambah(5, 12, -20, 1.2);
  }
  if (n === 7) { /* kamar: tanpa dekor luar */ }
  return awanL;
}
/** awan bergerak perlahan ke kanan, lalu berulang */
function awanGerak(t, awanL) { for (const a of awanL) a.position.x = ((a.userData.x0 + t * 0.35 + 14) % 28) - 14; }


/** gerak hidup untuk tokoh: badan berayun pelan, sedikit naik-turun, berbeda tiap tokoh */
function goyang(o, t, k) { if (!o || !o.g) return; o.g.rotation.z = 0.035 * Math.sin(t * 1.7 + k); o.g.position.y = (o.g.userData.y0 ?? (o.g.userData.y0 = o.g.position.y)) + 0.02 * Math.sin(t * 2.3 + k); }
/** lampu/label untuk tokoh sejarah */
function label(o, teks, y) { const pl = plakat(o.g, teks, { h: 0.2, warna: '#f6f1e3', teks: '#1f1e23' }); pl.position.set(0, y, 0); return pl; }
const cap = (text, t0, t1) => ({ t0, t1, text });

/** ADEGAN 1 - HOOK: kamar Leo malam hari, miniatur pesawat di meja, Buku Waktu dibuka */
function adegan1() {
  const { scene, room, cut } = kamar(); const dsk = new THREE.Group(); dsk.position.set(0.55, 0, 0.1); scene.add(dsk);
  table(dsk, 1.0, 0.75, 0.55, '#8a5530'); const mini = jet(dsk, 0.11); mini.position.set(0.05, 0.78, -0.05); mini.rotation.y = -0.4;
  const buku = new BukuWaktu(dsk); buku.g.position.set(-0.2, 0.77, 0.05); buku.g.rotation.y = 0.1;
  const leo = new Leo(scene);
  const awanL = dekor(scene, 1);
  const update = (t, W, env, C, s) => {
    awanGerak(t, awanL);
    cut(C); const p = keys(t, { ...POSE, x: -0.35, z: 0.55, yaw: 0.2, L: { ...G.pinggang, x: 0.2 }, R: { ...G.pinggang }, face: { smile: 0.3 } }, [
      [W('Hi,'), 0.8, { R: G.tunjukAtas, face: { smile: 0.3 } }],
      [W('Dan'), 0.6, { R: G.tunjuk, face: { smile: 0.7 } }]]);
    leo.pose(alive(p, t, env, 1, 0)); mini.rotation.y = -0.4 + 0.2 * Math.sin(t * 0.6); goyang(leo, t, 1);
  };
  const cam = (t) => { const d = smooth(ramp(t, 0, 19)); return { pos: [lerp(0.2, -0.3, d), 1.7, lerp(3.6, 2.9, d)], look: [0.1, 1.05, 0.2], fov: 44 }; };
  return { scene, update, leo, cams: { path: cam }, post: () => ({ gain: '#ffffff', vig: 0.25, sat: 1.04 }),
    caps: (W) => [cap('HI, GUE LEO!', W('Hi,'), W('Leo!') + 0.4), cap('TUKANG SEPEDA?', W('tukang'), W('sepeda.') + 0.3)] };
}

/** ADEGAN 2 - OTTO meluncur dari bukit, bengkel sepeda Wright di sisi kanan */
function adegan2() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#bfe0f2'); tanah(scene, '#7fa35a'); cahaya(scene);
  const bukit = mesh(new THREE.SphereGeometry(6, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat('#6f9a4e'), scene, -4, -1.4, -7, { scale: [1.2, 0.5, 1] });
  const gl = glider(scene); const otto = new Orang(scene, { ...MOTO1, skala: 1 }); label(otto, 'OTTO LILIENTHAL', 2.25);
  const bengkel = new THREE.Group(); bengkel.position.set(6, 0, -2); scene.add(bengkel); mesh(rbox(3.2, 1.6, 2.2, 0.05), mat('#d9b98a'), bengkel, 0, 0.8, 0); mesh(box(3.4, 0.12, 2.4), mat('#8a5530'), bengkel, 0, 1.66, 0);
  const roda = mesh(new THREE.TorusGeometry(0.5, 0.04, 8, 24), mat('#2a2e36'), bengkel, -1.1, 0.5, 1.4, { rot: [0, 0, 0] });
  const w1 = new THREE.Group(); w1.position.set(-1.4, 0.8, 1.4); bengkel.add(w1); mesh(new THREE.TorusGeometry(0.5, 0.04, 8, 24), mat('#2a2e36'), w1);
  const wil = new Orang(scene, { ...WARGA1, skala: 1 }); label(wil, 'WILBUR', 2.2); const orv = new Orang(scene, { ...WARGA2, skala: 1 }); label(orv, 'ORVILLE', 2.2);
  const leo = new Leo(scene);
  const awanL = dekor(scene, 2);
  const update = (t, W, env, C, s) => {
    awanGerak(t, awanL);
    const u = smooth(ramp(t, 20, 42)); gl.position.set(lerp(-6, -2, u), lerp(0.2, 2.6, Math.sin(u * Math.PI)), lerp(-4, -6, u)); gl.rotation.z = 0.15 * Math.sin(u * 6);
    otto.g.position.set(gl.position.x, gl.position.y - 0.4, gl.position.z); otto.g.rotation.y = 0.4;
    otto.pose(alive({ ...POSE, x: 0, z: 0, yaw: 0.3, L: { ...G.kagum }, R: { ...G.kagum }, face: { smile: 0.3 } }, t, env, 2, 0)); goyang(otto, t, 2);
    wil.pose(alive({ ...POSE, x: 4.4, z: 0.4, yaw: -0.6, L: G.pinggang, R: G.tunjuk, face: { smile: 0.3 } }, t, env, 3, 0)); goyang(wil, t, 3);
    orv.pose(alive({ ...POSE, x: 5.2, z: 0.2, yaw: -0.6, L: G.pinggang, R: G.pinggang, face: { smile: 0.3 } }, t, env, 4, 0)); goyang(orv, t, 4);
    roda.rotation.z = -t * 2; w1.rotation.z = -t * 2;
    leo.pose(alive({ ...POSE, x: -2.4, z: 2.6, yaw: 0.6, L: G.pinggang, R: G.pinggang, face: { smile: 0.3 } }, t, env, 1, 0)); goyang(leo, t, 1);
  };
  const cam = (t) => { const d = smooth(ramp(t, 20, 44)); const a = lerp(-0.2, 0.25, d); return { pos: [Math.sin(a) * 9 - 0.5, 2.8, Math.cos(a) * 9], look: [0.5, 1.2, -2], fov: 42 }; };
  return { scene, update, leo, cams: { path: cam }, post: () => ({ gain: '#ffffff', vig: 0.25, sat: 1.05 }),
    caps: (W) => [cap('1890-AN: OTTO', W('1890-an,'), W('1890-an,') + 2.0), cap('BENGKEL SEPEDA', W('bengkel'), W('bengkel') + 2.4), cap('UJI SAYAP', W('terowongan'), W('sayap,') + 0.2)] };
}

/** ADEGAN 3 - KITTY HAWK 1903: pasir, rel kayu, Flyer terangkat, Orville & Wilbur, Leo melompat */
function adegan3() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#bfe6f2'); tanah(scene, '#d9c39a'); cahaya(scene, '#fff3dc', 2.8);
  const rel = mesh(box(9, 0.06, 0.6), mat('#8a5530'), scene, -1.6, 0.03, 0); const flyerG = flyer(scene); flyerG.scale.setScalar(2.0); flyerG.position.set(-2, 0.22, 0);
  const orv = new Orang(scene, { ...WARGA1, skala: 1 }); label(orv, 'ORVILLE WRIGHT', 2.3);
  const wil = new Orang(scene, { ...MOTO1, skala: 1 }); label(wil, 'WILBUR WRIGHT', 2.3);
  const leo = new Leo(scene); const chg = new Orang(scene, { ...WARGA2, skala: 0.9 }); label(chg, 'CHARLIE TAYLOR', 2.1);
  const awanL = dekor(scene, 3);
  const update = (t, W, env, C, s) => {
    awanGerak(t, awanL);
    const u = smooth(ramp(t, 52, 60)); const x = lerp(-3.6, 1.6, u); flyerG.position.set(x, 0.22 + 0.9 * Math.sin(u * Math.PI) * (u > 0 ? 1 : 0), 0);
    flyerG.userData.baling.rotation.z = t * 40;
    orv.g.position.set(x - 0.6, 0.0, 0.6); orv.g.rotation.y = -H2 * 0.4;
    orv.pose(alive({ ...POSE, x: 0, z: 0, yaw: 0, L: G.kagum, R: G.kagum, face: { smile: 0.3 } }, t, env, 5, 0)); goyang(orv, t, 4);
    wil.g.position.set(x + 0.8, 0, 1.2); wil.g.rotation.y = -0.2; const run = Math.sin(t * 9);
    wil.pose(alive({ ...POSE, x: 0, z: 0, yaw: 0, L: { ...G.jempol, x: 0.2 }, R: { ...G.kagum }, face: { smile: 0.3 } }, t, env, 6, 0)); goyang(wil, t, 3);
    chg.g.position.set(-3.2, 0, -0.9); chg.pose(alive({ ...POSE, x: 0, z: 0, yaw: 0.5, L: G.pinggang, R: G.tunjuk, face: { smile: 0.3 } }, t, env, 7, 0)); goyang(chg, t, 11);
    const lompat = smooth(ramp(t, 58, 59.5)) * (1 - smooth(ramp(t, 59.5, 61.2)));
    leo.pose(alive({ ...POSE, x: -2.4, z: 2.6, yaw: 0.35, L: G.kagum, R: G.jempol, face: { smile: 0.3 } }, t, env, 1, 0)); goyang(leo, t, 1);
    leo.g && (leo.g.position.y = 0.25 * lompat);
  };
  const cam = (t) => { const d = smooth(ramp(t, 45, 66)); return { pos: [lerp(-3.0, -1.2, d), 2.0, lerp(10.5, 9.0, d)], look: [lerp(-2.0, -0.4, d), 0.9, 0], fov: 46 }; };
  return { scene, update, leo, cams: { path: cam }, post: () => ({ gain: '#ffffff', vig: 0.22, sat: 1.06 }),
    caps: (W) => [cap('17 DES 1903', W('Desember'), W('Desember') + 2.0), cap('12 DETIK', W('dua', 1), W('belas', 1) + 2.0), cap('TERBANG!', W('melayang!'), W('melayang!') + 1.6)] };
}

/** ADEGAN 4 - 1914 seaplane di teluk, Whittle & von Ohain di samping mesin jet, 1952 jet penumpang */
function adegan4() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#bfe0f2'); tanah(scene, '#8ab06a'); cahaya(scene);
  const air = mesh(new THREE.PlaneGeometry(40, 40), mat('#3a86b8'), scene, 0, -0.02, -8, { rot: [-H2, 0, 0], cast: false });
  const sea = flyer(scene); sea.position.set(-4, 0.6, -6); sea.rotation.y = 0.2;
  const turbin = new THREE.Group(); turbin.position.set(3, 1.1, 0.5); scene.add(turbin); mesh(cyl(0.6, 0.45, 2.4, 28), mat('#8f98a2'), turbin, 0, 0, 0, { rot: [0, 0, H2] });
  const kipas = mesh(cyl(0.5, 0.5, 0.12, 24), mat('#d9a441'), turbin, 0, 0, 1.0, { rot: [0, 0, H2] });
  const whittle = new Orang(scene, { ...IBM1, skala: 1 }); label(whittle, 'FRANK WHITTLE', 2.2);
  const ohain = new Orang(scene, { ...NOKIA1, skala: 1 }); label(ohain, 'HANS VON OHAIN', 2.2);
  const jet1 = jet(scene, 0.8); const leo = new Leo(scene);
  const awanL = dekor(scene, 4);
  const update = (t, W, env, C, s) => {
    awanGerak(t, awanL);
    kipas.rotation.z = -t * 14; const u = smooth(ramp(t, 66, 91)); jet1.position.set(lerp(-6, 4, u), lerp(3.5, 2.6, u), lerp(-10, -6, u)); jet1.rotation.y = 0.1;
    sea.position.x = lerp(-4, 2, smooth(ramp(t, 66, 78))); sea.position.y = 0.6 + 0.1 * Math.sin(t * 3);
    whittle.g.position.set(1.6, 0, 1.2); whittle.g.rotation.y = -0.6; ohain.g.position.set(4.2, 0, 1.2); ohain.g.rotation.y = -2.5;
    whittle.pose(alive({ ...POSE, x: 0, z: 0, yaw: 0, L: G.tunjuk, R: G.pinggang, face: { smile: 0.3 } }, t, env, 8, 0)); goyang(whittle, t, 9);
    ohain.pose(alive({ ...POSE, x: 0, z: 0, yaw: 0, L: G.pinggang, R: G.kagum, face: { smile: 0.3 } }, t, env, 9, 0)); goyang(ohain, t, 10);
    leo.pose(alive({ ...POSE, x: -1.2, z: 2.6, yaw: 0.5, L: G.pinggang, R: G.kagum, face: { smile: 0.3 } }, t, env, 1, 0)); goyang(leo, t, 1);
  };
  const cam = (t) => { const d = smooth(ramp(t, 66, 91)); return { pos: [lerp(-2, 1, d), 2.6, lerp(9, 7, d)], look: [lerp(-0.5, 1.2, d), 1.6, -2], fov: 44 }; };
  return { scene, update, leo, cams: { path: cam }, post: () => ({ gain: '#ffffff', vig: 0.22, sat: 1.05 }),
    caps: (W) => [cap('1914: KOMERSIAL', W('Tahun'), W('Tahun') + 2.2), cap('MESIN JET', W('mesin', 1), W('mesin', 1) + 2.4), cap('LEBIH CEPAT', W('secepat'), W('suara.') + 0.2)] };
}

/** ADEGAN 5 - bongkar pesawat di hanggar: sayap, mesin, sirip, kabin */
function adegan5() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#2e2a38');
  const lantai = mesh(box(30, 0.1, 30), mat('#b8bcc2'), scene, 0, -0.05, 0, { cast: false }); cahaya(scene, '#fff8ec', 2.4);
  for (let x = -6; x <= 6; x += 3) mesh(box(0.2, 4.6, 0.2), mat('#6a7480'), scene, x, 2.3, -6);
  mesh(box(16, 0.2, 14), mat('#4a4f5a'), scene, 0, 5.2, -2, { cast: false });
  const pesawat = jet(scene, 1.1); pesawat.position.set(0, 0.85, 0); pesawat.rotation.y = 0.2;
  const leo = new Leo(scene);
  const awanL = dekor(scene, 5);
  const update = (t, W, env, C, s) => {
    awanGerak(t, awanL);
    leo.pose(alive({ ...POSE, x: 3.0, z: 1.6, yaw: 0.45, L: G.pinggang, R: G.tunjuk, face: { smile: 0.3 } }, t, env, 1, 0)); goyang(leo, t, 1);
  };
  const cam = (t) => { const d = smooth(ramp(t, 91, 118)); const a = lerp(0.2, 0.6, d); return { pos: [Math.sin(a) * 13, 3.6, Math.cos(a) * 13], look: [0.5, 1.3, 0], fov: 46 }; };
  return { scene, update, leo, cams: { path: cam }, post: () => ({ gain: '#ffffff', vig: 0.3, sat: 1.05 }),
    caps: (W) => [cap('SAYAP: ANGKAT', W('sayap.'), W('sayap.') + 2.2), cap('MESIN: DORONG', W('dorong'), W('dorong') + 2.2), cap('SIRIP: KEMUDI', W('Sirip'), W('Sirip') + 2.2), cap('KABIN NYAMAN', W('kabinnya'), W('kabinnya') + 2.4)] };
}

/** ADEGAN 6 - 1970 Boeing 747 di apron dan pesawat modern */
function adegan6() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#bfe0f2'); tanah(scene, '#9aa3ad'); cahaya(scene, '#fff3dc', 2.6);
  const jumbo = jet(scene, 2.2); jumbo.position.set(-3, 1.1, -10); jumbo.rotation.y = 0.3;
  const modern = jet(scene, 1.8, '#e8ecef'); modern.position.set(5, 0.9, -15); modern.rotation.y = -0.25;
  const leo = new Leo(scene);
  const awanL = dekor(scene, 6);
  const update = (t, W, env, C, s) => {
    awanGerak(t, awanL); leo.pose(alive({ ...POSE, x: -2.2, z: 3.0, yaw: 0.35, L: G.pinggang, R: G.jempol, face: { smile: 0.3 } }, t, env, 1, 0));  goyang(leo, t, 1); };
  const cam = (t) => { const d = smooth(ramp(t, 118, 139)); return { pos: [lerp(-1, 1, d), lerp(1.2, 4.2, d), lerp(7, 9, d)], look: [-1, 2.2, -6], fov: 44 }; };
  return { scene, update, leo, cams: { path: cam }, post: () => ({ gain: '#ffffff', vig: 0.25, sat: 1.05 }),
    caps: (W) => [cap('1970: JUMBO JET', W('1970,'), W('1970,') + 2.2), cap('SERAT KARBON', W('karbon'), W('karbon') + 2.0), cap('PALING AMAN', W('aman'), W('bumi.') + 0.2)] };
}

/** ADEGAN 7 - kamar lagi, Leo menutup Buku Waktu, lempar komentar, title card */
function adegan7() {
  const { scene, room, cut } = kamar(); const dsk = new THREE.Group(); dsk.position.set(0.55, 0, 0.1); scene.add(dsk);
  table(dsk, 1.0, 0.75, 0.55, '#8a5530'); const buku = new BukuWaktu(dsk); buku.g.position.set(-0.2, 0.77, 0.05); buku.g.rotation.y = 0.1;
  const leo = new Leo(scene);
  const awanL = dekor(scene, 7);
  const update = (t, W, env, C, s) => {
    awanGerak(t, awanL);
    cut(C); const p = keys(t, { ...POSE, x: -0.35, z: 0.55, yaw: 0.2, L: { ...G.pinggang, x: 0.2 }, R: { ...G.pinggang }, face: { smile: 0.7 } }, [
      [W('komentar,'), 0.6, { R: G.tunjuk, face: { smile: 0.95 } }]]);
    leo.pose(alive(p, t, env, 1, 0)); goyang(leo, t, 1);
  };
  const cam = (t) => { const d = smooth(ramp(t, 139, 159)); return { pos: [lerp(0.2, 0.2, d), lerp(1.6, 2.2, d), lerp(3.0, 4.2, d)], look: [0.1, 1.05, 0.2], fov: 44 }; };
  return { scene, update, leo, cams: { path: cam }, post: () => ({ gain: '#ffffff', vig: 0.25, sat: 1.04 }),
    caps: (W) => [cap('MIMPI MELAYANG', W('mimpinya'), W('mimpinya') + 1.8), cap('JENDELA / LORONG?', W('jendela'), W('lorong?') + 0.1), cap('TULIS KOMENTAR', W('Tulis'), W('ya!') + 0.2), cap('123 TAHUN LALU', W('ya!') + 0.3, 159.0), cap('ASAL-USUL PESAWAT', 159.2, 163.0)] };
}

export const ADEGAN = { 1: adegan1, 2: adegan2, 3: adegan3, 4: adegan4, 5: adegan5, 6: adegan6, 7: adegan7 };
