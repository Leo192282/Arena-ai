// ADEGAN 2 Nipkow, 3 Baird, 4 jalur elektronik.
import { THREE, mat, flat, mesh, box, rbox, cyl, ball, capsule, Tube, tex, canvas2d, texPlank, texWall, contact } from './engine.js';
import { Leo, POSE, alive, loc } from './rig.js';
import { BukuWaktu, table } from './props.js';
import { Orang, NIPKOW, BAIRD, FARNSWORTH, ZWORYKIN } from './tokoh.js';
import { ruang, texUbin, texBata, tirai } from './set.js';
import { Cakram, dudukan, PenerimaMekanik, dissector, ikonoskop, LayarBundar } from './alat.js';
import { G, cermin, bawaBuku, putaran, kilat } from './aksi.js';
import { clamp, lerp, smooth, keys, ramp, rng, mixDeep } from './util.js';
const H2 = Math.PI / 2;
const lampuMinyak = (p, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); const br = mat('#c99334'); mesh(cyl(0.06, 0.075, 0.03, 24), br, g, 0, 0.015, 0); mesh(ball(0.05, 20, 14), br, g, 0, 0.065, 0); mesh(cyl(0.035, 0.05, 0.13, 20), mat('#ffe7b0', { transparent: true, opacity: 0.45, depthWrite: false }), g, 0, 0.18, 0, { cast: false }); mesh(ball(1, 14, 10), flat('#ffd36b'), g, 0, 0.155, 0, { scale: [0.014, 0.034, 0.014], noink: true, cast: false }); return g; };
const buku3 = (p, x, y, z, c = ['#7a3f35', '#3f5f7a', '#c9a24a']) => c.forEach((k, i) => mesh(rbox(0.22 - i * 0.015, 0.045, 0.16, 0.008), mat(k), p, x + (i % 2) * 0.012, y + 0.0225 + i * 0.046, z, { rot: [0, i * 0.18 - 0.1, 0] }));

// ==================== 2. PAUL NIPKOW ====================
export function adegan2() {
  const S = ruang({ X0: -1.62, X1: 1.62, Zb: -1.75, H: 3.15, wall: '#d6bf96', floor: { tex: texPlank(6, 24, 42, 42) }, ceil: '#d8c49c', beam: '#6b4528', trim: '#6b4528', wains: { h: 0.82, warna: '#8f633d', lis: '#6b4528' }, winL: [-1.0, 0.0, 1.15, 2.3], sky: '#ffe6ae', frame: '#7a5230', hemi: ['#f5ecdc', '#cf9f70', 1.4], sun: { pos: [-2.1, 4.4, 4.5] }, lamp: { warna: '#ffb866', k: 1.1, pos: [1.0, 1.35, -0.8] } }), { room } = S;
  mesh(rbox(2.5, 1.7, 0.016, 0.3, 0.004), mat('#a04a3c'), room, 0, 0.008, 0.2, { rot: [-H2, 0, 0], cast: false }); mesh(rbox(2.2, 1.42, 0.02, 0.24, 0.004), mat('#d9b98a'), room, 0, 0.01, 0.2, { rot: [-H2, 0, 0], cast: false });
  // cakram di dudukan + engkol
  const cx = 0.06, cy = 1.06, cz = -0.3; const dd = dudukan(room, cy, 0.66); dd.position.set(cx, 0, cz); const ck = new Cakram(room, 0.48, 24, '#56626f'); ck.g.position.set(cx, cy, cz);
  const ex = -0.36, ey = 0.78, ez = -0.18; mesh(rbox(0.045, ey, 0.045, 0.01), mat('#8a5a33'), room, ex, ey / 2, ez - 0.05); mesh(rbox(0.2, 0.04, 0.24, 0.012), mat('#6b4528'), room, ex, 0.02, ez - 0.05); const en = new THREE.Group(); en.position.set(ex, ey, ez); room.add(en); mesh(cyl(0.085, 0.085, 0.025, 28), mat('#d9a441'), en, 0, 0, 0, { rot: [H2, 0, 0] }); mesh(cyl(0.013, 0.013, 0.09, 12), mat('#5a3a22'), en, 0.06, 0, 0.055, { rot: [H2, 0, 0] });
  for (const s of [-1, 1]) new Tube(room, mat('#4a3426'), 6, 6).set((u) => new THREE.Vector3(lerp(ex - s * 0.05, cx - s * 0.035, u), lerp(ey + s * 0.06, cy + s * 0.05, u), lerp(ez - 0.005, cz - 0.055, u)), () => 0.0075);
  // papan tulis: konsep pemindaian baris demi baris
  const pg = new THREE.Group(); pg.position.set(0.06, 2.12, -1.72); room.add(pg); mesh(rbox(1.62, 0.92, 0.05, 0.02), mat('#7a5230'), pg); const [bc, bx] = canvas2d(768, 416), bt = tex(bc); mesh(new THREE.PlaneGeometry(1.52, 0.82), mat('#ffffff', { map: bt }), pg, 0, 0, 0.0265, { cast: false }); mesh(rbox(1.4, 0.025, 0.07, 0.008), mat('#6b4528'), pg, 0, -0.46, 0.05); mesh(capsule(0.009, 0.05), mat('#ffffff'), pg, 0.3, -0.44, 0.06, { rot: [0, 0, H2] });
  const N = 14; let bk = ''; const papan = (n, frac, a) => { const key = `${n}|${frac.toFixed(2)}|${(a % 6.283).toFixed(1)}`; if (key === bk) return; bk = key; const x = bx; x.fillStyle = '#2f4a40'; x.fillRect(0, 0, 768, 416); x.fillStyle = 'rgba(255,255,255,.035)'; for (let i = 0; i < 9; i++) x.fillRect(40 + i * 82, 30 + (i % 3) * 40, 120, 26); x.strokeStyle = '#eef3ea'; x.fillStyle = '#eef3ea'; x.lineWidth = 5; x.lineCap = 'round';
    x.save(); x.translate(190, 208); x.beginPath(); x.arc(0, 0, 138, 0, 7); x.stroke(); x.rotate(a); for (let i = 0; i < 16; i++) { const q = i / 16 * 6.283, r = lerp(122, 62, i / 15); x.beginPath(); x.arc(Math.cos(q) * r, Math.sin(q) * r, 6.5, 0, 7); x.fill(); } x.beginPath(); x.arc(0, 0, 12, 0, 7); x.stroke(); x.restore();
    x.lineWidth = 6; x.beginPath(); x.moveTo(352, 208); x.lineTo(410, 208); x.moveTo(394, 192); x.lineTo(412, 208); x.lineTo(394, 224); x.stroke(); const X = 440, Y = 50, w = 280, h = 316, bh = h / N; x.lineWidth = 5; x.strokeRect(X - 8, Y - 8, w + 16, h + 16);
    for (let i = 0; i < N; i++) { if (i > n) break; const y = Y + (i + 0.5) * bh, f = i < n ? 1 : frac, v = (i + 0.5) / N * 2 - 1; for (let px = 0; px < w * f; px += 7) { const u = (px / w) * 2 - 1, d = Math.hypot(u * 1.05, v); let l = d < 0.82 ? 1 : 0.16; if (d < 0.82 && v < -0.42 + 0.1 * Math.cos(u * 5)) l = 0.24; if (Math.hypot((Math.abs(u) - 0.3) * 1.3, v + 0.06) < 0.13) l = 0.1; const m = Math.hypot(u, v - 0.12); if (m > 0.3 && m < 0.47 && v > 0.24) l = 0.1; x.globalAlpha = l; x.fillRect(X + px, y - bh * 0.34, 7.5, bh * 0.68); } x.globalAlpha = 1; if (i === n && frac < 1) { x.fillStyle = '#ffd34d'; x.beginPath(); x.arc(X + w * frac, y, 11, 0, 7); x.fill(); x.fillStyle = '#eef3ea'; } } bt.needsUpdate = true; };
  const mj = table(room, 0.72, 0.74, 0.42, '#7a5230'); mj.position.set(1.16, 0, -1.4); buku3(mj, -0.16, 0.74, 0); lampuMinyak(mj, 0.18, 0.74, 0.04);
  const nip = new Orang(room, NIPKOW), leo = new Leo(room), book = new BukuWaktu(leo.g);
  const w = (W) => (t) => lerp(lerp(1.3, 3.4, smooth(ramp(t, W('Saat') - 0.4, W('Saat') + 0.8))), 0, smooth(ramp(t, W('tapi') + 0.2, W('membuat') + 0.4)));
  const cams = { path: (t, W, s) => keys(t, { pos: [0.55, 1.5, 5.5], look: [0, 1.32, -0.2], fov: 44 }, [
    [W('Paul') + 1.3, 2.4, { pos: [-1.15, 1.46, 3.9], look: [-0.62, 1.3, -0.1], fov: 41 }],
    [W('Saat') + 0.8, 1.6, { pos: [0.3, 1.5, 4.95], look: [0.03, 1.4, -0.3], fov: 44 }],
    [W('membaca') + 0.6, 1.6, { pos: [0.16, 1.75, 2.75], look: [0.06, 1.82, -0.9], fov: 45 }],
    [W('Ide') + 0.2, 2.6, { pos: [-0.02, 1.8, 2.45], look: [0.06, 1.88, -0.9] }],
    [W('tapi') + 0.6, 1.5, { pos: [-0.35, 1.45, 5.0], look: [0.01, 1.32, -0.1], fov: 44 }],
    [s.t1 + 0.5, 3.2, { pos: [0.35, 1.42, 4.5], look: [0.16, 1.25, 0] }],
  ]) };
  const update = (t, W, env, cam, s) => {
    const a = putaran(w(W), s.t0, t); ck.putar(a); en.rotation.z = -a * 1.0; const sc = ramp(t, W('membaca') - 0.55, W('Ide') - 0.1) * N, n = Math.min(N, Math.floor(sc)); papan(n, n >= N ? 1 : sc - n, -a);
    const N0 = { ...POSE, x: -0.74, z: 0.1, yaw: 0.5, face: { ...POSE.face, smile: 0.7 }, R: G.pinggang };
    const pn = alive(keys(t, N0, [
      [W('Paul') + 0.5, 0.5, { head: { yaw: -0.38, pitch: -0.02 }, face: { browY: 0.7, smile: 1 }, R: cermin({ ...G.kagum, x: 0.33, y: 1.16 }) }], [W('mematenkan') + 0.7, 0.5, { R: G.pinggang }],
      [W('Saat') + 0.2, 0.5, { head: { yaw: 0.35, pitch: 0.02 }, face: { lookX: 0.6, browY: 0.2 } }],
      [W('tapi') + 0.6, 0.5, { head: { yaw: -0.2, pitch: 0.04, roll: 0.1 }, face: { lookX: 0, browA: 0.8, browY: 0.5, smile: 0.1 }, R: { x: -0.32, y: 0.92, z: 0.22, idx: 0.1, oth: 0.15, th: 0.7, dir: [-0.6, 0.4, 0.6], aim: 1, thumb: [-0.3, 1, 0], out: 0.9, py: -0.7, pz: -0.5 } }], // angkat bahu
    ]), t, env, 2, 0);
    en.updateMatrixWorld(); const h = new THREE.Vector3(0.06, 0, 0.09).applyMatrix4(en.matrixWorld), q = loc(pn, [h.x, h.y, h.z]); pn.L = { ...pn.L, ...q, idx: 0.75, oth: 0.8, th: 0.5, out: 0.6, py: -0.8, pz: -0.4, dir: [0.35, -0.2, 0.9], aim: 0.8, thumb: [-0.3, 1, 0] }; nip.pose(pn);
    const L0 = { ...POSE, x: 0.76, y: 0, z: 0.2, yaw: -0.42, R: G.turun };
    const p = alive(keys(t, L0, [
      [W('Tahun') + 0.7, 0.6, { head: { yaw: -0.35 }, face: { browY: 0.8, smile: 0.9, lookX: -0.5 } }],
      [W('Paul') + 0.5, 0.45, { R: G.tunjuk, head: { yaw: 0.2 }, face: { lookX: -0.3, smile: 0.9, browY: 0.5 } }], [W('konsep') + 0.1, 0.4, { R: G.telapak, head: { yaw: 0.36, roll: 0.06 }, face: { lookX: 0 } }], [W('Jerman.') + 0.4, 0.5, { R: G.turun }],
      [W('Saat') + 0.5, 0.5, { R: G.tunjuk, head: { yaw: -0.3, roll: 0 }, face: { lookX: -0.5 } }], [W('gambar') + 0.1, 0.5, { R: G.tunjukAtas, head: { yaw: -0.25, pitch: -0.2 }, face: { lookY: 0.5, browY: 1 } }],
      [W('Ide') + 0.4, 0.5, { R: G.telapak, head: { yaw: 0.36, pitch: 0, roll: 0.05 }, face: { lookX: 0, lookY: 0, smile: 1 } }],
      [W('tapi') + 0.5, 0.45, { head: { roll: -0.09 }, face: { browA: 0.6, smile: 0.2 } }], [W('belum') + 0.1, 0.25, { head: { yaw: 0.16 } }], [W('belum') + 0.4, 0.28, { head: { yaw: 0.5 } }], [W('membuat') + 0.3, 0.28, { head: { yaw: 0.36 } }],
    ]), t, env, 1, 1); bawaBuku(book, p, t, s); leo.pose(p); S.cut(cam);
  };
  return { scene: S.scene, update, cams, post: (t, W, s) => ({ flash: kilat(t, s), gain: '#fffaf0', vig: 0.36, sat: 1.04 }), caps: (W) => [{ t0: W('1884,') + 0.05, t1: W('Paul') - 0.08, text: '1884' }, { t0: W('Paul'), t1: W('Saat') - 0.35, text: 'PAUL NIPKOW', sub: 'konsep cakram pemindai' }, { t0: W('Ide'), t1: W('tapi') - 0.05, text: 'IDE PEMINDAIAN' }] };
}

// ==================== 3. JOHN LOGIE BAIRD ====================
export function adegan3() {
  const S = ruang({ X0: -1.62, X1: 1.62, Zb: -1.75, H: 3.15, wallTex: texBata(16, 30, 50), floor: { tex: texPlank(11, 22, 34, 36) }, ceil: '#b9a88c', beam: '#5a3d28', trim: '#5a3d28', winL: [-0.9, 0.0, 1.35, 2.35], sky: '#cfe0ea', frame: '#5a3d28', bg: '#2a2530', sun: { warna: '#ffeccc', k: 2.5 }, hemi: ['#e2e8f2', '#b98d68', 1.3], lamp: { warna: '#ffb45e', k: 1.8, pos: [0.3, 2.45, -0.5] } }), { room } = S;
  // meja kerja panjang
  const mj = new THREE.Group(); mj.position.set(0.06, 0, -0.72); room.add(mj); const kayu = mat('#ffffff', { map: tex(texPlank(3, 26, 46, 44)) }), kk = mat('#6b4528'); mesh(box(1.9, 0.06, 0.66, 1.2), kayu, mj, 0, 0.72, 0); for (const x of [-0.85, 0.85]) for (const z of [-0.25, 0.25]) mesh(rbox(0.07, 0.69, 0.07, 0.01), kk, mj, x, 0.345, z); mesh(rbox(1.7, 0.05, 0.05, 0.01), kk, mj, 0, 0.2, 0.25); contact(mj, 0, 0, 2.3, 1.1);
  const tv = new PenerimaMekanik(mj); tv.g.position.set(0.12, 0.75, 0.02); tv.g.scale.setScalar(1.12); mesh(cyl(0.05, 0.05, 0.12, 20), mat('#4b5563'), mj, 0.72, 0.81, 0.05, { rot: [0, 0, H2] }); mesh(cyl(0.012, 0.012, 0.09, 10), mat('#c9ccd2'), mj, 0.63, 0.81, 0.05, { rot: [0, 0, H2] }); mesh(rbox(0.16, 0.02, 0.14, 0.006), kk, mj, 0.72, 0.76, 0.05);
  new Tube(mj, mat('#2a2326'), 24, 6).set((u) => new THREE.Vector3(lerp(0.78, 0.44, u), 0.765 + 0.02 * Math.sin(u * 9), 0.05 + 0.13 * Math.sin(u * Math.PI)), () => 0.009); mesh(rbox(0.16, 0.05, 0.05, 0.01), mat('#b8412f'), mj, -0.62, 0.775, 0.2, { rot: [0, 0.4, 0] }); mesh(cyl(0.012, 0.012, 0.2, 10), mat('#d9a441'), mj, -0.72, 0.765, 0.1, { rot: [H2, 0, 0.7] });
  // lampu gantung & rak alat
  { const g = new THREE.Group(); g.position.set(1.02, 0, -1.0); room.add(g); new Tube(g, mat('#2a2326'), 4, 6).set((u) => new THREE.Vector3(0, 3.15 - u * 0.62, 0), () => 0.007); mesh(new THREE.CylinderGeometry(0.04, 0.17, 0.12, 28, 1, true), mat('#3f6f5f', { side: THREE.DoubleSide }), g, 0, 2.49, 0, { cast: false }); mesh(ball(0.045, 16, 12), flat('#fff0c0'), g, 0, 2.45, 0, { cast: false, noink: true }); }
  { const g = new THREE.Group(); g.position.set(-0.55, 1.86, -1.62); room.add(g); mesh(rbox(0.9, 0.035, 0.22, 0.01), kk, g); const gl = ['#8fc7c0', '#d9a441', '#c96f4a', '#8fa7c9']; gl.forEach((c, i) => { mesh(cyl(0.045, 0.045, 0.13, 18), mat(c), g, -0.33 + i * 0.15, 0.083, 0); mesh(cyl(0.028, 0.04, 0.03, 16), mat('#e9dcc0'), g, -0.33 + i * 0.15, 0.163, 0); }); mesh(rbox(0.16, 0.12, 0.12, 0.015), mat('#7a3f35'), g, 0.32, 0.078, 0); }
  const ba = new Orang(room, BAIRD), leo = new Leo(room), book = new BukuWaktu(leo.g);
  const cams = { path: (t, W, s) => keys(t, { pos: [-0.5, 1.5, 5.5], look: [0.02, 1.3, -0.2], fov: 44 }, [
    [W('John') + 1.0, 2.2, { pos: [-0.95, 1.42, 4.1], look: [-0.36, 1.3, -0.2], fov: 42 }],
    [W('gambar') + 0.7, 1.4, { pos: [0.24, 1.3, 1.75], look: [0.14, 1.24, -0.7], fov: 42 }],
    [W('Hasilnya') - 0.1, 2.4, { pos: [0.12, 1.28, 1.6], look: [0.14, 1.22, -0.7] }],
    [W('kasar') + 0.4, 1.2, { pos: [0.4, 1.46, 4.95], look: [0.05, 1.32, -0.2], fov: 44 }],
    [W('menunjukkan') + 0.6, 2.0, { pos: [0.05, 1.44, 4.8], look: [0.05, 1.34, -0.2] }],
    [W('bergerak,') + 0.6, 2.2, { pos: [-0.2, 1.42, 4.65], look: [0.06, 1.38, -0.3] }],
    [s.t1 + 0.4, 2.4, { pos: [0.35, 1.38, 4.4], look: [0.26, 1.22, 0], fov: 43 }],
  ]) };
  const update = (t, W, env, cam, s) => {
    tv.draw(t, t > W('gambar') - 0.35 ? 1 : 0);
    const B0 = { ...POSE, x: -0.76, z: 0.0, yaw: 0.62, R: G.pinggang, L: { ...cermin(G.tunjuk), ...loc({ x: -0.76, z: 0.0, yaw: 0.62 }, [-0.36, 1.1, -0.36]), dir: [0.3, 0.2, 0.9] } };
    const pb = alive(keys(t, B0, [
      [W('Baru') + 0.5, 0.4, { head: { yaw: 0.2, pitch: 0.1 }, face: { lookX: 0.4, browA: -0.4 } }],
      [W('John') + 0.35, 0.5, { head: { yaw: -0.5, pitch: -0.02, roll: 0.05 }, face: { lookX: 0, browA: 0, browY: 0.9, smile: 1 }, R: { ...G.kagum, x: -0.36, y: 1.2 } }], [W('mendemonstrasikan') + 0.6, 0.5, { R: G.pinggang, head: { yaw: 0.25, roll: 0 }, face: { lookX: 0.5 } }],
      [W('Hasilnya') + 0.4, 0.4, { head: { yaw: 0.1, pitch: 0.08 }, face: { browA: 0.7, smile: 0.35 } }], [W('tapi') + 0.4, 0.4, { head: { yaw: -0.4, pitch: -0.05 }, face: { browA: 0, browY: 1, smile: 1, lookX: 0 } }],
      [W('bergerak,') + 0.3, 0.35, { L: { ...cermin(G.kagum), x: 0.34, y: 1.28 }, R: { ...G.kagum, x: -0.34, y: 1.28 } }], [W('konsep') + 0.4, 0.6, { L: cermin(G.pinggang), R: G.pinggang, head: { yaw: -0.3 } }],
    ]), t, env, 3, 0); ba.pose(pb);
    const L0 = { ...POSE, x: 0.84, z: 0.2, yaw: -0.5, R: G.turun };
    const p = alive(keys(t, L0, [
      [W('Baru') + 0.9, 0.5, { head: { yaw: 0.38 }, face: { browY: 0.7, smile: 0.9 } }],
      [W('John') + 0.4, 0.45, { R: G.tunjuk, head: { yaw: 0.05 }, face: { lookX: -0.5, smile: 1 } }], [W('gambar') - 0.1, 0.5, { R: G.turun, head: { yaw: -0.25, pitch: 0.02 }, lean: 0.12, face: { lookX: -0.4, browY: 1 } }],
      [W('bergerak') + 0.2, 0.35, { lean: 0.03, face: { browY: 1.2, smile: 1, wide: 0.6 } }], [W('Hasilnya') + 0.35, 0.45, { R: G.telapak, head: { yaw: 0.34, roll: 0.07 }, face: { browA: 0.5, browY: 0.3, smile: 0.5, lookX: 0, wide: 0 } }],
      [W('menunjukkan') + 0.3, 0.45, { R: G.tunjuk, head: { yaw: 0.25, roll: 0 }, face: { browA: 0, browY: 0.9, smile: 1 } }], [W('bergerak,') + 0.2, 0.35, { R: G.kagum, head: { yaw: 0.1, roll: -0.05 } }],
      [W('bukan') + 0.4, 0.4, { R: G.telapak, head: { yaw: 0.4, roll: 0.05 } }],
    ]), t, env, 1, 1); bawaBuku(book, p, t, s); leo.pose(p); S.cut(cam);
  };
  return { scene: S.scene, update, cams, post: (t, W, s) => ({ flash: kilat(t, s), gain: '#fff8ee', vig: 0.42, sat: 1.05 }), caps: (W) => [{ t0: W('1926,') + 0.1, t1: W('John') - 0.08, text: '1926' }, { t0: W('John'), t1: W('gambar') - 0.05, text: 'JOHN LOGIE BAIRD', sub: 'demo TV mekanik' }, { t0: W('gambar', 1), t1: W('bukan') + 0.5, text: 'GAMBAR BERGERAK' }] };
}

// ==================== 4. JALUR ELEKTRONIK ====================
export function adegan4() {
  const S = ruang({ X0: -1.95, X1: 1.95, Zb: -1.75, H: 3.5, wall: '#7b9fae', floor: { tex: texUbin('#d9dfe0', '#b9c6cb'), t: 1.6 }, ceil: '#dfe6e6', trim: '#4d6472', wains: { h: 0.95, warna: '#5b7b8b', lis: '#4d6472' }, winL: [-1.1, 0.1, 1.2, 2.4], sky: '#fff0cc', bg: '#25303a', hemi: ['#eaf3fb', '#a9b3b0', 1.45], ext: 3.5, sun: { pos: [-1.3, 4.4, 4.7] }, lamp: { warna: '#ffd9a0', k: 0.8, pos: [0, 2.6, 0.2], jauh: 5 } }), { room } = S;
  const meja = (x, w = 1.25) => { const g = new THREE.Group(); g.position.set(x, 0, -0.72); room.add(g); mesh(rbox(w, 0.05, 0.62, 0.015), mat('#c98f55'), g, 0, 0.745, 0); for (const s of [-1, 1]) mesh(rbox(0.36, 0.7, 0.54, 0.015), mat('#4d6b7a'), g, s * (w / 2 - 0.22), 0.36, 0); for (const s of [-1, 1]) for (const y of [0.22, 0.44, 0.62]) mesh(rbox(0.3, 0.17, 0.014, 0.008), mat('#5f8192'), g, s * (w / 2 - 0.22), y - 0.03, 0.275); contact(g, 0, 0, w * 1.3, 1.0); return g; };
  const mf = meja(-0.86, 1.06), mz = meja(0.86, 1.06); const ds = dissector(mf); ds.position.set(-0.3, 0.77, 0.08); ds.rotation.y = -0.25; const lf = new LayarBundar(mf, '#8a5a33'); lf.g.position.set(0.24, 0.77, 0.04); lf.g.rotation.y = 0.12; new Tube(mf, mat('#2a2326'), 24, 6).set((u) => new THREE.Vector3(lerp(-0.12, 0.12, u), 0.785, 0.16 + 0.06 * Math.sin(u * Math.PI)), () => 0.009);
  const ik = ikonoskop(mz); ik.position.set(-0.27, 0.77, 0.08); const lz = new LayarBundar(mz, '#5a4a6b'); lz.g.position.set(0.22, 0.77, 0.04); lz.g.rotation.y = -0.12; new Tube(mz, mat('#2a2326'), 24, 6).set((u) => new THREE.Vector3(lerp(-0.2, 0.02, u), 0.785, 0.18 + 0.05 * Math.sin(u * Math.PI)), () => 0.009);
  // sistem mekanik yang mentok, di tengah
  const mk = new THREE.Group(); mk.position.set(0.0, 0, -1.4); room.add(mk); dudukan(mk, 1.02, 0.52, '#7a5230'); const cm = new Cakram(mk, 0.37, 20, '#7a6a5c'); cm.g.position.y = 1.02;
  // rak tabung hampa
  for (const sx of [0]) { const g = new THREE.Group(); g.position.set(sx, 1.86, -1.62); room.add(g); mesh(rbox(0.95, 0.035, 0.22, 0.01), mat('#4d6472'), g); for (let i = 0; i < 5; i++) { mesh(cyl(0.032, 0.036, 0.05, 16), mat('#2b2a33'), g, -0.36 + i * 0.18, 0.043, 0); mesh(capsule(0.035, 0.07), mat('#ffe3a6', { transparent: true, opacity: 0.75 }), g, -0.36 + i * 0.18, 0.13, 0, { cast: false }); } }
  const fa = new Orang(room, FARNSWORTH), zw = new Orang(room, ZWORYKIN), leo = new Leo(room), book = new BukuWaktu(leo.g);
  const w = (W) => (t) => { const a = lerp(4.2, 0, smooth(ramp(t, W('punya') - 0.1, W('Karena') + 0.1))); return a * (1 + 0.35 * Math.sin(t * 19) * ramp(t, W('punya') - 0.2, W('batas.'))); };
  const cams = { path: (t, W, s) => keys(t, { pos: [0.5, 1.5, 5.2], look: [0.05, 1.3, -0.2], fov: 44 }, [
    [W('Sistem') + 0.8, 1.6, { pos: [-0.1, 1.42, 3.8], look: [0.1, 1.24, -0.5], fov: 43 }],
    [W('Karena') + 0.2, 1.8, { pos: [-0.2, 1.42, 3.5], look: [0.08, 1.25, -0.5] }],
    [W('Farnsworth') + 0.3, 1.5, { pos: [-0.6, 1.5, 2.75], look: [-0.88, 1.33, -0.9], fov: 42 }],
    [W('dissector,') + 0.4, 2.6, { pos: [-1.15, 1.42, 2.3], look: [-0.86, 1.25, -0.9] }],
    [W('gambar') - 0.1, 1.9, { pos: [-0.5, 1.2, 1.35], look: [-0.62, 1.1, -0.7], fov: 40 }],
    [W('Sementara') - 0.2, 3.1, { pos: [-0.55, 1.18, 1.1], look: [-0.62, 1.07, -0.7] }],
    [W('Sementara') + 0.95, 1.2, { pos: [-0.2, 1.46, 4.3], look: [-0.05, 1.3, -0.4], fov: 45 }],
    [W('Vladimir') + 0.75, 1.35, { pos: [0.75, 1.5, 2.75], look: [0.86, 1.33, -0.9], fov: 42 }],
    [W('penerima') + 0.8, 2.6, { pos: [1.1, 1.4, 2.0], look: [0.93, 1.23, -0.9] }],
    [W('sistem') + 0.7, 1.7, { pos: [0.2, 1.5, 4.85], look: [0, 1.38, -0.3], fov: 48 }],
    [s.t1 + 0.4, 2.0, { pos: [0.0, 1.42, 4.35], look: [0, 1.3, -0.1] }],
  ]) };
  const update = (t, W, env, cam, s) => {
    cm.putar(putaran(w(W), s.t0, t)); const goy = ramp(t, W('punya') - 0.2, W('batas.')) * (1 - ramp(t, W('batas.') + 0.3, W('Karena'))); cm.g.rotation.z = 0.05 * goy * Math.sin(t * 31); lf.draw(t, 'garis', smooth(ramp(t, W('gambar') - 0.1, W('gambar') + 0.35))); lz.draw(t, 'wajah', smooth(ramp(t, W('penerima') - 0.1, W('penerima') + 0.5)));
    const F0 = { ...POSE, x: -0.9, z: -1.26, yaw: 0.12, R: { ...G.tunjuk, ...loc({ x: -0.9, z: -1.26, yaw: 0.12 }, [-1.13, 1.12, -0.86]), dir: [-0.1, -0.7, 0.6], idx: 0.3, oth: 0.4 }, L: cermin(G.pinggang) };
    fa.pose(alive(keys(t, F0, [[W('Philo') + 0.4, 0.5, { head: { yaw: 0.05, roll: 0.05 }, face: { smile: 1, browY: 0.8 }, R: { ...G.kagum, x: -0.34, y: 1.24 } }], [W('kamera') + 0.4, 0.5, { R: { ...G.tunjuk, x: -0.27, y: 1.12, z: 0.36, dir: [-0.1, -0.7, 0.6], idx: 0.3, oth: 0.4 }, head: { yaw: -0.3, pitch: 0.2, roll: 0 }, face: { lookX: -0.4, lookY: -0.5 } }], [W('gambar') + 0.4, 0.4, { head: { yaw: 0.35, pitch: 0.2 }, face: { browY: 1.2, smile: 1, open: 0.5 } }], [W('berupa') + 0.5, 0.6, { face: { open: 0 }, R: { ...G.kagum, x: -0.33, y: 1.22 } }]]), t, env, 2, 0));
    const Z0 = { ...POSE, x: 0.82, z: -1.26, yaw: -0.08, L: cermin(G.pinggang), R: { ...G.tunjuk, ...loc({ x: 0.82, z: -1.26, yaw: -0.08 }, [0.6, 1.14, -0.88]), dir: [-0.1, -0.7, 0.6], idx: 0.3, oth: 0.4 } };
    zw.pose(alive(keys(t, Z0, [[W('Vladimir') + 0.5, 0.5, { head: { yaw: 0.02, roll: -0.04 }, face: { smile: 0.9, browY: 0.7 }, L: { ...cermin(G.kagum), x: 0.34, y: 1.24 } }], [W('tabung') + 0.2, 0.5, { L: cermin(G.pinggang), head: { yaw: -0.25, pitch: 0.2, roll: 0 }, face: { lookX: -0.4, lookY: -0.5 } }], [W('jadi') + 0.4, 0.5, { head: { yaw: 0.05, pitch: 0.02 }, face: { lookX: 0, lookY: 0, smile: 1 } }]]), t, env, 4, 0));
    const L0 = { ...POSE, x: t < W('Farnsworth') + 1.2 ? 0.42 : 0, z: 0.45, yaw: -0.2, R: G.turun }; // pindah tempat saat di luar bingkai
    const p = alive(keys(t, L0, [
      [W('Sistem') + 0.5, 0.5, { yaw: -0.35, R: G.tunjuk, head: { yaw: 0.2 }, face: { browA: 0.4, smile: 0.4 } }], [W('batas.') + 0.4, 0.4, { R: G.telapak, head: { yaw: 0.34, roll: 0.09 }, face: { browA: 0.8, smile: 0.1 } }],
      [W('Philo') + 0.1, 0.7, { yaw: -0.6, R: G.tunjuk, head: { yaw: -0.2, roll: 0 }, face: { browA: 0, browY: 0.8, smile: 1, lookX: -0.4 } }],
      [W('Vladimir') + 0.1, 1.0, { yaw: 0.6, R: G.turun, head: { yaw: 0.25 }, face: { lookX: 0.4, browY: 0.9, smile: 1 } }],
      [W('sistem') + 0.2, 0.8, { yaw: 0, R: G.telapak, head: { yaw: 0, pitch: -0.02, roll: 0.04 }, face: { lookX: 0, smile: 1, browY: 0.8 } }],
    ]), t, env, 1, 1); bawaBuku(book, p, t, s); leo.pose(p); S.cut(cam);
  };
  return { scene: S.scene, update, cams, post: (t, W, s) => ({ flash: kilat(t, s), gain: '#ffffff', vig: 0.36, sat: 1.06 }), caps: (W) => [{ t0: W('Philo'), t1: W('dan') - 0.3, text: 'FARNSWORTH', sub: 'image dissector' }, { t0: W('1927') + 0.25, t1: W('berhasil') - 0.1, text: '1927' }, { t0: W('Vladimir'), t1: W('jadi') - 0.1, text: 'ZWORYKIN', sub: 'tabung kamera & penerima' }, { t0: W('sistem'), t1: W('elektronik.') + 0.75, text: 'SISTEM ELEKTRONIK' }] };
}
