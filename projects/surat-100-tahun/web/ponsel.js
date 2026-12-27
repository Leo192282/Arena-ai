// Semua ponsel dan benda genggam: model 3D sendiri, tanpa logo merek.
import { THREE, mat, flat, mesh, box, rbox, cyl, ball, capsule, tex, canvas2d } from './engine.js';
import { rng } from './util.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const kartu = (x, a, b, w, h, r, c) => { x.fillStyle = c; x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); };

/** HP modern: kaca tipis, sudut bulat, tiga lensa di belakang. Layar menghadap +Z, tinggi 0.215 (skala tokoh). */
export class HPModern {
  constructor(parent, s = 1) {
    const g = this.g = new THREE.Group(); parent.add(g); g.scale.setScalar(s); const w = 0.104, h = 0.215, d = 0.0135;
    mesh(rbox(w, h, d, 0.016, 0.003), mat('#3b4a6b'), g); mesh(rbox(w - 0.004, h - 0.004, 0.003, 0.015, 0.001), mat('#15161c'), g, 0, 0, d / 2 - 0.0005);
    [this.cv, this.x] = canvas2d(312, 660); this.t = tex(this.cv); const s0 = new THREE.PlaneGeometry(w - 0.011, h - 0.011); mesh(s0, flat('#ffffff', { map: this.t }), g, 0, 0, d / 2 + 0.0014, { cast: false, noink: true });
    mesh(rbox(0.042, 0.046, 0.006, 0.012), mat('#4e6089'), g, 0.024, 0.074, -d / 2 - 0.002); for (const [a, b] of [[0.014, 0.084], [0.034, 0.084], [0.014, 0.064]]) mesh(cyl(0.0078, 0.0078, 0.007, 18), mat('#14151b'), g, a, b, -d / 2 - 0.005, { rot: [Math.PI / 2, 0, 0] });
    mesh(box(0.003, 0.03, 0.006), mat('#2c3852'), g, w / 2 + 0.0005, 0.03, 0); this.light = new THREE.PointLight('#a9c8ff', 0, 0.9, 1.6); this.light.position.set(0, 0, 0.16); g.add(this.light); this.k = -1;
  }
  draw(t, on = 1, notif = []) {
    const k = Math.floor(t * 15) + on * 9999; if (k === this.k) return; this.k = k; const x = this.x, G = x.createLinearGradient(0, 0, 200, 660); G.addColorStop(0, '#4b8df0'); G.addColorStop(0.55, '#7b5be0'); G.addColorStop(1, '#f27f8f'); x.fillStyle = G; x.fillRect(0, 0, 312, 660);
    x.fillStyle = 'rgba(255,255,255,.16)'; x.beginPath(); x.arc(250, 150 + 10 * Math.sin(t), 120, 0, 7); x.fill(); x.beginPath(); x.arc(40, 420, 150, 0, 7); x.fill();
    kartu(x, 116, 16, 80, 20, 10, '#0c0d12'); const C = ['#2ec4b6', '#ffd166', '#ef476f', '#4d9de0', '#8bd450', '#ff9f43', '#f4f6fb', '#b57bff', '#36c5f0', '#ff6b6b', '#ffe08a', '#54d18c'];
    for (let i = 0; i < 12; i++) { const a = 30 + (i % 3) * 90, b = 214 + Math.floor(i / 3) * 90, z = 4 * Math.max(0, Math.sin(t * 3 - i * 0.7)); kartu(x, a - z / 2, b - z / 2, 70 + z, 70 + z, 20, C[i]); x.fillStyle = x.strokeStyle = i === 6 ? '#4b6bd0' : 'rgba(255,255,255,.95)'; x.lineWidth = 7; x.beginPath(); const p = a + 35, q = b + 35;
      if (i % 4 === 0) { x.arc(p, q, 17, 0, 7); x.stroke(); } else if (i % 4 === 1) { x.moveTo(p - 11, q - 17); x.lineTo(p + 17, q); x.lineTo(p - 11, q + 17); x.fill(); } else if (i % 4 === 2) { x.roundRect(p - 19, q - 14, 38, 26, 8); x.fill(); } else { x.moveTo(p, q - 19); x.lineTo(p + 18, q + 14); x.lineTo(p - 18, q + 14); x.fill(); } }
    kartu(x, 20, 582, 272, 62, 24, 'rgba(255,255,255,.3)'); for (let i = 0; i < 4; i++) kartu(x, 34 + i * 64, 590, 46, 46, 14, C[(i * 5 + 3) % 12]);
    notif.forEach((n, i) => { const u = Math.min(1, Math.max(0, (t - n) / 0.25)); if (u <= 0) return; const y = 50 + i * 74 - 30 * (1 - u); x.globalAlpha = u; kartu(x, 20, y, 272, 62, 20, 'rgba(255,255,255,.95)'); x.fillStyle = ['#ef476f', '#2ec4b6'][i % 2]; x.beginPath(); x.arc(54, y + 31, 19, 0, 7); x.fill(); kartu(x, 86, y + 15, 150, 11, 5, '#9aa3bd'); kartu(x, 86, y + 36, 110, 11, 5, '#c7cde0'); x.globalAlpha = 1; });
    this.t.needsUpdate = true;
  }
}

/** Batu bata merah asli: tiga lubang, sisi kasar */
export class Bata {
  constructor(parent) {
    const g = this.g = new THREE.Group(); parent.add(g); const [c, x] = canvas2d(256, 256), r = rng(8); x.fillStyle = '#c0573a'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 260; i++) { x.fillStyle = ['rgba(90,30,18,.28)', 'rgba(240,150,110,.3)', 'rgba(255,210,180,.22)'][i % 3]; x.beginPath(); x.ellipse(r() * 256, r() * 256, 1 + r() * 5, 1 + r() * 3, r() * 3, 0, 7); x.fill(); }
    const m = mat('#ffffff', { map: tex(c, 5, 5) }), dk = mat('#6b2a1c'); mesh(rbox(0.112, 0.25, 0.082, 0.008, 0.005), m, g); for (const y of [-0.076, 0, 0.076]) mesh(cyl(0.021, 0.021, 0.004, 24), dk, g, 0, y, 0.041, { rot: [Math.PI / 2, 0, 0] });
  }
}

/** Prototipe telepon genggam 1973: badan krem tebal, papan tombol, antena karet */
export class Prototipe {
  constructor(parent, s = 1) {
    const g = this.g = new THREE.Group(); parent.add(g); g.scale.setScalar(s); const krem = mat('#e9dcbf'), tua = mat('#cdbb95'), hitam = mat('#26242a'), abu = mat('#f7f2e4');
    mesh(rbox(0.105, 0.25, 0.082, 0.016), krem, g); mesh(rbox(0.105, 0.085, 0.112, 0.016), krem, g, 0, -0.0825, 0.012); mesh(rbox(0.109, 0.014, 0.086, 0.006), tua, g, 0, 0.066, 0);
    mesh(rbox(0.08, 0.038, 0.006, 0.01), hitam, g, 0, 0.096, 0.0415); for (let i = 0; i < 4; i++) mesh(rbox(0.05, 0.0035, 0.003, 0.001), abu, g, 0, 0.084 + i * 0.008, 0.0452, { cast: false });
    mesh(rbox(0.086, 0.09, 0.006, 0.008), hitam, g, 0, 0.012, 0.0415); for (let i = 0; i < 12; i++) mesh(rbox(0.02, 0.0155, 0.008, 0.004), i > 9 ? mat('#e2783c') : abu, g, (i % 3 - 1) * 0.0265, 0.042 - Math.floor(i / 3) * 0.0205, 0.0465);
    for (let i = 0; i < 3; i++) mesh(rbox(0.036, 0.004, 0.003, 0.001), hitam, g, 0, -0.09 + i * 0.01, 0.0685, { cast: false });
    mesh(cyl(0.0125, 0.0125, 0.02, 18), hitam, g, 0.03, 0.134, -0.012); mesh(cyl(0.0075, 0.0095, 0.15, 14), hitam, g, 0.03, 0.215, -0.012); mesh(ball(0.0085, 12, 10), hitam, g, 0.03, 0.29, -0.012);
  }
}

/** pasang benda di tangan. Kanan: tangan di sisi benda (benda tegak, muka ke arah jari). Kiri: telapak di belakang HP. */
export const diKanan = (hand, o, lebar = 0.056) => { hand.g.add(o); o.matrixAutoUpdate = true; const q = new THREE.Matrix4().makeBasis(V(0, 0, 1), V(1, 0, 0), V(0, 1, 0)); o.quaternion.setFromRotationMatrix(q); o.position.set(0, 0.034, lebar + 0.02); };
export const diKiri = (hand, o, putar = -0.22) => { hand.g.add(o); o.rotation.set(0, Math.PI, 0); o.rotateZ(putar); o.position.set(0.004, 0.07, -0.031); };
