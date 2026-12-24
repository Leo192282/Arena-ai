// Properti 3D bersama: Buku Waktu, TV modern, TV tabung, perabot.
import { THREE, mat, flat, mesh, box, rbox, cyl, ball, capsule, Tube, tex, canvas2d, texPlank, contact } from './engine.js';
import { rng, lerp } from './util.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** BUKU WAKTU: sampul cokelat, lencana jam. open 0..1. Halaman menghadap +Z lokal. */
export class BukuWaktu {
  constructor(parent) {
    const g = this.g = new THREE.Group(); parent.add(g); const w = this.w = 0.205, h = this.h = 0.285, br = mat('#7a4a28'), dk = mat('#5a3319'), pg = mat('#f7ecd0'), gold = mat('#e0ac46');
    this.half = [-1, 1].map((s) => { const p = new THREE.Group(); g.add(p); mesh(rbox(w, h, 0.012, 0.014), br, p, s * w / 2, 0, -0.012); mesh(box(w - 0.016, h - 0.022, 0.018), pg, p, s * (w - 0.012) / 2, 0, 0.004); return p; });
    this.spine = mesh(rbox(0.03, h, 0.014, 0.006), dk, g, 0, 0, -0.016);
    { const f = this.half[0], e = mesh(new THREE.TorusGeometry(0.046, 0.007, 10, 32), gold, f, -w * 0.52, 0.02, -0.02); mesh(capsule(0.0045, 0.03), gold, f, -w * 0.52, 0.036, -0.021); mesh(capsule(0.0045, 0.022), gold, f, -w * 0.52 + 0.012, 0.02, -0.021, { rot: [0, 0, Math.PI / 2] }); for (const s of [-1, 1]) mesh(box(0.024, 0.024, 0.016), gold, f, -w + 0.013, s * (h / 2 - 0.013), -0.012); }
    // isi halaman: kiri = sketsa layar, kanan = cakram berlubang yang benar-benar berputar
    const page = (s, draw) => { const [c, x] = canvas2d(384, 540); x.fillStyle = '#f7ecd0'; x.fillRect(0, 0, 384, 540); x.lineCap = 'round'; draw(x); return mesh(new THREE.PlaneGeometry(w - 0.02, h - 0.026), mat('#ffffff', { map: tex(c) }), this.half[s > 0 ? 1 : 0], s * (w - 0.012) / 2, 0, 0.0138, { cast: false }); };
    page(-1, (x) => { x.strokeStyle = '#6b4a30'; x.lineWidth = 9; x.strokeRect(70, 120, 244, 180); x.lineWidth = 4; for (let i = 1; i < 9; i++) { x.beginPath(); x.moveTo(82, 120 + i * 20); x.lineTo(302, 120 + i * 20); x.stroke(); } x.globalAlpha = .45; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(70, 350 + i * 26); x.lineTo(i % 3 === 2 ? 220 : 314, 350 + i * 26); x.stroke(); } });
    page(1, (x) => { x.strokeStyle = '#6b4a30'; x.globalAlpha = .4; x.lineWidth = 4; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(60, 440 + i * 24); x.lineTo(i === 3 ? 200 : 324, 440 + i * 24); x.stroke(); } });
    { const s = new THREE.Shape(); s.absarc(0, 0, 0.084, 0, Math.PI * 2); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = lerp(0.074, 0.034, i / 15), q = new THREE.Path(); q.absarc(Math.cos(a) * r, Math.sin(a) * r, 0.0056, 0, Math.PI * 2, true); s.holes.push(q); } const e = new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: false, curveSegments: 20 }); this.disc = new THREE.Group(); this.disc.position.set((w - 0.012) / 2, 0.035, 0.0155); this.half[1].add(this.disc); mesh(e, mat('#4a3a32'), this.disc); mesh(cyl(0.009, 0.009, 0.008, 16), gold, this.disc, 0, 0, 0.005, { rot: [Math.PI / 2, 0, 0] }); mesh(new THREE.CircleGeometry(0.08, 40), flat('#ffe9a8'), this.half[1], (w - 0.012) / 2, 0.035, 0.0148, { cast: false, noink: true }); }
    this.light = new THREE.PointLight('#ffd27a', 0, 1.6, 1.6); this.light.position.set(0, 0, 0.16); g.add(this.light);
  }
  set(b, t) { this.g.position.set(b.x, b.y, b.z); this.g.rotation.set(b.rx, b.ry, b.rz, 'YXZ'); this.g.scale.setScalar(b.s ?? 1); this.g.visible = (b.s ?? 1) > 0.02; const a = lerp(Math.PI / 2 - 0.035, 0.16, b.open); this.half[0].rotation.y = a; this.half[1].rotation.y = -a; this.disc.rotation.z = t * 2.6; this.light.intensity = b.glow; }
  /** titik genggam tepi luar bawah, dalam ruang induk */
  grip(s, y = -0.07) { this.g.updateMatrix(); const h = this.half[s > 0 ? 1 : 0]; h.updateMatrix(); return V(s * (this.w + 0.004), y, -0.02).applyMatrix4(h.matrix).applyMatrix4(this.g.matrix); }
}

const rr = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); };
/** TV modern tipis; layar menampilkan antarmuka aplikasi tanpa teks */
export class TVModern {
  constructor(parent, w = 1.12) {
    const g = this.g = new THREE.Group(); parent.add(g); const h = w * 0.58, dk = mat('#22232b'); this.h = h;
    mesh(rbox(w, h, 0.03, 0.016), dk, g, 0, h / 2 + 0.07, 0); mesh(rbox(w * 0.6, h * 0.5, 0.03, 0.02), dk, g, 0, h / 2 + 0.02, -0.025);
    for (const s of [-1, 1]) mesh(rbox(0.035, 0.075, 0.16, 0.01), dk, g, s * w * 0.33, 0.035, 0);
    [this.cv, this.x] = canvas2d(768, 432); this.t = tex(this.cv); mesh(new THREE.PlaneGeometry(w - 0.035, h - 0.035), flat('#ffffff', { map: this.t }), g, 0, h / 2 + 0.07, 0.0165, { cast: false, noink: true });
    this.light = new THREE.PointLight('#8fb7ff', 0.5, 2.6, 1.8); this.light.position.set(0, h / 2, 0.45); this.k = -1;
  }
  draw(t, on = 1, lukis) {
    if (lukis) { const kk = Math.floor(t * 15); if (kk === this.k && this.l === lukis.kunci) return; this.k = kk; this.l = lukis.kunci; lukis(this.x, 768, 432, t, rng(kk * 5 + 1)); this.t.needsUpdate = true; return; }
    const k = Math.floor(t * 15) + on * 1000; if (k === this.k) return; this.k = k; const x = this.x, G = x.createLinearGradient(0, 0, 768, 432); G.addColorStop(0, '#27366e'); G.addColorStop(1, '#5a2f78'); x.fillStyle = G; x.fillRect(0, 0, 768, 432);
    x.fillStyle = 'rgba(255,255,255,.9)'; rr(x, 34, 26, 60, 12, 6); x.globalAlpha = .45; for (let i = 0; i < 3; i++) rr(x, 120 + i * 84, 26, 60, 12, 6); x.globalAlpha = 1;
    const B = x.createLinearGradient(34, 0, 734, 0), s = (t * 60) % 700; B.addColorStop(0, '#ffb23e'); B.addColorStop(.6, '#ff6a4d'); B.addColorStop(1, '#c43d7c'); x.fillStyle = B; rr(x, 34, 58, 700, 170, 18); x.save(); x.beginPath(); x.roundRect(34, 58, 700, 170, 18); x.clip(); x.fillStyle = 'rgba(255,255,255,.28)'; x.beginPath(); x.arc(560, 120, 50, 0, 7); x.fill(); x.fillStyle = 'rgba(90,25,70,.5)'; x.beginPath(); x.moveTo(300 - s * .06, 228); x.lineTo(430 - s * .06, 118); x.lineTo(530 - s * .06, 196); x.lineTo(620 - s * .06, 134); x.lineTo(780, 228); x.fill(); x.restore();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(110, 143, 36, 0, 7); x.fill(); x.fillStyle = '#e4513f'; x.beginPath(); x.moveTo(99, 122); x.lineTo(131, 143); x.lineTo(99, 164); x.fill();
    const col = ['#2ec4b6', '#ffd166', '#ef476f', '#4d9de0', '#8bd450'], sel = Math.floor(t / 1.1) % 5; for (let i = 0; i < 5; i++) { const z = i === sel ? 7 : 0, a = 34 + i * 142; x.fillStyle = i === sel ? '#fff' : 'rgba(0,0,0,0)'; rr(x, a - z - 4, 258 - z - 4, 132 + z * 2 + 8, 96 + z * 2 + 8, 18); x.fillStyle = col[i]; rr(x, a - z, 258 - z, 132 + z * 2, 96 + z * 2, 15); x.fillStyle = 'rgba(255,255,255,.95)'; x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 8; x.beginPath(); const cx = a + 66, cy = 306;
      if (i === 0) { x.moveTo(cx - 14, cy - 20); x.lineTo(cx + 20, cy); x.lineTo(cx - 14, cy + 20); x.fill(); } else if (i === 1) { x.arc(cx - 10, cy + 14, 11, 0, 7); x.fill(); x.fillRect(cx - 4, cy - 24, 6, 38); x.fillRect(cx - 4, cy - 24, 24, 8); } else if (i === 2) { x.arc(cx, cy, 20, 0, 7); x.stroke(); } else if (i === 3) { x.fillRect(cx - 22, cy - 16, 44, 32); } else { for (let q = 0; q < 3; q++) x.fillRect(cx - 24 + q * 18, cy + 16 - q * 14, 12, 6 + q * 14); } }
    x.fillStyle = 'rgba(255,255,255,.35)'; rr(x, 34, 384, 700, 10, 5); x.fillStyle = '#fff'; rr(x, 34, 384, 90 + (t * 14) % 500, 10, 5); this.t.needsUpdate = true;
  }
}

/** TV tabung tua: kotak kayu tebal, kaca cembung, kenop, antena */
export class TVTabung {
  constructor(parent, res = 1) { this.res = res;
    const g = this.g = new THREE.Group(); parent.add(g); const w = 0.62, h = 0.5, d = 0.42, wd = mat('#ffffff', { map: tex(texPlank(9, 24, 42, 40), 1.4, 1.4) }), cr = mat('#e9dcc0'), dk = mat('#2a221f');
    mesh(rbox(w, h, d, 0.05), wd, g, 0, h / 2 + 0.05, 0); mesh(rbox(w * 0.62, h * 0.62, 0.2, 0.05), dk, g, -0.02, h / 2 + 0.05, -d / 2 - 0.04); mesh(rbox(w - 0.05, h - 0.05, 0.02, 0.04), cr, g, 0, h / 2 + 0.05, d / 2 + 0.002);
    mesh(rbox(0.43, 0.37, 0.03, 0.07), dk, g, -0.065, h / 2 + 0.05, d / 2 + 0.008);
    [this.cv, this.x] = canvas2d(200 * res, 170 * res); this.t = tex(this.cv); const s = new THREE.PlaneGeometry(0.385, 0.325, 24, 20), P = s.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i) / 0.1925, y = P.getY(i) / 0.1625, k = 1 - 0.075 * y * y, m = 1 - 0.075 * x * x; P.setXYZ(i, x * 0.1925 * k, y * 0.1625 * m, 0.034 * (1 - (x * x + y * y) / 2)); } s.computeVertexNormals(); mesh(s, flat('#ffffff', { map: this.t }), g, -0.065, h / 2 + 0.05, d / 2 + 0.024, { cast: false, noink: true });
    for (const y of [0.42, 0.325]) { mesh(cyl(0.029, 0.033, 0.03, 20), mat('#3a2e2a'), g, 0.225, y, d / 2 + 0.025, { rot: [Math.PI / 2, 0, 0] }); mesh(box(0.008, 0.04, 0.012), cr, g, 0.225, y, d / 2 + 0.042, { rot: [0, 0, y * 4] }); }
    for (let i = 0; i < 5; i++) mesh(rbox(0.075, 0.009, 0.012, 0.004), dk, g, 0.225, 0.24 - i * 0.022, d / 2 + 0.014);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) mesh(cyl(0.018, 0.012, 0.06, 10), dk, g, a * 0.24, 0.03, b * 0.15);
    mesh(ball(1, 20, 14), dk, g, 0, h + 0.055, -0.02, { scale: [0.055, 0.03, 0.045] }); const mt = mat('#c9ccd2'); for (const s2 of [-1, 1]) { new Tube(g, mt, 6, 8).set((u) => V(s2 * (0.015 + u * 0.2), h + 0.07 + u * 0.36, -0.02), () => 0.0065); mesh(ball(0.014, 12, 10), mt, g, s2 * 0.215, h + 0.43, -0.02); }
    this.light = new THREE.PointLight('#dfe8ff', 0.25, 1.6, 1.8); this.light.position.set(-0.06, h / 2, 0.55); this.k = -1;
  }
  /** lukis(x,w,h,t,r) opsional; tanpa itu tampil pola uji hitam-putih */
  draw(t, lukis) { const k = Math.floor(t * 12); if (lukis) { const kk = Math.floor(t * 15); if (kk === this.k && this.l === lukis.kunci) return; this.k = kk; this.l = lukis.kunci; lukis(this.x, 200 * this.res, 170 * this.res, t, rng(kk * 5 + 1)); this.t.needsUpdate = true; return; } if (k === this.k) return; this.k = k; const x = this.x, r = rng(k * 7 + 3); x.fillStyle = '#7c8086'; x.fillRect(0, 0, 200, 170); x.fillStyle = '#d9dde0'; x.beginPath(); x.arc(100, 85, 62, 0, 7); x.fill(); x.strokeStyle = '#33363c'; x.lineWidth = 5; x.beginPath(); x.arc(100, 85, 62, 0, 7); x.moveTo(100, 23); x.lineTo(100, 147); x.moveTo(38, 85); x.lineTo(162, 85); x.stroke(); for (let i = 0; i < 6; i++) { const v = 40 + i * 38; x.fillStyle = `rgb(${v},${v},${v + 4})`; x.fillRect(55 + i * 15, 72, 15, 26); } for (let i = 0; i < 520; i++) { x.fillStyle = r() > .5 ? 'rgba(255,255,255,.32)' : 'rgba(0,0,0,.3)'; x.fillRect(r() * 200, r() * 170, 2 + r() * 5, 1.6); } x.fillStyle = 'rgba(0,0,0,.16)'; for (let y = 0; y < 170; y += 4) x.fillRect(0, y, 200, 1.6); x.fillStyle = 'rgba(255,255,255,.2)'; x.fillRect(0, (t * 46) % 200 - 20, 200, 16); this.t.needsUpdate = true; }
}
export const table = (parent, w, h, d, col, top = 0.035) => { const g = new THREE.Group(); parent.add(g); const m = mat(col); mesh(rbox(w, top, d, 0.012), m, g, 0, h - top / 2, 0); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) mesh(cyl(0.024, 0.016, h - top, 12), m, g, a * (w / 2 - 0.05), (h - top) / 2, b * (d / 2 - 0.05)); contact(g, 0, 0, w * 1.35, d * 1.6); return g; };
