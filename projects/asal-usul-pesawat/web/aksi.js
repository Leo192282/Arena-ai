// Gerakan yang dipakai berulang: gestur tangan, Buku Waktu di tangan Leo, putaran dengan kecepatan berubah.
import { clamp, lerp, smooth, mixDeep, ramp, beku } from './util.js';
export const G = {
  tunjuk: { x: -0.42, y: 1.0, z: 0.12, idx: 0, oth: 0.95, th: 0.1, dir: [-1, 0.05, 0.25], aim: 1, thumb: [0, 1, 0], out: 0.4, py: -1, pz: -0.4 },
  tunjukAtas: { x: -0.4, y: 1.16, z: 0.12, idx: 0, oth: 0.95, th: 0.1, dir: [-0.85, 0.5, 0.1], aim: 1, thumb: [0, 1, 0], out: 0.5, py: -1, pz: -0.3 },
  telapak: { x: -0.33, y: 0.94, z: 0.24, idx: 0.1, oth: 0.15, th: 0.7, dir: [-0.6, 0.3, 0.7], aim: 1, thumb: [-0.3, 1, 0], out: 0.8, py: -0.7, pz: -0.5 },
  kagum: { x: -0.3, y: 1.2, z: 0.2, idx: 0, oth: 0.05, th: 0.9, dir: [-0.3, 1, 0.25], aim: 1, thumb: [1, 0, 0.3], out: 1, py: -1, pz: -0.2 },
  jempol: { x: -0.27, y: 1.0, z: 0.33, idx: 1, oth: 1, th: 0.95, dir: [0.05, 0.12, 1], aim: 1, thumb: [0, 1, 0], out: 0.8, py: -0.8, pz: -0.5 },
  pinggang: { x: -0.185, y: 0.76, z: 0.06, idx: 0.5, oth: 0.6, th: 0.3, dir: [0.9, -0.3, 0.2], aim: 0.8, thumb: [0, 1, 0.2], out: 1.2, py: 0, pz: -0.4 },
  turun: { x: -0.235, y: 0.56, z: 0.06, idx: 0.3, oth: 0.4, th: 0.3, dir: [0, -1, 0.15], aim: 0.5, thumb: [0.35, 0, 1], out: 0.7, py: -0.6, pz: -0.5 },
};
beku(G);
/** cermin gestur ke tangan satunya */
export const cermin = (g) => ({ ...g, x: -g.x, dir: g.dir && [-g.dir[0], g.dir[1], g.dir[2]], thumb: g.thumb && [-g.thumb[0], g.thumb[1], g.thumb[2]] });
const SISI = { x: 0.29, y: 0.6, z: -0.06, rx: 0.05, ry: 0.08, rz: 0.05, open: 0, glow: 0, s: 1 }, BACA = { x: 0, y: 0.86, z: 0.3, rx: -0.42, ry: Math.PI, rz: 0, open: 0.92, glow: 0.22 };
const genggam = (H, q, s, k) => { H.x = lerp(H.x, q.x, k); H.y = lerp(H.y, q.y, k); H.z = lerp(H.z, q.z, k); const d = H.dir || [0, -1, 0.2]; H.dir = [lerp(d[0], -s * 0.5, k), lerp(d[1], 0.55, k), lerp(d[2], 0.7, k)]; H.aim = lerp(H.aim ?? 1, 1, k); H.idx = lerp(H.idx, 0.42, k); H.oth = lerp(H.oth, 0.45, k); H.th = lerp(H.th, 0.35, k); if (k > 0.3) { H.thumb = [-s * 0.2, 1, 0.2]; H.out = 0.9; H.py = -0.8; H.pz = -0.3; } };
/** Leo datang sambil menutup Buku Waktu, menentengnya, lalu membukanya lagi untuk pindah zaman */
export const bawaBuku = (book, p, t, s, { masuk = 1, keluar = 1 } = {}) => {
  const a = masuk ? 1 - smooth(ramp(t, s.t0 + 0.55, s.t0 + 1.15)) : 0, ao = masuk ? 1 - smooth(ramp(t, s.t0 + 0.3, s.t0 + 0.7)) : 0, b = keluar ? smooth(ramp(t, s.t1 - 1.35, s.t1 - 0.8)) : 0, bo = keluar ? smooth(ramp(t, s.t1 - 0.9, s.t1 - 0.45)) : 0, k = Math.max(a, b), o = Math.max(ao, bo);
  const q = mixDeep(SISI, BACA, k); q.open = 0.92 * o; q.glow = 0.22 * o + (keluar ? 0.5 * smooth(ramp(t, s.t1 - 0.5, s.t1)) : 0); book.set(q, t);
  const side = { x: q.x + 0.018, y: q.y + 0.03, z: q.z + 0.1 }; genggam(p.L, { x: side.x, y: side.y, z: side.z }, 1, 1); p.L.dir = [lerp(0, -0.5, k), lerp(-1, 0.55, k), lerp(0.25, 0.7, k)]; p.L.thumb = [lerp(-0.4, -0.2, k), lerp(0, 1, k), lerp(1, 0.2, k)];
  if (k > 0) { const gl = book.grip(-1), gr = book.grip(1); const L = gl.x > gr.x ? gl : gr, R = gl.x > gr.x ? gr : gl; L.x += 0.012; R.x -= 0.012; genggam(p.L, L, 1, smooth(k)); genggam(p.R, R, -1, smooth(k)); p.head.pitch = lerp(p.head.pitch, 0.22, k); p.head.yaw = lerp(p.head.yaw, 0, k); p.face.lookY = lerp(p.face.lookY, -0.6, k); }
};
/** integral kecepatan putar w(t) dari t0 ke t (deterministik) */
export const putaran = (w, t0, t, dt = 0.04) => { let a = 0, x = t0; for (; x + dt < t; x += dt) a += w(x + dt / 2) * dt; return a + w((x + t) / 2) * Math.max(0, t - x); };
export const kilat = (t, s, masuk = 1, keluar = 1) => Math.max(masuk ? 1 - smooth(ramp(t, s.t0, s.t0 + 0.5)) : 0, keluar ? smooth(ramp(t, s.t1 - 0.36, s.t1)) : 0);
/** titik di ruang tokoh -> dunia, dan memasang benda pada titik itu */
export const dunia = (p, q) => { const c = Math.cos(p.yaw), s = Math.sin(p.yaw); return [p.x + q[0] * c + q[2] * s, (p.y || 0) + q[1], p.z - q[0] * s + q[2] * c]; };
export const pasang = (o, p, q) => { o.position.set(...dunia(p, [q.x, q.y, q.z])); o.rotation.set(q.rx || 0, p.yaw + (q.ry || 0), q.rz || 0, 'YXZ'); };
/** genggaman tangan pada ponsel tegak di titik q (ruang tokoh): samping = jari ke depan, telinga = telapak menutup punggung ponsel */
export const GENGGAM = { samping: (q, s = -1, l = 0.076, dy = 0) => ({ x: q.x + s * l, y: q.y + dy, z: q.z - 0.034, idx: 0.5, oth: 0.5, th: 0.75, dir: [-s * 0.1, 0.03, 1], aim: 1, thumb: [0, 1, 0], out: 1, py: -0.9, pz: -0.4 }), telinga: (q, s = -1, l = 0.062) => ({ x: q.x + s * l, y: q.y - 0.07, z: q.z - 0.004, idx: 0.55, oth: 0.6, th: 0.55, dir: [-s * 0.16, 1, 0.06], aim: 1, thumb: [0, 0.05, -1], out: 1.1, py: -1, pz: 0.1 }) };
export const goyang = (t, t0, a = 0.35, f = 9, d = 2.6) => t < t0 ? 0 : a * Math.cos((t - t0) * f) * Math.exp(-(t - t0) * d);
/** kamera mengitari titik c: sudut a, jarak r, tinggi h */
export const orbit = (k) => ({ pos: [k.c[0] + k.r * Math.sin(k.a), k.h, k.c[2] + k.r * Math.cos(k.a)], look: k.c, fov: k.fov });
