// Tokoh sejarah: stickman sederhana, rig sama dengan Leo, beda baju dan rambut.
import { THREE, mat, flat, mesh, rbox, cyl, ball, capsule, Tube, contact } from './engine.js';
import { Dasar, Hand, Head, HIP, R, INK, FLATZ, profR, smoothProf, darkScalp } from './rig.js';
import { clamp, lerp } from './util.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), D = Math.PI / 180;

function rambut(c, m, { f = 40, s = -2, b = -34, jf = 7, js = 4, vol = 0.026, nf = 17, belah = 0, gumpal = 0, jambul = [] }) {
  const na = 96, nv = 14, P = [], ix = [];
  for (let i = 0; i <= na; i++) { const a = i / na * 360 - 180, A = Math.abs(a), w = ((a + 180) / nf) % 1, base = (A < 55 ? f + belah * a / 55 : A < 100 ? lerp(f + belah * Math.sign(a), s, (A - 55) / 45) : lerp(s, b, clamp((A - 100) / 50))) - (A < 62 ? jf : js) * w;
    for (let j = 0; j <= nv; j++) { const v = j / nv, e = lerp(90, base, v) * D, g = 1 + gumpal * Math.sin(a * 0.16 + v * 9) * Math.sin(v * 11 + a * 0.05), r = v > 0.99 ? R * 0.985 : R + 0.006 + vol * (1 - v ** 6) * g; P.push(Math.sin(a * D) * Math.cos(e) * r, Math.sin(e) * r, Math.cos(a * D) * Math.cos(e) * r); } }
  for (let i = 0; i < na; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, k = a + nv + 1; ix.push(a, a + 1, k, k, a + 1, k + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals(); m.side = THREE.DoubleSide; mesh(g, m, c);
  for (const [a, k, d, r] of jambul) { const q = new THREE.QuadraticBezierCurve3(V(...a), V(...k), V(...d)); new Tube(c, m, 14, 10).set((t) => q.getPoint(t), (t) => r * (1 - t) ** 0.6 + 0.004, 0, 1, 0.1); }
}
const panel = (t, m, y0, y1, c, w, off = 0.008, n = 10) => { const P = [], ix = [], k = 8; for (let i = 0; i <= n; i++) { const y = lerp(y0, y1, i / n); for (let j = 0; j <= k; j++) { const a = c(y) + lerp(-w(y), w(y), j / k), r = profR(clamp(y, -0.05, 0.4)) + off; P.push(Math.sin(a) * r, y, Math.cos(a) * r * FLATZ); } } for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * (k + 1) + j, b = a + k + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals(); m.side = THREE.DoubleSide; const o = mesh(g, m, t); o.castShadow = false; return o; };

export class Orang extends Dasar {
  constructor(parent, C) {
    super(); const g = this.g = new THREE.Group(); parent.add(g); if (C.skala) g.scale.setScalar(C.skala); this.black = mat(INK); if (!C.mini) this.blob = contact(g, 0, 0, 0.75, 0.55); else this.blob = { position: {} };
    const t = this.torso = new THREE.Group(); t.position.y = HIP; g.add(t); const baju = mat(C.baju), sc = { scale: [1, 1, FLATZ] };
    mesh(new THREE.LatheGeometry(smoothProf(), 36), baju, t, 0, 0, 0, sc);
    const rok = (y, r) => mesh(new THREE.LatheGeometry([[r - 0.012, y], [r, y], [lerp(r, 0.15, 0.55), y * 0.45], [0.152, 0.0], [0.153, 0.03]].map(([a, b]) => new THREE.Vector2(a, b)), 36), mat(C.baju, { side: THREE.DoubleSide }), t, 0, 0, 0, sc);
    if (C.jas) rok(C.jas, C.jas < -0.2 ? 0.185 : 0.184); if (C.gaun) rok(-0.4, 0.25);
    if (C.jas || C.rompi) { const w = (y) => lerp(0.03, 0.62, clamp((y - 0.1) / 0.23)); panel(t, mat(C.kemeja || '#fbf7ec'), 0.1, 0.345, () => 0, w); const l = mat(C.kerah || C.baju); if (C.jas) for (const s of [-1, 1]) panel(t, l, 0.1, 0.335, (y) => s * (w(y) + 0.1), () => 0.13, 0.013); for (const y of [0.0, 0.055]) mesh(ball(0.0085, 10, 8), mat(C.kancing || '#2a221f'), t, 0, y, (profR(y) + 0.006) * FLATZ); panel(t, mat('#1c171a'), -0.05, 0.1, () => 0, () => 0.012, 0.006); }
    if (C.dasi) { panel(t, mat(C.dasi), 0.1, 0.3, () => 0, (y) => lerp(0.11, 0.06, (y - 0.1) / 0.2), 0.015); mesh(ball(1, 12, 10), mat(C.dasi), t, 0, 0.318, 0.098, { scale: [0.02, 0.018, 0.014] }); }
    if (C.kupu) { for (const s of [-1, 1]) mesh(ball(1, 14, 10), mat(C.kupu), t, s * 0.03, 0.322, 0.102, { scale: [0.028, 0.02, 0.013], rot: [0, 0, s * 0.2] }); mesh(ball(0.011, 10, 8), mat(C.kupu), t, 0, 0.322, 0.112); }
    mesh(new THREE.TorusGeometry(0.06, 0.017, 10, 28), mat(C.kemeja || '#fbf7ec'), t, 0, 0.362, 0, { rot: [Math.PI / 2 - 0.12, 0, 0], scale: [1, 0.9, 1] });
    if (C.bretel) for (const s of [-1, 1]) panel(t, mat(C.bretel), -0.05, 0.345, () => s * 0.62, () => 0.07, 0.007);
    const sl = mat(C.lengan || C.baju), cu = mat(C.manset || '#fbf7ec');
    this.arm = [-1, 1].map((s) => ({ s, sl: new Tube(g, sl, 20, 12), cu: new Tube(g, cu, 6, 12), fo: new Tube(g, this.black, 8, 8), h: new Hand(g, this.black, s) }));
    this.celana = C.gaun ? { r0: 0.05, r1: 0.05, k: 1, t1: 0.16, cap: 0.1 } : { r0: 0.066, r1: 0.05, k: 0.9, t1: 0.95, cap: 0.05 };
    this.leg = [-1, 1].map((s) => ({ s, sh: new Tube(g, mat(C.celana || '#3a3a45'), 18, 12), lo: new Tube(g, this.black, 12, 8), shoe: this.sneaker(g, { shoe: C.sepatu || '#4a2f22', sole: '#2a1d18' }) }));
    mesh(ball(1, 18, 12), mat(C.celana || '#3a3a45'), g, 0, 0.635, 0, { scale: [0.125, 0.072, 0.095] });
    this.neck = new Tube(t, this.black, 6, 10); this.neck.set((u) => V(0, 0.34 + u * 0.08, 0), () => 0.035);
    const h = this.head = new Head(t); h.g.position.y = 0.385; const H = C.rambut, hm = mat(H.warna); rambut(h.c, hm, H); const k = new THREE.Color(H.warna); darkScalp(h.skull, [k.r, k.g, k.b], (H.f ?? 40), (H.s ?? -2), (H.b ?? -34));
    if (C.kumis) for (const s of [-1, 1]) new Tube(h.c, hm, 12, 8).set((u) => h.at(s * (0.004 + u * 0.075), -0.056 - 0.02 * Math.sin(u * Math.PI * 0.8) + 0.016 * u * u, 0.004), (u) => 0.017 * (1 - u) ** 0.5 + 0.004, 0, 1, 0.12);
    if (C.kacamata) { const m = mat(C.kacamata), q = new THREE.Group(); h.c.add(q); for (const s of [-1, 1]) { mesh(new THREE.TorusGeometry(0.068, 0.0062, 8, 36), m, q, s * 0.094, 0.004, 0.266, { rot: [0, s * 0.36, 0] }); new Tube(q, m, 8, 6).set((u) => V(s * lerp(0.158, 0.272, u ** 0.5), 0.02, lerp(0.238, 0.02, u)), () => 0.005); } new Tube(q, m, 6, 6).set((u) => V(lerp(-0.028, 0.028, u), 0.012 + 0.008 * Math.sin(Math.PI * u), 0.284), () => 0.0056); }
    if (C.jenggot) { const n = 40, k = 8, P = [], ix = [], bm = mat(C.jenggot, { side: THREE.DoubleSide }); for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, a = u * 88 * D, atas = lerp(-0.152, 0.02, Math.abs(u) ** 2.2), bw = -0.25; for (let j = 0; j <= k; j++) { const y = lerp(atas, bw, j / k), r = Math.sqrt(R * R - y * y) + 0.0045 + 0.004 * Math.sin(j / k * Math.PI); P.push(Math.sin(a) * r, y, Math.cos(a) * r); } } for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * (k + 1) + j, b = a + k + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setIndex(ix); q.computeVertexNormals(); mesh(q, bm, h.c, 0, 0, 0, { cast: false }); }
    if (C.turtle) mesh(cyl(0.062, 0.074, 0.075, 28), baju, t, 0, 0.378, 0);
    if (C.kartu) { new Tube(t, mat(C.kartu), 16, 6).set((u) => { const x = lerp(-0.07, 0.07, u), y = 0.33 - 0.17 * Math.sin(u * Math.PI); return V(x, y, (profR(clamp(y, -0.05, 0.36)) + 0.012) * FLATZ); }, () => 0.005); mesh(rbox(0.052, 0.068, 0.008, 0.006), mat('#ffffff'), t, 0, 0.13, (profR(0.13) + 0.016) * FLATZ); mesh(rbox(0.03, 0.026, 0.004, 0.004), mat(C.kartu), t, 0, 0.14, (profR(0.13) + 0.023) * FLATZ, { cast: false }); }
    if (C.headphone) { const m = mat('#26242c'); mesh(new THREE.TorusGeometry(0.3, 0.014, 8, 32, Math.PI), m, h.c); for (const s of [-1, 1]) mesh(rbox(0.05, 0.12, 0.12, 0.025), m, h.c, s * 0.29, -0.01, 0); }
  }
}
// === tokoh video ini (berlabel nama lewat caption) ===
export const COOPER = { baju: '#6c7f95', kerah: '#566a80', jas: -0.18, lengan: '#6c7f95', celana: '#56687c', dasi: '#a8443a', rambut: { warna: '#4a3a30', f: 46, s: 2, b: -30, jf: 4, belah: 8, nf: 27, vol: 0.03, jambul: [[[0.1, 0.24, 0.14], [-0.02, 0.35, 0.17], [-0.16, 0.26, 0.12], 0.042]] } };
export const ENGEL = { baju: '#8c6a4a', kerah: '#76573b', jas: -0.18, lengan: '#8c6a4a', celana: '#4f463f', dasi: '#2f6d5f', kacamata: '#2a2226', rambut: { warna: '#6b4a30', f: 56, s: 4, b: -30, jf: 3, nf: 30, vol: 0.02 } };
export const MOTO1 = { baju: '#e9eef3', lengan: '#e9eef3', celana: '#3f4a63', dasi: '#3f6fae', kumis: 1, kartu: '#3f6fae', rambut: { warna: '#5a3a24', f: 42, s: -8, b: -38, jf: 5, vol: 0.04, gumpal: 0.25, nf: 23 } };
export const MOTO2 = { baju: '#d9705a', gaun: 1, lengan: '#d9705a', manset: '#f6d9c8', kemeja: '#f6d9c8', sepatu: '#7a3428', rambut: { warna: '#c98a45', f: 40, s: -30, b: -46, jf: 6, js: 4, vol: 0.055, gumpal: 0.35, nf: 21 } };
export const NOKIA1 = { baju: '#3f6fb5', lengan: '#3f6fb5', celana: '#3b3f4d', kemeja: '#ffffff', manset: '#dfe9f6', kartu: '#e8b23a', rambut: { warna: '#e3c06f', f: 42, s: 0, b: -30, jf: 6, belah: -7, nf: 24, vol: 0.03 } };
export const NOKIA2 = { baju: '#5a9fb8', gaun: 1, lengan: '#5a9fb8', manset: '#e2f1f5', kemeja: '#e2f1f5', kartu: '#e8b23a', sepatu: '#2f5566', rambut: { warna: '#d6a85a', f: 41, s: -34, b: -46, jf: 5, js: 3, vol: 0.045, nf: 25 } };
export const IBM1 = { baju: '#fbfaf5', lengan: '#fbfaf5', celana: '#2f3a55', dasi: '#2f4f9e', bretel: '#2f3a55', rambut: { warna: '#2b2422', f: 50, s: 4, b: -28, jf: 3, belah: 8, nf: 30 } };
export const IBM2 = { baju: '#40568c', kerah: '#33477a', jas: -0.18, lengan: '#40568c', celana: '#33477a', dasi: '#d9a441', kacamata: '#2a2430', rambut: { warna: '#9a9aa2', f: 54, s: 6, b: -28, jf: 3, nf: 30, vol: 0.02 } };
export const JOBS = { baju: '#26262d', turtle: 1, lengan: '#26262d', manset: '#26262d', kemeja: '#26262d', celana: '#4a6a94', sepatu: '#d5d8dd', kacamata: '#7c7f88', jenggot: '#b9b9bf', rambut: { warna: '#77777f', f: 58, s: 8, b: -28, jf: 3, nf: 30, vol: 0.014 } };
export const HTC1 = { baju: '#7fb84f', lengan: '#7fb84f', celana: '#3d4450', kemeja: '#f3f7ea', manset: '#6aa03e', kartu: '#ffffff', rambut: { warna: '#1f1c1f', f: 40, s: -4, b: -34, jf: 8, nf: 19, vol: 0.036 } };
export const GOOGLE1 = { baju: '#f3f1ea', lengan: '#f3f1ea', celana: '#5a6a86', kemeja: '#8fc45f', manset: '#8fc45f', kacamata: '#2a2a30', kartu: '#7fb84f', rambut: { warna: '#7a4a28', f: 42, s: -2, b: -32, jf: 7, nf: 22, vol: 0.04, gumpal: 0.3 } };
export const WARGA1 = { baju: '#c98a3f', jas: -0.18, kerah: '#a86f2e', lengan: '#c98a3f', celana: '#7a5a3f', kemeja: '#f7e6c0', kumis: 1, rambut: { warna: '#3a2a22', f: 40, s: -20, b: -42, jf: 6, vol: 0.05, gumpal: 0.4, nf: 21 } };
export const WARGA2 = { baju: '#b8527a', gaun: 1, lengan: '#b8527a', manset: '#f4d3df', kemeja: '#f4d3df', sepatu: '#6e2b48', rambut: { warna: '#6b3a20', f: 40, s: -38, b: -48, jf: 5, js: 3, vol: 0.05, nf: 25 } };
