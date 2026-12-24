// Tokoh sejarah: stickman sederhana, rig sama dengan Leo, beda baju dan rambut.
import { THREE, mat, flat, mesh, rbox, ball, capsule, Tube, contact } from './engine.js';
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
    if (C.jas) rok(C.jas, C.jas < -0.2 ? 0.185 : 0.165); if (C.gaun) rok(-0.4, 0.25);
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
    if (C.headphone) { const m = mat('#26242c'); mesh(new THREE.TorusGeometry(0.3, 0.014, 8, 32, Math.PI), m, h.c); for (const s of [-1, 1]) mesh(rbox(0.05, 0.12, 0.12, 0.025), m, h.c, s * 0.29, -0.01, 0); }
  }
}
export const NIPKOW = { baju: '#7a3f35', rompi: 1, lengan: '#f6f0e0', celana: '#4a4350', kupu: '#2c4a6e', kancing: '#e0ac46', kumis: 1, rambut: { warna: '#4b2e1c', f: 44, s: 6, b: -26, jf: 4, belah: -9, nf: 25, jambul: [[[-0.1, 0.24, 0.13], [0.02, 0.35, 0.16], [0.16, 0.26, 0.13], 0.045]] } };
export const BAIRD = { baju: '#96754c', kerah: '#7d5f3b', jas: -0.17, celana: '#5d5044', dasi: '#2f6d70', rambut: { warna: '#c4823c', f: 40, s: 0, b: -30, jf: 9, vol: 0.05, gumpal: 0.5, nf: 21, jambul: [[[-0.12, 0.25, 0.1], [-0.06, 0.38, 0.14], [0.02, 0.33, 0.17], 0.055], [[0.0, 0.27, 0.12], [0.08, 0.39, 0.12], [0.16, 0.3, 0.12], 0.055], [[-0.17, 0.2, 0.05], [-0.22, 0.33, 0.04], [-0.12, 0.36, 0.02], 0.05]] } };
export const FARNSWORTH = { baju: '#f3efe4', lengan: '#f3efe4', bretel: '#8a4b32', celana: '#55607a', dasi: '#2f5aa8', rambut: { warna: '#2a1f1a', f: 48, s: 4, b: -28, jf: 3, belah: 8, nf: 30, jambul: [[[0.1, 0.24, 0.14], [-0.02, 0.34, 0.17], [-0.15, 0.25, 0.12], 0.04]] } };
export const ZWORYKIN = { baju: '#e4ecf2', kerah: '#cfdbe4', jas: -0.36, lengan: '#e4ecf2', celana: '#474b57', dasi: '#8a3347', kemeja: '#ffffff', rambut: { warna: '#8b8e97', f: 60, s: 6, b: -30, jf: 3, nf: 30, vol: 0.02 } };
export const PENYIAR = { baju: '#d9486b', gaun: 1, lengan: '#d9486b', manset: '#f6c7d2', kemeja: '#f6c7d2', sepatu: '#8f2742', rambut: { warna: '#4a2716', f: 42, s: -34, b: -46, jf: 5, js: 3, vol: 0.045, nf: 25 } };
export const KAMERAMAN = { baju: '#4f7a5c', lengan: '#4f7a5c', manset: '#3e6249', celana: '#5b5148', headphone: 1, kemeja: '#f3efe4', rambut: { warna: '#3a2a20', f: 42, s: 0, b: -30, jf: 6 } };
export const RCA1 = { baju: '#dfe8f2', lengan: '#dfe8f2', celana: '#33456b', dasi: '#c2443a', rambut: { warna: '#8a5226', f: 44, s: 2, b: -30, jf: 4, belah: 7, nf: 28 } };
export const RCA2 = { baju: '#f4f6f8', kerah: '#dde4ea', jas: -0.36, celana: '#4c4a55', dasi: '#37794f', kumis: 1, rambut: { warna: '#26201f', f: 54, s: 6, b: -28, jf: 3, nf: 30 } };
export const RCA3 = { baju: '#3f7fc0', gaun: 1, lengan: '#3f7fc0', manset: '#cfe2f5', kemeja: '#cfe2f5', sepatu: '#24486f', rambut: { warna: '#b5602c', f: 42, s: -20, b: -42, jf: 6, vol: 0.045, nf: 23 } };
