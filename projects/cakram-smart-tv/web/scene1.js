// ADEGAN 1 - TV SEKARANG: kamar Leo, TV modern + TV tabung, Buku Waktu dibuka.
import { THREE, mat, flat, mesh, box, rbox, cyl, ball, capsule, Tube, tex, texPlank, texWall, contact } from './engine.js';
import { Leo, POSE, alive } from './rig.js';
import { BukuWaktu, TVModern, TVTabung, table } from './props.js';
import { clamp, lerp, smooth, back, keys, ramp, rng } from './util.js';

const X = 1.55, Zb = -1.75, Zf = 1.15, Hh = 3.05, TH = 0.16;
/** kamar Leo, dipakai adegan 1 dan 8 */
export function kamar() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#3a2f3f'); const room = new THREE.Group(); scene.add(room);
  const wall = mat('#ffffff', { map: tex(texWall('#7fb0a6')) }), trim = mat('#f3e6cc'), wood = mat('#ffffff', { map: tex(texPlank(4)) }), fr = mat('#f6ecd6');
  const floorD = 6.4, fl = mesh(box(X * 2 + 4, 0.14, floorD, 1.5), wood, room, 0, -0.07, Zb + floorD / 2 - TH, { cast: false }); fl.name = 'lantai';
  mesh(box(X * 2 + TH * 2, Hh, TH, 1.6), wall, room, 0, Hh / 2, Zb - TH / 2);
  // dinding kiri dengan bukaan jendela sungguhan
  const L = new THREE.Group(); room.add(L); const zA = Zb, zB = Zf, w0 = -1.0, w1 = 0.05, y0 = 1.05, y1 = 2.2; const seg = (za, zb, ya, yb) => mesh(box(TH, yb - ya, zb - za, 1.6), wall, L, -X - TH / 2, (ya + yb) / 2, (za + zb) / 2);
  seg(zA, w0, 0, Hh); seg(w1, zB, 0, Hh); seg(w0, w1, 0, y0); seg(w0, w1, y1, Hh);
  const wz = (w0 + w1) / 2, wl = w1 - w0; for (const y of [y0, y1]) mesh(box(TH + 0.07, 0.05, wl + 0.12), fr, L, -X - TH / 2 + 0.01, y, wz); for (const z of [w0, w1]) mesh(box(TH + 0.05, y1 - y0, 0.05), fr, L, -X - TH / 2 + 0.01, (y0 + y1) / 2, z); mesh(box(0.035, y1 - y0, 0.035), fr, L, -X - TH / 2, (y0 + y1) / 2, wz); mesh(box(0.035, 0.035, wl), fr, L, -X - TH / 2, 1.66, wz);
  mesh(new THREE.PlaneGeometry(3.4, 2.6), flat('#ffe9b8'), L, -X - 0.75, 1.7, wz, { rot: [0, Math.PI / 2, 0], cast: false, noink: true });
  // dinding kanan (disembunyikan saat kamera berada di luarnya, seperti set potong)
  const Rw = new THREE.Group(); room.add(Rw); mesh(box(TH, Hh, zB - zA, 1.6), wall, Rw, X + TH / 2, Hh / 2, (zA + zB) / 2);
  mesh(box(X * 2, 0.11, 0.03), trim, room, 0, 0.055, Zb + 0.015); mesh(box(0.03, 0.11, zB - zA), trim, L, -X + 0.015, 0.055, (zA + zB) / 2); mesh(box(0.03, 0.11, zB - zA), trim, Rw, X - 0.015, 0.055, (zA + zB) / 2);
  const ceil = new THREE.Group(); room.add(ceil); mesh(box(X * 2 + TH * 2, 0.12, zB - zA + TH, 1.6), mat('#efe2c8'), ceil, 0, Hh + 0.06, (zA + zB) / 2, { cast: false }); for (const z of [-1.05, 0.1]) mesh(box(X * 2, 0.12, 0.13, 1), mat('#9a6a40'), ceil, 0, Hh - 0.06, z, { cast: false });
  // karpet tebal
  mesh(cyl(1.0, 1.0, 0.022, 64), mat('#f0c25a'), room, 0, 0.011, 0.4, { cast: false }); mesh(cyl(0.86, 0.86, 0.026, 64), mat('#f7e3b2'), room, 0, 0.013, 0.4, { cast: false }); mesh(cyl(0.6, 0.6, 0.03, 64), mat('#6f9fb8'), room, 0, 0.015, 0.4, { cast: false });
  // meja TV modern
  const con = new THREE.Group(); con.position.set(-0.8, 0, -1.36); con.rotation.y = 0.24; room.add(con); mesh(rbox(1.16, 0.36, 0.38, 0.025), mat('#f4ead6'), con, 0, 0.28, 0); for (const s of [-1, 1]) { mesh(rbox(0.52, 0.27, 0.02, 0.012), mat('#d9a066'), con, s * 0.275, 0.28, 0.192); mesh(ball(0.016, 12, 10), mat('#4a3426'), con, s * 0.05, 0.3, 0.21); for (const z of [-0.12, 0.12]) mesh(cyl(0.02, 0.014, 0.1, 10), mat('#7a5434'), con, s * 0.48, 0.05, z); } contact(con, 0, 0.05, 1.5, 0.8);
  const tv = new TVModern(con, 1.04); tv.g.position.y = 0.46;
  // meja kecil TV tabung
  const tb = table(room, 0.72, 0.52, 0.52, '#a8683a'); tb.position.set(0.9, 0, -1.0); tb.rotation.y = -0.34; const old = new TVTabung(tb); old.g.position.y = 0.52;
  // rak buku di atas TV tabung + tanaman
  { const g = new THREE.Group(); g.position.set(0.95, 1.92, Zb + 0.14); room.add(g); const m = mat('#a8683a'); mesh(rbox(0.86, 0.035, 0.25, 0.01), m, g); for (const s of [-1, 1]) mesh(rbox(0.03, 0.12, 0.2, 0.008), m, g, s * 0.32, -0.07, -0.01); const c = ['#d9573f', '#f2b33d', '#3f7fbf', '#f4ead6', '#6aa84f', '#8a5aa8', '#d9573f'], r = rng(5); let x = -0.36; for (let i = 0; i < 7; i++) { const w = 0.042 + r() * 0.03, h = 0.2 + r() * 0.08; mesh(rbox(w, h, 0.16, 0.008), mat(c[i]), g, x + w / 2, 0.018 + h / 2, 0, i === 6 ? { rot: [0, 0, -0.16] } : {}); x += w + 0.006 + (i === 5 ? 0.02 : 0); } mesh(cyl(0.055, 0.042, 0.09, 20), mat('#e07a4a'), g, 0.28, 0.063, 0); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; mesh(ball(1, 14, 10), mat('#5c9c4a'), g, 0.28 + Math.cos(a) * 0.045, 0.16 + (i % 2) * 0.05, Math.sin(a) * 0.045, { scale: [0.026, 0.07, 0.02], rot: [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5] }); } }
  // cahaya: matahari hangat dari kiri-depan, isi langit, pijar lampu
  const sun = new THREE.DirectionalLight('#fff5e4', 2.75); sun.position.set(-3.3, 4.3, 3.7); sun.target.position.set(0, 0.6, -0.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -2.9, right: 2.9, top: 2.9, bottom: -2.9, near: 0.5, far: 12 }); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.018; sun.shadow.radius = 3; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#e6edff', '#d8b08c', 1.4); scene.add(hemi); const lamp = new THREE.PointLight('#ffc98a', 1.1, 4.5, 1.6); lamp.position.set(0, 2.35, -0.5); scene.add(lamp);
  const leo = new Leo(room), book = new BukuWaktu(leo.g);
  const cut = (cam) => { ceil.visible = cam.pos[1] < 2.7; Rw.visible = cam.pos[0] < X; L.visible = cam.pos[0] > -X; };
  return { scene, room, tv, old, leo, book, cut };
}
export function build() {
  const { scene, tv, old, leo, book, cut } = kamar();

  // ---------- akting, dikunci ke kata ----------
  const P0 = { ...POSE, x: 0, y: 0.03, z: 0.42, yaw: 0 };
  const act = (t, W) => keys(t, P0, [
    [0.75, 0.45, { R: { x: -0.43, y: 1.2, z: 0.16, idx: 0, oth: 0, th: 0.9, out: 1, py: -1, pz: -0.2, dir: [-0.22, 1, 0.12], aim: 0.9, thumb: [1, 0, 0.2] }, face: { smile: 1, browY: 0.6 }, head: { roll: 0.07 }, tilt: 0.03, sway: 0.01 }],       // "Gue Leo": melambai
    [W('Sekarang') + 0.35, 0.5, { R: { x: -0.42, y: 1.03, z: -0.05, idx: 0, oth: 0.95, th: 0.1, dir: [-1, 0.06, -0.42], aim: 1, thumb: [0, 1, 0], out: 0.4, py: -1, pz: -0.4 }, head: { yaw: -0.52, roll: -0.03, pitch: 0.02 }, twist: -0.22, tilt: -0.03, sway: -0.02, face: { lookX: -0.7, smile: 0.7, browY: 0.5 } }], // menunjuk TV modern
    [W('streaming.') - 0.25, 0.4, { head: { yaw: -0.05, roll: 0.05 }, face: { lookX: 0, browY: 0.9, smile: 1 } }],
    [W('Tapi') + 0.25, 0.5, { R: { x: -0.25, y: 0.93, z: 0.22, idx: 0.1, oth: 0.15, th: 0.7, dir: [-0.55, 0.35, 0.75], thumb: [-0.3, 1, 0], out: 0.8, py: -0.7, pz: -0.5 }, L: { x: 0.25, y: 0.93, z: 0.22, idx: 0.1, oth: 0.15, th: 0.7, dir: [0.55, 0.35, 0.75], thumb: [0.3, 1, 0], out: 0.8, py: -0.7, pz: -0.5 }, twist: 0, tilt: 0.02, sway: 0, face: { browY: 0.2, browA: 0.4, smile: 0.35 } }],
    [W('nggak') + 0.1, 0.25, { head: { yaw: -0.24 } }], [W('nggak') + 0.4, 0.28, { head: { yaw: 0.24 } }], [W('dimulai') + 0.45, 0.28, { head: { yaw: 0 } }],
    [W('layar') + 0.1, 0.45, { head: { yaw: 0.5, pitch: 0.05 }, twist: 0.2, face: { lookX: 0.7, browA: 0, browY: 0.4 }, sway: 0.02 }],                                                                              // melirik TV tabung
    [W('datar.') + 0.62, 0.45, { L: { x: 0.2, y: 0.71, z: 0.15, idx: 0.6, oth: 0.7, th: 0.5, dir: [-0.1, -1, 0.1], aim: 0.7, thumb: [-0.6, 0, 0.8], out: 1, py: 0, pz: -0.6 }, R: { x: -0.2, y: 0.74, z: 0.16 }, head: { yaw: 0.3, pitch: 0.34 }, lean: 0.05, twist: 0.1, face: { lookX: 0.4, lookY: -0.8, smile: 0.7, browY: 0.1 } }],     // mengambil buku dari tas
    [W('dimulai', 1) + 0.15, 0.55, { head: { yaw: 0, pitch: 0.24, roll: 0 }, lean: 0, twist: 0, sway: 0, face: { lookX: 0, lookY: -0.6, browY: 0.5, smile: 0.8 } }],
    [W('cakram') + 0.1, 0.6, { head: { pitch: -0.02, roll: 0.06 }, face: { lookY: 0, browY: 1, smile: 1 } }],
  ]);
  const B0 = { x: 0.2, y: 0.66, z: 0.17, rx: 0.2, ry: 0.5, rz: 0.4, open: 0, glow: 0, s: 0 };
  const bookAt = (t, W) => keys(t, B0, [
    [W('datar.') + 0.72, 0.16, { s: 1 }],
    [W('Ceritanya') + 0.45, 0.55, { x: 0.0, y: 0.86, z: 0.3, rx: -0.42, ry: Math.PI + 0.0, rz: 0 }],
    [W('dari', 1) + 0.25, 0.5, { open: 0.92, glow: 0.22 }],
    [W('cakram') + 0.05, 0.6, { ry: 0, rx: -0.12, y: 0.95, z: 0.34, glow: 0.12 }],
    [W('berlubang.') + 1.25, 0.95, { glow: 0.5 }],
  ]);
  const cams = { // kamera jalan: dolly masuk + truck kecil + push ke halaman buku
    path: (t, W) => keys(t, { pos: [0.3, 1.42, 5.3], look: [0, 1.22, -0.1], fov: 43 }, [
      [W('Tapi'), 5.4, { pos: [-0.2, 1.36, 4.55], look: [-0.04, 1.16, 0], fov: 40 }],
      [W('Ceritanya'), 2.4, { pos: [0.42, 1.34, 4.1], look: [0.06, 1.12, 0.1] }],
      [W('berlubang.') + 0.3, 2.0, { pos: [0.16, 1.32, 3.25], look: [0, 1.27, 0.42], fov: 39 }],
      [W('berlubang.') + 1.31, 0.95, { pos: [0.115, 1.0, 1.32], look: [0.112, 0.985, 0.76], fov: 32 }],
    ]),
    depan: () => ({ pos: [0, 1.4, 4.95], look: [0, 1.2, 0], fov: 43 }),
    samping45: () => ({ pos: [3.32, 1.5, 3.74], look: [0.42, 1.04, 0], fov: 46 }),
    atas: () => ({ pos: [0.75, 3.7, 4.6], look: [0.05, 0.78, -0.2], fov: 44 }),
  };
  const update = (t, W, env, cam) => {
    const b = bookAt(t, W); const p0 = act(t, W); const p = alive(p0, t, env, 1, 1);
    if (t > 0.45 && t < W('Sekarang') - 0.1) { const k = Math.sin((t - 0.45) * 13) * ramp(t, 0.45, 0.75); p.R.dir[0] += 0.42 * k; p.R.x -= 0.025 * k; }
    book.set(b, t); const gr = smooth(ramp(t, W('Ceritanya') + 0.0, W('Ceritanya') + 0.5)), gl = smooth(ramp(t, W('datar.') + 0.55, W('datar.') + 0.72));
    for (const [H, s, k] of [[p.R, -1, gr], [p.L, 1, gl]]) if (k > 0) { const flip = Math.cos(b.ry) < 0 ? -1 : 1, q = book.grip(s * flip), turn = Math.abs(Math.cos(b.ry)); q.x += s * 0.012; H.x = lerp(H.x, q.x, k); H.y = lerp(H.y, q.y, k); H.z = lerp(H.z, q.z, k); H.dir = [lerp(H.dir?.[0] ?? 0, -s * 0.5, k), lerp(H.dir?.[1] ?? 0, 0.55, k), lerp(H.dir?.[2] ?? 1, 0.7, k)]; H.idx = lerp(H.idx, 0.42, k); H.oth = lerp(H.oth, 0.45, k); H.th = lerp(H.th, 0.35, k); H.thumb = [-s * 0.2, 1, 0.2]; H.out = 0.9; H.py = -0.8; H.pz = -0.3; }
    leo.pose(p); tv.draw(t); old.draw(t); cut(cam);
  };
  return { scene, update, cams, leo, post: (t, W) => ({ flash: smooth(ramp(t, W('berlubang.') + 0.85, W('berlubang.') + 1.31)), gain: '#ffffff', vig: 0.34, sat: 1.05 }), caps: (W) => [{ t0: W('Sekarang'), t1: W('Tapi') + 2.0, text: 'TV DARI MANA?' }, { t0: W('cakram'), t1: W('berlubang.') + 0.9, text: 'CAKRAM BERLUBANG' }] };
}
