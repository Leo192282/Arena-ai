// Kerangka stickman 3D + LEO (satu-satunya definisi Leo; semua adegan memakai kelas ini).
import { THREE, mat, flat, mesh, box, rbox, cyl, ball, capsule, Tube, contact } from './engine.js';
import { clamp, lerp, beku } from './util.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export const HIP = 0.68, R = 0.27;                       // tinggi pinggul, jari-jari kepala
const ARM = [0.245, 0.24], LEG = [0.3, 0.3]; export const INK = '#17161b';

const ik = (S, T, a, b, pole) => { const d = T.clone().sub(S), L = clamp(d.length(), 0.06, (a + b) * 0.998); d.normalize(); T.copy(S).addScaledVector(d, L); const k = (a * a - b * b + L * L) / (2 * L), h = Math.sqrt(Math.max(0, a * a - k * k)); const p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(); return S.clone().addScaledVector(d, k).addScaledVector(p, h); };
const bend = (S, E, W) => { const C = E.clone().multiplyScalar(2).sub(S.clone().add(W).multiplyScalar(0.5)).lerp(E, 0.35); return (t) => { const u = 1 - t; return V(u * u * S.x + 2 * u * t * C.x + t * t * W.x, u * u * S.y + 2 * u * t * C.y + t * t * W.y, u * u * S.z + 2 * u * t * C.z + t * t * W.z); }; };

const PROF = [[-0.065, 0.128], [-0.05, 0.142], [0.0, 0.146], [0.03, 0.15], [0.12, 0.154], [0.22, 0.156], [0.29, 0.147], [0.335, 0.122], [0.37, 0.085], [0.395, 0.05]]; export const FLATZ = 0.76;
export const profR = (y) => { for (let i = 1; i < PROF.length; i++) if (y <= PROF[i][0]) { const [a, b] = [PROF[i - 1], PROF[i]]; return lerp(a[1], b[1], clamp((y - a[0]) / (b[0] - a[0]))); } return 0.05; };
export const smoothProf = (off = 0, y0 = -0.065, y1 = 0.395, n = 28) => { const c = new THREE.SplineCurve(PROF.map(([y, r]) => new THREE.Vector2(r, y))), p = []; for (let i = 0; i <= n; i++) { const q = c.getPoint(i / n); if (q.y >= y0 && q.y <= y1) p.push(new THREE.Vector2(q.x + off, q.y)); } return p; };

export class Hand {
  constructor(parent, m, side) { // side: +1 = tangan kiri Leo (+X), -1 = kanan
    this.g = new THREE.Group(); parent.add(this.g); this.side = side; const k = this.k = side > 0 ? -1 : 1;
    mesh(ball(1, 16, 12), m, this.g, 0, 0.022, 0, { scale: [0.033, 0.038, 0.022] });
    const finger = (x, y, r, l, rz) => { const p = new THREE.Group(); p.position.set(x, y, 0); p.rotation.z = rz; this.g.add(p); mesh(capsule(r, l), m, p, 0, l / 2, 0); return p; };
    this.f = [[0.022, 0.05, 0.05, -0.12], [0.0075, 0.055, 0.054, -0.03], [-0.0075, 0.054, 0.05, 0.05], [-0.022, 0.048, 0.042, 0.16]].map(([x, y, l, rz]) => finger(x, y, 0.0105, l, rz)); // telunjuk .. kelingking
    this.th = finger(0.026, 0.012, 0.012, 0.045, -0.9);
  }
  set(pos, dir, thumb, { idx = 0.25, oth = 0.35, th = 0.4 }) {
    const Y = dir.clone().normalize(), X = thumb.clone().addScaledVector(Y, -thumb.dot(Y)); if (X.lengthSq() < 1e-5) X.set(1, 0, 0); X.normalize();
    this.g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, X.clone().cross(Y))); this.g.position.copy(pos);
    this.f.forEach((p, i) => { p.rotation.x = this.k * (i ? oth : idx) * 2.1; }); this.th.rotation.z = lerp(-0.25, -1.45, th); this.th.rotation.x = this.k * (1 - th) * 0.7;
  }
}

/** Kepala bulat + wajah. Mulut/mata/alis menempel di permukaan bola, bukan gambar datar. */
export class Head {
  constructor(parent) {
    this.g = new THREE.Group(); parent.add(this.g); this.c = new THREE.Group(); this.c.position.y = R * 0.98; this.g.add(this.c);
    this.skull = mesh(ball(R, 64, 48), mat('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.1 }), this.c); this.ink = flat(INK);
    const at = (x, y, o = 0) => { const v = V(x, y, Math.sqrt(R * R - x * x - y * y)); return v.normalize().multiplyScalar(R + o); }; this.at = at;
    this.eyes = [-1, 1].map((s) => mesh(ball(1, 20, 14), this.ink, this.c, 0, 0, 0, { noink: true, cast: false, recv: false }));
    this.brows = [-1, 1].map((s) => new Tube(this.c, this.ink, 12, 8)); this.brows.forEach((b) => { b.mesh.layers.set(1); b.mesh.castShadow = false; });
    const strip = (n, m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((n + 1) * (m + 1) * 3), 3)); const ix = []; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j; ix.push(a, a + 1, a + m + 1, a + 1, a + m + 2, a + m + 1); } g.setIndex(ix); return g; };
    this.mouth = mesh(strip(24, 6), flat('#1b0e14', { side: THREE.DoubleSide }), this.c, 0, 0, 0, { noink: true, cast: false, recv: false }); this.mouth.frustumCulled = false;
    this.tongue = mesh(strip(24, 4), flat('#d9566a', { side: THREE.DoubleSide }), this.c, 0, 0, 0, { noink: true, cast: false, recv: false }); this.tongue.frustumCulled = false;
  }
  face({ lookX = 0, lookY = 0, blink = 0, browY = 0, browA = 0, browD = 0, smile = 0.6, open = 0, wide = 0 }) {
    this.eyes.forEach((e, i) => { const s = i ? 1 : -1, p = this.at(s * 0.092 + lookX * 0.026, 0.004 + lookY * 0.022, 0.001); e.position.copy(p); e.quaternion.setFromUnitVectors(V(0, 0, 1), p.clone().normalize()); e.scale.set(0.0255, 0.041 * Math.max(0.09, 1 - blink), 0.007); });
    this.brows.forEach((b, i) => { const s = i ? 1 : -1, y0 = 0.128 + browY * 0.026 + browD * s * 0.014; b.set((t) => { const u = t * 2 - 1, x = s * 0.092 + u * 0.05; return this.at(x, y0 + 0.012 * (1 - u * u) + browA * s * u * 0.02, 0.002); }, () => 0.0135, 0, 1, 0.16); });
    const w = 0.056 + wide * 0.018 + smile * 0.012 - open * 0.012, y0 = -0.105, h = 0.0045 + open * 0.046;
    const put = (geo, n, m, lo, hi, o, ww) => { const P = geo.attributes.position; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, k = Math.sqrt(Math.max(0, 1 - u ** 4)), c = y0 + smile * 0.03 * (u * u - 0.35); for (let j = 0; j <= m; j++) { const v = lerp(lo(k, u), hi(k, u), j / m), q = this.at(u * ww, c + v, o); P.setXYZ(i * (m + 1) + j, q.x, q.y, q.z); } } P.needsUpdate = true; };
    put(this.mouth.geometry, 24, 6, (k) => -h * k, (k) => (0.0045 + open * 0.012) * k, 0.0025, w);
    this.tongue.visible = open > 0.22; if (this.tongue.visible) put(this.tongue.geometry, 24, 4, (k) => -h * k * 0.9, (k) => -h * (0.45 + 0.12 * (1 - k)) * k, 0.004, w * 0.62);
  }
}

/** Rambut pendek: selubung 3D dengan garis rambut bergerigi + jambul kecil ke kanan layar. */
function leoHair(c, m) {
  const na = 120, nv = 16, P = [], ix = [], deg = Math.PI / 180;
  for (let i = 0; i <= na; i++) {
    const a = (i / na * 360 - 180), A = Math.abs(a), base = A < 55 ? 40 : A < 100 ? lerp(40, -2, (A - 55) / 45) : lerp(-2, -34, clamp((A - 100) / 50));
    const saw = ((a + 180) / 17) % 1, jag = A < 62 ? -9 * saw + 4 : A > 100 ? -5 * saw : -4 * saw, el = base + jag;
    for (let j = 0; j <= nv; j++) { const v = j / nv, e = lerp(90, el, v) * deg, r = v > 0.99 ? R * 0.985 : R + 0.006 + 0.026 * (1 - v ** 6) + 0.006 * Math.max(0, Math.cos(a * deg)) * (1 - v); P.push(Math.sin(a * deg) * Math.cos(e) * r, Math.sin(e) * r, Math.cos(a * deg) * Math.cos(e) * r); }
  }
  for (let i = 0; i < na; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals(); const k = mesh(g, m, c); k.material.side = THREE.DoubleSide;
  for (const [a, b, d, r] of [[[-0.05, 0.25, 0.12], [0.02, 0.345, 0.15], [0.115, 0.335, 0.14], 0.036], [[-0.02, 0.262, 0.08], [0.05, 0.37, 0.09], [0.15, 0.375, 0.08], 0.04], [[0.03, 0.262, 0.04], [0.09, 0.345, 0.03], [0.165, 0.325, 0.02], 0.034]]) {
    const q = new THREE.QuadraticBezierCurve3(V(...a), V(...b), V(...d)); new Tube(c, m, 16, 12).set((t) => q.getPoint(t), (t) => r * (1 - t) ** 0.75 + 0.002, 0, 1, 0.05); }
}

// kulit kepala di bawah rambut ikut gelap supaya tidak ada titik putih yang tembus dari celah rasterisasi
export function darkScalp(skull, dark = [0.01, 0.01, 0.01], fz = 40, sz = -2, bz = -34) {
  const P = skull.geometry.attributes.position, C = new Float32Array(P.count * 3).fill(1); for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), A = Math.abs(Math.atan2(x, z)) * 180 / Math.PI, e = Math.asin(clamp(y / R, -1, 1)) * 180 / Math.PI, base = A < 55 ? fz : A < 100 ? lerp(fz, sz, (A - 55) / 45) : lerp(sz, bz, clamp((A - 100) / 50)); if (e > base + 13) C.set(dark, i * 3); }
  skull.geometry.setAttribute('color', new THREE.BufferAttribute(C, 3)); skull.material.vertexColors = true; skull.material.emissiveIntensity = 0; skull.material.needsUpdate = true;
}

export const LEO = { hoodie: '#f47b20', rib: '#d9640f', pocket: '#e56d14', L: '#ffffff', shorts: '#1f1e25', shoe: '#ffffff', sole: '#cfd2d6', bag: '#2f6fd0', flap: '#2458ad', strap: '#1f4c98', hair: '#1a191f' }; // TERKUNCI

/** Dasar semua stickman: pose() yang sama untuk Leo dan tokoh sejarah. */
const CELANA = { r0: 0.066, r1: 0.076, k: 0.45, t1: 0.42, cap: 0.06 };   // celana pendek Leo
export class Dasar {
  sneaker(g, SP = LEO) {
    const k = new THREE.Group(); g.add(k); const s = new THREE.Shape(); s.moveTo(-0.04, -0.08); s.bezierCurveTo(-0.045, -0.115, 0.045, -0.115, 0.04, -0.08); s.bezierCurveTo(0.036, 0, 0.056, 0.05, 0.052, 0.1); s.bezierCurveTo(0.046, 0.16, -0.046, 0.16, -0.052, 0.1); s.bezierCurveTo(-0.056, 0.05, -0.036, 0, -0.04, -0.08);
    const e = new THREE.ExtrudeGeometry(s, { depth: 0.024, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2, curveSegments: 10 }); e.rotateX(Math.PI / 2); e.translate(0, 0.028, 0); mesh(e, mat(SP.sole), k);
    const u = ball(1, 28, 18), P = u.attributes.position; for (let i = 0; i < P.count; i++) { let [x, y, z] = [P.getX(i), P.getY(i), P.getZ(i)]; const f = z; y = Math.max(y, -0.35); const hgt = f > 0 ? lerp(1, 0.62, f) : 1; P.setXYZ(i, x * lerp(0.043, 0.05, clamp(f + 0.4)), 0.045 + y * 0.052 * hgt, 0.022 + z * 0.116); } u.computeVertexNormals(); mesh(u, mat(SP.shoe), k);
    mesh(new THREE.TorusGeometry(0.031, 0.012, 10, 24), mat(SP.shoe), k, 0, 0.088, -0.03, { rot: [Math.PI / 2 + 0.12, 0, 0], scale: [1, 1.15, 1] });
    for (const [y, z] of [[0.093, 0.03], [0.086, 0.055]]) mesh(capsule(0.004, 0.036), mat(SP.sole), k, 0, y, z, { rot: [0, 0, Math.PI / 2], cast: false });
    return k;
  }
  /** p: pose (lihat POSE). Target tangan dalam ruang akar Leo; +X = kiri Leo = kanan layar saat menghadap kamera. */
  pose(p) {
    const g = this.g, t = this.torso; g.position.set(p.x, p.y || 0, p.z); g.rotation.y = p.yaw;
    t.position.set(p.sway, HIP - p.crouch, 0); t.rotation.set(p.lean, p.twist, p.tilt); this.head.g.rotation.set(p.head.pitch, p.head.yaw - p.twist * 0.5, p.head.roll); t.updateMatrix(); this.head.face(p.face);
    this.arm.forEach((a) => { const H = a.s > 0 ? p.L : p.R, S = V(a.s * 0.128, 0.308, 0).applyMatrix4(t.matrix), W = V(H.x, H.y, H.z), E = ik(S, W, ...ARM, V(a.s * (H.out ?? 0.5), H.py ?? -0.6, H.pz ?? -0.5)), c = bend(S, E, W);
      a.sl.set(c, (u) => lerp(0.048, 0.039, u), -0.04, 0.8, 0.14); a.cu.set(c, () => 0.043, 0.76, 0.84, 0.25); a.fo.set(c, () => 0.0235, 0.78, 1, 0.05);
      const d = W.clone().sub(c(0.8)).normalize(); if (H.dir) d.lerp(V(...H.dir).normalize(), H.aim ?? 1).normalize(); a.h.set(W, d, V(...(H.thumb || [-a.s, 0, 0.6])), H); a.wrist = W; });
    this.leg.forEach((l) => { const F = l.s > 0 ? p.fL : p.fR, S = V(l.s * 0.066 + p.sway, 0.645 - p.crouch, 0), A = V(F.x, 0.085 + F.y, F.z - 0.03), K = ik(S, A, ...LEG, V(l.s * 0.18, 0, 1)), c = bend(S, K, A);
      const cl = this.celana || CELANA; l.sh.set(c, (u) => lerp(cl.r0, cl.r1, clamp(u / cl.k)), -0.02, cl.t1, cl.cap); l.lo.set(c, () => 0.026, cl.t1 - 0.07, 1, 0.04); l.shoe.position.set(F.x, F.y, F.z); l.shoe.rotation.set(F.pitch || 0, F.yaw, 0); });
    this.blob.position.x = p.sway;
  }
}

export class Leo extends Dasar {
  constructor(parent) {
    super();
    const g = this.g = new THREE.Group(); parent.add(g); this.black = mat(INK); const C = LEO, hood = mat(C.hoodie), rib = mat(C.rib);
    this.blob = contact(g, 0, 0, 0.75, 0.55);
    this.torso = new THREE.Group(); this.torso.position.y = HIP; g.add(this.torso); const t = this.torso;
    // --- hoodie
    mesh(new THREE.LatheGeometry(smoothProf(), 40), hood, t, 0, 0, 0, { scale: [1, 1, FLATZ] });
    mesh(new THREE.LatheGeometry(smoothProf(0.004, -0.07, -0.015), 40), rib, t, 0, 0, 0, { scale: [1, 1, FLATZ] });
    { const p = [[0.0, 0.005], [0.006, 0.012], [0.105, 0.012], [0.112, 0.005]].map(([y, o]) => new THREE.Vector2(profR(y) + o, y)); const k = mesh(new THREE.LatheGeometry(p, 20, -0.62, 1.24), mat(C.pocket, { side: THREE.DoubleSide }), t, 0, 0, 0, { scale: [1, 1, FLATZ] }); k.castShadow = false; }
    mesh(new THREE.TorusGeometry(0.088, 0.034, 14, 32), hood, t, 0, 0.352, -0.012, { rot: [Math.PI / 2 - 0.22, 0, 0], scale: [1, 0.95, 1.1] });
    mesh(ball(1, 28, 20), hood, t, 0, 0.3, -0.115, { scale: [0.115, 0.125, 0.062], rot: [0.25, 0, 0] });
    for (const s of [-1, 1]) mesh(capsule(0.0065, 0.075), mat('#fff6e6'), t, s * 0.036, 0.262, 0.118, { rot: [-0.1, 0, s * 0.06] });
    { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.058, 0); s.lineTo(0.058, 0.02); s.lineTo(0.023, 0.02); s.lineTo(0.023, 0.09); s.lineTo(0, 0.09); s.closePath(); const e = new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: false }); e.translate(-0.029, -0.045, 0); mesh(e, flat(C.L), t, 0.082, 0.185, 0.101, { rot: [0, 0.38, 0], noink: true, cast: false }); }
    // --- tas selempang: tali dari bahu kanan Leo ke pinggul kiri
    { const c = (u) => { const a = u * Math.PI * 2; let x = 0, y = 0.2; for (let i = 0; i < 6; i++) { y = 0.185 - 1.32 * x; x = -(profR(clamp(y, -0.05, 0.36)) + 0.008) * Math.cos(a); } return V(x, 0.185 - 1.32 * x, (profR(clamp(y, -0.05, 0.36)) + 0.008) * FLATZ * Math.sin(a)); }; new Tube(t, mat(C.strap), 64, 8).set(c, () => 0.0125, 0, 1, 0.001); }
    { const b = this.bag = new THREE.Group(); b.position.set(0.158, -0.055, 0.085); b.rotation.y = 0.75; t.add(b); mesh(rbox(0.165, 0.135, 0.06, 0.03), mat(C.bag), b); mesh(rbox(0.172, 0.07, 0.066, 0.025), mat(C.flap), b, 0, 0.036, 0); mesh(rbox(0.028, 0.03, 0.01, 0.006), mat('#f2f4f7'), b, 0, 0.004, 0.036); }
    // --- anggota badan
    this.arm = [-1, 1].map((s) => ({ s, sl: new Tube(g, hood, 24, 16), cu: new Tube(g, rib, 8, 16), fo: new Tube(g, this.black, 10, 10), h: new Hand(g, this.black, s) }));
    this.leg = [-1, 1].map((s) => ({ s, sh: new Tube(g, mat(C.shorts), 18, 16), lo: new Tube(g, this.black, 16, 10), shoe: this.sneaker(g) }));
    mesh(ball(1, 20, 14), mat(C.shorts), g, 0, 0.635, 0, { scale: [0.128, 0.075, 0.1] });
    // --- kepala, rambut, kacamata
    this.neck = new Tube(t, this.black, 6, 10); this.neck.set((u) => V(0, 0.34 + u * 0.08, 0), () => 0.035);
    this.head = new Head(t); this.head.g.position.y = 0.385; leoHair(this.head.c, mat(C.hair)); darkScalp(this.head.skull);
    const gl = mat('#101014'); this.glasses = new THREE.Group(); this.head.c.add(this.glasses);
    for (const s of [-1, 1]) { mesh(new THREE.TorusGeometry(0.076, 0.0095, 10, 40), gl, this.glasses, s * 0.094, 0.004, 0.2655, { rot: [0, s * 0.36, 0] }); new Tube(this.glasses, gl, 10, 8).set((u) => V(s * lerp(0.166, 0.272, u ** 0.5), 0.02, lerp(0.236, 0.02, u)), () => 0.0075); }
    new Tube(this.glasses, gl, 8, 8).set((u) => V(lerp(-0.022, 0.022, u), 0.012 + 0.01 * Math.sin(Math.PI * u), 0.283), () => 0.0085);
    // mata: pupil hitam + kilau putih, di bidang yang sama dengan bingkai (biar kelihatan dari depan)
    const pupil = mat('#050507'), kilau = mat('#ffffff');
    for (const s of [-1, 1]) { mesh(new THREE.CircleGeometry(0.046, 28), pupil, this.glasses, s * 0.094, 0.004, 0.27, { cast: false, recv: false }); mesh(new THREE.CircleGeometry(0.013, 16), kilau, this.glasses, s * 0.094 + 0.018, 0.02, 0.2715, { cast: false, recv: false }); }
  }
}

export const POSE = { x: 0, y: 0, z: 0, yaw: 0, sway: 0, crouch: 0.012, lean: 0, twist: 0, tilt: 0, head: { pitch: 0, yaw: 0, roll: 0 }, face: { lookX: 0, lookY: 0, blink: 0, browY: 0, browA: 0, browD: 0, smile: 0.6, open: 0, wide: 0 },
  L: { x: 0.235, y: 0.56, z: 0.06, idx: 0.3, oth: 0.4, th: 0.3, out: 0.7, thumb: [-0.35, 0, 1] }, R: { x: -0.235, y: 0.56, z: 0.06, idx: 0.3, oth: 0.4, th: 0.3, out: 0.7, thumb: [0.35, 0, 1] },
  fL: { x: 0.095, y: 0, z: 0.02, yaw: 0.28 }, fR: { x: -0.095, y: 0, z: 0.02, yaw: -0.28 } };
beku(POSE);

/** gerak hidup: napas, ayun halus, kedip, mulut mengikuti energi suara asli */
export const alive = (p, t, env, seed = 1, talk = 1) => {
  const o = structuredClone(p), b = Math.sin(t * 2.1 + seed); o.yaw += 0.07 * Math.sin(t * 0.55 + seed * 1.7); o.head.yaw += 0.09 * Math.sin(t * 0.8 + seed * 0.6); o.x += 0.03 * Math.sin(t * 0.42 + seed); for (const h of ['L', 'R']) if (o[h]) { o[h] = { ...o[h], y: (o[h].y ?? 0) + 0.035 * Math.sin(t * 1.9 + seed + (h === 'L' ? 0 : 1.7)), x: (o[h].x ?? 0) + 0.025 * Math.sin(t * 1.3 + seed * 0.5 + (h === 'L' ? 0.8 : 2.5)) }; } o.crouch += 0.004 * b; o.sway += 0.006 * Math.sin(t * 0.9 + seed); o.head.roll += 0.018 * Math.sin(t * 1.1 + seed * 2); o.head.pitch += 0.012 * Math.sin(t * 1.7 + seed);
  const per = 2.7 + (seed % 3) * 0.5, ph = (t + seed * 0.8) % per; o.face.blink = Math.max(o.face.blink, ph < 0.16 ? Math.sin(ph / 0.16 * Math.PI) : 0);
  if (talk) { const e = env(t); o.face.open = Math.max(o.face.open, e * (0.72 + 0.28 * Math.sin(t * 23)) * talk); o.face.wide += 0.5 * Math.sin(t * 9.3) * e; o.head.pitch -= 0.03 * e * talk; } return o;
};

/** titik dunia -> ruang akar tokoh pada pose p (untuk target tangan) */
export const loc = (p, w) => { const dx = w[0] - p.x, dz = w[2] - p.z, c = Math.cos(p.yaw), s = Math.sin(p.yaw), k = p.skala || 1; return { x: (dx * c - dz * s) / k, y: (w[1] - (p.y || 0)) / k, z: (dx * s + dz * c) / k }; };
/** jalan kaki: geser x dari a ke b pada [t0,t1], badan menoleh ke arah jalan, kaki dan tangan berayun */
export const jalan = (p, t, a, b, t0, t1) => { if (t <= t0 || t >= t1) return; for (const k of ['fL', 'fR', 'R', 'L', 'head']) p[k] = structuredClone(p[k]); const u = (t - t0) / (t1 - t0), k = Math.min(1, u / 0.18, (1 - u) / 0.18), e = Math.sin(Math.min(1, k) * Math.PI / 2), D = Math.abs(b - a), dir = Math.sign(b - a), d = D * (u < 0.5 ? 2 * u * u * 0.6 + u * 0.4 : 1 - (2 * (1 - u) ** 2 * 0.6 + (1 - u) * 0.4)); p.x = a + dir * d; p.yaw = lerp(p.yaw, dir * 1.25, e); const f = d / 0.5 * Math.PI, A = 0.17 * e; for (const [F, o] of [[p.fL, 0], [p.fR, Math.PI]]) { F.z = 0.02 + A * Math.cos(f + o); F.y = 0.065 * e * Math.max(0, -Math.sin(f + o)); F.pitch = -0.35 * e * Math.sin(f + o) * (Math.cos(f + o) < 0 ? 1 : 0.4); F.yaw *= 1 - e; F.x *= 1 - 0.3 * e; } p.crouch += 0.02 * e * (0.5 + 0.5 * Math.cos(2 * f)); for (const [H, o, s] of [[p.R, 0, -1], [p.L, Math.PI, 1]]) { H.x = lerp(H.x, s * 0.2, e); H.y = lerp(H.y, 0.6, e); H.z = lerp(H.z, 0.05 + 0.17 * Math.cos(f + o), e); if (H.dir) H.dir = [lerp(H.dir[0], 0, e), lerp(H.dir[1], -1, e), lerp(H.dir[2], 0.3, e)]; } p.lean += 0.05 * e; p.head.yaw *= 1 - 0.6 * e; };
