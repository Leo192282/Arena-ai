// SURAT YANG TELAT 100 TAHUN: tujuh adegan 3D (Three.js). Leo dan tokoh pendukung memakai rig yang sama.
import { THREE, mat, mesh, box, rbox, cyl, ball, tex, canvas2d } from './engine.js';
import { Leo, POSE, alive } from './rig.js';
import { Orang, ENGEL, WARGA1, IBM2 } from './tokoh.js';
import { G } from './aksi.js';
import { table } from './props.js';
import { plakat, amplop } from './barang.js';
import { kamar } from './kamar.js';
import { lerp, smooth, ramp, keys } from './util.js';

const H2 = Math.PI / 2;
const cap = (text, t0, t1) => ({ t0, t1, text });

/** gerak hidup tokoh: badan berayun pelan, berbeda tiap tokoh */
function goyang(o, t, k) {
  if (!o || !o.g) return;
  o.g.rotation.z = 0.035 * Math.sin(t * 1.7 + k);
  o.g.position.y = (o.g.userData.y0 ?? (o.g.userData.y0 = o.g.position.y)) + 0.02 * Math.sin(t * 2.3 + k);
}
/** label nama untuk tokoh sejarah */
function label(o, teks, y) {
  const pl = plakat(o.g, teks, { h: 0.2, warna: '#f6f1e3', teks: '#1f1e23' });
  pl.position.set(0, y, 0);
  return pl;
}
/** lantai dan langit sederhana untuk adegan luar */
function panggung(scene, lantai, langit) {
  scene.background = new THREE.Color(langit);
  mesh(box(30, 0.1, 30), mat(lantai), scene, 0, -0.05, 0, { cast: false });
  scene.add(new THREE.HemisphereLight('#f4f8ff', '#b99a72', 1.6));
  const sun = new THREE.DirectionalLight('#fff1d6', 2.2);
  sun.position.set(-4, 7, 5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -4, near: 0.5, far: 30 });
  scene.add(sun, sun.target);
}

/* ADEGAN 1 - HOOK: loteng/kamar, kardus tua, amplop 1926 */
function adegan1() {
  const { scene, room, cut } = kamar();
  const meja = new THREE.Group(); meja.position.set(0.55, 0, 0.1); scene.add(meja);
  table(meja, 1.0, 0.75, 0.55, '#8a5530');
  const kardus = mesh(rbox(0.55, 0.42, 0.45, 0.03), mat('#c9a06a'), meja, -0.15, 0.96, 0);
  const env = amplop(meja, 1.2); env.position.set(0.15, 0.78, 0.05); env.rotation.set(-H2 * 0.9, 0, 0.2);
  const leo = new Leo(scene);
  const update = (t, W, env_, C, s) => {
    cut(C);
    const p = keys(t, { ...POSE, x: -0.3, z: 0.6, yaw: 0.25, L: { ...G.pinggang }, R: { ...G.pinggang }, face: { smile: 0.2 } }, [
      [W('amplop'), 1.2, { R: G.tunjuk, face: { smile: 0.2 } }],
      [W('Hasan.'), 1.0, { R: G.tunjukAtas, face: { smile: 0.4 } }]]);
    leo.pose(alive(p, t, env_, 1, 0)); goyang(leo, t, 1);
    env.rotation.y = 0.2 + 0.08 * Math.sin(t * 0.7);
  };
  const cam = (t) => { const d = smooth(ramp(t, 0, 18)); return { pos: [lerp(0.2, -0.2, d), 1.5, lerp(4.4, 3.8, d)], look: [0.2, 1.0, 0.2], fov: 44 }; };
  return { scene, update, leo, cams: { path: cam }, post: () => ({ gain: '#ffffff', vig: 0.25, sat: 1.04 }),
    caps: (W) => [cap('AMPLOP 1926', W('amplop'), W('1926.') + 0.5), cap('BELUM SAMPAI', W('Surat'), W('sampai.') + 0.8)] };
}

/* ADEGAN 2 - ISI SURAT: Leo membaca, amplop dibuka */
function adegan2() {
  const { scene, room, cut } = kamar();
  const meja = new THREE.Group(); meja.position.set(0.55, 0, 0.1); scene.add(meja);
  table(meja, 1.0, 0.75, 0.55, '#8a5530');
  const env = amplop(meja, 1.3); env.position.set(0.1, 0.78, 0.05); env.rotation.set(-H2 * 0.9, 0, 0.2);
  const leo = new Leo(scene);
  const update = (t, W, env_, C, s) => {
    cut(C);
    const p = keys(t, { ...POSE, x: -0.2, z: 0.9, yaw: 0.45, lean: 0.1, L: { ...G.pinggang }, R: { ...G.pinggang }, face: { smile: 0.1, lookY: -0.3 } }, [
      [W('Siapa'), 1.0, { R: G.tunjuk, face: { smile: 0.1, lookY: -0.4 } }],
      [W('Leo'), 1.0, { lean: 0.22, face: { smile: 0.1, lookY: -0.5 } }]]);
    leo.pose(alive(p, t, env_, 2, 0)); goyang(leo, t, 2);
    env.rotation.x = -H2 * 0.9 + 0.1 * Math.sin(t * 0.9);
  };
  const cam = (t) => { const d = smooth(ramp(t, 0, 14)); return { pos: [lerp(-0.4, 0.1, d), 1.4, lerp(4.4, 3.8, d)], look: [0.0, 1.0, 0.4], fov: 44 }; };
  return { scene, update, leo, cams: { path: cam }, post: () => ({ gain: '#ffffff', vig: 0.25, sat: 1.04 }),
    caps: (W) => [cap('SIAPA PENGIRIM?', W('Siapa'), W('pengirimnya?') + 0.4), cap('KENAPA HILANG?', W('Kenapa'), W('dibuka?') + 0.3)] };
}

/* ADEGAN 3 - KANTOR POS LAMA: meja loket, karung arsip, daftar nama */
function adegan3() {
  const scene = new THREE.Scene(); panggung(scene, '#c8b08a', '#e9dcc4');
  const wallM = mat('#e7d6b5'), kayu = mat('#8a5530'), karung = mat('#b89b6c');
  mesh(box(9, 3.2, 0.2), wallM, scene, 0, 1.6, -1.6);
  // rak arsip: kotak-kotak surat
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) mesh(rbox(0.32, 0.28, 0.25, 0.02), mat('#d8c7a0'), scene, -2.2 + i * 0.4, 0.95 + j * 0.34, -1.4);
  mesh(box(1.9, 0.07, 0.42), kayu, scene, -1.4, 0.7, -1.4);
  // karung-karung yang rusak
  mesh(rbox(0.5, 0.45, 0.4, 0.12), karung, scene, 1.8, 0.23, -1.0);
  mesh(rbox(0.46, 0.4, 0.4, 0.12), karung, scene, 2.4, 0.2, -0.8);
  // loket
  mesh(box(3.2, 1.0, 0.6), kayu, scene, 0, 0.5, 0.1);
  mesh(box(3.4, 0.08, 0.7), mat('#6b3f22'), scene, 0, 1.03, 0.1);
  // daftar nama di dinding
  const daftar = plakat(scene, 'DAENG RAHMAN - MAKASSAR', { h: 0.22, warna: '#fff6e0', teks: '#2a1d22' }); daftar.position.set(0.9, 1.9, -1.55);
  const petugas = new Orang(scene, WARGA1); petugas.g.position.set(0, 0, -0.45); petugas.g.rotation.y = 0.2;
  const leo = new Leo(scene); leo.g.position.set(-0.4, 0, 1.0);
  const update = (t, W, env, C, s) => {
    const pp = keys(t, { ...POSE, x: 0, z: 0, yaw: 0.2, L: { ...G.pinggang }, R: { ...G.pinggang }, face: { smile: 0.1 } }, [
      [W('petugas'), 1.0, { R: G.tunjuk, face: { smile: 0.1 } }]]);
    petugas.pose(alive(pp, t, env, 3, 0)); goyang(petugas, t, 3);
    const pl = keys(t, { ...POSE, x: -0.4, z: 1.0, yaw: 0.1, L: { ...G.pinggang }, R: { ...G.pinggang }, face: { smile: 0.1 } }, [
      [W('daftar:'), 1.0, { R: G.tunjukAtas, face: { smile: 0.2 } }]]);
    leo.pose(alive(pl, t, env, 1, 0)); goyang(leo, t, 1);
  };
  const cam = (t) => { const d = smooth(ramp(t, 0, 16)); return { pos: [lerp(-0.4, 0.2, d), 1.6, lerp(5.0, 4.6, d)], look: [-0.2, 1.0, -0.4], fov: 46 }; };
  return { scene, update, leo, cams: { path: cam }, post: () => ({ gain: '#fff6e8', vig: 0.3, sat: 0.95 }),
    caps: (W) => [cap('KANTOR POS LAMA', W('Di'), W('lama,') + 0.3), cap('NAMA DITEMUKAN', W('Daeng'), W('Makassar.') + 0.5)] };
}

/* ADEGAN 4 - 1926 PELABUHAN: Rahman menulis surat di atas peti */
function adegan4() {
  const scene = new THREE.Scene(); panggung(scene, '#d6c29a', '#f3c98b');
  mesh(box(30, 2.2, 0.2), mat('#3d7f9e'), scene, 0, 0.6, -7, { cast: false });   // laut
  mesh(box(7, 0.8, 2.2), mat('#6b4a33'), scene, 2.2, 0.4, -4.6);                 // lambung kapal
  mesh(box(2.2, 0.8, 1.6), mat('#f1ead8'), scene, 3.4, 1.2, -4.6);               // kabin
  mesh(cyl(0.14, 0.14, 1.2, 14), mat('#3a3a40'), scene, 2.4, 1.6, -4.6);        // cerobong
  const peti = mesh(rbox(0.9, 0.5, 0.6, 0.03), mat('#a77a4d'), scene, -0.6, 0.25, 0.4);
  const rahman = new Orang(scene, ENGEL); rahman.g.position.set(-0.6, 0.5, 0.9); rahman.g.rotation.y = -0.2;
  label(rahman, 'DAENG RAHMAN, 1926', 2.0);
  const leo = new Leo(scene); leo.g.visible = false;
  const update = (t, W, env, C, s) => {
    const p = keys(t, { ...POSE, x: 0, z: 0, yaw: -0.2, L: { ...G.telapak }, R: { ...G.pinggang }, face: { smile: 0.2 } }, [
      [W('menulis', 0), 1.2, { R: G.tunjuk, face: { smile: 0.2 } }],
      [W('bintang.'), 1.0, { R: G.tunjukAtas, face: { smile: 0.5 } }]]);
    rahman.pose(alive(p, t, env, 4, 0)); goyang(rahman, t, 4);
  };
  const cam = (t) => { const d = smooth(ramp(t, 0, 25)); return { pos: [lerp(-0.6, 0.2, d), 2.2, lerp(6.6, 6.0, d)], look: [0.3, 1.0, -1.6], fov: 50 }; };
  return { scene, update, leo, cams: { path: cam }, post: () => ({ gain: '#fff1d6', vig: 0.2, sat: 1.06 }),
    caps: (W) => [cap('1926: PELABUHAN', W('Tahun'), W('pelabuhan.') + 0.2), cap('UNTUK ANAKNYA', W('untuk', 1), W('lahir.') + 0.4)] };
}

/* ADEGAN 5 - KELUARGA: bingkai foto Rahman, Hasan dewasa, Leo menelusuri catatan */
function adegan5() {
  const { scene, room, cut } = kamar();
  const bingkai = plakat(scene, 'DAENG RAHMAN, PELAUT', { h: 0.2, warna: '#fff6e0', teks: '#2a1d22' }); bingkai.position.set(-0.9, 1.9, -1.4);
  const hasan = new Orang(scene, IBM2); hasan.g.position.set(0.9, 0, -0.5); hasan.g.rotation.y = -0.35;
  const leo = new Leo(scene);
  const update = (t, W, env, C, s) => {
    cut(C);
    const ph = keys(t, { ...POSE, x: 0, z: 0, yaw: -0.35, L: { ...G.pinggang }, R: { ...G.pinggang }, face: { smile: 0.1 } }, [
      [W('ternyata'), 1.0, { R: G.tunjuk, face: { smile: 0.1 } }],
      [W('ayahnya.'), 1.0, { R: G.pinggang, face: { smile: 0.0 } }]]);
    hasan.pose(alive(ph, t, env, 5, 0)); goyang(hasan, t, 5);
    const pl = keys(t, { ...POSE, x: -0.9, z: 1.2, yaw: 0.4, L: { ...G.pinggang }, R: { ...G.pinggang }, face: { smile: 0.1 } }, [
      [W('catatan'), 1.0, { R: G.tunjukAtas, face: { smile: 0.2 } }]]);
    leo.pose(alive(pl, t, env, 1, 0)); goyang(leo, t, 1);
  };
  const cam = (t) => { const d = smooth(ramp(t, 0, 29)); return { pos: [lerp(0.2, -0.3, d), 1.5, lerp(3.4, 2.9, d)], look: [0, 1.0, -0.4], fov: 44 }; };
  return { scene, update, leo, cams: { path: cam }, post: () => ({ gain: '#ffffff', vig: 0.25, sat: 1.0 }),
    caps: (W) => [cap('TIDAK KEMBALI', W('Rahman'), W('kembali.') + 0.4), cap('ANAKNYA TUMBUH', W('Hasan'), W('ayahnya.') + 0.3)] };
}

/* ADEGAN 6 - SURAT DIBUKA: Leo dan Hasan membaca bersama */
function adegan6() {
  const { scene, room, cut } = kamar();
  const meja = new THREE.Group(); meja.position.set(0.3, 0, 0.2); scene.add(meja);
  table(meja, 1.2, 0.75, 0.6, '#8a5530');
  const surat = amplop(meja, 1.4); surat.position.set(0.1, 0.78, 0.05); surat.rotation.set(-H2 * 0.9, 0, 0.1);
  const hasan = new Orang(scene, IBM2); hasan.g.position.set(1.4, 0, 0.2); hasan.g.rotation.y = -0.6;
  const leo = new Leo(scene);
  const update = (t, W, env, C, s) => {
    cut(C);
    const pl = keys(t, { ...POSE, x: -0.6, z: 1.0, yaw: 0.5, L: { ...G.pinggang }, R: { ...G.kagum }, face: { smile: 0.4 } }, [
      [W('bersama.'), 1.0, { R: G.tunjuk, face: { smile: 0.6 } }]]);
    leo.pose(alive(pl, t, env, 1, 0)); goyang(leo, t, 1);
    const ph = keys(t, { ...POSE, x: 0, z: 0, yaw: -0.6, L: { ...G.pinggang }, R: { ...G.kagum }, face: { smile: 0.6 } }, [
      [W('tertawa,'), 1.0, { face: { smile: 0.9 } }],
      [W('menangis.'), 1.0, { face: { smile: 0.1 } }]]);
    hasan.pose(alive(ph, t, env, 5, 0)); goyang(hasan, t, 5);
    surat.rotation.x = -H2 * 0.9 + 0.35 * smooth(ramp(t, 3, 8));
  };
  const cam = (t) => { const d = smooth(ramp(t, 0, 16)); return { pos: [lerp(-0.2, 0.5, d), 1.5, lerp(3.0, 2.6, d)], look: [0.4, 1.0, 0], fov: 44 }; };
  return { scene, update, leo, cams: { path: cam }, post: () => ({ gain: '#fff8ea', vig: 0.25, sat: 1.06 }),
    caps: (W) => [cap('ISINYA JANJI', W('Isinya'), W('bersama."') + 0.3), cap('100 TAHUN TELAT', W('seratus'), W('telat.') + 0.6)] };
}

/* ADEGAN 7 - PENUTUP: Leo memegang surat, ajakan komentar */
function adegan7() {
  const { scene, room, cut } = kamar();
  const env = amplop(scene, 1.3); env.position.set(0.0, 1.0, 0.7);
  const leo = new Leo(scene);
  const update = (t, W, env_, C, s) => {
    cut(C);
    const p = keys(t, { ...POSE, x: -0.3, z: 1.0, yaw: 0.25, L: { ...G.pinggang }, R: { ...G.pinggang }, face: { smile: 0.3 } }, [
      [W('Menurut'), 1.0, { R: G.tunjukAtas, face: { smile: 0.4 } }],
      [W('komentar.'), 1.0, { R: G.tunjuk, face: { smile: 0.8 } }]]);
    leo.pose(alive(p, t, env_, 1, 0)); goyang(leo, t, 1);
  };
  const cam = (t) => { const d = smooth(ramp(t, 0, 18)); return { pos: [lerp(0.2, 0.0, d), 1.6, lerp(3.2, 4.2, d)], look: [0, 1.0, 0], fov: 44 }; };
  return { scene, update, leo, cams: { path: cam }, post: () => ({ gain: '#ffffff', vig: 0.25, sat: 1.04 }),
    caps: (W) => [cap('SURAT PALING BERHARGA?', W('Menurut'), W('apa?') + 0.4), cap('TULIS KOMENTAR', W('Tulis'), W('komentar.') + 0.3)] };
}

export const ADEGAN = { 1: adegan1, 2: adegan2, 3: adegan3, 4: adegan4, 5: adegan5, 6: adegan6, 7: adegan7 };
