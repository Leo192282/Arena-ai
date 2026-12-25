// Properti bersama: Buku Waktu (sampul terkunci, isi halaman = kota kertas yang berdiri), meja.
import { THREE, mat, flat, mesh, box, rbox, cyl, ball, capsule, Tube, tex, canvas2d, contact } from './engine.js';
import { rng, lerp, smooth, clamp } from './util.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export class BukuWaktu {
  constructor(parent) {
    const g = this.g = new THREE.Group(); parent.add(g); const w = this.w = 0.205, h = this.h = 0.285, br = mat('#7a4a28'), dk = mat('#5a3319'), pg = mat('#f7ecd0'), gold = mat('#e0ac46');
    this.half = [-1, 1].map((s) => { const p = new THREE.Group(); g.add(p); mesh(rbox(w, h, 0.012, 0.014), br, p, s * w / 2, 0, -0.012); mesh(box(w - 0.016, h - 0.022, 0.018), pg, p, s * (w - 0.012) / 2, 0, 0.004); return p; });
    this.spine = mesh(rbox(0.03, h, 0.014, 0.006), dk, g, 0, 0, -0.016);
    { const f = this.half[0], e = mesh(new THREE.TorusGeometry(0.046, 0.007, 10, 32), gold, f, -w * 0.52, 0.02, -0.02); mesh(capsule(0.0045, 0.03), gold, f, -w * 0.52, 0.036, -0.021); mesh(capsule(0.0045, 0.022), gold, f, -w * 0.52 + 0.012, 0.02, -0.021, { rot: [0, 0, Math.PI / 2] }); for (const s of [-1, 1]) mesh(box(0.024, 0.024, 0.016), gold, f, -w + 0.013, s * (h / 2 - 0.013), -0.012); }
    const page = (s, draw) => { const [c, x] = canvas2d(384, 540); x.fillStyle = '#f7ecd0'; x.fillRect(0, 0, 384, 540); x.lineCap = 'round'; draw(x); return mesh(new THREE.PlaneGeometry(w - 0.02, h - 0.026), mat('#ddd6c8', { map: tex(c) }), this.half[s > 0 ? 1 : 0], s * (w - 0.012) / 2, 0, 0.0138, { cast: false }); };
    const jalan = (x) => { x.strokeStyle = '#6b4a30'; x.globalAlpha = .45; x.lineWidth = 5; for (const y of [400, 470]) { x.beginPath(); x.moveTo(20, y); x.lineTo(364, y); x.stroke(); } x.setLineDash([26, 22]); x.beginPath(); x.moveTo(20, 435); x.lineTo(364, 435); x.stroke(); x.setLineDash([]); }; page(-1, jalan); page(1, jalan);
    // kota kertas: tiap gedung berdiri dari halaman saat buku terbuka
    this.kota = []; const r = rng(12), C = ['#d9785a', '#e9c27a', '#7fa7b8', '#c9a58a', '#a4b98a', '#8f8fb0'];
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const bw = 0.03 + r() * 0.008, bh = 0.07 + r() * 0.07 + (j ? 0.03 : 0), [c, x] = canvas2d(64, 160); x.fillStyle = C[(i * 2 + j + (s > 0 ? 3 : 0)) % 6]; x.fillRect(0, 0, 64, 160); x.fillStyle = 'rgba(255,244,205,.95)'; for (let a = 0; a < 3; a++) for (let b = 0; b < 7; b++) if (r() > 0.2) x.fillRect(9 + a * 18, 12 + b * 21, 10, 12);
      const p = new THREE.Group(); p.position.set(s * (0.03 + i * 0.043), -0.045 + j * 0.085, 0.0145); this.half[s > 0 ? 1 : 0].add(p); mesh(box(bw, bh, 0.012), mat('#d8d2c6', { map: tex(c) }), p, 0, bh / 2, 0.006); p.k = i * 0.08 + j * 0.05; this.kota.push(p); }
    this.light = new THREE.PointLight('#ffd27a', 0, 1.6, 1.6); this.light.position.set(0, 0, 0.16); g.add(this.light);
  }
  set(b) { this.g.position.set(b.x, b.y, b.z); this.g.rotation.set(b.rx, b.ry, b.rz, 'YXZ'); this.g.scale.setScalar(b.s ?? 1); this.g.visible = (b.s ?? 1) > 0.02; const a = lerp(Math.PI / 2 - 0.035, 0.16, b.open); this.half[0].rotation.y = a; this.half[1].rotation.y = -a; const u = b.kota ?? 0; this.kota.forEach((p) => { const k = smooth(clamp((u - p.k) / 0.6)); p.visible = u > 0.02; p.rotation.x = 0.62 * k; p.scale.y = 0.25 + 0.75 * k; }); this.light.intensity = b.glow; }
  /** titik genggam tepi luar bawah, dalam ruang induk */
  grip(s, y = -0.07) { this.g.updateMatrix(); const h = this.half[s > 0 ? 1 : 0]; h.updateMatrix(); return V(s * (this.w + 0.004), y, -0.02).applyMatrix4(h.matrix).applyMatrix4(this.g.matrix); }
}
export const table = (parent, w, h, d, col, top = 0.035) => { const g = new THREE.Group(); parent.add(g); const m = mat(col); mesh(rbox(w, top, d, 0.012), m, g, 0, h - top / 2, 0); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) mesh(cyl(0.024, 0.016, h - top, 12), m, g, a * (w / 2 - 0.05), (h - top) / 2, b * (d / 2 - 0.05)); contact(g, 0, 0, w * 1.35, d * 1.6); return g; };
/** meja kecil bundar berkaki satu */
export const mejaBundar = (parent, r, h, col) => { const g = new THREE.Group(); parent.add(g); const m = mat(col); mesh(cyl(r, r, 0.028, 48), m, g, 0, h - 0.014, 0); mesh(cyl(r - 0.03, r - 0.05, 0.02, 40), mat('#8a5530'), g, 0, h - 0.038, 0); mesh(cyl(0.02, 0.026, h - 0.06, 16), mat('#8a5530'), g, 0, h / 2, 0); mesh(cyl(r * 0.62, r * 0.7, 0.026, 36), mat('#8a5530'), g, 0, 0.013, 0); contact(g, 0, 0, r * 2.6, r * 2.6); return g; };
