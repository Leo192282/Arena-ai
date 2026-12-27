// Partikel tipis dan deterministik (fungsi waktu murni): debu cahaya, kilau, uap jalan, konfeti, kertas. Semua punya posisi 3D asli.
import { THREE, mat, flat, canvas2d, tex, PH } from './engine.js';
import { clamp, lerp, smooth, rng } from './util.js';
const titikT = (() => { const [c, g] = canvas2d(64, 64), G = g.createRadialGradient(32, 32, 1, 32, 32, 31); G.addColorStop(0, 'rgba(255,255,255,1)'); G.addColorStop(0.35, 'rgba(255,255,255,.75)'); G.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = G; g.fillRect(0, 0, 64, 64); return tex(c); })();
const bintangT = (() => { const [c, g] = canvas2d(96, 96); g.translate(48, 48); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832, r = i % 2 ? 9 : 45; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } g.fill(); return tex(c); })();
const uapT = (() => { const [c, g] = canvas2d(128, 128); const r = rng(3); for (let i = 0; i < 9; i++) { const x = 64 + (r() - .5) * 46, y = 64 + (r() - .5) * 46, q = 20 + r() * 20, G = g.createRadialGradient(x, y, 1, x, y, q); G.addColorStop(0, 'rgba(255,255,255,.34)'); G.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = G; g.fillRect(0, 0, 128, 128); } return tex(c); })();
/** awan titik dengan ukuran dunia dan bening per titik */
class Awan {
  constructor(parent, n, warna, peta, tambah) {
    this.n = n; const g = this.g = new THREE.BufferGeometry(); this.P = new Float32Array(n * 3); this.A = new Float32Array(n * 2); g.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); g.setAttribute('sa', new THREE.BufferAttribute(this.A, 2));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: tambah ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { map: { value: peta }, col: { value: new THREE.Color(warna) }, ph: { value: PH } }, vertexShader: `attribute vec2 sa; uniform float ph; varying float vA; void main(){ vA=sa.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_PointSize=min(220., sa.x*projectionMatrix[1][1]*ph*.5/gl_Position.w); }`, fragmentShader: `uniform sampler2D map; uniform vec3 col; varying float vA; void main(){ if(vA<.004) discard; vec4 c=texture2D(map,gl_PointCoord); gl_FragColor=vec4(col, c.a*vA); }` });
    const p = this.p = new THREE.Points(g, m); p.frustumCulled = false; p.layers.set(1); p.renderOrder = 5; parent.add(p);
  }
  set(i, x, y, z, s, a) { this.P[i * 3] = x; this.P[i * 3 + 1] = y; this.P[i * 3 + 2] = z; this.A[i * 2] = s; this.A[i * 2 + 1] = a; }
  kirim() { this.g.attributes.position.needsUpdate = this.g.attributes.sa.needsUpdate = true; }
}
/** debu melayang di dalam kotak [x0,x1,y0,y1,z0,z1] */
export class Debu {
  constructor(parent, kotak, n = 34, warna = '#fff0c4', kuat = 0.55, seed = 1, u = 1) { this.a = new Awan(parent, n, warna, titikT, true); const r = rng(seed * 97 + 5); this.d = Array.from({ length: n }, () => [r(), r(), r(), r(), r(), 0.5 + r()]); this.k = kotak; this.kuat = kuat; this.u = u; }
  draw(t) { const [x0, x1, y0, y1, z0, z1] = this.k; this.d.forEach(([a, b, c, f, s, v], i) => { const y = ((b + t * 0.012 * v) % 1), tepi = Math.min(1, y * 6, (1 - y) * 6); this.a.set(i, lerp(x0, x1, a) + 0.09 * Math.sin(t * 0.5 * v + f * 6.3), lerp(y0, y1, y), lerp(z0, z1, c) + 0.07 * Math.cos(t * 0.4 * v + s * 6.3), (0.011 + 0.014 * s) * this.u, this.kuat * tepi * (0.45 + 0.55 * Math.sin(t * (0.7 + f) + s * 6.3) ** 2)); }); this.a.kirim(); }
}
/** semburan kilau bintang: L = [{ t, p:[x,y,z], r, d, n }] */
export class Kilau {
  constructor(parent, n = 60, warna = '#ffe28a', seed = 2) { this.a = new Awan(parent, n, warna, bintangT, true); const r = rng(seed * 131 + 9); this.d = Array.from({ length: n }, () => { const a = r() * 6.283, b = Math.acos(1 - 1.7 * r()); return [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a), 0.45 + 0.55 * r(), r()]; }); this.n = n; }
  draw(t, L) { let i = 0; for (const { t: t0, p, r = 0.4, d = 0.9, n = 14, s = 0.05, g = 0.12 } of L) { const u0 = t - t0; if (u0 < 0 || u0 > d * 1.25) continue; for (let k = 0; k < n && i < this.n; k++, i++) { const [x, y, z, v, f] = this.d[(k * 7 + Math.round(t0 * 10)) % this.n], u = u0 / (d * (0.7 + 0.5 * f)); if (u > 1) { this.a.set(i, 0, 0, 0, 0, 0); continue; } const q = r * v * (1 - (1 - u) ** 3); this.a.set(i, p[0] + x * q, p[1] + y * q - g * u * u, p[2] + z * q * 0.7, s * (0.5 + 0.7 * f) * (1 - 0.6 * u), Math.sin(Math.min(1, u * 5) * 1.57) * (1 - u) * (0.75 + 0.25 * Math.sin(t * 30 + k))); } } for (; i < this.n; i++) this.a.set(i, 0, 0, 0, 0, 0); this.a.kirim(); }
}
/** titik bercahaya yang berjalan di sepanjang kurva: L = [{ c:(u)=>Vector3, u, a, s }] */
export class Alir { constructor(parent, n, warna) { this.a = new Awan(parent, n, warna, titikT, true); this.n = n; } draw(L) { for (let i = 0; i < this.n; i++) { const q = L[i]; if (!q || q.a <= 0) { this.a.set(i, 0, 0, 0, 0, 0); continue; } this.a.set(i, q.p.x, q.p.y, q.p.z, q.s ?? 0.05, q.a); } this.a.kirim(); } }
/** uap jalanan yang naik pelan */
export class Uap { constructor(parent, p, n = 14, kuat = 0.5, tinggi = 2.2, seed = 4) { this.a = new Awan(parent, n, '#f4f7f8', uapT, false); const r = rng(seed); this.d = Array.from({ length: n }, (_, i) => [i / n, r(), r()]); this.p = p; this.k = kuat; this.h = tinggi; } draw(t) { this.d.forEach(([o, a, b], i) => { const u = (o + t * 0.16) % 1; this.a.set(i, this.p[0] + (a - 0.5) * 0.3 + u * u * 0.7 + 0.12 * Math.sin(t + a * 9), this.p[1] + u * this.h, this.p[2] + (b - 0.5) * 0.3, 0.35 + 1.1 * u, this.k * Math.min(1, u * 6) * (1 - u) ** 1.4); }); this.a.kirim(); } }
/** kepingan tipis 3D (konfeti, salju kertas): jatuh dari ketinggian y0 ke y1, mulai t0 */
export class Konfeti {
  constructor(parent, n, warna, w = 0.03, h = 0.018, seed = 6) { const g = new THREE.PlaneGeometry(w, h); this.m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: 0.12 }), n); this.m.layers.set(1); this.m.frustumCulled = false; parent.add(this.m); const r = rng(seed * 53); this.d = Array.from({ length: n }, () => [r(), r(), r(), r(), r()]); const c = new THREE.Color(); this.d.forEach((_, i) => this.m.setColorAt(i, c.set(warna[i % warna.length]))); this.o = new THREE.Object3D(); }
  draw(t, t0, [x0, x1, y0, y1, z0, z1], v = 0.55, ulang = 0) { this.d.forEach(([a, b, c, f, s], i) => { const u0 = (t - t0) - b * 0.9; let y = y0 - u0 * v * (0.7 + 0.6 * f) + c * 0.3; const o = this.o; if (ulang && u0 > 0) y = y1 + ((y - y1) % (y0 - y1) + (y0 - y1)) % (y0 - y1); o.visible = u0 > 0 && y > y1; o.position.set(lerp(x0, x1, a) + 0.08 * Math.sin(t * (1.5 + s * 2) + f * 6), y, lerp(z0, z1, c) + 0.05 * Math.cos(t * 2 + s * 6)); o.rotation.set(t * (2 + 3 * f) + a * 6, t * (1 + 2 * s) + b * 6, a * 6); o.scale.setScalar(o.visible ? Math.min(1, u0 * 6) : 0.0001); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); }); this.m.instanceMatrix.needsUpdate = true; }
}
