// ADEGAN 5 BBC, 6 televisi warna, 7 menuju TV modern, 8 penutup.
import { THREE, mat, flat, mesh, box, rbox, cyl, ball, capsule, Tube, texPlank, contact } from './engine.js';
import { Leo, POSE, alive, loc, jalan } from './rig.js';
import { BukuWaktu, TVTabung, TVModern, table } from './props.js';
import { Orang, NIPKOW, BAIRD, FARNSWORTH, ZWORYKIN, PENYIAR, KAMERAMAN, RCA1, RCA2, RCA3 } from './tokoh.js';
import { ruang, texUbin, tirai } from './set.js';
import { Cakram, dudukan, emitron, mikrofon, batang, balon, penyiarTV, inti } from './alat.js';
import { G, cermin, bawaBuku, putaran, kilat } from './aksi.js';
import { kamar } from './scene1.js';
import { clamp, lerp, smooth, back, keys, ramp, rng, mixDeep } from './util.js';
const H2 = Math.PI / 2, TAU = Math.PI * 2;

// ==================== 5. BBC ====================
export function adegan5() {
  const S = ruang({ X0: -1.75, X1: 1.75, Zb: -1.75, H: 3.5, wall: '#c9a98a', floor: { tex: texPlank(8, 30, 40, 46) }, ceil: '#6b5a5a', trim: '#5a4038', bg: '#2c2430', hemi: ['#f3ecf5', '#c9a283', 1.3], winL: [-0.9, 0.1, 1.3, 2.4], sky: '#ffeec9', ext: 3.2, sun: { pos: [-1.3, 4.4, 4.7] }, lamp: { warna: '#ffd9a0', k: 1.4, pos: [-0.5, 2.7, 0.6], jauh: 4 } }), { room } = S;
  tirai(room, 2.1, 2.75, '#3f6fa3', -0.68, 1.4, -1.6, 13); mesh(cyl(0.022, 0.022, 2.2, 12), mat('#d9a441'), room, -0.68, 2.8, -1.58, { rot: [0, 0, H2] });
  // meja putar: sisi depan mekanik (Baird), sisi belakang elektronik (Marconi-EMI)
  const pt = new THREE.Group(); pt.position.set(0.04, 0, -0.78); room.add(pt); mesh(cyl(0.7, 0.72, 0.07, 56), mat('#8a5a3c'), pt, 0, 0.035, 0); mesh(cyl(0.64, 0.64, 0.012, 56), mat('#e4cfa6'), pt, 0, 0.075, 0, { cast: false });
  mesh(rbox(1.24, 1.92, 0.05, 0.05), mat('#d8b98a'), pt, 0, 1.03, 0); for (const s of [-1, 1]) mesh(rbox(1.1, 1.78, 0.012, 0.04), mat(s > 0 ? '#8f6a4a' : '#2f8f8a'), pt, 0, 1.03, s * 0.03, { cast: false });
  const dd = dudukan(pt, 1.05, 0.58, '#6b4a30', 0.3); dd.position.set(0, 0.075, 0.27); const ck = new Cakram(pt, 0.42, 22, '#6d7480'); ck.g.position.set(0, 1.12, 0.27);
  const bl = new THREE.Group(); bl.rotation.y = Math.PI; pt.add(bl); const em = emitron(bl); em.position.set(-0.2, 0.075, 0.33); em.rotation.y = -1.25; const kam = new Orang(bl, KAMERAMAN);
  // penerima di dinding, di atas Leo
  const rk = new THREE.Group(); rk.position.set(0.98, 1.84, -1.42); rk.rotation.y = -0.18; room.add(rk); mesh(rbox(0.82, 0.05, 0.52, 0.015), mat('#5a4038'), rk); for (const s of [-1, 1]) mesh(rbox(0.04, 0.2, 0.36, 0.01), mat('#5a4038'), rk, s * 0.3, -0.12, -0.05); const mon = new TVTabung(rk, 1.6); mon.g.position.y = 0.025;
  const mic = mikrofon(room); mic.position.set(-0.48, 0, 0.14); mic.scale.setScalar(1.0);
  // lampu studio berdiri
  { const g = new THREE.Group(); g.position.set(-1.42, 0, -0.9); room.add(g); const m = mat('#33303a'); mesh(cyl(0.014, 0.014, 2.1, 10), m, g, 0, 1.05, 0); mesh(cyl(0.17, 0.18, 0.03, 24), m, g, 0, 0.015, 0); const h = new THREE.Group(); h.position.set(0, 2.12, 0.02); h.rotation.set(0.5, 0.7, 0); g.add(h); mesh(cyl(0.16, 0.1, 0.2, 28), m, h, 0, 0, 0, { rot: [H2, 0, 0] }); mesh(cyl(0.145, 0.145, 0.012, 28), flat('#fff2c4'), h, 0, 0, 0.102, { rot: [H2, 0, 0], cast: false, noink: true }); }
  const pn = new Orang(room, PENYIAR), leo = new Leo(room), book = new BukuWaktu(leo.g);
  const kotor = (x, w, h, t, r) => { penyiarTV(x, w, h, t); x.fillStyle = 'rgba(40,22,8,.35)'; x.fillRect(0, 0, w, h); for (let i = 0; i < 30; i++) { x.fillStyle = `rgba(0,0,0,${0.1 + r() * 0.22})`; x.fillRect(0, i * h / 30, w, h / 60); } for (let i = 0; i < 260; i++) { x.fillStyle = r() > 0.5 ? 'rgba(255,240,210,.3)' : 'rgba(0,0,0,.35)'; x.fillRect(r() * w, r() * h, 3 + r() * 12, 2); } }; kotor.kunci = 'm'; penyiarTV.kunci = 'e';
  const cams = { path: (t, W, s) => keys(t, { pos: [-0.5, 1.5, 5.6], look: [0, 1.42, -0.3], fov: 45 }, [
    [W('BBC') + 0.4, 1.8, { pos: [-0.75, 1.45, 4.1], look: [-0.4, 1.34, -0.3], fov: 43 }],
    [W('reguler') + 0.2, 1.8, { pos: [-0.35, 1.48, 4.95], look: [0.0, 1.46, -0.3], fov: 45 }],
    [W('resolusi') + 0.2, 1.5, { pos: [0.2, 2.42, 1.75], look: [0.94, 2.2, -1.3], fov: 39 }],
    [W('Alexandra') - 0.1, 2.0, { pos: [0.26, 2.42, 1.5], look: [0.95, 2.2, -1.3] }],
    [W('Sistem') + 0.3, 1.8, { pos: [0.3, 1.5, 5.1], look: [0.02, 1.36, -0.2], fov: 44 }],
    [W('Baird,') + 0.2, 3.2, { pos: [-0.25, 1.46, 4.8], look: [0.01, 1.34, -0.2] }],
    [W('studio,') + 0.2, 1.4, { pos: [0.1, 1.55, 5.0], look: [0.03, 1.43, -0.2], fov: 45 }],
    [s.t1 + 0.4, 2.6, { pos: [0.4, 1.42, 4.7], look: [0.14, 1.34, -0.1], fov: 45 }],
  ]) };
  const update = (t, W, env, cam, s) => {
    const T0 = W('kemudian') + 0.1, T1 = W('sistem') + 0.95, u = ramp(t, T0, T1), a = Math.PI * smooth(u); pt.rotation.y = a + 0.05 * Math.sin((t - T1) * 11) * Math.exp(-Math.max(0, t - T1) * 5) * (t > T1 ? 1 : 0); const w = (x) => lerp(8, 0, smooth(ramp(x, T0 - 0.6, T1))); ck.putar(putaran(w, s.t0, t));
    mon.draw(t, u > 0.55 ? penyiarTV : kotor); em.tally.visible = u > 0.9 && Math.sin(t * 5) > -0.6;
    const P0 = { ...POSE, x: -0.8, z: 0.0, yaw: 0.42, R: G.turun, L: cermin(G.turun), face: { ...POSE.face, smile: 1 } };
    pn.pose(alive(keys(t, P0, [[W('BBC') + 0.3, 0.5, { L: { ...cermin(G.telapak), x: 0.3, y: 0.98 }, head: { yaw: -0.25 }, face: { browY: 0.7 } }], [W('layanan') + 0.3, 0.6, { R: { ...G.telapak, x: -0.32, y: 1.0 }, L: cermin(G.turun) }], [W('reguler') + 0.5, 0.5, { R: G.turun, L: { ...cermin(G.telapak), x: 0.3, y: 0.98 } }], [W('Sistem') + 0.3, 0.5, { L: cermin(G.turun), head: { yaw: 0.4 }, face: { lookX: 0.4, browY: 1 } }], [W('Baird,') + 0.2, 0.5, { R: { ...G.kagum, x: -0.32, y: 1.22 }, head: { yaw: 0.25 } }], [W('studio,') + 0.3, 0.5, { R: G.turun, L: { ...cermin(G.telapak), x: 0.31, y: 1.0 }, head: { yaw: 0.1, roll: 0.06 } }]]), t, env, 6, t < W('Sistem') ? 0.8 : 0));
    const K0 = { ...POSE, x: 0.3, y: 0.08, z: 0.24, yaw: -1.0, face: { ...POSE.face, smile: 0.8, lookX: -0.2 }, L: { ...cermin(G.pinggang) } }; const kp = keys(t, K0, [[W('kamera,') + 0.4, 0.5, { L: cermin({ ...G.jempol, x: -0.26, y: 1.02 }), head: { yaw: 0.75 }, face: { lookX: 0.2, smile: 1, browY: 0.8 } }]]); kp.R = { x: -0.13, y: 0.98, z: 0.32, idx: 0.7, oth: 0.75, th: 0.4, dir: [0, 0.1, 1], aim: 1, thumb: [0.5, 1, 0], out: 0.5, py: -0.9, pz: -0.4 }; kam.pose(alive(kp, t, env, 7, 0));
    const L0 = { ...POSE, x: 0.84, z: 0.26, yaw: -0.4, R: G.turun };
    const p = alive(keys(t, L0, [
      [W('BBC') + 0.3, 0.45, { R: G.tunjuk, head: { yaw: 0.2 }, face: { lookX: -0.4, smile: 1, browY: 0.6 } }], [W('reguler') + 0.3, 0.5, { R: G.telapak, head: { yaw: 0.38, roll: 0.05 }, face: { lookX: 0 } }],
      [W('resolusi') + 0.2, 0.5, { R: G.turun, head: { yaw: 0.2, pitch: -0.3, roll: 0 }, face: { lookY: 0.7, browY: 1 } }],
      [W('Sistem') + 0.3, 0.5, { R: G.telapak, head: { yaw: 0.3, pitch: 0 }, face: { lookY: 0, browY: 0.5 } }], [W('menggantikan') + 0.1, 0.45, { R: G.tunjuk, head: { yaw: -0.2 }, face: { lookX: -0.5, browY: 1.1, wide: 0.4 } }],
      [W('dan') + 0.3, 0.5, { R: G.kagum, head: { yaw: 0.36, roll: -0.05 }, face: { lookX: 0, smile: 1, wide: 0, browY: 0.7 } }], [W('kamera,') + 0.2, 0.4, { R: G.tunjuk, head: { yaw: 0.1, roll: 0 } }], [W('siaran') + 0.2, 0.4, { R: G.telapak, head: { yaw: 0.36 } }],
    ]), t, env, 1, 1); bawaBuku(book, p, t, s); leo.pose(p); S.cut(cam);
  };
  return { scene: S.scene, update, cams, post: (t, W, s) => ({ flash: kilat(t, s), gain: '#fffaf2', vig: 0.38, sat: 1.06 }), caps: (W) => [{ t0: W('1936,') + 0.1, t1: W('BBC') - 0.08, text: '1936' }, { t0: W('BBC'), t1: W('yang') + 0.3, text: 'BBC', sub: 'tim BBC & Marconi-EMI' }, { t0: W('elektronik') - 0.1, t1: W('kemudian') + 0.2, text: 'SISTEM ELEKTRONIK' }] };
}

// ==================== 6. TELEVISI WARNA ====================
export function adegan6() {
  const S = ruang({ X0: -1.7, X1: 1.7, Zb: -1.85, H: 3.2, wall: '#e2b65f', floor: { tex: texUbin('#efe6d2', '#a9c4bd'), t: 1.6 }, ceil: '#f1e8d4', trim: '#f6eedc', wains: { h: 0.9, warna: '#3f8f8a', lis: '#f6eedc' }, winL: [-1.0, 0.0, 1.2, 2.3], sky: '#e8f6ff', frame: '#f6eedc', bg: '#2f3a3f', sun: { pos: [-1.3, 4.4, 4.7] }, hemi: ['#eef4ff', '#d6b98a', 1.4] }), { room } = S;
  const mj = new THREE.Group(); mj.position.set(-0.02, -0.12, -0.62); room.add(mj); const kd = mat('#b87443'); mesh(rbox(1.62, 0.05, 0.62, 0.015), kd, mj, 0, 0.785, 0); mesh(rbox(1.5, 0.2, 0.03, 0.01), kd, mj, 0, 0.66, 0.24); for (const x of [-0.72, 0.72]) for (const z of [-0.22, 0.22]) mesh(cyl(0.03, 0.02, 0.76, 14), kd, mj, x, 0.38, z); contact(room, 0, -0.62, 2.1, 1.1);
  const tw = new TVTabung(mj, 1.7), hp = new TVTabung(mj, 1.7); tw.g.position.set(-0.42, 0.81, 0); hp.g.position.set(0.42, 0.81, 0); tw.g.rotation.y = 0.06; hp.g.rotation.y = -0.06;
  // kotak sinyal + dua kabel ke kedua TV, pulsa berjalan
  mesh(rbox(0.2, 0.1, 0.16, 0.015), mat('#4b5563'), mj, 0, 0.86, 0.16); mesh(cyl(0.022, 0.022, 0.02, 16), mat('#d9a441'), mj, 0, 0.88, 0.245, { rot: [H2, 0, 0] }); const kab = (s) => (u) => new THREE.Vector3(s * lerp(0.1, 0.24, u), lerp(0.85, 0.825, u), 0.2 + 0.09 * Math.sin(u * Math.PI)); for (const s of [-1, 1]) new Tube(mj, mat('#2a2326'), 16, 6).set(kab(s), () => 0.009); const pul = [-1, 1].map((s) => mesh(ball(0.02, 14, 10), flat('#fff1a8'), mj, 0, 0, 0, { noink: true, cast: false }));
  const e1 = new Orang(room, RCA1), e2 = new Orang(room, RCA2), e3 = new Orang(room, RCA3), leo = new Leo(room), book = new BukuWaktu(leo.g);
  const Q = [[0.25, true], [0.5, true], [0.75, true], [1, true], [1, false], [0.4, false]].map(([q, c]) => Object.assign(batang(c, q), { kunci: `b${q}${c}` })), BW = Object.assign(balon(true), { kunci: 'bw' }), BH = Object.assign(balon(false), { kunci: 'bh' });
  const cams = { path: (t, W, s) => keys(t, { pos: [0.5, 1.5, 5.5], look: [0, 1.36, -0.2], fov: 44 }, [
    [W('satu') + 0.4, 2.4, { pos: [-0.3, 1.46, 4.95], look: [-0.03, 1.34, -0.2], fov: 45 }],
    [W('percobaan,') + 0.2, 1.5, { pos: [-0.3, 1.34, 2.0], look: [-0.36, 1.2, -0.6], fov: 43 }],
    [W('color') + 0.2, 2.6, { pos: [-0.22, 1.3, 1.7], look: [-0.36, 1.16, -0.6] }],
    [W('1953') + 0.5, 1.4, { pos: [0.15, 1.5, 5.1], look: [0.0, 1.36, -0.2], fov: 45 }],
    [W('TV') + 0.2, 1.9, { pos: [0.06, 1.36, 2.85], look: [-0.02, 1.16, -0.6], fov: 45 }],
    [W('hitam-putih.') + 0.7, 1.4, { pos: [-0.08, 1.34, 2.7], look: [-0.02, 1.14, -0.6] }],
    [W('RCA') + 0.2, 1.4, { pos: [-0.3, 1.5, 5.05], look: [-0.02, 1.36, -0.2], fov: 45 }],
    [W('gambar') + 0.2, 2.6, { pos: [0.1, 1.45, 4.8], look: [0.0, 1.34, -0.2] }],
    [s.t1 + 0.4, 2.2, { pos: [0.42, 1.42, 4.6], look: [0.14, 1.3, -0.1] }],
  ]) };
  const update = (t, W, env, cam, s) => {
    const uji = t < W('Setelah') ? 0 : t < W('percobaan,') + 0.1 ? 1 : t < W('NTSC') ? 2 : 3, kp = t > W('bisa') + 0.25; tw.draw(t, kp ? BW : Q[uji]); hp.draw(t, kp ? BH : Q[uji < 2 ? 5 : 4]);
    const on = kp || (t > W('NTSC') && t < W('1953')); pul.forEach((o, i) => { o.visible = on; o.position.copy(kab(i ? 1 : -1)((t * 1.5) % 1)); });
    const sibuk = { R: { x: -0.2, y: 0.98, z: 0.36, idx: 0.3, oth: 0.5, th: 0.4, dir: [0, -0.3, 1], aim: 1, thumb: [0.5, 1, 0], out: 0.5, py: -0.9, pz: -0.4 } };
    const TP = loc({ x: -0.95, z: -0.2, yaw: 0.6 }, [-0.8, 0.98 + (uji < 3 ? 0.02 * Math.sin(t * 6) : 0), -0.44]), LT = { ...sibuk.R, ...TP, dir: [0.7, 0, 0.7], out: 0.6 }; const A0 = { ...POSE, x: -0.95, z: -0.2, yaw: 0.6, R: G.pinggang, L: LT };
    e1.pose(alive(keys(t, A0, [[W('Warna') + 0.5, 0.4, { head: { yaw: -0.5 }, face: { smile: 1, browY: 0.7 } }], [W('Setelah') + 0.2, 0.5, { head: { yaw: 0.15 }, face: { lookX: 0.5, browA: 0.4, smile: 0.3 } }], [W('NTSC') + 0.3, 0.4, { head: { yaw: -0.4 }, face: { lookX: 0, browA: 0, browY: 1, smile: 1 } }], [W('disetujui') + 0.4, 0.4, { L: { ...cermin(G.kagum), x: 0.3, y: 1.26 } }], [W('kompatibel') + 0.3, 0.5, { L: LT, head: { yaw: 0.05 } }], [W('RCA') + 0.2, 0.4, { L: { ...cermin(G.kagum), x: 0.31, y: 1.24 }, head: { yaw: -0.5 } }], [W('menggabungkan') + 0.2, 0.5, { L: cermin(G.pinggang), head: { yaw: -0.35 } }]]), t, env, 8, 0));
    const B0 = { ...POSE, x: -0.02, z: -1.26, yaw: 0, R: G.turun, L: cermin(G.turun) };
    e2.pose(alive(keys(t, B0, [[W('Warna') + 0.7, 0.4, { L: { ...cermin(G.kagum), x: 0.3, y: 1.34 }, face: { smile: 1, browY: 0.7 } }], [W('Setelah') + 0.3, 0.5, { L: cermin(G.turun), head: { yaw: -0.4, pitch: 0.2 }, face: { browA: 0.5, smile: 0.2, lookX: -0.4 } }], [W('NTSC') + 0.4, 0.4, { head: { yaw: 0.1, pitch: 0 }, face: { browA: 0, browY: 1, smile: 1, lookX: 0 } }], [W('disetujui') + 0.4, 0.4, { L: { ...cermin(G.jempol), x: 0.27, y: 1.2 } }], [W('kompatibel') + 0.3, 0.5, { L: cermin(G.turun), head: { yaw: 0.35, pitch: 0.15 } }], [W('RCA') + 0.4, 0.4, { R: { ...G.kagum, x: -0.3, y: 1.34 }, head: { yaw: 0, pitch: 0 } }], [W('menggabungkan') + 0.4, 0.5, { R: G.turun }]]), t, env, 9, 0));
    const C0 = { ...POSE, x: 0.55, z: -1.3, yaw: -0.05, R: G.turun, L: cermin(G.turun) };
    e3.pose(alive(keys(t, C0, [[W('Warna') + 0.9, 0.4, { R: { ...G.kagum, x: -0.3, y: 1.36 }, face: { smile: 1, browY: 0.7 } }], [W('Setelah') + 0.4, 0.5, { R: G.turun, head: { yaw: -0.45, pitch: 0.15 }, face: { lookX: -0.4, smile: 0.4 } }], [W('NTSC') + 0.5, 0.4, { head: { yaw: 0, pitch: 0 }, face: { lookX: 0, smile: 1, browY: 1 } }], [W('kompatibel') + 0.3, 0.5, { head: { yaw: -0.25, pitch: 0.25 } }], [W('RCA') + 0.6, 0.4, { L: { ...cermin(G.kagum), x: 0.3, y: 1.36 }, head: { yaw: 0, pitch: 0 } }], [W('menggabungkan') + 0.6, 0.5, { L: cermin(G.turun) }]]), t, env, 10, 0));
    const L0 = { ...POSE, x: 0.86, z: 0.24, yaw: -0.42, R: G.turun };
    const p = alive(keys(t, L0, [
      [W('Warna') + 0.7, 0.45, { R: G.telapak, head: { yaw: 0.36 }, face: { smile: 0.9, browY: 0.5 } }], [W('hasil') + 0.1, 0.25, { head: { yaw: 0.2 } }], [W('satu') + 0.15, 0.28, { head: { yaw: 0.5 } }], [W('penemu.') + 0.2, 0.3, { head: { yaw: 0.34 } }],
      [W('Setelah') + 0.4, 0.5, { R: G.turun, head: { yaw: -0.2, pitch: 0.05 }, face: { lookX: -0.5, browY: 0.8 } }], [W('pada') + 0.4, 0.5, { R: G.telapak, head: { yaw: 0.34, pitch: 0 }, face: { lookX: 0, smile: 1 } }],
      [W('kompatibel') + 0.2, 0.5, { R: G.tunjuk, head: { yaw: 0.05 }, face: { lookX: -0.4 } }], [W('Peran') + 0.6, 0.6, { R: G.tunjukAtas, head: { yaw: 0.25 }, face: { lookX: 0 } }], [W('penting') + 0.3, 0.5, { R: G.telapak, head: { yaw: 0.36, roll: 0.05 } }], [W('gambar') + 0.3, 0.5, { R: G.tunjuk, head: { yaw: 0.1, roll: 0 } }], [W('sudah') + 0.2, 0.45, { R: G.telapak, head: { yaw: 0.36 } }],
    ]), t, env, 1, 1); bawaBuku(book, p, t, s); leo.pose(p); S.cut(cam);
  };
  return { scene: S.scene, update, cams, post: (t, W, s) => ({ flash: kilat(t, s), gain: '#fffdf8', vig: 0.32, sat: 1.08 }), caps: (W) => [{ t0: W('Warna') + 0.05, t1: W('Setelah') - 0.1, text: 'TELEVISI WARNA', sub: 'tim insinyur RCA & NTSC' }, { t0: W('NTSC') - 0.05, t1: W('pada') - 0.02, text: 'NTSC' }, { t0: W('1953') + 0.05, t1: W('dan') + 0.05, text: '1953' }] };
}

// ==================== 7. MENUJU TV MODERN ====================
export function adegan7() {
  const S = ruang({ X0: -2.1, X1: 2.75, Zb: -1.75, H: 4.8, wall: '#8a86c9', floor: { tex: texPlank(12, 32, 38, 62) }, ceil: '#efeaf6', trim: '#f3eefb', winL: [-1.0, 0.1, 1.2, 2.5], sky: '#fff0d0', frame: '#f3eefb', bg: '#2d2a44', hemi: ['#f0f0ff', '#d9b7a0', 1.5], ext: 3.8, sun: { pos: [-1.2, 4.6, 5.2] } }), { room } = S;
  const alas = (x, w, c, h = 0.62) => { const g = new THREE.Group(); g.position.set(x, 0, -0.85); room.add(g); mesh(rbox(w, h, 0.56, 0.05), mat(c), g, 0, h / 2 + 0.03, 0); mesh(rbox(w + 0.06, 0.05, 0.62, 0.02), mat('#f7f2e6'), g, 0, h + 0.05, 0); mesh(rbox(w - 0.08, 0.05, 0.5, 0.02), mat('#4a4668'), g, 0, 0.025, 0); contact(g, 0, 0.02, w * 1.4, 1.0); return [g, h + 0.075]; };
  // latar panel lengkung per zaman
  for (const [x, w, c] of [[-1.12, 0.94, '#e8a15a'], [-0.04, 1.02, '#6fc0c4'], [1.14, 1.26, '#ef6f6c']]) mesh(rbox(w, 1.55, 0.06, 0.18), mat(c), room, x, 1.42, -1.7);
  const [g1, h1] = alas(-1.12, 0.8, '#c97b45'), [g2, h2] = alas(-0.04, 0.92, '#3f9aa0'), [g3, h3] = alas(1.14, 1.2, '#cf4f58'); const t1 = new TVTabung(g1, 1.7), t2 = new TVModern(g2, 0.86), t3 = new TVModern(g3, 1.16); t1.g.position.y = h1; t2.g.position.y = h2; t3.g.position.y = h3;
  // panah lantai: urutan zaman
  for (const x of [-0.6, 0.5]) { const s = new THREE.Shape(); s.moveTo(-0.13, -0.045); s.lineTo(0.02, -0.045); s.lineTo(0.02, -0.11); s.lineTo(0.16, 0); s.lineTo(0.02, 0.11); s.lineTo(0.02, 0.045); s.lineTo(-0.13, 0.045); mesh(new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }), mat('#f7f2e6'), room, x, 0.004, -0.45, { rot: [-H2, 0, 0], cast: false }); }
  const leo = new Leo(room), book = new BukuWaktu(leo.g); const bl = [Object.assign(balon(false), { kunci: 'h' }), Object.assign(balon(true), { kunci: 'w' })], IN = [0, 1, 2, 3, 4].map((n) => Object.assign(inti(n), { kunci: 'i' + n }));
  const cams = { path: (t, W, s) => keys(t, { pos: [-1.5, 1.45, 4.3], look: [-0.85, 1.22, -0.3], fov: 43 }, [
    [W('besar') + 0.4, 1.8, { pos: [-1.2, 1.36, 3.5], look: [-0.88, 1.2, -0.4] }],
    [W('datar') + 0.1, 1.7, { pos: [0.0, 1.4, 3.8], look: [0.24, 1.22, -0.4] }],
    [W('smart') + 0.1, 1.5, { pos: [1.0, 1.42, 4.1], look: [1.42, 1.25, -0.4] }],
    [W('streaming,') + 0.2, 1.6, { pos: [1.0, 1.32, 2.45], look: [1.2, 1.13, -0.7], fov: 43 }],
    [W('internet.') + 0.3, 1.0, { pos: [1.08, 1.3, 2.25], look: [1.18, 1.12, -0.7] }],
    [W('berubah') + 0.4, 1.4, { pos: [0.45, 1.7, 6.0], look: [0.42, 1.3, -0.4], fov: 55 }],
    [W('tetap') + 0.2, 1.4, { pos: [0.3, 1.6, 5.85], look: [0.42, 1.3, -0.4] }],
    [W('kamera') + 0.1, 1.0, { pos: [1.1, 1.38, 3.7], look: [1.38, 1.2, -0.4], fov: 44 }],
    [W('program.') + 0.2, 3.6, { pos: [1.5, 1.36, 3.4], look: [1.38, 1.18, -0.4] }],
    [s.t1 + 0.4, 1.4, { pos: [1.7, 1.4, 3.7], look: [1.5, 1.22, -0.2] }],
  ]) };
  const update = (t, W, env, cam, s) => {
    const n = ['kamera', 'sinyal,', 'layar,', 'program.'].filter((w) => t > W(w) - 0.05).length, q = t > W('intinya') - 0.1; t1.draw(t, q ? IN[n] : bl[0]); t2.draw(t, 1, q ? IN[n] : bl[1]); if (q) t3.draw(t, 1, IN[n]); else t3.draw(t, 1);
    const L0 = { ...POSE, x: -0.5, z: 0.05, yaw: -0.38, R: G.turun };
    const j1 = [W('perlahan') + 0.1, W('datar') + 0.1], j2 = [W('LED.') + 0.25, W('TV', 1) + 0.15];
    const p0 = keys(t, L0, [
      [W('TV') + 0.1, 0.5, { R: G.tunjuk, head: { yaw: 0.15 }, face: { lookX: -0.4, smile: 0.9, browY: 0.6 } }], [W('besar') + 0.1, 0.4, { R: { ...G.telapak, x: -0.42 }, head: { yaw: 0.36 }, face: { lookX: 0 } }], [j1[0] + 0.1, 0.4, { R: G.turun }],
      [W('datar') + 0.4, 0.4, { x: 0.66, R: G.tunjuk, head: { yaw: 0.12 }, face: { lookX: -0.4, browY: 0.9 } }], [j2[0] + 0.1, 0.35, { R: G.turun, head: { yaw: 0.2 }, face: { lookX: 0 } }],
      [W('dengan') + 0.35, 0.4, { x: 1.93, R: G.tunjuk, head: { yaw: 0.1 }, face: { lookX: -0.4, smile: 1, browY: 1 } }], [W('internet.') + 0.4, 0.4, { R: G.kagum, head: { yaw: 0.3 }, face: { lookX: 0 } }],
      [W('total,') + 0.1, 0.4, { R: { ...G.telapak, x: -0.42 } }], [W('intinya') + 0.2, 0.4, { R: G.telapak, head: { yaw: 0.36, roll: 0.05 }, face: { browY: 0.4 } }],
      ...['kamera', 'sinyal,', 'layar,', 'program.'].map((w, i) => [W(w) + 0.1, 0.3, { R: { ...G.tunjuk, x: -0.42 - (i % 2 ? 0 : 0.05), y: i < 2 ? 1.12 : 0.98, dir: [-1, i < 2 ? 0.25 : -0.1, -0.15] }, head: { yaw: i % 2 ? 0.12 : -0.02, roll: 0 }, face: { lookX: -0.4, browY: 0.8, smile: 1 } }]),
      [W('program.') + 0.55, 0.3, { head: { yaw: 0.36 }, face: { lookX: 0 } }],
    ]); if (t < j1[1]) p0.x = -0.5; else if (t < j2[1]) p0.x = 0.66; else p0.x = 1.93; const p = alive(p0, t, env, 1, 1); jalan(p, t, -0.5, 0.66, ...j1); jalan(p, t, 0.66, 1.93, ...j2); bawaBuku(book, p, t, s); leo.pose(p); S.cut(cam);
  };
  return { scene: S.scene, update, cams, post: (t, W, s) => ({ flash: kilat(t, s), gain: '#ffffff', vig: 0.3, sat: 1.07 }), caps: (W) => [{ t0: W('layar') + 0.05, t1: W('LED.') + 0.6, text: 'LAYAR TIPIS' }, { t0: W('smart') - 0.02, t1: W('aplikasi,') + 0.5, text: 'SMART TV' }, { t0: W('streaming,') - 0.02, t1: W('Bentuknya') + 0.2, text: 'STREAMING' }] };
}

// ==================== 8. PENUTUP ====================
export function adegan8() {
  const { scene, room, tv, old, leo, book, cut } = kamar();
  // meja kopi: tempat tokoh mini keluar dari Buku Waktu
  const mk = new THREE.Group(); mk.position.set(0, -0.13, 1.12); room.add(mk); mesh(rbox(1.5, 0.045, 0.42, 0.02), mat('#b87443'), mk, 0, 0.34, 0); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) mesh(cyl(0.024, 0.016, 0.32, 12), mat('#8f5631'), mk, a * 0.64, 0.16, b * 0.14); contact(room, 0, 1.12, 1.9, 0.8);
  const M = [NIPKOW, BAIRD, FARNSWORTH, ZWORYKIN, PENYIAR, RCA2, RCA3].map((c, i) => { const o = new Orang(room, { ...c, mini: 1, skala: 0.3 }); return { o, x: [-0.57, -0.38, -0.19, 0.19, 0.0, 0.38, 0.57][i], i }; });
  const cams = { path: (t, W, s) => keys(t, { pos: [0.2, 1.4, 3.7], look: [0, 1.3, 0.2], fov: 41 }, [
    [W('orang.') + 0.3, 2.6, { pos: [-0.1, 1.38, 3.45], look: [0, 1.32, 0.2] }],
    [W('Nipkow,') + 0.3, 1.4, { pos: [-0.25, 1.42, 4.35], look: [0, 1.06, 0.5], fov: 41 }],
    [W('warna.') + 0.2, 6.2, { pos: [0.25, 1.4, 4.3], look: [0, 1.06, 0.5] }],
    [W('smart') + 0.4, 1.8, { pos: [0.1, 1.42, 4.6], look: [0, 1.2, 0.2], fov: 42 }],
    [W('diperbaiki.') + 0.4, 3.0, { pos: [-0.05, 1.42, 4.35], look: [0, 1.25, 0.2] }],
    [s.t1 + 0.2, 7.0, { pos: [0.12, 1.5, 5.5], look: [0, 1.36, 0], fov: 44 }],
  ]) };
  const update = (t, W, env, cam, s) => {
    const T = [W('Nipkow,') + 0.05, W('Baird,') + 0.02, W('Farnsworth') + 0.05, W('Zworykin,') + 0.05, W('banyak') + 0.05, W('insinyur') + 0.15, W('penyiaran') + 0.25]; tv.draw(t); old.draw(t);
    const tutup = W('semuanya') - 0.1, acung = W('saja.') + 0.1;
    const p0 = keys(t, { ...POSE, x: 0, y: 0.03, z: 0.3, yaw: 0, head: { pitch: 0.16, yaw: 0, roll: 0 }, face: { ...POSE.face, lookY: -0.4, smile: 0.7 } }, [
      [W('Jadi') + 0.5, 0.6, { head: { pitch: -0.02 }, face: { lookY: 0, smile: 0.9, browY: 0.5 } }], [W('bukan') + 0.1, 0.25, { head: { yaw: -0.16 } }], [W('karya') + 0.05, 0.28, { head: { yaw: 0.16 } }], [W('satu') + 0.05, 0.3, { head: { yaw: 0, roll: 0.05 } }],
      [W('ide') + 0.3, 0.45, { head: { pitch: 0.3, yaw: -0.15, roll: 0 }, face: { lookY: -0.7, lookX: -0.2, browY: 0.8 } }], [W('Farnsworth') + 0.1, 0.5, { head: { yaw: 0 }, face: { lookX: 0 } }], [W('insinyur') + 0.2, 0.7, { head: { yaw: 0.16 }, face: { lookX: 0.2, smile: 1 } }],
      [W('gambar') + 0.2, 0.6, { head: { pitch: 0.02, yaw: 0, roll: -0.04 }, face: { lookY: 0, lookX: 0, browY: 0.4 } }], [W('smart') + 0.3, 0.5, { head: { yaw: -0.2 }, face: { lookX: -0.2 } }], [W('TV,') + 0.6, 0.5, { head: { yaw: 0, pitch: 0.1 } }],
      [tutup + 0.75, 0.5, { head: { pitch: 0, roll: 0.05 }, face: { smile: 0.95, browY: 0.6 }, R: G.turun }], [W('percobaan', 1) + 0.4, 0.5, { R: G.telapak, head: { roll: 0 } }], [W('terus') + 0.3, 0.5, { R: G.tunjukAtas, head: { yaw: -0.06 } }], [W('diperbaiki.') + 0.6, 0.6, { R: G.telapak, head: { yaw: 0 } }],
      [W('jarang') + 0.1, 0.35, { head: { yaw: -0.12 } }], [W('lahir', 1) + 0.1, 0.35, { head: { yaw: 0.12 } }], [W('satu', 1) + 0.2, 0.4, { head: { yaw: 0, roll: 0.04 }, face: { smile: 1, browY: 0.5 } }],
      [acung + 0.4, 0.5, { R: { ...G.jempol, y: 0.98, x: -0.2, z: 0.34 }, head: { roll: 0.09, pitch: -0.02 }, face: { smile: 1, browY: 0.9 }, crouch: 0.03 }, back],
    ]); const p = alive(p0, t, env, 1, 1);
    // buku: terbuka menghadap kamera, lalu ditutup dan ditenteng
    const kt = smooth(ramp(t, tutup, tutup + 0.55)), kn = smooth(ramp(t, tutup + 0.45, tutup + 1.0)), pop = T.reduce((a, x) => a + (t > x - 0.12 && t < x + 0.5 ? Math.sin(ramp(t, x - 0.12, x + 0.5) * Math.PI) : 0), 0); const q = mixDeep({ x: 0, y: 0.86, z: 0.3, rx: -0.75, ry: Math.PI, rz: 0, s: 1 }, { x: 0.29, y: 0.6, z: -0.06, rx: 0.05, ry: 0.08, rz: 0.05, s: 1 }, kn); q.open = 0.92 * (1 - kt); q.glow = (0.12 + 0.3 * Math.min(1, pop)) * (1 - kt); book.set(q, t);
    const gl = book.grip(-1), gr = book.grip(1), a = gl.x > gr.x ? gl : gr, b = gl.x > gr.x ? gr : gl; for (const [H, g, sd, k] of [[p.L, kn > 0 ? mixDeep(a, { x: q.x + 0.018, y: q.y + 0.03, z: q.z + 0.1 }, kn) : a, 1, 1], [p.R, b, -1, 1 - smooth(ramp(t, tutup + 0.35, tutup + 0.7))]]) if (k > 0) { H.x = lerp(H.x, g.x + sd * 0.012 * (1 - kn), k); H.y = lerp(H.y, g.y, k); H.z = lerp(H.z, g.z, k); const w = sd > 0 ? kn : 0, d = H.dir || [0, -1, 0.2]; H.dir = [lerp(d[0], lerp(-sd * 0.5, 0, w), k), lerp(d[1], lerp(0.55, -1, w), k), lerp(d[2], lerp(0.7, 0.25, w), k)]; H.aim = 1; H.idx = lerp(H.idx, 0.42, k); H.oth = lerp(H.oth, 0.45, k); H.th = lerp(H.th, 0.35, k); if (k > 0.3) { H.thumb = [lerp(-sd * 0.2, -0.4, w), lerp(1, 0, w), lerp(0.2, 1, w)]; H.out = 0.9; H.py = -0.8; H.pz = -0.3; } } leo.pose(p);
    // tokoh mini melompat dari halaman buku ke meja
    for (const { o, x, i } of M) { const u = ramp(t, T[i] - 0.1, T[i] + 0.5); o.g.visible = u > 0; if (!o.g.visible) continue; const v = clamp(u), P = [lerp(0, x, v), lerp(0.78, 0.235, v * v) + 0.16 * Math.sin(v * Math.PI) * (1 - v * 0.4), lerp(0.62, 1.1 + (i % 2) * 0.03, v)], hop = t > T[i] + 0.5 ? 0.05 * Math.abs(Math.sin((t - T[i] - 0.5) * 9)) * Math.exp(-(t - T[i] - 0.5) * 4) : 0, ria = ramp(t, acung, acung + 0.4);
      const m = { ...POSE, x: P[0], y: P[1] + hop + 0.03 * ria * Math.abs(Math.sin(t * 6 + i)), z: P[2], yaw: -x * 0.35 + (1 - v) * 3 * (i % 2 ? 1 : -1), R: G.turun, L: cermin(G.turun), face: { ...POSE.face, smile: 1, browY: 0.6 } }; const up = Math.max(1 - ramp(t, T[i] + 1.0, T[i] + 1.4), ria), sd = i % 2 ? 'L' : 'R', gg = i % 2 ? cermin(G.kagum) : G.kagum; m[sd] = mixDeep(m[sd], gg, smooth(up)); const y = m.y; m.y = 0; const z = alive(m, t + i * 1.7, env, 11 + i, 0); o.pose(z); o.g.position.y = y; o.g.scale.setScalar(0.3 * back(clamp(u * 2))); }
    cut(cam);
  };
  return { scene, update, cams, post: (t, W, s) => ({ flash: kilat(t, s, 1, 0), gain: '#fffaf2', vig: 0.34, sat: 1.05 }), caps: (W) => [{ t0: W('banyak') - 0.02, t1: W('Dari') - 0.1, text: 'BANYAK PENEMU' }, { t0: W('terus') - 0.02, t1: W('Teknologi') + 0.1, text: 'TERUS DIPERBAIKI' }, { judul: 1, t0: W('saja.') + 0.75, t1: 999, text: [['DARI CAKRAM', 156, '#ffffff'], ['KE SMART TV', 172, '#ffc93c'], ['TV BUKAN KARYA SATU ORANG', 74, '#fff3d6']], y: [0.12, 0.193, 0.255] }] };
}
