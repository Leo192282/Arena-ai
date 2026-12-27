// Ponsel sejarah: DynaTAC 8000X (1983), Nokia 1011 dan Orbitel 901 (1992), IBM Simon (1994), iPhone (2007), HTC Dream (2008). Model buatan sendiri, tanpa logo.
import { THREE, mat, flat, mesh, box, rbox, cyl, ball, capsule, Tube, tex, canvas2d } from './engine.js';
import { clamp, lerp, smooth, rng } from './util.js';
import { tulis } from './barang.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), H2 = Math.PI / 2;
const kartu = (x, a, b, w, h, r, c) => { x.fillStyle = c; x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); };
/** profil samping [z,y] ditarik sepanjang x */
const profil = (pts, w, b = 0.007) => { const s = new THREE.Shape(); s.moveTo(...pts[0]); for (const p of pts.slice(1)) p.length === 2 ? s.lineTo(...p) : s.quadraticCurveTo(...p); s.closePath(); const e = new THREE.ExtrudeGeometry(s, { depth: w - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 10 }); e.translate(0, 0, -w / 2 + b); e.rotateY(-H2); return e; };

/** Motorola DynaTAC 8000X: badan abu krem, tombol 3x7, layar LED merah kecil, antena karet gemuk. Pusat di tengah badan, tinggi badan 0.27 */
export class DynaTAC {
  constructor(parent, s = 1) {
    const g = this.g = new THREE.Group(); parent.add(g); g.scale.setScalar(s); const k = mat('#e6ddc8'), t = mat('#c9bfa6'), h = mat('#2b2a30'), p = mat('#fbf6ea'), m = mat('#d9d0ba');
    mesh(profil([[-0.036, -0.135], [0.044, -0.135], [0.05, -0.128], [0.05, -0.085], [0.033, -0.062], [0.033, 0.074], [0.043, 0.09], [0.043, 0.13], [0.036, 0.135], [-0.036, 0.135], [-0.043, 0.128], [-0.043, -0.128]], 0.088, 0.006), k, g);
    mesh(rbox(0.09, 0.012, 0.084, 0.004), t, g, 0, 0.081, -0.002); mesh(rbox(0.09, 0.19, 0.022, 0.008), t, g, 0, -0.024, -0.04);
    mesh(rbox(0.066, 0.036, 0.006, 0.009), h, g, 0, 0.11, 0.0495); for (let i = 0; i < 4; i++) mesh(rbox(0.044, 0.0034, 0.003, 0.001), p, g, 0, 0.099 + i * 0.0074, 0.0535, { cast: false });
    [this.cv, this.x] = canvas2d(256, 64); this.t = tex(this.cv); mesh(rbox(0.07, 0.022, 0.006, 0.005), h, g, 0, 0.0565, 0.04); mesh(new THREE.PlaneGeometry(0.06, 0.015), flat('#fff', { map: this.t }), g, 0, 0.0565, 0.0434, { cast: false, noink: true });
    mesh(rbox(0.074, 0.094, 0.005, 0.006), h, g, 0, -0.006, 0.0395); for (let i = 0; i < 21; i++) mesh(rbox(0.0195, 0.0098, 0.007, 0.0028), i === 18 ? mat('#59b36b') : i === 20 ? mat('#dc5a41') : i > 11 ? m : p, g, (i % 3 - 1) * 0.0232, 0.0335 - Math.floor(i / 3) * 0.0132, 0.0432);
    for (let i = 0; i < 3; i++) mesh(rbox(0.03, 0.0036, 0.003, 0.001), h, g, 0, -0.118 + i * 0.0085, 0.057, { cast: false });
    mesh(cyl(0.0145, 0.016, 0.02, 20), h, g, 0.024, 0.145, -0.016); mesh(cyl(0.0105, 0.0125, 0.15, 18), h, g, 0.024, 0.226, -0.016); mesh(ball(0.0108, 14, 10), h, g, 0.024, 0.301, -0.016); this.ujung = V(0.024, 0.31, -0.016); this.k = '';
  }
  draw(s = '') { if (s === this.k) return; this.k = s; const x = this.x; x.fillStyle = '#25090c'; x.fillRect(0, 0, 256, 64); tulis(x, s, 128, 33, 50, '#ff5a48'); this.t.needsUpdate = true; }
}
/** dudukan pengisi daya untuk ponsel berdiri */
export const dok = (parent, w, d, h = 0.05, c = '#3a3942') => { const g = new THREE.Group(); parent.add(g); mesh(rbox(w + 0.05, h, d + 0.05, 0.014), mat(c), g, 0, h / 2, 0); mesh(rbox(w + 0.03, 0.05, 0.02, 0.008), mat(c), g, 0, h + 0.018, -d / 2 - 0.006); const l = mesh(ball(0.008, 12, 10), flat('#59c96b'), g, w / 2 - 0.004, h * 0.55, d / 2 + 0.026, { cast: false }); g.lampu = l; return g; };

const lcd = (w, h, W = 384) => { const [c, x] = canvas2d(W, Math.round(W * h / w)), t = tex(c); return { c, x, t, g: new THREE.PlaneGeometry(w, h) }; };
/** Nokia 1011: hitam, layar dua baris, antena tarik. Tinggi 0.235 */
export class Nokia1011 {
  constructor(parent, s = 1) {
    const g = this.g = new THREE.Group(); parent.add(g); g.scale.setScalar(s); const k = mat('#3a3b42'), t = mat('#26272d'), p = mat('#e8eaee'), a = mat('#8b8f99');
    mesh(profil([[-0.024, -0.112], [0.02, -0.117], [0.028, -0.108], [0.024, -0.03], [0.023, 0.05], [0.03, 0.1], [0.024, 0.117], [-0.02, 0.117], [-0.027, 0.108], [-0.027, -0.106]], 0.084, 0.007), k, g); mesh(rbox(0.074, 0.15, 0.02, 0.01), t, g, 0, -0.03, -0.028);
    for (let i = 0; i < 3; i++) mesh(rbox(0.026, 0.0034, 0.003, 0.001), t, g, 0, 0.092 + i * 0.0068, 0.0365, { cast: false });
    const L = this.L = lcd(0.056, 0.027); mesh(rbox(0.066, 0.037, 0.005, 0.006), t, g, 0, 0.057, 0.0325, { rot: [-0.06, 0, 0] }); mesh(L.g, flat('#fff', { map: L.t }), g, 0, 0.057, 0.0358, { cast: false, noink: true, rot: [-0.06, 0, 0] });
    for (let i = 0; i < 15; i++) mesh(rbox(0.0195, 0.0125, 0.007, 0.0045), i === 0 ? mat('#5fbf73') : i === 2 ? mat('#e2604a') : i < 3 ? a : p, g, (i % 3 - 1) * 0.0238, 0.022 - Math.floor(i / 3) * 0.0215, 0.0318 + Math.floor(i / 3) * 0.0009);
    mesh(rbox(0.016, 0.003, 0.003, 0.001), t, g, 0, -0.103, 0.0355, { cast: false }); mesh(cyl(0.0085, 0.0095, 0.024, 16), t, g, 0.028, 0.127, -0.008); this.ant = mesh(cyl(0.0036, 0.0036, 0.1, 10), a, g, 0.028, 0.18, -0.008); mesh(ball(0.0065, 12, 10), t, this.ant, 0, 0.052, 0); this.k = '';
  }
  draw(t) { const n = 1 + Math.floor(t * 2.5) % 4, k = '' + n; if (k === this.k) return; this.k = k; const { x, c, t: T } = this.L; x.fillStyle = '#b9d48a'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#2c3a1f'; for (let i = 0; i < 4; i++) { x.globalAlpha = i < n ? 1 : 0.2; x.fillRect(24 + i * 26, 78 - i * 18, 18, 24 + i * 18); } x.globalAlpha = 1; tulis(x, '1992', 262, 64, 84, '#2c3a1f'); for (let i = 0; i < 10; i++) { x.globalAlpha = 0.75; x.fillRect(24 + i * 34, 134, 22, 22); } x.globalAlpha = 1; T.needsUpdate = true; }
}
/** Orbitel 901: telepon GSM "jinjing", kotak besar dengan gagang berkabel; layar menerima SMS pertama */
export class Orbitel901 {
  constructor(parent, s = 1) {
    const g = this.g = new THREE.Group(); parent.add(g); g.scale.setScalar(s); const k = mat('#565b66'), t = mat('#2e3038'), p = mat('#eceef1'), a = mat('#7b818d');
    mesh(profil([[-0.13, 0], [0.13, 0], [0.13, 0.055], [0.03, 0.2], [-0.13, 0.2]], 0.36, 0.012), k, g); mesh(rbox(0.37, 0.022, 0.27, 0.008), t, g, 0, 0.011, 0, { rot: [0, 0, 0] });
    const f = this.f = new THREE.Group(); f.position.set(0.045, 0.1345, 0.0835); f.rotation.x = -0.603; g.add(f); const L = this.L = lcd(0.228, 0.082, 512); mesh(rbox(0.25, 0.1, 0.012, 0.012), t, f, 0, 0.022, 0.002); this.lm = flat('#ffffff', { map: L.t }); mesh(L.g, this.lm, f, 0, 0.022, 0.0088, { cast: false, noink: true });
    for (let i = 0; i < 12; i++) mesh(rbox(0.031, 0.0145, 0.008, 0.005), i === 0 ? mat('#5fbf73') : i === 6 ? mat('#e2604a') : p, f, -0.1 + (i % 6) * 0.04, -0.047 - Math.floor(i / 6) * 0.021, 0.004);
    const q = this.gagang = new THREE.Group(); q.position.set(-0.143, 0.2, 0.0); g.add(q); mesh(rbox(0.05, 0.03, 0.2, 0.012), t, q, 0, 0.018, 0.0); mesh(rbox(0.056, 0.036, 0.06, 0.014), t, q, 0, 0.034, -0.078); mesh(rbox(0.056, 0.036, 0.06, 0.014), t, q, 0, 0.034, 0.078);
    new Tube(g, t, 90, 7).set((u) => { const w = u * Math.PI * 2 * 11, r = 0.013 * Math.sin(Math.min(1, u * 8, (1 - u) * 8) * H2); return V(-0.143 + Math.cos(w) * r - 0.05 * Math.sin(u * Math.PI), lerp(0.215, 0.04, u) + Math.sin(w) * r * 0.5, lerp(0.095, 0.15, Math.sin(u * Math.PI)) + Math.sin(w) * r); }, () => 0.0042);
    mesh(cyl(0.011, 0.013, 0.02, 16), t, g, 0.14, 0.21, -0.09); mesh(cyl(0.005, 0.006, 0.24, 12), a, g, 0.14, 0.34, -0.09); mesh(ball(0.0085, 12, 10), t, g, 0.14, 0.462, -0.09);
    this.lampu = new THREE.PointLight('#c8f08a', 0, 0.9, 1.6); this.lampu.position.set(0.05, 0.24, 0.26); g.add(this.lampu); this.k = '';
  }
  /** n huruf pesan yang sudah tampil; masuk = ikon amplop berkedip */
  draw(t, n, masuk) { const k = `${n}|${masuk ? Math.floor(t * 5) % 2 : -1}`; if (k === this.k) return; this.k = k; const { x, c, t: T } = this.L, on = n > 0 || masuk; x.fillStyle = on ? '#cdeb95' : '#8fa36f'; x.fillRect(0, 0, c.width, c.height); const S = 'MERRY CHRISTMAS'.slice(0, n), d = '#26331a'; if (n > 0) { tulis(x, S.slice(0, 5), c.width / 2, 52, 88, d); tulis(x, S.slice(6), c.width / 2, 134, 88, d); } else if (masuk && Math.floor(t * 5) % 2) { x.strokeStyle = d; x.lineWidth = 9; x.strokeRect(192, 46, 128, 88); x.beginPath(); x.moveTo(192, 46); x.lineTo(256, 98); x.lineTo(320, 46); x.stroke(); } T.needsUpdate = true; this.lampu.intensity = on ? 0.35 : 0; }
}
/** IBM Simon: bata hitam dengan layar sentuh tinggi satu warna. Tinggi 0.26 */
export class Simon {
  constructor(parent, s = 1) {
    const g = this.g = new THREE.Group(); parent.add(g); g.scale.setScalar(s); const k = mat('#34343d'), t = mat('#1f1f26'), a = mat('#6d707b');
    mesh(profil([[-0.024, -0.13], [0.024, -0.13], [0.032, -0.122], [0.027, -0.07], [0.026, 0.07], [0.034, 0.112], [0.024, 0.13], [-0.018, 0.13], [-0.029, 0.118], [-0.029, -0.12]], 0.092, 0.008), k, g); mesh(rbox(0.084, 0.15, 0.022, 0.012), t, g, 0, -0.04, -0.03);
    for (let i = 0; i < 3; i++) mesh(rbox(0.03, 0.0036, 0.003, 0.001), t, g, 0, 0.103 + i * 0.007, 0.0405, { cast: false }); mesh(rbox(0.078, 0.172, 0.005, 0.007), t, g, 0, 0.0, 0.0335);
    const L = this.L = lcd(0.066, 0.158, 300); this.m = flat('#ffffff', { map: L.t }); this.layar = mesh(L.g, this.m, g, 0, 0.0, 0.0368, { cast: false, noink: true }); mesh(rbox(0.02, 0.0036, 0.003, 0.001), a, g, 0, -0.108, 0.0335, { cast: false }); mesh(cyl(0.0095, 0.0115, 0.05, 16), t, g, -0.03, 0.15, -0.006);
    this.lampu = new THREE.PointLight('#cfeeb0', 0, 1.0, 1.6); this.lampu.position.set(0, 0, 0.2); g.add(this.lampu); this.k = '';
  }
  /** mode 0 menu, 1 kalender, 2 buku alamat, 3 catatan, 4 surel, 5 faks; daya 0..1 */
  draw(t, mode, daya, tekan = -1) {
    const ked = daya < 0.12 && Math.floor(t * 5) % 2, k = `${mode}|${Math.ceil(daya * 8)}|${ked}|${tekan}`; if (k === this.k) return; this.k = k; const { x, c, t: T } = this.L, W = 300, H = c.height, d = '#22301c', b = '#c4dba0'; this.lampu.intensity = daya > 0 ? 0.3 : 0;
    x.fillStyle = daya > 0 ? b : '#3a4236'; x.fillRect(0, 0, W, H); if (daya <= 0) { T.needsUpdate = true; return; } x.strokeStyle = x.fillStyle = d; x.lineWidth = 7; x.strokeRect(222, 18, 50, 26); x.fillRect(272, 25, 7, 12); if (!ked) x.fillRect(228, 24, 38 * daya, 14); x.fillRect(16, 56, W - 32, 5); for (let i = 0; i < 4; i++) x.fillRect(20 + i * 16, 42 - i * 7, 10, 7 + i * 7);
    const ik = (n, cx, cy, s) => { x.save(); x.translate(cx, cy); x.scale(s, s); x.lineWidth = 7; x.lineJoin = 'round'; x.beginPath(); if (n === 1) { x.strokeRect(-36, -28, 72, 62); x.fillRect(-36, -28, 72, 18); for (let i = 0; i < 9; i++) x.fillRect(-26 + (i % 3) * 20, -2 + Math.floor(i / 3) * 12, 11, 7); } else if (n === 2) { x.strokeRect(-30, -36, 60, 72); x.arc(0, -8, 11, 0, 7); x.fill(); x.beginPath(); x.arc(0, 24, 19, Math.PI, 0); x.fill(); } else if (n === 3) { x.strokeRect(-30, -36, 60, 72); for (let i = 0; i < 4; i++) x.fillRect(-19, -22 + i * 14, 38 - (i === 3 ? 14 : 0), 6); } else if (n === 4) { x.strokeRect(-38, -26, 76, 54); x.moveTo(-38, -26); x.lineTo(0, 8); x.lineTo(38, -26); x.stroke(); } else if (n === 5) { x.strokeRect(-36, -6, 72, 36); x.fillRect(-24, -36, 48, 30); x.fillStyle = b; for (let i = 0; i < 3; i++) x.fillRect(-16, -30 + i * 9, 32, 4); x.fillStyle = d; x.fillRect(-26, 8, 52, 8); } else { x.arc(-14, -14, 14, 0, 7); x.arc(16, 16, 14, 0, 7); x.fill(); } x.restore(); };
    if (mode === 0) for (let i = 0; i < 6; i++) { const cx = 82 + (i % 2) * 136, cy = 160 + Math.floor(i / 2) * 176; if (tekan === i + 1) { x.fillStyle = 'rgba(34,48,28,.28)'; x.fillRect(cx - 58, cy - 68, 116, 136); x.fillStyle = d; } x.lineWidth = 5; x.strokeRect(cx - 58, cy - 68, 116, 136); ik(i + 1, cx, cy, 1.05); }
    else { ik(mode, 150, 156, 1.7); for (let i = 0; i < 8; i++) { x.globalAlpha = 0.8; if (mode === 1) for (let j = 0; j < 5; j++) { if (i < 5) { x.strokeRect(28 + j * 50, 300 + i * 66, 40, 50); if ((i * 5 + j) % 6 === 2) x.fillRect(34 + j * 50, 308 + i * 66, 28, 34); } } else { if (mode === 2) { x.beginPath(); x.arc(44, 316 + i * 48, 13, 0, 7); x.fill(); } x.fillRect(mode === 2 ? 74 : 28, 308 + i * 48, (mode === 2 ? 180 : 240) - (i * 37 % 70), 15); } x.globalAlpha = 1; } }
    T.needsUpdate = true;
  }
}
/** iPhone 2007: kaca hitam, bingkai krom, satu tombol. Tinggi 1.15 satuan sebelum skala 1 (dipakai besar di panggung) */
export const IKON = ['#59c96b', '#3f8fe0', '#f2b83a', '#f4f6fa', '#4a4d57', '#6fc0e8', '#e85a4a', '#f59a3c', '#8a6fe0', '#2fb5a8', '#d9d2c0', '#ef6f9c', '#5fa84a', '#e8e2d2', '#3b6fd0', '#f2c94c'];
export const gambarIkon = (x, i, a, b, s) => { kartu(x, a, b, s, s, s * 0.22, IKON[i % 16]); const G = x.createLinearGradient(0, b, 0, b + s); G.addColorStop(0, 'rgba(255,255,255,.42)'); G.addColorStop(0.5, 'rgba(255,255,255,.08)'); G.addColorStop(0.51, 'rgba(255,255,255,0)'); kartu(x, a, b, s, s, s * 0.22, G); x.save(); x.translate(a + s / 2, b + s / 2); x.scale(s / 100, s / 100); x.fillStyle = x.strokeStyle = [3, 10, 13].includes(i % 16) ? '#4a5a78' : '#ffffff'; x.lineWidth = 11; x.lineCap = x.lineJoin = 'round'; x.beginPath(); const k = i % 8; if (k === 0) { x.arc(0, 0, 25, 0.5, 5.2); x.stroke(); } else if (k === 1) { x.roundRect(-28, -22, 56, 40, 14); x.fill(); x.beginPath(); x.moveTo(-14, 14); x.lineTo(-20, 32); x.lineTo(4, 16); x.fill(); } else if (k === 2) { x.arc(0, 0, 17, 0, 7); x.fill(); for (let j = 0; j < 8; j++) { const q = j * 0.785; x.moveTo(Math.cos(q) * 25, Math.sin(q) * 25); x.lineTo(Math.cos(q) * 32, Math.sin(q) * 32); } x.stroke(); } else if (k === 3) { x.strokeRect(-24, -22, 48, 46); x.moveTo(-24, -6); x.lineTo(24, -6); x.stroke(); } else if (k === 4) { x.roundRect(-30, -18, 60, 42, 8); x.fill(); x.fillStyle = IKON[i % 16]; x.beginPath(); x.arc(0, 3, 12, 0, 7); x.fill(); } else if (k === 5) { x.moveTo(-30, 22); x.lineTo(-8, -14); x.lineTo(8, 8); x.lineTo(16, -4); x.lineTo(32, 22); x.fill(); } else if (k === 6) { x.arc(-10, 18, 11, 0, 7); x.fill(); x.beginPath(); x.moveTo(0, 18); x.lineTo(0, -26); x.lineTo(20, -18); x.stroke(); } else { x.moveTo(-14, -24); x.lineTo(26, 0); x.lineTo(-14, 24); x.fill(); } x.restore(); };
export class IPhone {
  constructor(parent, s = 1) {
    const g = this.g = new THREE.Group(); parent.add(g); g.scale.setScalar(s); const w = 0.61, h = 1.15, d = 0.1; mesh(rbox(w, h, d, 0.1, 0.03), mat('#c9ced6'), g, 0, 0, -0.012); mesh(rbox(w - 0.004, h - 0.004, 0.03, 0.098, 0.012), mat('#eef1f5'), g, 0, 0, d / 2 - 0.018); mesh(rbox(w - 0.032, h - 0.032, 0.014, 0.085, 0.004), mat('#15151b'), g, 0, 0, d / 2 - 0.001);
    [this.cv, this.x] = canvas2d(480, 720); this.t = tex(this.cv); this.layar = mesh(new THREE.PlaneGeometry(0.515, 0.772), flat('#ffffff', { map: this.t }), g, 0, 0.012, d / 2 + 0.0068, { cast: false, noink: true }); mesh(rbox(0.12, 0.016, 0.006, 0.007), mat('#5a5d66'), g, 0, 0.478, d / 2 + 0.006, { cast: false });
    this.home = mesh(cyl(0.047, 0.047, 0.008, 36), mat('#202028', { emissive: '#ffffff', emissiveIntensity: 0 }), g, 0, -0.465, d / 2 + 0.005, { rot: [H2, 0, 0], cast: false }); mesh(new THREE.TorusGeometry(0.047, 0.004, 8, 36), mat('#565962'), g, 0, -0.465, d / 2 + 0.009, { cast: false }); mesh(rbox(0.026, 0.026, 0.003, 0.007), mat('#a9adb6'), g, 0, -0.465, d / 2 + 0.01, { cast: false });
    this.lampu = new THREE.PointLight('#bcd8ff', 0, 2.6, 1.4); this.lampu.position.set(0, 0.1, 0.7); g.add(this.lampu); this.k = '';
  }
  /** on 0..1 nyala; isi 0..1 ikon muncul; foto 0..1 mode foto; zoom skala cubit; toko 0..1 kisi aplikasi penuh */
  draw(t, { on = 0, isi = 0, foto = 0, zoom = 1, toko = 0 }) {
    const k = [on, isi, foto, zoom, toko].map((v) => v.toFixed(2)).join() + (isi > 0 && isi < 1 ? t : ''); this.lampu.intensity = 0.9 * on; if (k === this.k) return; this.k = k; const x = this.x; x.fillStyle = '#07080c'; x.fillRect(0, 0, 480, 720); if (on > 0) { x.globalAlpha = on; const G = x.createLinearGradient(0, 0, 0, 720); G.addColorStop(0, '#14202f'); G.addColorStop(1, '#2d5d86'); x.fillStyle = G; x.fillRect(0, 0, 480, 720); x.fillStyle = 'rgba(0,0,0,.4)'; x.fillRect(0, 0, 480, 34); for (let i = 0; i < 4; i++) { x.fillStyle = '#fff'; x.fillRect(16 + i * 13, 24 - i * 5, 9, 5 + i * 5); } kartu(x, 424, 9, 40, 17, 4, '#8fe08a');
      const N = Math.round(lerp(12, 20, toko)); for (let i = 0; i < N; i++) { const u = clamp(isi * 1.9 - i * 0.045), s = 84 * (u < 1 ? 1.12 * u : 1); if (u > 0) gambarIkon(x, i, 26 + (i % 4) * 114 + 42 - s / 2, 56 + Math.floor(i / 4) * 112 + 42 - s / 2, s); } x.fillStyle = 'rgba(255,255,255,.2)'; x.fillRect(0, 616, 480, 104); for (let i = 0; i < 4; i++) { const u = clamp(isi * 1.9 - 0.4 - i * 0.05); if (u > 0) gambarIkon(x, [0, 5, 2, 6][i], 26 + i * 114, 628, 84 * u); }
      if (foto > 0) { x.globalAlpha = on * foto; x.save(); x.fillStyle = '#0a0c10'; x.fillRect(0, 34, 480, 686); x.translate(240, 370); x.scale(zoom, zoom); const w = 400, h = 300; x.fillStyle = '#8fd0ee'; x.fillRect(-w / 2, -h / 2, w, h); x.fillStyle = '#fff2b8'; x.beginPath(); x.arc(110, -80, 34, 0, 7); x.fill(); for (const [a, b, c] of [['#5f8fb0', -90, 150], ['#7fae6a', 70, 130], ['#4f8a55', -10, 90]]) { x.fillStyle = a; x.beginPath(); x.moveTo(b - 190, h / 2); x.lineTo(b, h / 2 - c - 30); x.lineTo(b + 190, h / 2); x.fill(); } x.restore(); x.fillStyle = '#0a0c10'; x.fillRect(0, 34, 480, 60); } x.globalAlpha = 1; }
    this.t.needsUpdate = true;
  }
}
/** HTC Dream: layar geser, papan ketik, dagu dengan bola gulir. Posisi lanskap, lebar 0.24 */
export class HTCDream {
  constructor(parent, s = 1) {
    const g = this.g = new THREE.Group(); parent.add(g); g.scale.setScalar(s); const b = mat('#efede6'), t = mat('#2a2b32'), a = mat('#b9bcc4'); mesh(rbox(0.25, 0.115, 0.018, 0.016), b, g, 0, 0, 0); mesh(rbox(0.205, 0.075, 0.004, 0.006), t, g, -0.012, -0.012, 0.0095); for (let r = 0; r < 5; r++) for (let c = 0; c < 10; c++) if (r < 4 || (c > 1 && c < 8)) mesh(rbox(r === 4 ? 0.017 : 0.0155, 0.0105, 0.004, 0.0025), (r * 3 + c) % 11 === 0 ? a : b, g, -0.1 + c * 0.0195, 0.0165 - r * 0.0143, 0.0125, { cast: false });
    const q = this.atas = new THREE.Group(); g.add(q); mesh(rbox(0.245, 0.115, 0.016, 0.016), b, q, 0, 0, 0.022); mesh(rbox(0.19, 0.105, 0.006, 0.01), t, q, -0.022, 0, 0.0295); mesh(rbox(0.044, 0.108, 0.013, 0.014), b, q, 0.103, 0, 0.034, { rot: [0, -0.28, 0] }); mesh(ball(0.0085, 16, 12), a, q, 0.1, 0, 0.042); for (const [y, c] of [[0.036, '#59b36b'], [0.018, '#c9ccd2'], [-0.018, '#c9ccd2'], [-0.036, '#dc5a41']]) mesh(rbox(0.014, 0.0105, 0.005, 0.003), mat(c), q, 0.102, y, 0.041);
    const L = this.L = lcd(0.165, 0.093, 480); this.layar = mesh(L.g, flat('#fff', { map: L.t }), q, -0.022, 0, 0.0329, { cast: false, noink: true }); this.lampu = new THREE.PointLight('#c9f0b0', 0, 0.9, 1.6); this.lampu.position.set(0, 0.08, 0.25); g.add(this.lampu); this.k = -1;
  }
  /** geser 0..1 layar naik memperlihatkan papan ketik */
  draw(t, on, geser) { this.atas.position.y = 0.088 * geser; this.lampu.intensity = 0.4 * on; const k = on.toFixed(1); if (k === this.k) return; this.k = k; const { x, c, t: T } = this.L; x.fillStyle = '#0b0d10'; x.fillRect(0, 0, 480, c.height); if (on > 0) { x.globalAlpha = on; const G = x.createLinearGradient(0, 0, 480, 270); G.addColorStop(0, '#2f7f5f'); G.addColorStop(1, '#a4d65a'); x.fillStyle = G; x.fillRect(0, 0, 480, 270); kartu(x, 120, 34, 240, 54, 16, 'rgba(255,255,255,.92)'); x.strokeStyle = '#4a7a55'; x.lineWidth = 8; x.beginPath(); x.arc(326, 58, 11, 0, 7); x.moveTo(334, 67); x.lineTo(344, 77); x.stroke(); for (let i = 0; i < 5; i++) gambarIkon(x, [0, 2, 5, 6, 8][i], 26 + i * 90, 138, 68); x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(0, 232, 480, 38); x.globalAlpha = 1; } T.needsUpdate = true; }
}
export const stylus = (parent) => { const g = new THREE.Group(); parent.add(g); mesh(cyl(0.008, 0.008, 0.17, 14), mat('#4a4d57'), g, 0, 0, 0); mesh(cyl(0.008, 0.001, 0.03, 14), mat('#e8eaee'), g, 0, -0.1, 0); mesh(cyl(0.0095, 0.0095, 0.02, 14), mat('#d9573f'), g, 0, 0.09, 0); return g; };
